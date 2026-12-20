ALTER TABLE requests ADD COLUMN token_hash TEXT;
--> statement-breakpoint
ALTER TABLE requests ADD COLUMN status TEXT NOT NULL DEFAULT 'received';
--> statement-breakpoint
ALTER TABLE requests ADD COLUMN update_note TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE requests ADD COLUMN updated TEXT;
--> statement-breakpoint
CREATE TABLE evidence (
  id TEXT PRIMARY KEY NOT NULL,
  report_id TEXT NOT NULL REFERENCES reports(id),
  kind TEXT NOT NULL,
  created TEXT NOT NULL,
  content_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);
--> statement-breakpoint
CREATE INDEX evidence_report ON evidence(report_id, created DESC);
