CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(80) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  destination VARCHAR(160) NOT NULL,
  no_of_days SMALLINT NOT NULL CHECK (no_of_days BETWEEN 1 AND 30),
  budget_per_day INTEGER NOT NULL CHECK (budget_per_day BETWEEN 100 AND 1000000),
  budget_tier VARCHAR(24) NOT NULL,
  budget_title VARCHAR(60) NOT NULL,
  traveler_type VARCHAR(24) NOT NULL,
  plan_source VARCHAR(80) NOT NULL,
  generated_plan JSONB NOT NULL,
  legacy_import_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_legacy_trip_import UNIQUE (user_id, legacy_import_id)
);

CREATE INDEX IF NOT EXISTS trips_user_created_idx
  ON trips (user_id, created_at DESC);
