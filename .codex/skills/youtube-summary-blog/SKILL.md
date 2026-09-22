---
name: youtube-summary-blog
description: Create a draft Astro blog post from a public YouTube video URL by summarizing available transcript/caption material and source metadata. Use when the user asks to turn a YouTube link into a blog posting page or summary post.
---

# YouTube Summary Blog

Use this skill when the user provides a YouTube URL and wants a summarized blog post for Shumin's World.

## Outcome

Create a safe draft post under `src/content/posts/` that summarizes the video's ideas in Korean, links back to the original YouTube URL, and fits this Astro blog's existing post format rather than introducing a new generic template.

## Inputs

Accept any of these:

- A YouTube video URL
- A YouTube URL plus user-provided transcript or notes
- A requested title, angle, category, or audience

If no usable transcript/captions or user notes are available, stop with a clear explanation and ask for a transcript or permission to proceed from a shorter user-provided summary. Do not fabricate detailed claims from title/thumbnail metadata alone.

## Source And Copyright Boundaries

- Use only publicly available video metadata, public captions/transcripts, or transcript text supplied by the user.
- Do not bypass login, paywalls, age gates, region locks, private videos, or disabled captions.
- Do not download, rehost, or commit video/audio files or thumbnail images unless the user explicitly provides rights and asks for it.
- Do not quote long transcript passages. Keep any direct quote short and necessary; prefer paraphrase.
- Always include the original YouTube URL in a `Reference` section.

## Blog Format Matching

Before writing, inspect existing posts that resemble the target topic and post type. Prefer recent posts in the same category, then older posts with similar technical depth. Read enough of 2-3 posts to learn the local format.

Match these existing conventions unless the user asks otherwise:

- Frontmatter order: `title`, `date`, `description`, `tags`, optional `category`, optional `subcategory`, `draft`.
- File location: `src/content/posts/<slug>.md` or `.mdx`, with the filename as the slug.
- Draft status: generated YouTube posts start as `draft: true`.
- Heading style: use the heading depth and section rhythm that similar posts already use. Do not force a universal YouTube template.
- Tone: Korean-first explanatory prose, concise paragraphs, practical technical framing, and no promotional language.
- Reference style: keep a final `Reference` section and follow the numbering or bullet style used by nearby posts.
- Code blocks: every fenced code block must declare a language such as `console`, `bash`, `js`, `ts`, `python`, `json`, or `log`.
- MDX components: use only components already allowed by the project, and only when the existing article style calls for them.
- Content style: follow `docs/content-style-guide.md`. Capitalize English sentence and heading starts while preserving official proper-name and code-identifier casing.
- Tables: choose Korean or English according to the audience, topic, and surrounding prose, and keep each table internally consistent.
- Visuals: write all human-readable figure/block-diagram text in English, with English labels beginning in uppercase.
- Inline code: keep Markdown backticks in source; the rendered site hides the decorative glyphs and retains only the inline-code color treatment.

If the video is an IT/news explainer, the `2026-05-29-llm-mixture-of-experts-explained.mdx` style is a useful reference. If it is a tutorial or command/how-to video, older Programming/Linux posts are useful references. Treat these as examples to learn the local voice, not templates to copy.

## Draft Rules

- Write Markdown by default. Use MDX only when an allowlisted component is genuinely needed.
- Use today's date unless the user asks for another date.
- Choose one allowed `category` from `src/content.config.ts` when the topic clearly fits; otherwise omit `category`.
- Use concise tags such as `youtube`, `summary`, and topic-specific tags.
- Make clear in the prose that the post is a source-grounded summary of the linked video.

## Workflow

1. Check `git status --short` and preserve unrelated user changes.
2. Extract or read the video URL, title, channel, publish date when available, and transcript/captions or user-provided notes.
3. Inspect related existing posts and decide the local format to follow.
4. Summarize into source-grounded notes. If source quality is weak, say so in the draft or stop before writing.
5. Pick a unique slug and create `src/content/posts/<slug>.md` or `.mdx` using the matched blog format.
6. Validate frontmatter against `src/content.config.ts` expectations.
7. Run `npm run lint` and `npm run build` when feasible.
8. Report the created draft path, source used, matched format references, validation results, and any transcript limitations.

## Optional Agent

For larger videos or when transcript extraction/research should be separated from writing, use `.codex/agents/youtube-summary-researcher.md` to produce normalized notes first. The main agent still owns local format matching, final post creation, and verification.
