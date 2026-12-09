# David Survivor gameplay analytics
Cloudflare Web Analytics measures site visits, not gameplay. The production-only POST /api/play-metrics records a random browser ID, a fresh run ID, country code from Cloudflare, server timestamps and approximate active milliseconds. No IP, ranking name, email, or exact location is stored in gameplay_runs. The title screen provides a gameplay metrics opt-out and honors DNT/GPC. Gameplay counts distinct browser IDs (not verified people); separate devices/browsers and cleared local storage are distinct. Starts are attributed to the JST date of each run; duration excludes title, ranking, paused menu, replay, dead frames and hidden tab; periodic sends are every 30 active seconds with best-effort pause/exit flush. Revive continues the same run. Failed sends, browser termination, disabled storage, opt-out, slow frames and fabricated client events can affect results. No historical backfill. No public analytics read API.
## Cloudflare D1 console
Use the existing david-survivor-ranking database:
```sql
SELECT * FROM gameplay_daily_jst ORDER BY day DESC;
SELECT * FROM gameplay_country_daily_jst ORDER BY day DESC, browsers DESC;
SELECT * FROM gameplay_browser_daily_jst ORDER BY day DESC, total_minutes DESC;
```
Country XX means unknown. Browser IDs are pseudonymous, not real identities. Only administrators should access them. Retention is not automatically enforced yet; review retention before broader use. No ranking table changes.
