CREATE TABLE IF NOT EXISTS tribo_multiplayer (
  singleton integer PRIMARY KEY CHECK (singleton = 1),
  revision integer NOT NULL DEFAULT 0,
  state text NOT NULL
);
INSERT INTO tribo_multiplayer(singleton, state) VALUES(1, '{}') ON CONFLICT(singleton) DO NOTHING;
