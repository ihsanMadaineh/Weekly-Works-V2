CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tags (
  name TEXT PRIMARY KEY,
  color TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS weeks (
  id TEXT PRIMARY KEY,
  tab_name TEXT NOT NULL,
  number INTEGER NOT NULL,
  title TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS days (
  id TEXT PRIMARY KEY,
  week_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  date TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '📝',
  goal TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  checklist_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'Not started',
  subgoals_json TEXT NOT NULL DEFAULT '[]',
  rating INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (week_id) REFERENCES weeks(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_days_week_order ON days(week_id, sort_order);