CREATE TABLE requests (
  id TEXT PRIMARY KEY NOT NULL,
  created TEXT NOT NULL,
  payload TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE reports (
  id TEXT PRIMARY KEY NOT NULL,
  token_hash TEXT NOT NULL,
  created TEXT NOT NULL,
  payload TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE sessions (
  id INTEGER PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES reports(id),
  created TEXT NOT NULL,
  payload TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX sessions_report_latest ON sessions (report_id, id DESC);
--> statement-breakpoint
CREATE INDEX requests_created ON requests (created DESC, id DESC);
