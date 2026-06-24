CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT        NOT NULL,
  site_id     UUID        NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  first_seen  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  entry_page  TEXT        NOT NULL,
  exit_page   TEXT,
  page_count  INTEGER     NOT NULL DEFAULT 1,
  is_bounce   BOOLEAN     NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id, site_id)
);

CREATE INDEX IF NOT EXISTS sessions_site_last ON sessions(site_id, last_seen DESC);
