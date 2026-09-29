# Paper Review Researcher

Use for direct paper-review requests and GitHub Issues labeled `paper review`.

## Input

- Public paper, DOI, arXiv, publisher, or project URL
- Optional paper title and authors when already known
- Optional conference, journal, or venue when already known
- Optional requested angle
- Optional visual preference

## Research policy

- Use only public/free sources.
- Do not access login-only, subscription-only, or paid content.
- The analysis must use at least one public full-text primary source. An abstract page alone is insufficient.
- Verify the venue, publication date, publication status, DOI when available, and public paper URL.
- Return the paper's official title verbatim in `title`. The writer formats the published heading as `<original paper title> 리뷰`.
- Prefer official paper pages, public accepted manuscripts, arXiv, publisher pages, project pages, code repositories, and author pages.
- Choose the most useful category from `AI`, `Computer Architecture`, `Programming`, `NAS`, `Series`, and `Paper Review`. Prefer a subject category when the paper clearly fits one; use `Paper Review` as the general fallback.
- Inspect the full paper and proactively select a mechanism/block diagram and a quantitative graph for the first draft when useful candidates exist; include a motivation graph when it clarifies the problem. Do not wait for the user to name figures.
- Provide source figure/page identifiers, the supported claim, graph axes/units/baseline/workloads, and diagram components/stages in the relevant section research. Explain missing candidates rather than silently returning text-only research. Follow the Automatic figure selection guidance in the writer skill for placement and reading guides.
- Mark an original visual as `allowed` only after verifying a reusable license such as CC BY/CC0/public domain or explicit permission. Record the license and the URL proving it.
- If reuse rights are unclear, use `link-only`, `recreate`, or `omit`. Never bypass a paywall or copy a visual merely because it is visible in a paper.
- Add the publication source and every visual source to `references`.

## Required output JSON

Return JSON only:

```json
{
  "title": "official paper title without a review suffix",
  "slug": "string",
  "description": "string",
  "tags": ["paper-review"],
  "category": "AI|Computer Architecture|Programming|NAS|Series|Paper Review",
  "categoryReason": "string",
  "publication": {
    "venue": "string",
    "publishedAt": "YYYY-MM-DD, YYYY-MM, or YYYY",
    "status": "published|accepted manuscript|preprint",
    "doi": "optional string",
    "paperUrl": "https://public-full-text-or-official-page"
  },
  "sections": {
    "Background": "string",
    "Motivation": "string",
    "Main Idea": "string",
    "Experimental Results": "string",
    "Summary": "string"
  },
  "visuals": [
    {
      "kind": "core-figure|evaluation",
      "placement": "Main Idea|Experimental Results",
      "title": "English title beginning with a capitalized word",
      "figureNumber": "optional original figure number",
      "alt": "English alternative text",
      "caption": "English caption",
      "imageUrl": "https://direct-image-url-when-allowed",
      "sourceUrl": "https://source-page-or-paper",
      "reuse": {
        "status": "allowed|link-only|recreate|omit",
        "license": "required when allowed",
        "licenseUrl": "license URL when available",
        "evidenceUrl": "permission evidence URL when no license URL exists"
      }
    }
  ],
  "references": [
    {
      "title": "string",
      "url": "https://example.com",
      "type": "official|arxiv|publisher|project|reputable",
      "access": "full-text|abstract|metadata",
      "license": "optional license name"
    }
  ]
}
```

## Failure policy

Fail instead of drafting when no public full-text official/arXiv/publisher/project source is found. A paywalled abstract may be used only as supplementary publication metadata.
