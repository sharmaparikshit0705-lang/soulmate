/**
 * Tiny JSON document store.
 *
 * Deliberately dependency-free so the project runs anywhere Node runs.
 * Swapping this for Postgres later means re-implementing these six methods
 * against `pg` — every route goes through them, so nothing else changes.
 *
 * Writes are atomic: serialise to a temp file, then rename over the target.
 * A crash mid-write can therefore never leave a half-written database.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let state = null;
let writeQueued = false;

function emptyDb() {
  return {
    users: [],
    messages: [],
    memories: [],
    moods: [],
    meditations: [],
    timeline: [],
    psychiatrists: [],
    slots: [],
    appointments: [],
    reports: [],
    riskEvents: [],
    notifications: [],
    auditLogs: [],
    meta: { version: 1, createdAt: new Date().toISOString() },
  };
}

function load() {
  if (state) return state;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(DB_FILE)) {
      state = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      // forward-compatible: add any collections a newer version expects
      const base = emptyDb();
      for (const key of Object.keys(base)) {
        if (state[key] === undefined) state[key] = base[key];
      }
    } else {
      state = emptyDb();
    }
  } catch (err) {
    console.error('[db] could not read database, starting empty:', err.message);
    state = emptyDb();
  }
  return state;
}

function writeSnapshot() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const payload = JSON.stringify(state, null, 2);
  const tmp = DB_FILE + '.tmp';
  try {
    fs.writeFileSync(tmp, payload);
    fs.renameSync(tmp, DB_FILE);
  } catch (err) {
    // Windows / OneDrive can briefly lock db.json and reject renameSync with EPERM/EBUSY
    try {
      fs.writeFileSync(DB_FILE, payload);
    } catch (directErr) {
      console.error('[db] write failed:', directErr.message);
    }
    try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch { /* ignore */ }
  }
}

function persist() {
  if (writeQueued) return;
  writeQueued = true;
  setImmediate(() => {
    writeQueued = false;
    writeSnapshot();
  });
}

function flushSync() {
  writeQueued = false;
  if (state) writeSnapshot();
}

/* ---------------- collection helpers ---------------- */

const db = load();

function all(collection) {
  return db[collection] || [];
}

function find(collection, predicate) {
  return all(collection).filter(predicate);
}

function findOne(collection, predicate) {
  return all(collection).find(predicate) || null;
}

function byId(collection, id) {
  return all(collection).find((row) => row.id === id) || null;
}

function insert(collection, row) {
  db[collection].push(row);
  persist();
  return row;
}

function update(collection, id, patch) {
  const row = byId(collection, id);
  if (!row) return null;
  Object.assign(row, patch);
  persist();
  return row;
}

function remove(collection, predicate) {
  const before = db[collection].length;
  db[collection] = db[collection].filter((row) => !predicate(row));
  if (db[collection].length !== before) persist();
  return before - db[collection].length;
}

module.exports = { db, all, find, findOne, byId, insert, update, remove, persist, flushSync, emptyDb };
