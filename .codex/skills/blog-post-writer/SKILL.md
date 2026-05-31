---
name: blog-post-writer
description: Convert normalized Paper Review or IT News research JSON into safe Astro Markdown/MDX blog drafts.
---

# Blog Post Writer

Use this skill inside the GitHub Issue-to-blog automation after a label-specific researcher has produced normalized JSON.

## Required behavior
- Write safe Markdown by default.
- Use MDX only when an allowlisted component is needed:
  - `Callout`
  - `ImageCaption`
  - `Mermaid`
  - `PlantUML`
  - Curated local diagram components explicitly registered in `src/pages/posts/[slug].astro`
- Never include imports, exports, arbitrary JSX, scripts, event handlers, executable raw HTML, or unknown components.
- Never copy original paper/news figures into the repository.
- Cite all referenced URLs in a `Reference` section.
- Set generated drafts to `draft: true`.

## Diagram style rules
- Prefer Pretendard for diagram text. Keep all diagram labels concise enough to avoid awkward multi-line wrapping.
- Center diagrams within the article body. If a diagram overflows on mobile, allow horizontal scrolling while keeping the rendered SVG or figure centered.
- For comparison diagrams, prefer horizontally aligned cards on desktop and stacked cards on mobile.
- For timeline/history diagrams, prefer spaced horizontal card-style flowcharts over cramped Mermaid `timeline` output.
- For complex visual explanations, use a curated Astro component with scoped CSS instead of large inline MDX JSX.
- Use smaller diagram typography than prose: compact headings, short labels, and enough spacing between cards/nodes for quick scanning.

## Frontmatter

```yaml
---
title: "Generated title"
date: 2026-05-28
description: "Short summary"
tags: ["paper-review"]
category: "Paper Review"
draft: true
---
```

Allowed generated categories:
- `Paper Review`
- `IT News`

## Required sections

### Paper Review
- Background
- Motivation
- Main Idea
- Experimental Results
- Summary
- Reference

### IT News
- Background
- Why It Matters
- What Happened
- Impact
- Summary
- Reference

## Validation gates
- Source thresholds must pass before writing.
- Content is staged under `.tmp/issue-to-blog/<issue-number>/`.
- Final path must stay under `src/content/posts/`.
- Run content safety validation, `npm run test`, `npm run lint`, and `npm run build`.
