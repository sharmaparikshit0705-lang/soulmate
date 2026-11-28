const express = require('express');
const { randomUUID } = require('crypto');
const { requireAuth } = require('../auth');

module.exports = function careRoutes(db) {
  const router = express.Router();
  const auth = requireAuth(db);

  const LANG_NAME = { en: 'English', hi: 'Hindi', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam', mr: 'Marathi', bn: 'Bengali', gu: 'Gujarati', pa: 'Punjabi', ur: 'Urdu' };

  const publicProfile = (p) => ({
    id: p.id, name: p.name, degree: p.degree, exp: p.exp, langs: p.langs,
    specs: p.specs, fee: p.fee, mode: p.mode, clinic: p.clinic, rating: p.rating,
    reviews: p.reviews, about: p.about, urgent: p.urgent, verified: p.status === 'verified',
  });

  const openSlots = (psyId) =>
    db.find('slots', (s) => s.psyId === psyId && !s.booked && new Date(s.at) > new Date())
      .sort((a, b) => new Date(a.at) - new Date(b.at));

  /* ---------------- psychiatrists ---------------- */

  /** GET /api/psychiatrists?lang=&maxFee=&spec= */
  router.get('/psychiatrists', auth, (req, res) => {
    const { lang, maxFee, spec } = req.query;
    const allVerified = db.find('psychiatrists', (p) => p.status === 'verified');
    const list = allVerified
      .filter((p) => (!lang || p.langs.includes(lang)))
      .filter((p) => (!maxFee || p.fee <= Number(maxFee)))
      .filter((p) => (!spec || p.specs.includes(spec)))
      .map((p) => ({ ...publicProfile(p), nextSlot: openSlots(p.id)[0]?.at || null }));
    const facets = {
      langs: [...new Set(allVerified.flatMap((p) => p.langs))].sort(),
      specs: [...new Set(allVerified.flatMap((p) => p.specs))].sort(),
    };
    res.json({ psychiatrists: list, facets });
  });

  /** POST /api/psychiatrists/match  { concern?, budget? } */
  router.post('/psychiatrists/match', auth, (req, res) => {
    const concern = String(req.body?.concern || '').toLowerCase();
    const budget = Number(req.body?.budget || 0);
    const langName = LANG_NAME[req.user.lang] || 'English';

    const ranked = db
      .find('psychiatrists', (p) => p.status === 'verified')
      .map((p) => {
        let score = 0;
        const why = [];
        if (p.langs.includes(langName)) { score += 30; why.push(`speaks ${langName}`); }
        if (budget && p.fee <= budget) { score += 25; why.push(`within ₹${budget}`); }
        else if (!budget && p.fee <= 800) { score += 15; why.push('affordable'); }
        if (concern && p.specs.some((s) => concern.includes(s.toLowerCase()) || s.toLowerCase().includes(concern))) {
          score += 25; why.push('matches your concern');
        }
        score += (p.rating || 0) * 2;
        return { psychiatrist: publicProfile(p), score, why, nextSlot: openSlots(p.id)[0]?.at || null };
      })
      .sort((a, b) => b.score - a.score);

    res.json({ matches: ranked.slice(0, 3) });
  });

  /** GET /api/psychiatrists/:id */
  router.get('/psychiatrists/:id', auth, (req, res) => {
    const p = db.byId('psychiatrists', req.params.id);
    if (!p || p.status !== 'verified') {
      return res.status(404).json({ error: 'not_found', message: 'That profile is not available.' });
    }
    res.json({
      psychiatrist: publicProfile(p),
      slots: openSlots(p.id).slice(0, 20).map((s) => ({ id: s.id, at: s.at })),
    });
  });

  /* ---------------- appointments ---------------- */

  /** GET /api/appointments */
  router.get('/appointments', auth, (req, res) => {
    const mine = db.find('appointments', (a) => a.userId === req.user.id);
    res.json({ appointments: mine });
  });

  /** POST /api/appointments  { psychiatristId, slotId, mode, consent } */
  router.post('/appointments', auth, (req, res) => {
    const { psychiatristId, slotId, mode = 'Video', consent = false } = req.body || {};
    const psy = db.byId('psychiatrists', psychiatristId);
    const slot = db.byId('slots', slotId);

    if (!psy || psy.status !== 'verified') return res.status(404).json({ error: 'no_doctor', message: 'Doctor not available.' });
    if (!slot || slot.psyId !== psy.id) return res.status(400).json({ error: 'bad_slot', message: 'Pick a slot first.' });
    if (slot.booked) return res.status(409).json({ error: 'slot_taken', message: 'That slot was just taken.' });

    // reserve the slot first so two users cannot book it
    db.update('slots', slot.id, { booked: true });

    const appointment = db.insert('appointments', {
      id: randomUUID(),
      userId: req.user.id,
      psychiatristId: psy.id,
      psychiatristName: psy.name,
      slotId: slot.id,
      at: slot.at,
      mode,
      fee: psy.fee,
      status: 'confirmed',
      consent: Boolean(consent),
      meetingUrl: `https://meet.soulmate.local/${randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    });

    // the report is generated now but stays locked until consent
    const moods = db.find('moods', (m) => m.userId === req.user.id).slice(-30);
    const avg = moods.length ? moods.reduce((a, m) => a + m.score, 0) / moods.length : null;
    const messages = db.find('messages', (m) => m.userId === req.user.id && m.role === 'user');
    const memories = db.find('memories', (m) => m.userId === req.user.id && !m.deleted).slice(-5);

    db.insert('reports', {
      id: randomUUID(),
      userId: req.user.id,
      appointmentId: appointment.id,
      psychiatristId: psy.id,
      generatedAt: new Date().toISOString(),
      consentAt: consent ? new Date().toISOString() : null,
      content: {
        summary: avg
          ? `Average mood ${avg.toFixed(1)}/5 across ${moods.length} check-ins.`
          : 'No mood check-ins recorded yet.',
        avgMood: avg ? Number(avg.toFixed(1)) : null,
        messages: messages.length,
        sleepMentions: messages.filter((m) => /\b(sleep|tired|late night|awake|insomnia)\b/i.test(m.content)).length,
        socialMentions: messages.filter((m) => /\b(friend|family|mother|father|sister|brother|met)\b/i.test(m.content)).length,
        riskEvents: db.find('riskEvents', (r) => r.userId === req.user.id).length,
        memories: memories.map((m) => m.text),
      },
    });

    db.insert('notifications', {
      id: randomUUID(),
      userId: req.user.id,
      type: 'booking',
      text: `Session confirmed with ${psy.name} on ${new Date(slot.at).toDateString()}.`,
      at: new Date().toISOString(),
      read: false,
    });

    res.status(201).json({ appointment });
  });

  /** POST /api/appointments/:id/consent  { consent } */
  router.post('/appointments/:id/consent', auth, (req, res) => {
    const appt = db.byId('appointments', req.params.id);
    if (!appt || appt.userId !== req.user.id) return res.status(404).json({ error: 'not_found' });
    const consent = Boolean(req.body?.consent);
    db.update('appointments', appt.id, { consent });
    const report = db.findOne('reports', (r) => r.appointmentId === appt.id);
    if (report) db.update('reports', report.id, { consentAt: consent ? new Date().toISOString() : null });
    res.json({ appointment: db.byId('appointments', appt.id), consent });
  });

  /** GET /api/reports/:appointmentId — patient, or psychiatrist with consent */
  router.get('/reports/:appointmentId', auth, (req, res) => {
    const appt = db.byId('appointments', req.params.appointmentId);
    if (!appt) return res.status(404).json({ error: 'not_found' });
    const report = db.findOne('reports', (r) => r.appointmentId === appt.id);
    if (!report) return res.status(404).json({ error: 'no_report' });

    const isPatient = appt.userId === req.user.id;
    const isDoctor = req.user.role === 'psychiatrist' && req.user.psychiatristId === appt.psychiatristId;

    if (!isPatient && !isDoctor) return res.status(403).json({ error: 'forbidden' });
    if (isDoctor && !report.consentAt) {
      return res.status(403).json({
        error: 'no_consent',
        message: 'This patient has not consented to sharing their summary.',
      });
    }
    res.json({ report });
  });

  /* ---------------- mood ---------------- */

  /** POST /api/mood  { score, note? } */
  router.post('/mood', auth, (req, res) => {
    const score = Number(req.body?.score);
    if (!Number.isFinite(score) || score < 1 || score > 5) {
      return res.status(400).json({ error: 'bad_score', message: 'Score must be between 1 and 5.' });
    }
    const mood = db.insert('moods', {
      id: randomUUID(), userId: req.user.id, score: Math.round(score),
      note: String(req.body?.note || '').slice(0, 200),
      source: req.body?.source || 'checkin',
      at: new Date().toISOString(),
    });
    res.status(201).json({ mood });
  });

  /** GET /api/mood?days=14 */
  router.get('/mood', auth, (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 14, 1), 90);
    const tzOffsetMin = Number.isFinite(Number(req.query.tzOffset)) ? Number(req.query.tzOffset) : 0;
    const localDay = (isoOrDate) => {
      const ms = new Date(isoOrDate).getTime() - tzOffsetMin * 60_000;
      return new Date(ms).toISOString().slice(0, 10);
    };
    const mine = db.find('moods', (m) => m.userId === req.user.id);
    const series = [];
    const nowMs = Date.now() - tzOffsetMin * 60_000;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(nowMs - i * 86_400_000);
      const key = d.toISOString().slice(0, 10);
      const todays = mine.filter((m) => localDay(m.at) === key);
      series.push({
        date: key,
        score: todays.length ? Number((todays.reduce((a, m) => a + m.score, 0) / todays.length).toFixed(2)) : null,
        count: todays.length,
      });
    }
    const recent = mine.slice(-14);
    const avg = recent.length ? recent.reduce((a, m) => a + m.score, 0) / recent.length : null;

    let trend = 'steady';
    if (recent.length >= 4) {
      const half = Math.floor(recent.length / 2);
      const first = recent.slice(0, half).reduce((a, m) => a + m.score, 0) / half;
      const last = recent.slice(half).reduce((a, m) => a + m.score, 0) / (recent.length - half);
      if (last - first > 0.6) trend = 'up';
      else if (first - last > 0.6) trend = 'down';
    }

    const todayKey = localDay(new Date());
    const todayEntries = mine.filter((m) => localDay(m.at) === todayKey);
    const latest = mine.length ? mine[mine.length - 1] : null;
    const entries = mine.slice(-30).reverse();

    res.json({
      series,
      entries,
      stats: {
        avg: avg ? Number(avg.toFixed(2)) : null,
        trend,
        count: mine.length,
        todayCount: todayEntries.length,
        latestScore: latest ? latest.score : null,
        latestAt: latest ? latest.at : null,
      },
    });
  });

  /* ---------------- memory ---------------- */

  /** GET /api/memory */
  router.get('/memory', auth, (req, res) => {
    const memories = db.find('memories', (m) => m.userId === req.user.id && !m.deleted);
    res.json({ memories });
  });

  /** DELETE /api/memory/:id */
  router.delete('/memory/:id', auth, (req, res) => {
    const mem = db.byId('memories', req.params.id);
    if (!mem || mem.userId !== req.user.id) return res.status(404).json({ error: 'not_found' });
    db.update('memories', mem.id, { deleted: true });
    res.json({ forgotten: true });
  });

  /** DELETE /api/memory — forget everything */
  router.delete('/memory', auth, (req, res) => {
    const mine = db.find('memories', (m) => m.userId === req.user.id && !m.deleted);
    mine.forEach((m) => db.update('memories', m.id, { deleted: true }));
    res.json({ forgotten: mine.length });
  });

  /* ---------------- misc ---------------- */

  /** GET /api/notifications */
  router.get('/notifications', auth, (req, res) => {
    const list = db.find('notifications', (n) => n.userId === req.user.id).reverse();
    let changed = false;
    list.forEach((n) => {
      if (!n.read) { n.read = true; changed = true; }
    });
    if (changed) db.persist();
    res.json({ notifications: list });
  });

  /** GET /api/timeline */
  router.get('/timeline', auth, (req, res) => {
    const list = db.find('timeline', (t) => t.userId === req.user.id && !t.hidden).reverse();
    res.json({ timeline: list });
  });

  return router;
};
