# SoulMate AI

An AI companion with long-term memory and a verified psychiatrist marketplace.
Full stack: Node/Express API + a dependency-free frontend.

---

## Quick start

```bash
npm install
npm start
```

Then open **http://localhost:4000**.

No database to install and no API key needed — state is written to
`data/db.json` and the chat runs on a built-in rule engine.

### Demo logins

| Role | Phone | Password |
|---|---|---|
| User | `9000000002` | `demo123` |
| Psychiatrist | `9000000001` | `demo123` |
| Admin | `9000000000` | `demo123` |

Registering a new account also works and gives you a fresh, empty history.

### Run the tests

```bash
npm test
```

40 end-to-end checks against a real HTTP server on a random port: auth,
validation, chat, memory, crisis routing, mood, booking, double-booking,
the consent gate, admin permissions and account deletion.

---

## What is actually implemented

**Auth** — register and login, passwords hashed with scrypt and a per-user
salt, signed HMAC tokens (no JWT dependency), protected routes, role checks
for psychiatrist and admin.

**Chat** — every message runs through a fixed pipeline:

1. **Safety** — deterministic crisis detection in English and Hindi. Runs
   *before* anything else and its verdict is final. A model can be argued
   with; a regex cannot.
2. **Emotion** — 20+ categories with negation handling ("not sad" is not
   sadness), intensity, and mixed-emotion blending.
3. **Memory** — sentences worth keeping are stored verbatim, so recall works
   in any language without a translation step.
4. **Reply** — the language model if one is configured, otherwise the rule
   engine. If the model errors or times out, the rule engine answers instead
   and the user sees a normal reply, not an error.

**Mood** — check-ins (1–5), a daily series, and a trend calculation over the
last 14 entries.

**Marketplace** — verified psychiatrists only, filtered by language, fee and
specialisation, with a matching endpoint that explains *why* a doctor was
suggested.

**Booking** — slot reservation with double-booking prevented at the database
level, a generated pre-session report, and a consent gate enforced in the API:
a psychiatrist requesting a report without consent gets a `403`, even if they
know the appointment id.

**Privacy** — every memory is individually deletable, "forget everything" is
one call, and account deletion removes messages, memories, moods, appointments
and reports.

---

## API reference

All routes are under `/api`. Everything except `/health`, `/auth/register` and
`/auth/login` needs `Authorization: Bearer <token>`.

### Auth
```
POST   /api/auth/register    { name, phone, password, lang, gender }
POST   /api/auth/login       { phone, password }
GET    /api/auth/me
PATCH  /api/auth/me          { name?, lang?, gender?, mode?, voice? }
DELETE /api/auth/me          full account deletion
```

### Chat
```
POST   /api/chat             { text }  -> { reply, emotion, crisis, psychiatrist?, helplines? }
GET    /api/chat/history?limit=60
DELETE /api/chat/history
```

### Mood & memory
```
POST   /api/mood             { score: 1-5, note? }
GET    /api/mood?days=14     -> { series[], stats{ avg, trend, count } }
GET    /api/memory
DELETE /api/memory/:id       forget one
DELETE /api/memory           forget everything
```

### Care
```
GET    /api/psychiatrists?lang=&maxFee=&spec=
GET    /api/psychiatrists/:id
POST   /api/psychiatrists/match   { concern?, budget? }
GET    /api/appointments
POST   /api/appointments          { psychiatristId, slotId, mode, consent }
POST   /api/appointments/:id/consent  { consent }
GET    /api/reports/:appointmentId    patient, or doctor with consent
```

### Portals
```
GET    /api/portal/summary              psychiatrist, admin
POST   /api/portal/availability         psychiatrist
GET    /api/admin/verifications         admin
POST   /api/admin/verifications/:id/decide  { approve, reason? }
GET    /api/admin/risk-events
GET    /api/admin/users
GET    /api/admin/stats
```

---

## Project structure

```
server/
  index.js            entry point (listens)
  app.js              express app (importable without binding a port)
  db.js               JSON document store with atomic writes
  auth.js             scrypt passwords, HMAC tokens, RBAC, rate limiting
  seed.js             psychiatrists, slots and demo logins
  services/
    emotion.js        emotion classifier
    safety.js         crisis detection + helplines
    memory.js         fact extraction and recall
    reply.js          rule engine (the no-LLM fallback)
    llm.js            Google Gemini API provider
  routes/
    auth.js  chat.js  care.js  admin.js
web/
  index.html  styles.css  app.js
test/
  api.test.js         40 end-to-end checks
```

---

## Adding Google Gemini (optional)

Copy `.env.example` to `.env` and set your Google AI Studio key:

```bash
GEMINI_API_KEY=your-google-ai-studio-key
GEMINI_MODEL=gemini-2.5-flash
```

Restart. `/api/health` will report `"llm": "connected"`.

The system prompt lives in `server/services/llm.js` and includes the user's
name, gender, chosen language, companion mode and recent memories. Safety
still runs before the model — connecting a model does not bypass it.

---

## Moving from the JSON store to Postgres

Every route talks to the database through six functions in `server/db.js`:
`all`, `find`, `findOne`, `byId`, `insert`, `update`, `remove`.
Reimplement those against `pg` and nothing else in the codebase changes.

A reference schema is included in `schema.sql` (tables, indexes and the
row-level policy that enforces the consent gate at the database level).

---

## Security notes — read before deploying

- **Change `AUTH_SECRET`.** The default is a development placeholder.
- **Serve over HTTPS.** Tokens are bearer tokens; plain HTTP leaks them.
- Passwords are hashed with scrypt; they are never logged or returned.
- The rate limiter is in-memory, so it resets on restart and does not work
  across multiple instances. Use Redis for a real deployment.
- Message content is never written to the request log.
- This is a reference implementation, not a hardened production service.
  Have it reviewed before it handles real clinical data.

---

## Known limitations

- **No real payments.** Booking is recorded; no money moves. Add Razorpay or
  Stripe at `POST /api/appointments`.
- **No real video.** `meetingUrl` is a placeholder.
- **No push notifications.** The notifications table is populated but nothing
  delivers them yet.
- **The psychiatrist profiles are demo data.** Replace them with verified
  practitioners, and keep the admin approval step — it is what makes the
  "verified" badge mean anything.
- **The rule engine is not a language model.** Without an API key it answers
  from a fixed question bank, so it cannot handle arbitrary questions. It is
  there so the product works offline and so there is always a safe fallback.
- **DPDP Act 2023 compliance is not complete.** Consent records, deletion and
  data residency are implemented; the formal notice, consent manager and
  breach-notification process are not.
