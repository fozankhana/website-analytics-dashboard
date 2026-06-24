CREATE TABLE IF NOT EXISTS events (
  id               BIGSERIAL    PRIMARY KEY,
  site_id          UUID         NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  session_id       TEXT         NOT NULL,
  event_type       TEXT         NOT NULL,
  pathname         TEXT         NOT NULL,
  referrer         TEXT,
  referrer_source  TEXT,
  utm_source       TEXT,
  utm_medium       TEXT,
  utm_campaign     TEXT,
  utm_content      TEXT,
  utm_term         TEXT,
  country          TEXT,
  region           TEXT,
  city             TEXT,
  browser          TEXT,
  browser_version  TEXT,
  os               TEXT,
  device_type      TEXT,
  screen_width     INTEGER,
  duration         INTEGER,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS events_site_time  ON events(site_id, created_at DESC);
CREATE INDEX IF NOT EXISTS events_session    ON events(site_id, session_id);
CREATE INDEX IF NOT EXISTS events_pathname   ON events(site_id, pathname);
CREATE INDEX IF NOT EXISTS events_type_time  ON events(site_id, event_type, created_at);
CREATE INDEX IF NOT EXISTS events_utm        ON events(site_id, utm_source, utm_medium);
