# 2026-08-27 Post Typography and Table Layout

## User Request

Improve post readability by making header levels visually distinct, fixing broken-looking tables in posts such as `[Computer Arch.] x86 Flags (Condition Code) & Registers`, and adjusting mobile table-of-contents behavior so it is not shown as a top folding panel.

## Outcome

- Increased post title weight/scale so H1 is more distinct from body section headings.
- Made H2 larger with a stronger emerald underline and spacing.
- Made H3 smaller than H2 while keeping a visible left accent bar.
- Enabled GFM table parsing for Markdown and MDX posts so pipe tables render as real tables.
- Updated article table styling so wide tables can scroll horizontally and long cell text wraps instead of breaking the layout.
- Removed the mobile top folding table of contents; desktop keeps the right-side fixed TOC.

## Changed Files

| File                                                                 | Reason                                                             |
| -------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `astro.config.mjs`                                                   | Enabled GFM table parsing for Markdown and MDX content             |
| `package.json`                                                       | Declared the existing `remark-gfm` dependency for config usage     |
| `src/pages/posts/[slug].astro`                                       | Adjusted post heading hierarchy and removed mobile top folding TOC |
| `src/styles/global.css`                                              | Improved article table overflow, wrapping, spacing, and borders    |
| `docs/change-records/2026-08-27-post-typography-and-table-layout.md` | Recorded the readability/layout change                             |

## Behavior Notes

- Desktop post pages still show the fixed right-side table of contents on `xl` and wider screens.
- Mobile post pages no longer show the top folding table of contents because a right-side mobile TOC would cover the reading area.
- Table styling applies globally to article prose, so other Markdown and MDX tables receive the same parsing, overflow, and wrapping behavior.
- Astro 6 currently warns that top-level `markdown.remarkPlugins` is deprecated, but this installed `@astrojs/markdown-remark` package does not export `unified`; the build-compatible GFM configuration remains in place.

## Verification

| Command                                                                                                                                                                    | Result                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `npx prettier --write astro.config.mjs package.json src/pages/posts/[slug].astro src/styles/global.css docs/change-records/2026-08-27-post-typography-and-table-layout.md` | Passed                                                                               |
| `node -e JSON.parse(package.json...)`                                                                                                                                      | Passed                                                                               |
| `npm run lint`                                                                                                                                                             | Passed with 27 existing `no-console` warnings in `scripts/issue-to-blog/*`           |
| `npm run build`                                                                                                                                                            | Passed; 160 pages built and Pagefind indexed 160 pages                               |
| Built HTML smoke check for `2022-03-09-computer-arch-x86-flags-condition-code`                                                                                             | Passed: table present, desktop TOC present, mobile top TOC removed, H1 class updated |
