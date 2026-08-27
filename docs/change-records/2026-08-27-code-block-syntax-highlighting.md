# 2026-08-27 Code Block Syntax Highlighting

## User Request

Make code blocks inside blog posts syntax-highlighted, ensure agents add syntax languages when writing new posts, and convert source-code attachments in all existing posts into highlighted code blocks where applicable. The immediate example was `[Linux] Shell: $* vs. $@`, whose shell examples used unlabeled code fences.

## Outcome

- Added syntax language labels to every previously unlabeled fenced code block under `src/content/posts/`.
- Used Shiki-supported language IDs only: `asm`, `bash`, `c`, `console`, `log`, and `makefile`.
- Updated `[Linux] Shell: $* vs. $@` so the script block uses `bash` and the command/output block uses `console`.
- Left inline `<code>` entries in the redirection table as inline code because converting them to block code would break the table semantics.
- Added a generated-content validation gate that rejects unlabeled fenced code blocks.
- Restored article tables to native table layout after the earlier block-table styling broke existing table shapes.
- Removed the prose code color override that could mask Shiki token colors in code blocks.
- Updated the local issue-to-blog Codex prompt and `blog-post-writer` skill so generated article JSON must use language-labeled fences.

## Changed Files

| File                                                               | Reason                                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `src/content/posts/*.mdx`                                          | Add syntax language labels to existing fenced code blocks          |
| `scripts/issue-to-blog/content.mjs`                                | Reject generated Markdown/MDX code fences without syntax languages |
| `scripts/issue-to-blog/issue-to-blog.test.mjs`                     | Cover the new code fence validation rule                           |
| `scripts/issue-to-blog/run-local.mjs`                              | Tell Codex article writers to include code fence languages         |
| `.codex/skills/blog-post-writer/SKILL.md`                          | Persist the agent-facing writing rule                              |
| `docs/change-records/2026-08-27-code-block-syntax-highlighting.md` | Record the content and automation behavior change                  |

## Verification

| Command                                                                                                                                                                                                                                            | Result                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Full posts scan for unlabeled fenced code blocks                                                                                                                                                                                                   | Passed: `missing=0`                                                        |
| Shiki language ID check                                                                                                                                                                                                                            | Passed: only `asm`, `bash`, `c`, `console`, `log`, and `makefile` are used |
| Broken marker/control-character scan                                                                                                                                                                                                               | Passed: `bad=0`                                                            |
| `npx prettier --write scripts/issue-to-blog/content.mjs scripts/issue-to-blog/issue-to-blog.test.mjs scripts/issue-to-blog/run-local.mjs .codex/skills/blog-post-writer/SKILL.md docs/change-records/2026-08-27-code-block-syntax-highlighting.md` | Passed                                                                     |
| `npm run test`                                                                                                                                                                                                                                     | Passed: 23 tests                                                           |
| `npm run lint`                                                                                                                                                                                                                                     | Passed with 27 existing `no-console` warnings in `scripts/issue-to-blog/*` |
| `npm run build`                                                                                                                                                                                                                                    | Passed: 160 pages built and Pagefind indexed 160 pages                     |
| Built HTML smoke check for `2022-12-27-linux-shell-vs`                                                                                                                                                                                             | Passed: Shiki code present and 2 code blocks rendered                      |

## Follow-up Refinement

- Reclassified source snippets by actual grammar where possible: C examples use c, shell scripts use bash, NASM/x86 examples use asm, Makefile snippets use makefile.
- Reserved console for terminal sessions and command/output transcripts, and log for plain output logs.
- Switched Shiki to GitHub high contrast light/dark themes so grammar tokens are easier to distinguish.
- Added an allowlist validation gate for generated fenced code languages, so arbitrary or unsupported language names are rejected before a draft is written.
- Restored table layout to native table rendering with fixed layout and wrapped cells, preserving existing technical tables.

## Follow-up Verification

- Final run passed: opening fence scan found 223 fenced code blocks with missing=0; Shiki support check passed for asm, bash, c, console, log, and makefile; npm run test passed 23 tests; npm run lint passed with existing no-console warnings only; npm run build built 160 pages and indexed 160 pages; built HTML smoke checks found high-contrast Shiki token colors for bash, c, and makefile blocks, and preserved x86 table tags.
