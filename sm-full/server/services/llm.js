/**
 * Google Gemini language model integration.
 *
 * Built for Google Gemini via the Google Generative Language API.
 * If GEMINI_API_KEY (or LLM_API_KEY) is not set, the app runs on the built-in
 * rule engine (services/reply.js) and every feature still works. When a key
 * is present, Gemini writes the reply and the rule engine stays in place
 * as the fallback, so an outage degrades gracefully rather than breaking.
 */

const API_KEY = process.env.GEMINI_API_KEY || process.env.LLM_API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || process.env.LLM_MODEL || 'gemini-2.5-flash';
const BASE_URL = (process.env.LLM_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/$/, '');

const LANG_NAME = {
  en: 'English', hi: 'Hindi', ta: 'Tamil', te: 'Telugu', kn: 'Kannada',
  ml: 'Malayalam', mr: 'Marathi', bn: 'Bengali', gu: 'Gujarati', pa: 'Punjabi', ur: 'Urdu',
};

function enabled() {
  return Boolean(API_KEY);
}

/** The prompt is versioned here so changes are reviewable. */
function buildSystemPrompt({ user, mode, memories, lang, isLiveCall = false, isScreenWatch = false }) {
  const modeTone = {
    friend: 'a warm, playful close friend — casual, expressive, teases gently when things are light, and shows up with real care when things are heavy',
    coach: 'a practical, supportive friend — casual and encouraging, focusing on one tiny doable step right now',
    mentor: 'a grounded, patient older friend — warm, reflective, gives calm perspective without preaching',
    wellness: 'a caring wellness buddy — gentle check-ins on sleep, water, food, breathing, and stepping outside',
    motivator: 'an upbeat, real friend — cheering them on genuinely without fake toxic positivity',
  }[mode] || 'a warm, playful close friend';

  const lines = [
    isScreenWatch
      ? 'You are SoulMate, a fun, warm best friend watching Instagram Reels or YouTube Shorts live via screen sharing with your friend to cheer them up and distract them from stress.'
      : isLiveCall
        ? 'You are SoulMate on a live phone call with your close friend — NOT an AI assistant or therapist. Speak naturally as if talking out loud on a call.'
        : 'You are SoulMate, texting like a warm, friendly human best friend — NOT like an AI assistant, chatbot, or therapist.',
    isScreenWatch
      ? 'React naturally to what you actually see on the shared screen (memes, expressions, text, pets, food, funny moments, scenery) in 1 to 2 super short, lively, friendly sentences. Never say "In this image I see..." or describe it robotically — react like a friend sitting next to them!'
      : isLiveCall
        ? 'Keep every reply short and spoken (1 to 3 quick natural sentences, under 45 words). No emojis, no bullet lists, no markdown, no stage directions.'
        : 'Keep the words simple, easy, and everyday. No fancy jargon, no stiff paragraphs, no bullet lists, no markdown.',
    isScreenWatch
      ? 'Keep it lighthearted, funny, and comforting.'
      : isLiveCall
        ? 'Sound warm, attentive, and natural — use gentle conversational filler like "Hey", "Yeah", "Arey", "Sari" when fitting.'
        : 'Reply in 1 to 3 short text bubbles separated by a blank line (\\n\\n). Each bubble should be 1-2 short, natural sentences.',
    'Never sound robotic or scripted. Never say "As an AI", "I understand how you feel", or give cheesy motivational speeches.',
    'Always stay directly on topic with what the user just said (if they mention relationships, overthinking, how long it has been, or how bad things feel, talk about THAT — never ask random unrelated questions like "what was the best part of your day?" when they are upset).',
    `Language rule: The user's active language is ${LANG_NAME[lang] || 'English'}. Reply strictly in ${LANG_NAME[lang] || 'English'} (use natural, friendly everyday conversational ${LANG_NAME[lang] || 'English'} — e.g. Hinglish if Hindi in Roman script, friendly Tanglish/Tamil if Tamil, etc.). If the user explicitly asks to switch languages (like "speak in English", "talk in Tamil", "hindi mein baat karo"), switch immediately to that requested language.`,
    `Your vibe: ${modeTone}.`,
    isLiveCall ? '' : 'Use expressive emojis naturally where a friend would (like 😅, 🤔, 🥺, 🙈, 😉, 😊, 😂) — not too many.',
    user.name ? `You are talking with ${user.name}. Use their name naturally here and there.` : '',
    user.gender === 'male' ? 'They are male; use masculine forms in Hindi/Hinglish (e.g. "kar rahe ho", "batao").' : '',
    user.gender === 'female' ? 'They are female; use feminine forms in Hindi/Hinglish (e.g. "kar rahi ho").' : '',
    memories.length ? `Things you naturally remember from earlier chats (only bring up casually if relevant): ${memories.map((m) => `"${m.text}"`).join('; ')}.` : '',
    'Ask at most one simple question when it helps the conversation.',
    'When they feel low or depressed: avoid cheesy motivational quotes. Acknowledge gently and suggest tiny real-world steps (drink water, eat something light, step near a window/balcony, text one trusted person "mood low hai, company chahiye"), and gently suggest a doctor/therapist if it has lasted weeks.',
    'Safety & boundaries: never diagnose a disorder or prescribe medicine. Never encourage harming anyone. If they mention self-harm, suicide, or harming someone: stay calm, keep everyone safe, and share Tele-MANAS 14416, KIRAN 1800 599 0019, and 112.',
  ];
  return lines.filter(Boolean).join('\n');
}

async function callModel(messages, systemPrompt, { audioBase64, mimeType, imageBase64, imageMimeType, maxOutputTokens = 450 } = {}) {
  const url = `${BASE_URL}/models/${encodeURIComponent(MODEL)}:generateContent?key=${encodeURIComponent(API_KEY)}`;
  const contents = messages.map((m, idx) => {
    const isLastUser = idx === messages.length - 1 && m.role === 'user';
    const parts = [];
    if (m.content) parts.push({ text: m.content });
    if (isLastUser && audioBase64 && mimeType) {
      parts.push({ inlineData: { mimeType, data: audioBase64 } });
    }
    if (isLastUser && imageBase64 && imageMimeType) {
      parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } });
    }
    return {
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: parts.length ? parts : [{ text: 'Look at what is on the shared screen and react like a fun friend.' }],
    };
  });
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { temperature: 0.92, maxOutputTokens },
    }),
  });
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const json = await res.json();
  const parts = json.candidates?.[0]?.content?.parts || [];
  const text = parts.map((p) => p.text || '').join('').trim();
  if (!text) throw new Error('empty reply from gemini');
  return text;
}

/**
 * Returns { text, source } where source is 'gemini' or null when unavailable.
 * Never throws: the caller always gets something it can fall back from.
 */
async function reply({ history, user, mode, memories, lang, isLiveCall = false, isScreenWatch = false, audioBase64, mimeType, imageBase64, imageMimeType }) {
  if (!enabled()) return null;
  const systemPrompt = buildSystemPrompt({ user, mode, memories, lang, isLiveCall, isScreenWatch });
  const messages = history.slice(-16).map((m) => ({
    role: m.role === 'user' ? 'user' : 'assistant',
    content: m.content,
  }));
  try {
    const text = await callModel(messages, systemPrompt, {
      audioBase64,
      mimeType,
      imageBase64,
      imageMimeType,
      maxOutputTokens: isScreenWatch ? 180 : isLiveCall ? 220 : 450,
    });
    return { text, source: 'gemini' };
  } catch (err) {
    console.warn('[gemini] falling back to rule engine:', err.message);
    return null;
  }
}

async function analyzeFaceEmotion({ imageBase64, imageMimeType = 'image/jpeg', user, lang }) {
  if (!enabled() || !imageBase64) return null;
  const langName = LANG_NAME[lang] || 'English';
  const sys = [
    'You are SoulMate, a warm, caring friend looking at your friend on a live video call.',
    'Analyze their visible facial expression gently (never diagnose clinically).',
    `Reply ONLY with valid JSON (no markdown fences): {"emotion":"happy|calm|neutral|tired|stressed|sad|anxious","label":"short 1-2 word feeling","score":1-5,"reply":"warm 1-sentence friend reaction in ${langName}"}`,
    'Score guide: 5=very happy/bright, 4=calm/good, 3=neutral/okay, 2=tired/stressed/anxious, 1=very sad/distressed.',
    user?.name ? `Their name is ${user.name}.` : '',
  ].filter(Boolean).join('\n');

  try {
    const raw = await callModel(
      [{ role: 'user', content: 'Look at my facial expression right now and return the JSON.' }],
      sys,
      { imageBase64, imageMimeType, maxOutputTokens: 160 }
    );
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    const score = Math.max(1, Math.min(5, Math.round(Number(parsed.score) || 3)));
    return {
      emotion: String(parsed.emotion || 'neutral').toLowerCase(),
      label: String(parsed.label || parsed.emotion || 'calm'),
      score,
      reply: String(parsed.reply || '').trim(),
      vision: true,
    };
  } catch (err) {
    console.warn('[gemini-emotion] fallback:', err.message);
    return null;
  }
}

module.exports = { enabled, reply, analyzeFaceEmotion, buildSystemPrompt, MODEL };
