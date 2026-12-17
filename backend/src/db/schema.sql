CREATE TABLE IF NOT EXISTS products (
  sku      TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  variant  TEXT NOT NULL,
  category TEXT NOT NULL,
  price    INTEGER NOT NULL CHECK (price > 0),
  stock    INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
);

CREATE TABLE IF NOT EXISTS transactions (
  id             SERIAL PRIMARY KEY,
  total          INTEGER NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'qris')),
  payment_status TEXT NOT NULL DEFAULT 'paid',
  channel        TEXT NOT NULL DEFAULT 'offline',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transaction_items (
  id             SERIAL PRIMARY KEY,
  transaction_id INTEGER NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  sku            TEXT NOT NULL REFERENCES products(sku),
  name           TEXT NOT NULL,
  variant        TEXT NOT NULL,
  qty            INTEGER NOT NULL CHECK (qty > 0),
  price          INTEGER NOT NULL,
  subtotal       INTEGER NOT NULL
);