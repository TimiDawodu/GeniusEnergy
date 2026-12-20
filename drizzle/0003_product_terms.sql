CREATE TABLE product_terms (
  sku TEXT PRIMARY KEY NOT NULL,
  stock TEXT NOT NULL CHECK (stock IN ('confirm','available','backorder','unavailable')),
  warranty TEXT NOT NULL DEFAULT '',
  delivery TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL
);
