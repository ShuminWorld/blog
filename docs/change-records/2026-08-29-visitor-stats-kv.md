# Visitor Stats KV Recording

## User Request And Result

- Added site-wide visitor statistics recording while preserving the existing per-post `/api/views` behavior.
- The site now records one visitor per browser session per Asia/Seoul day through `BaseLayout.astro`.
- `/api/visitors` supports `POST` for recording and `GET` for returning `{ day, today, total }`.

## Changed Files

- `src/worker.js`: added `/api/visitors`, KV-backed daily and total counters, and hashed session-token dedupe keys.
- `src/layouts/BaseLayout.astro`: added a failure-tolerant browser script that sends a session token once per day.
- `docs/change-records/2026-08-29-visitor-stats-kv.md`: recorded the operational behavior change.

## Operational Impact

- Requires the existing `BLOG_VIEWS` KV binding. Without it, `/api/visitors` returns `501`.
- No raw IP address is stored. The worker hashes the client-generated session token with the day before writing a dedupe key.
- Dedupe keys expire after eight days; aggregate daily and total counters remain.

## Verification

- `npm run lint`: passed with existing no-console warnings in `scripts/issue-to-blog/`.
- `npm run build`: passed; Astro built 160 pages and Pagefind indexed 160 HTML files.