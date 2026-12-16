CREATE TABLE IF NOT EXISTS form_delivery_settings (
  installation_id TEXT PRIMARY KEY NOT NULL,
  site_id TEXT NOT NULL,
  allowed_form_id TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0,1)),
  sealed_settings TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS form_delivery_settings_site ON form_delivery_settings(site_id,allowed_form_id);
CREATE TABLE IF NOT EXISTS form_delivery_attempts (
  site_id TEXT NOT NULL,
  event_digest TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sending','sent','skipped','retry','failed','uncertain')),
  reason TEXT NOT NULL,
  tries INTEGER NOT NULL CHECK(tries >= 0 AND tries <= 3),
  next_attempt INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(site_id,event_digest)
);
-- Use a row with one authorized attempt for the limited real review test.
CREATE TABLE IF NOT EXISTS form_delivery_test_budget (
  installation_id TEXT PRIMARY KEY NOT NULL,
  attempts_left INTEGER NOT NULL DEFAULT 0 CHECK (attempts_left BETWEEN 0 AND 1)
);
CREATE TABLE IF NOT EXISTS form_delivery_webhooks (
  site_id TEXT PRIMARY KEY NOT NULL,
  installation_id TEXT NOT NULL,
  form_id TEXT NOT NULL,
  webhook_id TEXT NOT NULL UNIQUE,
  callback_url TEXT NOT NULL
);
