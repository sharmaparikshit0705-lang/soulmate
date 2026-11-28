const express = require('express');
const { randomUUID } = require('crypto');
const { requireAuth, requireRole } = require('../auth');
const { makeSlots } = require('../seed');

module.exports = function adminRoutes(db) {
  const router = express.Router();
  const auth = requireAuth(db);

  /* ---------------- psychiatrist portal ---------------- */

  /** GET /api/portal/summary */
  router.get('/portal/summary', auth, requireRole('psychiatrist', 'admin'), (req, res) => {
    const psyId = req.user.psychiatristId;
    const psychiatrist = psyId ? db.byId('psychiatrists', psyId) : null;
    const appointments = psyId
      ? db.find('appointments', (a) => a.psychiatristId === psyId).map((a) => ({
          ...a,
          patientName: db.byId('users', a.userId)?.name || 'Patient',
        }))
      : [];
    const gross = appointments.reduce((sum, a) => sum + a.fee, 0);
    res.json({
      psychiatristId: psyId,
      psychiatrist,
      appointments,
      stats: {
        total: appointments.length,
        today: appointments.filter((a) => a.at.slice(0, 10) === new Date().toISOString().slice(0, 10)).length,
        gross,
        commission: Math.round(gross * 0.22),
        net: Math.round(gross * 0.78),
        openSlots: psyId ? db.find('slots', (s) => s.psyId === psyId && !s.booked).length : 0,
      },
    });
  });

  /** GET /api/portal/shared — only patients who explicitly consented to share details & chat highlights */
  router.get('/portal/shared', auth, requireRole('psychiatrist'), (req, res) => {
    const psyId = req.user.psychiatristId;
    if (!psyId) return res.json({ shared: [], lockedCount: 0 });
    const allAppts = db.find('appointments', (a) => a.psychiatristId === psyId);
    let lockedCount = 0;
    const shared = [];

    for (const appt of allAppts) {
      const report = db.findOne('reports', (r) => r.appointmentId === appt.id);
      if (!appt.consent || !report || !report.consentAt) {
        lockedCount += 1;
        continue;
      }
      const patient = db.byId('users', appt.userId);
      const recentChat = db
        .find('messages', (m) => m.userId === appt.userId && m.role === 'user' && m.kind !== 'call')
        .slice(-5)
        .map((m) => ({ content: m.content, emotion: m.emotion || 'none', at: m.createdAt }));
      shared.push({
        appointmentId: appt.id,
        patientName: patient?.name || 'Patient',
        patientLang: patient?.lang || 'en',
        scheduledAt: appt.at,
        mode: appt.mode,
        consentAt: report.consentAt,
        summary: report.content,
        recentChat,
      });
    }

    res.json({ shared: shared.reverse(), lockedCount });
  });

  /** POST /api/portal/resubmit — allow rejected psychiatrist to upload updated certificate */
  router.post('/portal/resubmit', auth, requireRole('psychiatrist'), (req, res) => {
    const psyId = req.user.psychiatristId;
    const psy = psyId ? db.byId('psychiatrists', psyId) : null;
    if (!psy) return res.status(404).json({ error: 'no_profile' });
    const docs = (Array.isArray(req.body?.documents) ? req.body.documents : [])
      .filter((d) => d && d.type && (d.dataUrl || d.file))
      .map((d) => ({
        type: String(d.type).slice(0, 60),
        file: String(d.file || 'document.jpg').slice(0, 120),
        dataUrl: typeof d.dataUrl === 'string' && d.dataUrl.length < 3_000_000 ? d.dataUrl : null,
      }));
    const updated = db.update('psychiatrists', psy.id, {
      reg: req.body?.reg ? String(req.body.reg).trim() : psy.reg,
      degree: req.body?.degree ? String(req.body.degree).trim() : psy.degree,
      documents: docs.length ? docs : psy.documents,
      status: 'pending',
      rejectionReason: null,
    });
    res.json({ psychiatrist: updated });
  });

  /** POST /api/portal/availability — add a week of slots */
  router.post('/portal/availability', auth, requireRole('psychiatrist'), (req, res) => {
    const psyId = req.user.psychiatristId;
    if (!psyId) return res.status(400).json({ error: 'no_profile' });
    const psy = db.byId('psychiatrists', psyId);
    if (!psy || psy.status !== 'verified') {
      return res.status(403).json({
        error: 'not_verified',
        message: 'Your profile must be verified by Admin before adding slots.',
      });
    }
    const existing = new Set(db.find('slots', (s) => s.psyId === psyId).map((s) => s.at.slice(0, 13)));
    const fresh = makeSlots(psyId, 14).filter((s) => !existing.has(s.at.slice(0, 13)));
    const created = fresh.slice(0, 20).map((s) => db.insert('slots', s));
    res.status(201).json({ created: created.length });
  });

  /* ---------------- admin ---------------- */

  /** GET /api/admin/verifications */
  router.get('/admin/verifications', auth, requireRole('admin'), (req, res) => {
    res.json({ pending: db.find('psychiatrists', (p) => p.status === 'pending') });
  });

  /** POST /api/admin/verifications/:id/decide  { approve, reason } */
  router.post('/admin/verifications/:id/decide', auth, requireRole('admin'), (req, res) => {
    const psy = db.byId('psychiatrists', req.params.id);
    if (!psy) return res.status(404).json({ error: 'not_found' });

    const approve = Boolean(req.body?.approve);
    db.update('psychiatrists', psy.id, {
      status: approve ? 'verified' : 'rejected',
      verifiedAt: approve ? new Date().toISOString() : null,
      rejectionReason: approve ? null : String(req.body?.reason || 'Documents could not be verified.'),
    });

    if (approve && !db.find('slots', (s) => s.psyId === psy.id).length) {
      makeSlots(psy.id).forEach((s) => db.insert('slots', s));
    }

    db.insert('auditLogs', {
      id: randomUUID(),
      actorId: req.user.id,
      actorRole: req.user.role,
      action: approve ? 'psychiatrist.approved' : 'psychiatrist.rejected',
      targetId: psy.id,
      meta: { reason: req.body?.reason || null },
      at: new Date().toISOString(),
    });

    res.json({ psychiatrist: db.byId('psychiatrists', psy.id) });
  });

  /** GET /api/admin/risk-events */
  router.get('/admin/risk-events', auth, requireRole('admin'), (req, res) => {
    const events = db.find('riskEvents', () => true).reverse().slice(0, 100);
    res.json({
      events: events.map((e) => ({
        ...e,
        userName: db.byId('users', e.userId)?.name || 'unknown',
      })),
    });
  });

  /** POST /api/admin/risk-events/:id/review */
  router.post('/admin/risk-events/:id/review', auth, requireRole('admin'), (req, res) => {
    const ev = db.byId('riskEvents', req.params.id);
    if (!ev) return res.status(404).json({ error: 'not_found' });
    const updated = db.update('riskEvents', ev.id, { reviewed: true, reviewedAt: new Date().toISOString() });
    res.json({ event: updated });
  });

  /** GET /api/admin/users */
  router.get('/admin/users', auth, requireRole('admin'), (req, res) => {
    const users = db.find('users', () => true).map((u) => ({
      id: u.id, name: u.name, phone: u.phone, role: u.role,
      plan: u.plan, lang: u.lang, createdAt: u.createdAt,
    }));
    res.json({ users });
  });

  /** GET /api/admin/stats */
  router.get('/admin/stats', auth, requireRole('admin'), (req, res) => {
    res.json({
      users: db.all('users').length,
      verified: db.find('psychiatrists', (p) => p.status === 'verified').length,
      pending: db.find('psychiatrists', (p) => p.status === 'pending').length,
      appointments: db.all('appointments').length,
      messages: db.all('messages').length,
      riskEvents: db.all('riskEvents').length,
      crisisEvents: db.find('riskEvents', (r) => r.tier === 3).length,
    });
  });

  return router;
};
