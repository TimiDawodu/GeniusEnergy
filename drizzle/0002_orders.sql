CREATE TABLE shop_orders (
  id TEXT PRIMARY KEY NOT NULL,
  created TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  payload TEXT NOT NULL,
  subtotal INTEGER NOT NULL CHECK (subtotal > 0),
  shipping INTEGER CHECK (shipping >= 0),
  status TEXT NOT NULL DEFAULT 'submitted',
  note TEXT NOT NULL DEFAULT '',
  updated TEXT,
  payment_url TEXT,
  payment_session TEXT,
  payment_started TEXT,
  paid_at TEXT
);
--> statement-breakpoint
CREATE INDEX shop_orders_created ON shop_orders(created DESC, id DESC);
