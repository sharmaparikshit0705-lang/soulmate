const express = require('express');
const { randomUUID } = require('crypto');
const { hashPassword, verifyPassword, issueToken, requireAuth } = require('../auth');

module.exports = function authRoutes(db) {
  const router = express.Router();
  const auth = requireAuth(db);

  const publicUser = (u) => ({
    id: u.id, name: u.name, phone: u.phone, lang: u.lang, gender: u.gender,
    role: u.role, psychiatristId: u.psychiatristId || null, plan: u.plan, mode: u.mode,
    voice: u.voice, voiceGender: u.voiceGender === 'male' ? 'male' : 'female', createdAt: u.createdAt,
  });

  /** POST /api/auth/register */
  router.post('/register', (req, res) => {
    const { name, phone, password, lang = 'en', gender = 'skip' } = req.body || {};

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'invalid_name', message: 'Please tell me your name.' });
    }
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length < 10) {
      return res.status(400).json({ error: 'invalid_phone', message: 'Enter a 10-digit mobile number.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'weak_password', message: 'Password must be at least 6 characters.' });
    }
    if (db.findOne('users', (u) => u.phone === digits)) {
      return res.status(409).json({ error: 'phone_taken', message: 'That number already has an account.' });
    }

    const user = db.insert('users', {
      id: randomUUID(),
      name: String(name).trim(),
      phone: digits,
      passwordHash: hashPassword(password),
      lang,
      gender,
      role: 'user',
      plan: 'free',
      mode: 'friend',
      voice: true,
      voiceGender: 'female',
      createdAt: new Date().toISOString(),
    });

    db.insert('timeline', {
      id: randomUUID(), userId: user.id, title: 'Joined SoulMate',
      description: 'The day we started talking.', at: new Date().toISOString(), hidden: false,
    });

    res.status(201).json({ token: issueToken(user), user: publicUser(user) });
  });

  /** POST /api/auth/register-psychiatrist — psychiatrist signup with certificate & ID verification */
  router.post('/register-psychiatrist', (req, res) => {
    const {
      name, phone, password, degree, reg, exp, fee, langs, specs,
      mode = 'Video / In-person', clinic = 'Online consultations only', about = '',
      documents = [],
    } = req.body || {};

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'invalid_name', message: 'Enter your full name (e.g. Dr. Name).' });
    }
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length < 10) {
      return res.status(400).json({ error: 'invalid_phone', message: 'Enter a valid 10-digit mobile number.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'weak_password', message: 'Password must be at least 6 characters.' });
    }
    if (!degree || String(degree).trim().length < 2) {
      return res.status(400).json({ error: 'invalid_degree', message: 'Enter your qualification / degree (e.g. MBBS, MD).' });
    }
    if (!reg || String(reg).trim().length < 3) {
      return res.status(400).json({ error: 'invalid_reg', message: 'Enter your Medical Council / RCI registration number.' });
    }
    const feeNum = Number(fee);
    if (!Number.isFinite(feeNum) || feeNum < 100 || feeNum > 10000) {
      return res.status(400).json({ error: 'invalid_fee', message: 'Enter a valid consultation fee (₹100 – ₹10,000).' });
    }
    const expNum = Math.max(0, Math.min(60, Math.round(Number(exp) || 0)));

    const cleanDocs = (Array.isArray(documents) ? documents : [])
      .filter((d) => d && d.type && (d.dataUrl || d.file))
      .map((d) => ({
        type: String(d.type).slice(0, 60),
        file: String(d.file || 'document.jpg').slice(0, 120),
        dataUrl: typeof d.dataUrl === 'string' && d.dataUrl.length < 3_000_000 ? d.dataUrl : null,
      }));

    if (!cleanDocs.some((d) => /certificate|licence|license|degree/i.test(d.type))) {
      return res.status(400).json({
        error: 'missing_certificate',
        message: 'Please upload your Medical Degree / Registration Certificate photo for verification.',
      });
    }
    if (!cleanDocs.some((d) => /id|identity|aadhaar|pan/i.test(d.type))) {
      return res.status(400).json({
        error: 'missing_id',
        message: 'Please upload a Government ID photo for verification.',
      });
    }
    if (db.findOne('users', (u) => u.phone === digits)) {
      return res.status(409).json({ error: 'phone_taken', message: 'That mobile number already has an account.' });
    }

    const langArr = Array.isArray(langs)
      ? langs.map((s) => String(s).trim()).filter(Boolean)
      : String(langs || 'English').split(',').map((s) => s.trim()).filter(Boolean);
    const specArr = Array.isArray(specs)
      ? specs.map((s) => String(s).trim()).filter(Boolean)
      : String(specs || 'Anxiety, Stress').split(',').map((s) => s.trim()).filter(Boolean);

    const psyId = randomUUID();
    const displayName = /^dr\.?\s/i.test(String(name).trim()) ? String(name).trim() : `Dr. ${String(name).trim()}`;
    const now = new Date().toISOString();

    const psychiatrist = db.insert('psychiatrists', {
      id: psyId,
      name: displayName,
      phone: digits,
      degree: String(degree).trim(),
      reg: String(reg).trim(),
      exp: expNum,
      langs: langArr.length ? langArr : ['English'],
      specs: specArr.length ? specArr : ['Anxiety', 'Stress'],
      fee: Math.round(feeNum),
      mode: String(mode || 'Video / In-person').trim(),
      clinic: String(clinic || 'Online consultations only').trim(),
      about: String(about || 'Verified mental health specialist.').trim().slice(0, 400),
      rating: 0,
      reviews: 0,
      urgent: false,
      status: 'pending',
      verifiedAt: null,
      rejectionReason: null,
      documents: cleanDocs,
      createdAt: now,
    });

    const user = db.insert('users', {
      id: randomUUID(),
      name: displayName,
      phone: digits,
      passwordHash: hashPassword(password),
      lang: 'en',
      gender: 'skip',
      role: 'psychiatrist',
      psychiatristId: psyId,
      plan: 'pro',
      mode: 'friend',
      voice: false,
      createdAt: now,
    });

    res.status(201).json({ token: issueToken(user), user: publicUser(user), psychiatrist });
  });

  /** POST /api/auth/login */
  router.post('/login', (req, res) => {
    const digits = String(req.body?.phone || '').replace(/\D/g, '');
    const password = String(req.body?.password || '');
    const user = db.findOne('users', (u) => u.phone === digits);

    // same message for "no such user" and "wrong password" — no account probing
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'bad_credentials', message: 'That number and password do not match.' });
    }
    res.json({ token: issueToken(user), user: publicUser(user) });
  });

  /** GET /api/auth/me */
  router.get('/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

  /** PATCH /api/auth/me */
  router.patch('/me', auth, (req, res) => {
    const allowed = ['name', 'lang', 'gender', 'mode', 'voice', 'voiceGender', 'checkinTime'];
    const patch = {};
    for (const key of allowed) {
      if (req.body?.[key] !== undefined) patch[key] = req.body[key];
    }
    if (patch.voiceGender !== undefined) {
      patch.voiceGender = String(patch.voiceGender).toLowerCase() === 'male' ? 'male' : 'female';
    }
    if (patch.name !== undefined) {
      const clean = String(patch.name).trim();
      if (clean.length < 2) {
        return res.status(400).json({ error: 'invalid_name', message: 'Name must be at least 2 characters.' });
      }
      patch.name = clean;
    }
    const updated = db.update('users', req.user.id, patch);
    res.json({ user: publicUser(updated) });
  });

  /** DELETE /api/auth/me — full account deletion */
  router.delete('/me', auth, (req, res) => {
    const id = req.user.id;
    const appts = db.find('appointments', (a) => a.userId === id);
    appts.forEach((a) => {
      if (a.slotId) db.update('slots', a.slotId, { booked: false });
    });
    ['messages', 'memories', 'moods', 'meditations', 'timeline', 'notifications', 'appointments', 'reports', 'riskEvents']
      .forEach((collection) => db.remove(collection, (row) => row.userId === id));
    db.remove('users', (u) => u.id === id);
    res.json({ deleted: true });
  });

  return router;
};
