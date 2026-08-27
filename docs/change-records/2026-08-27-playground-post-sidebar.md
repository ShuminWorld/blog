# 2026-08-27 Playground Post Sidebar

## User Request

Keep the Playground category sidebar visible after selecting and opening a post.

## Outcome

- Extracted the Playground category navigation into a shared `CategorySidebar` component.
- Reused the same sidebar on post detail pages with the current post category/subcategory highlighted.
- Category links on post pages navigate back to `/playground` with the matching filter hash.
- Fixed a broken previous/next post label markup in the post detail page that blocked lint parsing.
- Fixed mojibake in the Playground page description text.
- Removed NAS and Paper Review from the visible Playground sidebar category list.

## Changed Files

| File                                                        | Reason                                                                       |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `src/components/CategorySidebar.astro`                      | Shared desktop sidebar and optional mobile category filter UI                |
| `src/utils/postCategories.ts`                               | Single source for category order, colors, and subcategory-enabled categories |
| `src/pages/playground.astro`                                | Replaced inline sidebar/filter markup with the shared component              |
| `src/pages/posts/[slug].astro`                              | Added the shared sidebar to post detail pages and widened the page layout    |
| `docs/change-records/2026-08-27-playground-post-sidebar.md` | Recorded this user-visible layout change                                     |

## Behavior Notes

- On large screens, post detail pages now keep the left category sidebar visible.
- On post detail pages, sidebar category items are links back to Playground filters instead of in-page filter buttons.
- Playground keeps its existing client-side filtering behavior.
- Mobile Playground still uses the horizontal category filter row; post detail pages now include a sticky collapsible table of contents on mobile.

## Verification

| Command                                                                                                                                           | Result                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `npx prettier --write src/components/CategorySidebar.astro src/utils/postCategories.ts src/pages/playground.astro 'src/pages/posts/[slug].astro'` | Passed                                                                  |
| `npm run lint`                                                                                                                                    | Passed with existing `scripts/issue-to-blog` `no-console` warnings only |
| `npm run build`                                                                                                                                   | Passed. Astro built 160 pages and Pagefind indexed the site             |

## Long-term Docs

- No long-term project docs required updates for this narrow layout behavior change.

