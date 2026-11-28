-- SoulMate AI — reference PostgreSQL schema
-- The running app uses a JSON store (server/db.js); this is the target
-- schema for a production migration. Every route already talks to the
-- database through six functions, so swapping the store changes nothing else.

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone         TEXT UNIQUE NOT NULL,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  lang          TEXT NOT NULL DEFAULT 'en',
  gender        TEXT NOT NULL DEFAULT 'skip',
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','psychiatrist','admin')),
  plan          TEXT NOT NULL DEFAULT 'free',
  mode          TEXT NOT NULL DEFAULT 'friend',
  psychiatrist_id UUID,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content TEXT NOT NULL,
  lang TEXT,
  emotion TEXT,
  source TEXT,
  crisis BOOLEAN NOT NULL DEFAULT false,
  safety_tier SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX messages_user_time ON messages (user_id, created_at DESC);

CREATE TABLE memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'fact',
  content TEXT NOT NULL,
  confidence NUMERIC(3,2) NOT NULL DEFAULT 0.75,
  source_message_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX memories_user_live ON memories (user_id) WHERE deleted_at IS NULL;

CREATE TABLE moods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 5),
  note TEXT,
  source TEXT NOT NULL DEFAULT 'checkin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX moods_user_time ON moods (user_id, created_at DESC);

CREATE TABLE psychiatrists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  name TEXT NOT NULL,
  degree TEXT NOT NULL,
  registration_no TEXT NOT NULL,
  experience_years INT NOT NULL DEFAULT 0,
  languages TEXT[] NOT NULL DEFAULT '{}',
  specialisations TEXT[] NOT NULL DEFAULT '{}',
  fee_inr INT NOT NULL,
  mode TEXT,
  clinic TEXT,
  about TEXT,
  rating NUMERIC(2,1) DEFAULT 0,
  reviews INT DEFAULT 0,
  urgent BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES users(id),
  rejection_reason TEXT
);

CREATE TABLE psychiatrist_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  psychiatrist_id UUID NOT NULL REFERENCES psychiatrists(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL,
  file_url TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  psychiatrist_id UUID NOT NULL REFERENCES psychiatrists(id) ON DELETE CASCADE,
  starts_at TIMESTAMPTZ NOT NULL,
  booked BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (psychiatrist_id, starts_at)
);

CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  psychiatrist_id UUID NOT NULL REFERENCES psychiatrists(id),
  slot_id UUID NOT NULL REFERENCES slots(id),
  scheduled_at TIMESTAMPTZ NOT NULL,
  mode TEXT NOT NULL,
  fee_inr INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed',
  consent BOOLEAN NOT NULL DEFAULT false,
  meeting_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  psychiatrist_id UUID NOT NULL REFERENCES psychiatrists(id),
  content JSONB NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  consent_at TIMESTAMPTZ          -- NULL means the clinician cannot read it
);

CREATE TABLE risk_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id UUID,
  tier SMALLINT NOT NULL,
  excerpt TEXT,
  reason TEXT,
  reviewed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  granted BOOLEAN NOT NULL,
  version TEXT NOT NULL,
  ip INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID,
  actor_role TEXT,
  action TEXT NOT NULL,
  target_id UUID,
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The consent gate, enforced by the database rather than by application code:
-- a psychiatrist can only read a report whose consent_at is set.
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY report_patient_read ON reports
  FOR SELECT USING (user_id = current_setting('app.user_id', true)::uuid);

CREATE POLICY report_doctor_read ON reports
  FOR SELECT USING (
    consent_at IS NOT NULL
    AND psychiatrist_id = current_setting('app.psychiatrist_id', true)::uuid
  );
