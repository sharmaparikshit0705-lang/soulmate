/**
 * Authentication without third-party libraries.
 *
 * - Passwords: scrypt with a per-user random salt (never stored in plain text).
 * - Sessions: a signed token (base64url payload + HMAC-SHA256), so no JWT
 *   dependency and no session table.
 *
 * For production you would still want: HTTPS only, short expiry with refresh
 * tokens, device binding, and rate limiting per IP (see rateLimit below).
 */
const crypto = require('crypto');

const SECRET = process.env.AUTH_SECRET || 'dev-only-secret-change-me';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

/* ---------------- passwords ---------------- */

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
  // constant-time compare so timing cannot leak the hash
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* ---------------- tokens ---------------- */

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(str) {
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

function sign(payload) {
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(crypto.createHmac('sha256', SECRET).update(body).digest());
  return `${body}.${sig}`;
}

function verify(token) {
  if (!token || typeof token !== 'string') return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = b64url(crypto.createHmac('sha256', SECRET).update(body).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(fromB64url(body));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function issueToken(user) {
  return sign({ sub: user.id, role: user.role, exp: Date.now() + TOKEN_TTL_MS });
}

/* ---------------- middleware ---------------- */

function requireAuth(db) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    const payload = verify(token);
    if (!payload) return res.status(401).json({ error: 'unauthorized', message: 'Please sign in again.' });
    const user = db.byId('users', payload.sub);
    if (!user) return res.status(401).json({ error: 'unauthorized', message: 'Account not found.' });
    req.user = user;
    next();
  };
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'forbidden', message: 'You do not have access to this.' });
    }
    next();
  };
}

/* ---------------- naive rate limiting ---------------- */

const buckets = new Map();

function rateLimit({ windowMs = 60_000, max = 60, key = (req) => req.ip } = {}) {
  return (req, res, next) => {
    const k = key(req) + ':' + req.path;
    const now = Date.now();
    const entry = buckets.get(k) || { count: 0, reset: now + windowMs };
    if (now > entry.reset) {
      entry.count = 0;
      entry.reset = now + windowMs;
    }
    entry.count += 1;
    buckets.set(k, entry);
    if (entry.count > max) {
      return res.status(429).json({ error: 'rate_limited', message: 'Too many requests. Try again shortly.' });
    }
    next();
  };
}

module.exports = { hashPassword, verifyPassword, issueToken, verify, requireAuth, requireRole, rateLimit };
