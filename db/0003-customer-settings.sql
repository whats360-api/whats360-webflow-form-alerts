CREATE TABLE IF NOT EXISTS customer_settings (
  installation_id TEXT PRIMARY KEY NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  site_id TEXT NOT NULL,
  enabled_preference INTEGER NOT NULL DEFAULT 0 CHECK (enabled_preference IN (0,1)),
  sealed_preferences TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision>0),
  updated_at INTEGER NOT NULL
);
