CREATE TABLE IF NOT EXISTS oauth_states(digest TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS oauth_states_expiry ON oauth_states(expires_at);
CREATE TABLE IF NOT EXISTS installations(id TEXT PRIMARY KEY, sealed_token TEXT NOT NULL, site_ids TEXT NOT NULL, workspace_ids TEXT NOT NULL, scopes TEXT NOT NULL, modified_at INTEGER NOT NULL);
