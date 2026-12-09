-- Additive, repeatable. Keep existing scores and ranking database.
CREATE TABLE IF NOT EXISTS spin_scores (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 24),
 degrees INTEGER NOT NULL CHECK(typeof(degrees) = 'integer' AND degrees > 0 AND degrees <= 1000000000 AND degrees % 360 = 0),
 created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS spin_scores_rank ON spin_scores(degrees DESC, created_at ASC, id ASC);
