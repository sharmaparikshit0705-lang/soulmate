/**
 * SoulMate AI — API server
 *
 *   npm install
 *   npm start
 *
 * Serves the JSON API under /api and the static frontend from /web.
 * No database to install: state lives in server/data/db.json.
 */
require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');

const db = require('./db');
const { seed } = require('./seed');
const llm = require('./services/llm');

const authRoutes = require('./routes/auth');
const chatRoutes = require('./routes/chat');
const careRoutes = require('./routes/care');
const adminRoutes = require('./routes/admin');

seed(db);

const app = express();
const PORT = process.env.PORT || 4000;

app.disable('x-powered-by');
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json({ limit: '8mb' }));

// request log — small, no message content, enough to debug
app.use((req, res, next) => {
  const started = Date.now();
  res.on('finish', () => {
    if (req.path.startsWith('/api')) {
      console.log(`${req.method} ${req.path} ${res.statusCode} ${Date.now() - started}ms`);
    }
  });
  next();
});

/* ---------------- API ---------------- */

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    time: new Date().toISOString(),
    llm: llm.enabled() ? 'connected' : 'rule-engine',
    provider: 'google-gemini',
    model: llm.MODEL,
    counts: {
      users: db.all('users').length,
      psychiatrists: db.find('psychiatrists', (p) => p.status === 'verified').length,
      messages: db.all('messages').length,
    },
  });
});

app.use('/api/auth', authRoutes(db));
app.use('/api/chat', chatRoutes(db));
app.use('/api', careRoutes(db));
app.use('/api', adminRoutes(db));

// unknown API route -> JSON 404 rather than the SPA
app.use('/api', (req, res) => res.status(404).json({ error: 'not_found', message: 'No such endpoint.' }));

/* ---------------- static frontend ---------------- */

const webDir = path.join(__dirname, '..', 'web');
app.use(express.static(webDir, { extensions: ['html'] }));
app.get('*', (req, res) => res.sendFile(path.join(webDir, 'index.html')));

/* ---------------- errors ---------------- */

app.use((err, req, res, next) => {
  console.error('[error]', err.message);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: 'server_error', message: 'Something went wrong on our side.' });
});


module.exports = app;
