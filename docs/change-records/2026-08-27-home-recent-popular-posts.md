# 2026-08-27 Home Recent Popular Posts

## User Request

Change the blog main page so it no longer shows every post. Show the 3 newest posts and the 3 most viewed posts instead.

## Outcome

- Limited the home page recent posts section to the latest 3 published posts.
- Added a popular posts section that loads the top 3 viewed posts from the views API.
- Added `/api/views/popular?limit=3` to the Worker using existing `views:/posts/...` KV keys.
- Fixed the shared view counter label mojibake with HTML entities so post pages render `조회` correctly.
- Made the home page sections color-separated with emerald recent posts and amber popular posts styling.

## Changed Files

| File                                                          | Reason                                                                                        |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `src/pages/index.astro`                                       | Split the home page into recent posts and popular posts sections with distinct section colors |
| `src/worker.js`                                               | Added the popular views endpoint                                                              |
| `src/components/ViewCounter.astro`                            | Fixed corrupted Korean view label text                                                        |
| `docs/change-records/2026-08-27-home-recent-popular-posts.md` | Recorded this user-visible home page change                                                   |

## Behavior Notes

- Recent posts are static and always show the newest 3 published posts at build time.
- Popular posts are loaded in the browser from `/api/views/popular?limit=3`.
- If the Cloudflare KV binding is unavailable or no posts have views yet, the popular section shows a short fallback message.

## Verification

| Command                               | Result                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------- |
| `node --check src/worker.js`          | Passed                                                                  |
| Worker mock KV popular endpoint check | Passed. Returned top 3 in count-descending order                        |
| `npm run lint`                        | Passed with existing `scripts/issue-to-blog` `no-console` warnings only |
| `npm run build`                       | Passed. Astro built 160 pages and Pagefind indexed the site             |
