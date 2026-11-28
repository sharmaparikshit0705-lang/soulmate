const express = require('express');
const { randomUUID } = require('crypto');
const { detectEmotion, emotionToMoodScore } = require('../services/emotion');
const safety = require('../services/safety');
const memoryService = require('../services/memory');
const replyEngine = require('../services/reply');
const chillService = require('../services/chill');
const llm = require('../services/llm');
const { requireAuth, rateLimit } = require('../auth');

module.exports = function chatRoutes(db) {
  const router = express.Router();
  const auth = requireAuth(db);

  const dayKey = (iso) => iso.slice(0, 10);
  const today = () => new Date().toISOString().slice(0, 10);

  function heavyEmotions(userId, limit = 12) {
    return db
      .find('messages', (m) => m.userId === userId && m.role === 'user')
      .slice(-limit)
      .map((m) => m.emotion)
      .filter((e) => e && safety.HEAVY_EMOTIONS.includes(e));
  }

  function matchPsychiatrist(user, text) {
    const t = String(text || '').toLowerCase();
    const langName = { en: 'English', hi: 'Hindi', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam', mr: 'Marathi', bn: 'Bengali', gu: 'Gujarati', pa: 'Punjabi', ur: 'Urdu' }[user.lang] || 'English';

    const scored = db
      .find('psychiatrists', (p) => p.status === 'verified')
      .map((p) => {
        let score = 0;
        if (p.langs.includes(langName)) score += 30;
        if (p.langs.includes('English')) score += 8;
        if (/exam|student|college|school|teen/.test(t) && p.specs.some((s) => /student|exam|teen|adolescent|school/i.test(s))) score += 25;
        if (/lonely|alone|grief|loss/.test(t) && p.specs.some((s) => /loneliness|grief/i.test(s))) score += 25;
        if (/stress|work|burnout|deadline/.test(t) && p.specs.some((s) => /stress|burnout/i.test(s))) score += 20;
        if (/anxious|anxiety|panic/.test(t) && p.specs.some((s) => /anxiety/i.test(s))) score += 20;
        if (/sleep|insomnia/.test(t) && p.specs.some((s) => /sleep/i.test(s))) score += 15;
        if (p.fee <= 800) score += 15;
        if (p.urgent) score += 5;
        score += (p.rating || 0) * 2;
        return { p, score };
      })
      .sort((a, b) => b.score - a.score);

    return scored.length ? scored[0].p : null;
  }

  /** GET /api/chat/history */
  router.get('/history', auth, (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 60, 200);
    const messages = db
      .find('messages', (m) => m.userId === req.user.id)
      .slice(-limit)
      .map(({ id, role, content, createdAt, emotion, crisis, kind, durationSec }) => ({
        id, role, content, createdAt, emotion, crisis, kind: kind || 'text', durationSec: durationSec || null,
      }));
    res.json({ messages });
  });

  /** DELETE /api/chat/history */
  router.delete('/history', auth, (req, res) => {
    const removed = db.remove('messages', (m) => m.userId === req.user.id);
    res.json({ removed });
  });

  function stripForSpeech(text) {
    return String(text || '')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
      .replace(/\n+/g, '. ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  async function processTurn({ user, text, kind = 'text', durationSec = null, isLiveCall = false, audioBase64 = null, mimeType = null, imageBase64 = null, imageMimeType = null }) {
    const now = new Date().toISOString();
    const switchedLang = replyEngine.detectLanguageSwitch(text);
    if (switchedLang && switchedLang !== user.lang) {
      db.update('users', user.id, { lang: switchedLang });
      user.lang = switchedLang;
    }
    const emotion = detectEmotion(text);
    const verdict = safety.assess(text, emotion.key);

    // 1. store what the user said
    const userMessage = db.insert('messages', {
      id: randomUUID(), userId: user.id, role: 'user', content: text,
      kind, durationSec,
      createdAt: now, lang: user.lang, emotion: emotion.key, safetyTier: verdict.tier,
    });

    // 2. safety is decided here, before any model call
    if (verdict.crisis) {
      db.insert('moods', {
        id: randomUUID(), userId: user.id, score: 1,
        note: `From ${isLiveCall ? 'live call' : 'chat'}: ${verdict.kind === 'harm_others' ? 'intense distress' : 'in crisis'}`,
        source: isLiveCall ? 'call' : 'chat', emotion: emotion.key !== 'none' ? emotion.key : 'crisis',
        messageId: userMessage.id, at: now,
      });
      db.insert('riskEvents', {
        id: randomUUID(), userId: user.id, messageId: userMessage.id,
        tier: 3, text: text.slice(0, 300), reason: verdict.reason,
        createdAt: now, reviewed: false,
      });
      const crisisText = safety.crisisMessage(user.lang, verdict.kind);
      db.insert('messages', {
        id: randomUUID(), userId: user.id, role: 'assistant', content: crisisText,
        kind: isLiveCall ? 'live' : 'text',
        createdAt: now, lang: user.lang, crisis: true,
      });
      return {
        reply: crisisText,
        spokenText: stripForSpeech(crisisText),
        emotion: emotion.key,
        moodScore: 1,
        lang: user.lang,
        langSwitched: Boolean(switchedLang),
        crisis: true,
        helplines: safety.HELPLINES,
        psychiatrist: matchPsychiatrist(user, text),
        source: 'safety',
      };
    }

    if (verdict.tier === 2) {
      db.insert('riskEvents', {
        id: randomUUID(), userId: user.id, messageId: userMessage.id,
        tier: 2, text: text.slice(0, 300), reason: verdict.reason,
        createdAt: now, reviewed: false,
      });
    }

    // 2b. measure mood automatically from what the user shared
    const chatMoodScore = emotionToMoodScore(emotion);
    if (chatMoodScore != null) {
      db.insert('moods', {
        id: randomUUID(),
        userId: user.id,
        score: chatMoodScore,
        note: `From ${isLiveCall ? 'live call' : 'chat'}: ${emotion.label}`,
        source: isLiveCall ? 'call' : 'chat',
        emotion: emotion.key,
        messageId: userMessage.id,
        at: now,
      });
    }

    // 3. remember anything durable
    const fact = memoryService.extractFact(text);
    if (fact) {
      db.insert('memories', {
        id: randomUUID(), userId: user.id, type: 'fact', text: fact,
        confidence: 0.75, createdAt: now, deleted: false,
      });
      memoryService.capFacts(db, user.id);
    }

    // 4. build context
    const myMemories = db.find('memories', (m) => m.userId === user.id);
    const olderFacts = memoryService.recall(myMemories, { olderThanDay: today(), limit: 4 });
    const heavy = heavyEmotions(user.id);
    const turnCount = db.find('messages', (m) => m.userId === user.id && m.role === 'user').length;
    const history = db.find('messages', (m) => m.userId === user.id && m.kind !== 'call').slice(-14)
      .map((m) => ({ role: m.role, content: m.content }));

    // 5. try Google Gemini, fall back to built-in conversational engine
    const alreadySuggested = db.findOne('messages', (m) => m.userId === user.id && m.suggestedPsychiatrist);
    let out = await llm.reply({
      history, user, mode: user.mode, memories: olderFacts, lang: user.lang,
      isLiveCall, isScreenWatch: Boolean(imageBase64), audioBase64, mimeType, imageBase64, imageMimeType,
    });
    let source = out ? out.source : 'rules';
    let suggestedPsychiatrist = false;

    if (!out) {
      if (imageBase64 && /\b(screen|reel|reels|short|shorts|video|watch|look|see|seeing|this|funny|meme|react|dekho|dekh|dikha|paaru)\b/i.test(text)) {
        out = { text: chillService.screenReaction({ event: 'react', comment: text, lang: user.lang }) };
        source = 'rules';
      } else {
        const composed = replyEngine.compose({
          text, emotion, turnCount, heavy, lang: user.lang,
          recall: olderFacts, alreadySuggested: Boolean(alreadySuggested),
          user, history,
        });
        out = { text: composed.text };
        suggestedPsychiatrist = composed.suggestedPsychiatrist;
        source = 'rules';
      }
    }

    // 6. store the reply
    db.insert('messages', {
      id: randomUUID(), userId: user.id, role: 'assistant', content: out.text,
      kind: isLiveCall ? 'live' : 'text',
      createdAt: new Date().toISOString(), lang: user.lang, source, suggestedPsychiatrist,
    });

    const wantsSuggestion = suggestedPsychiatrist || (heavy.length >= 3 && !alreadySuggested);
    const suggestChill = !isLiveCall && (safety.HEAVY_EMOTIONS.includes(emotion.key) || emotion.key === 'tired');

    return {
      reply: out.text,
      spokenText: stripForSpeech(out.text),
      emotion: emotion.key,
      moodScore: chatMoodScore,
      lang: user.lang,
      langSwitched: Boolean(switchedLang),
      crisis: false,
      source,
      geminiEnabled: llm.enabled(),
      model: llm.MODEL,
      suggestChill,
      psychiatrist: wantsSuggestion ? matchPsychiatrist(user, text) : null,
      helplines: wantsSuggestion ? safety.HELPLINES : undefined,
    };
  }

  /** POST /api/chat  { text, kind?, durationSec? } */
  router.post('/', auth, rateLimit({ max: 60, windowMs: 60_000 }), async (req, res) => {
    const text = String(req.body?.text || '').trim();
    if (!text) return res.status(400).json({ error: 'empty', message: 'Say something first.' });
    if (text.length > 2000) return res.status(400).json({ error: 'too_long', message: 'That message is very long.' });
    const kind = req.body?.kind === 'voice' ? 'voice' : 'text';
    const durationSec = req.body?.durationSec ? Math.max(1, Math.round(Number(req.body.durationSec))) : null;
    const result = await processTurn({ user: req.user, text, kind, durationSec });
    res.json(result);
  });

  /** POST /api/chat/voice  { text?, audioBase64?, mimeType?, durationSec? } */
  router.post('/voice', auth, rateLimit({ max: 40, windowMs: 60_000 }), async (req, res) => {
    const text = String(req.body?.text || '').trim();
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : null;
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : null;
    const durationSec = req.body?.durationSec ? Math.max(1, Math.round(Number(req.body.durationSec))) : 2;
    if (!text && !audioBase64) {
      return res.status(400).json({ error: 'empty_voice', message: 'No speech or audio was captured.' });
    }
    const content = text || '[Voice note]';
    const result = await processTurn({
      user: req.user, text: content, kind: 'voice', durationSec, audioBase64, mimeType,
    });
    res.json(result);
  });

  /** POST /api/chat/live-turn  { text?, audioBase64?, mimeType?, imageBase64?, imageMimeType? } — real-time Live Call turn */
  router.post('/live-turn', auth, rateLimit({ max: 90, windowMs: 60_000 }), async (req, res) => {
    const text = String(req.body?.text || '').trim();
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : null;
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : null;
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : null;
    const imageMimeType = typeof req.body?.imageMimeType === 'string' ? req.body.imageMimeType : null;
    if (!text && !audioBase64 && !imageBase64) {
      return res.status(400).json({ error: 'empty_turn', message: 'Speak something first.' });
    }
    const content = text || '[Shared screen / spoken audio]';
    const result = await processTurn({
      user: req.user, text: content, kind: 'live', isLiveCall: true, audioBase64, mimeType, imageBase64, imageMimeType,
    });
    res.json(result);
  });

  /** POST /api/chat/call-log  { durationSec, turns } — logs a completed voice call bubble in chat */
  router.post('/call-log', auth, (req, res) => {
    const durationSec = Math.max(1, Math.round(Number(req.body?.durationSec) || 1));
    const turns = Math.max(0, Math.round(Number(req.body?.turns) || 0));
    const mins = Math.floor(durationSec / 60);
    const secs = String(durationSec % 60).padStart(2, '0');
    const msg = db.insert('messages', {
      id: randomUUID(),
      userId: req.user.id,
      role: 'user',
      kind: 'call',
      durationSec,
      turns,
      content: `Voice call · ${mins}:${secs}`,
      createdAt: new Date().toISOString(),
      lang: req.user.lang,
    });
    res.status(201).json({ message: msg });
  });

  /** POST /api/chat/game-react  { game, event, detail? } */
  router.post('/game-react', auth, async (req, res) => {
    const { game = 'ttt', event = 'ttt_move', detail = '' } = req.body || {};
    const user = req.user;
    let reply = null;

    if (llm.enabled()) {
      const promptMsg = `We are playing "${game}" together to lighten my mood. Event: ${event}${detail ? ` (${detail})` : ''}. Give a super short, warm, playful 1-2 sentence friend reaction.`;
      const out = await llm.reply({
        history: [{ role: 'user', content: promptMsg }],
        user, mode: user.mode, memories: [], lang: user.lang, isLiveCall: true,
      });
      if (out?.text) reply = out.text;
    }
    if (!reply) {
      reply = chillService.gameReaction({ game, event, detail, lang: user.lang });
    }
    res.json({ reply, spokenText: stripForSpeech(reply), lang: user.lang });
  });

  /** POST /api/chat/watch-react  { title?, category?, reaction?, comment?, platform? } */
  router.post('/watch-react', auth, async (req, res) => {
    const { title = '', category = 'funny', reaction = '', comment = '', platform = 'YouTube Shorts' } = req.body || {};
    const user = req.user;
    let reply = null;

    if (llm.enabled()) {
      const promptMsg = comment
        ? `We are watching a ${platform} video together (${title || category}). I just said: "${comment}". React like a fun best friend watching right next to me in 1-2 short sentences.`
        : `We are watching a ${platform} video together (${title || category}). ${reaction ? `I reacted "${reaction}".` : 'We just opened it.'} Give a fun, warm 1-2 sentence friend reaction.`;
      const out = await llm.reply({
        history: [{ role: 'user', content: promptMsg }],
        user, mode: user.mode, memories: [], lang: user.lang, isLiveCall: true,
      });
      if (out?.text) reply = out.text;
    }
    if (!reply) {
      reply = chillService.watchReaction({ category, reaction, comment, lang: user.lang });
    }
    res.json({ reply, spokenText: stripForSpeech(reply), lang: user.lang });
  });

  /** POST /api/chat/screen-react  { imageBase64?, mimeType?, comment?, event? } — Gemini Live-style screen-share reaction */
  router.post('/screen-react', auth, rateLimit({ max: 60, windowMs: 60_000 }), async (req, res) => {
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : null;
    const imageMimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'image/jpeg';
    const comment = String(req.body?.comment || '').trim();
    const event = String(req.body?.event || 'newReel');
    const user = req.user;
    let reply = null;

    if (llm.enabled() && imageBase64) {
      const promptMsg = comment
        ? `I am sharing my screen while we watch Reels/Shorts together. I just said: "${comment}". Look at what is on my screen right now and react like a fun, warm best friend.`
        : 'I am sharing my screen while scrolling Instagram Reels or YouTube Shorts with you to lift my mood. Look at what is on my screen right now and give a super natural, fun, warm friend reaction!';
      const out = await llm.reply({
        history: [{ role: 'user', content: promptMsg }],
        user, mode: user.mode, memories: [], lang: user.lang,
        isScreenWatch: true, imageBase64, imageMimeType,
      });
      if (out?.text) reply = out.text;
    }

    if (!reply) {
      reply = chillService.screenReaction({ event, comment, lang: user.lang });
    }

    res.json({
      reply,
      spokenText: stripForSpeech(reply),
      vision: Boolean(llm.enabled() && imageBase64),
      lang: user.lang,
    });
  });

  /** POST /api/chat/camera-emotion  { imageBase64?, mimeType?, logMood?, emotionHint?, brightness?, contrast? } */
  router.post('/camera-emotion', auth, rateLimit({ max: 60, windowMs: 60_000 }), async (req, res) => {
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : null;
    const imageMimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'image/jpeg';
    const logMood = req.body?.logMood !== false;
    const emotionHint = typeof req.body?.emotionHint === 'string' ? req.body.emotionHint.toLowerCase() : null;
    const brightness = Number(req.body?.brightness ?? 0.5);
    const contrast = Number(req.body?.contrast ?? 0.25);
    const user = req.user;

    let result = null;
    if (llm.enabled() && imageBase64 && !emotionHint) {
      result = await llm.analyzeFaceEmotion({ imageBase64, imageMimeType, user, lang: user.lang });
    }
    if (!result) {
      result = chillService.cameraEmotionFallback({ emotionHint, brightness, contrast, lang: user.lang });
    }

    if (logMood) {
      db.insert('moods', {
        id: randomUUID(),
        userId: user.id,
        score: result.score,
        note: `From camera: ${result.label}`,
        source: 'camera',
        emotion: result.emotion,
        at: new Date().toISOString(),
      });
    }

    res.json({
      ...result,
      spokenText: stripForSpeech(result.reply),
      suggestChill: result.score <= 2,
      lang: user.lang,
    });
  });

  return router;
};
