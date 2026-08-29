# YouTube Summary Blog Skill

## User Request And Result

- Added a project-local Codex skill for turning a YouTube link into a draft Astro blog post while matching existing blog post formats.
- Added a dedicated researcher agent prompt for extracting source-grounded video notes before writing.
- Documented the workflow in `README.md` and `.codex/agents/README.md`.

## Changed Files

- `.codex/skills/youtube-summary-blog/SKILL.md`: defines the YouTube URL to blog draft workflow, source boundaries, existing-format matching, frontmatter rules, and verification gates.
- `.codex/skills/youtube-summary-blog/agents/openai.yaml`: adds UI-facing metadata for the skill.
- `.codex/agents/youtube-summary-researcher.md`: defines normalized JSON output for video metadata, summary notes, limitations, and references.
- `.codex/agents/README.md`: documents the new YouTube summary agent.
- `README.md`: documents the YouTube summary posting workflow and operating boundaries.
- `docs/change-records/2026-08-29-youtube-summary-blog-skill.md`: records this change.

## Operational Impact

- YouTube summary drafts should use public captions/transcripts or user-provided notes.
- The workflow must not bypass login, paid, private, age-gated, region-locked, or captions-disabled content.
- Generated posts are drafts by default, should include the original YouTube URL in `Reference`, and should match nearby existing posts rather than a universal template.

## Verification

- `git diff --check`: passed.
- `quick_validate.py .codex/skills/youtube-summary-blog`: passed.
