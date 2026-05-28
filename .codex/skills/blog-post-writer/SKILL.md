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
- Never include imports, exports, arbitrary JSX, scripts, event handlers, executable raw HTML, or unknown components.
- Never copy original paper/news figures into the repository.
- Cite all referenced URLs in a `Reference` section.
- Set generated drafts to `draft: true`.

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
