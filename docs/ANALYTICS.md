# Analytics

The browser sends only `page_view` events to `/api/analytics` on `iguess.aidenjang.com`.
The allowed pages are `landing`, `invite`, `game` and `other`. Requests omit credentials
and referrers. No room codes, names, drawings or URLs enter the dataset. Global Privacy
Control and Do Not Track suppress reporting. Local and preview hosts do not report.

The game Worker checks the request origin, caps bodies at 256 bytes and rejects
extra fields. The production limiter allows 60 requests per minute per IP. The IP
is used only for rate limiting. The server records `game_started`, `game_ended` and
`ai_blind` separately. Clients cannot submit these events.

## Cloudflare Analytics Engine

Open `aidenjang_events` in Studio. `index1` and `blob1` identify the app, `blob2` the event
and `blob3` the page or game mode. `blob4` can contain the AI difficulty.
`double1` is the count and `double2` is an event-specific magnitude.
Use sampled totals as estimates. Blockers and offline sessions can affect counts.

```sql
SELECT blob1 AS app, blob2 AS event, blob3 AS category,
       SUM(_sample_interval * double1) AS events
FROM aidenjang_events
WHERE blob1 = 'iguess' AND timestamp >= NOW() - INTERVAL '7' DAY
GROUP BY app, event, category
ORDER BY app, events DESC
```
