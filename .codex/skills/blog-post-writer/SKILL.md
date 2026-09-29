---
name: blog-post-writer
description: Write or revise Astro paper reviews and AI news posts from verified research, selecting and explaining relevant graphs and mechanism diagrams by default.
---

# Blog Post Writer

Use this skill for direct blog-writing requests and GitHub Issue-to-blog drafts. Start from verified research JSON; for a direct request, gather the same source and visual evidence before drafting.

## Required behavior

- Write safe Markdown by default.
- Use MDX only when an allowlisted component is needed:
  - `Callout`
  - `ImageCaption`
  - `Mermaid`
  - `PlantUML`
  - Curated local diagram components explicitly registered in `src/pages/posts/[slug].astro`
- Never include imports, exports, arbitrary JSX, scripts, event handlers, executable raw HTML, or unknown components.
- Include an original paper figure or evaluation graph only when the research JSON marks it `allowed` and supplies a verified reuse license or explicit permission, a source URL, and a license/evidence URL.
- For visuals marked `link-only`, `recreate`, or `omit`, do not embed the original image. Prefer a dedicated Astro diagram component when recreating an idea.
- Cite all referenced URLs in a `Reference` section.
- Place a source and license attribution directly below every reused visual, and also list the source in `Reference`.
- When an allowed visual must be extracted from a public PDF, read [PDF Figure Extraction with Poppler](references/pdf-figure-extraction.md) and use the repository helper instead of rewriting extraction code.
- Set generated posts to `draft: false`; the generated PR and its preview are the review gate before publication on `main`.
- Every fenced code block must declare a syntax language on the opening fence, for example bash, sh, js, ts, python, json, diff, or log.
- Use the actual source language for source code; use console only for terminal sessions and log only for plain logs/output.

## Automatic figure selection for paper reviews

- Include explanatory visuals in the first draft without waiting for the user to request figure numbers. By default, select both a mechanism/block diagram and a quantitative graph when the paper provides meaningful candidates. Add a motivating graph when it explains the problem better than prose alone; do not copy every figure or enforce a fixed count.
- Before writing, inspect the full paper's figures and captions. Match each selected figure to the claim it supports and its source page/figure number. If research JSON lacks useful visual candidates, complete that research before producing a text-only draft.
- Put each visual beside the relevant Background, Motivation, Main Idea, or Experimental Results explanation. Introduce why it matters, then explain how to read it and what conclusion it supports. Do not collect unexplained images at the end.
- For graphs, explain axes, units, workload/setup, normalization baseline, and whether higher or lower is better. Distinguish relative percentages from percentage-point changes and avoid treating normalized bars as absolute throughput. Do not invent missing values; clearly label any values estimated from a plot.
- For block diagrams, identify the main components, inputs/outputs, arrows, and any training versus prediction paths. Walk through meaningful stages in the figure's order and define new abbreviations on first use.
- Prefer original figures when the reuse evidence below permits them. Otherwise create an original explanatory diagram or a graph from verified numerical data, cite its source, and label it as a reconstruction. A request to include figures is not itself evidence of permission from the rights holder. Do not fabricate a license or numerical data to satisfy the visual default.
- When neither reuse nor a faithful reconstruction is possible, link the source figure with its reading guide, complete the rest of the article, and briefly report the omitted visual and reason. A paper without a useful graph or block diagram does not need a decorative substitute.
- Use the existing extraction helper, diagram style, and per-figure sizing rules below. Keep each main label close to body-text size, center images, and preserve mobile sizing and expansion.

## Language and typography rules

- Follow `docs/content-style-guide.md` for every generated or revised post.
- Capitalize the first English word at the start of a sentence, list item, heading, figure label, or diagram label.
- Preserve official casing for proper names, brands, commands, packages, and code identifiers such as `sudoremove`, `eBPF`, `npm`, and `camelCase`.
- Choose Korean or English for table headers and cells according to the article's audience, topic, and surrounding prose; keep each table internally consistent.
- Write every human-readable figure/block-diagram title, label, caption, or annotation in English.
- Keep normal prose Korean-first; the English-only rule is limited to figure/block-diagram content.
- Author inline code with Markdown backticks, but rely on the site stylesheet to hide decorative backtick glyphs in the rendered page.

## Diagram style rules

- Default to curated Astro diagram components with scoped CSS for blog diagrams. Do not start from Mermaid for polished posts.
- Use Mermaid only as a fallback for tiny, temporary flow/block sketches that do not require exact alignment, responsive card design, or visual QA.
- Prefer curated Astro diagram components for rich architecture comparisons, timeline/history visuals, dense explanatory figures, or any visual that needs centered labels and responsive sizing.
- Register curated diagram components in `src/pages/posts/[slug].astro` before using them in MDX.
- Prefer Pretendard for diagram text. Keep all diagram labels concise enough to avoid awkward multi-line wrapping.
- Center diagrams within the article body. Avoid desktop horizontal scrollbars; only allow mobile overflow when unavoidable and keep the figure visually centered.
- For comparison diagrams, prefer horizontally aligned cards on desktop and stacked cards on mobile.
- For timeline/history diagrams, use a dedicated Astro timeline component by default; avoid Mermaid `timeline` for published blog diagrams.
- Use smaller diagram typography than prose: compact headings, short labels, and enough spacing between cards/nodes for quick scanning.
- Do not number unrelated cards or visual regions. Use 01/02 style numbering only when the visual communicates a real sequence or workflow step.
- Style comparison tables so they are visually distinct from the page background, including header color, borders, zebra rows, and dark mode colors.

## Paper figure display size

- Size embedded paper figures so their main labels appear close to the surrounding body text on desktop (normally about 16px), rather than stretching every figure to the article width.
- Use `ImageCaption` with a per-image `maxWidth`, for example `maxWidth="34rem"`. Choose the value from the figure's label size, not its export DPI or a universal fixed width. Keep high-resolution source files for zooming.
- Estimate display width as `source width × target text size / source label size`, then check readability next to body text. Different figures may need different widths.
- Center the figure, let it shrink to the available width on mobile, and retain `expandable` for dense labels and original captions. Do not enlarge all labels merely to make the smallest footnote body-sized.
- Verify desktop and narrow-screen presentation when browser rendering is available; report any visual verification gap.

## Frontmatter

- Format every Paper Review post title as `<original paper title> 리뷰`.
- Preserve the paper's official title exactly before the Korean `리뷰` suffix; do not replace it with a descriptive headline.

```yaml
---
title: 'Original Paper Title 리뷰'
date: 2026-05-28
description: 'Short summary'
tags: ['paper-review']
category: 'Paper Review'
draft: false
---
```

Allowed generated categories:

- `AI`
- `Computer Architecture`
- `Programming`
- `NAS`
- `Series`
- `Paper Review`

For Paper Review requests, use the category selected by the researcher. Prefer a narrower subject category when justified, and use `Paper Review` as the fallback.

## Required sections

### Paper Review

- Publication
- Background
- Motivation
- Main Idea
- Experimental Results
- Summary
- Reference

### AI News

- Background
- Why It Matters
- What Happened
- Impact
- Summary
- Reference

## Validation gates

- Source thresholds must pass before writing.
- Paper Review JSON must include verified venue, publication date/status, public paper URL, category rationale, and public full-text access evidence.
- Reused visuals must pass the rights/provenance gate before rendering.
- Before completion, confirm the selected graph and mechanism diagram are rendered with adjacent explanations, or record why a useful visual could not be included. Check that source figure numbers, graph baselines, and diagram steps match the paper.
- Content is staged under `.tmp/issue-to-blog/<issue-number>/`.
- Final path must stay under `src/content/posts/`.
- Run content safety validation, `npm run test`, `npm run lint`, and `npm run build`.
