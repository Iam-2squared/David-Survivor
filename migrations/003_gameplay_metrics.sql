-- Additive only: rankings remain untouched. Dates in these views are JST, attributed to run start.
CREATE TABLE IF NOT EXISTS gameplay_runs (
 run_id TEXT PRIMARY KEY,
 browser_id TEXT NOT NULL,
 country TEXT NOT NULL CHECK(length(country)=2),
 started_at INTEGER NOT NULL,
 last_seen_at INTEGER NOT NULL,
 active_ms INTEGER NOT NULL DEFAULT 0 CHECK(active_ms BETWEEN 0 AND 86400000)
);
CREATE INDEX IF NOT EXISTS gameplay_runs_started ON gameplay_runs(started_at);
CREATE INDEX IF NOT EXISTS gameplay_runs_browser ON gameplay_runs(browser_id,started_at);
CREATE VIEW IF NOT EXISTS gameplay_daily_jst AS
 SELECT date(started_at,'unixepoch','+9 hours') AS day, count(DISTINCT browser_id) AS browsers,
 count(*) AS plays, round(sum(active_ms)/60000.0,2) AS total_minutes,
 round(avg(active_ms)/60000.0,2) AS avg_minutes
 FROM gameplay_runs GROUP BY day;
CREATE VIEW IF NOT EXISTS gameplay_country_daily_jst AS
 SELECT date(started_at,'unixepoch','+9 hours') AS day,country,count(DISTINCT browser_id) AS browsers,
 count(*) AS plays,round(sum(active_ms)/60000.0,2) AS total_minutes
 FROM gameplay_runs GROUP BY day,country;
CREATE VIEW IF NOT EXISTS gameplay_browser_daily_jst AS
 SELECT date(started_at,'unixepoch','+9 hours') AS day,browser_id,country,count(*) AS plays,
 round(sum(active_ms)/60000.0,2) AS total_minutes,
 datetime(min(started_at),'unixepoch','+9 hours') AS first_start_jst,
 datetime(max(last_seen_at),'unixepoch','+9 hours') AS last_report_jst
 FROM gameplay_runs GROUP BY day,browser_id,country;
