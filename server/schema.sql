CREATE TABLE IF NOT EXISTS characters (
  owner text PRIMARY KEY,
  revision integer NOT NULL DEFAULT 0,
  state jsonb NOT NULL
);
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON characters FROM PUBLIC;
