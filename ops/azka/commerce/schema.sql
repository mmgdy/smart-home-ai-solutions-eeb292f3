CREATE TABLE IF NOT EXISTS commerce_stock (
  slug TEXT PRIMARY KEY, product TEXT UNIQUE NOT NULL, label TEXT NOT NULL,
  minor INTEGER NOT NULL CHECK(minor>0), quantity INTEGER NOT NULL CHECK(quantity>=0)
);
CREATE TABLE IF NOT EXISTS commerce_orders (
  id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, proof TEXT NOT NULL,
  placed INTEGER NOT NULL, client TEXT NOT NULL, total INTEGER NOT NULL CHECK(total>0),
  method TEXT NOT NULL CHECK(method IN ('instapay','xpay')),
  state TEXT NOT NULL CHECK(state IN ('pending','pending_payment','paid')),
  details TEXT NOT NULL, lines TEXT NOT NULL, session TEXT UNIQUE, event TEXT UNIQUE, receipt TEXT
);
CREATE INDEX IF NOT EXISTS commerce_rate ON commerce_orders(client,placed);
CREATE INDEX IF NOT EXISTS commerce_date ON commerce_orders(placed);
CREATE TRIGGER IF NOT EXISTS commerce_reserve AFTER INSERT ON commerce_orders BEGIN
  SELECT CASE WHEN (SELECT count(*) FROM commerce_orders WHERE client=new.client AND placed>new.placed-900)>4 THEN RAISE(ABORT,'limit') END;
  UPDATE commerce_stock SET quantity=quantity-(
    SELECT json_extract(value,'$.quantity') FROM json_each(new.lines) WHERE json_extract(value,'$.slug')=commerce_stock.slug
  ) WHERE slug IN (SELECT json_extract(value,'$.slug') FROM json_each(new.lines));
  SELECT CASE WHEN changes()<>json_array_length(new.lines) THEN RAISE(ABORT,'inventory') END;
END;
CREATE TABLE IF NOT EXISTS admin_versions (
  kind TEXT NOT NULL, ref TEXT NOT NULL, rev INTEGER NOT NULL, body TEXT NOT NULL,
  changed INTEGER NOT NULL DEFAULT (unixepoch()), PRIMARY KEY(kind,ref,rev)
);
