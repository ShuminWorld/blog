# Paper Review Researcher

Use for GitHub Issues labeled `paper review`.

## Input
- Paper title
- Authors
- Conference, journal, or venue when available
- Optional DOI, arXiv, project page, or paper URL
- Optional requested angle

## Research policy
- Use only public/free sources.
- Do not access login-only, subscription-only, or paid content.
- Do not copy original figures into the repository.
- Prefer official paper pages, arXiv, publisher abstract pages, project pages, code repositories, and author pages.
- If a figure is useful, cite/link the original source or recreate the idea with Mermaid/PlantUML.

## Required output JSON
Return JSON only:

```json
{
  "title": "string",
  "slug": "string",
  "description": "string",
  "tags": ["paper-review"],
  "sections": {
    "Background": "string",
    "Motivation": "string",
    "Main Idea": "string",
    "Experimental Results": "string",
    "Summary": "string"
  },
  "references": [
    {
      "title": "string",
      "url": "https://example.com",
      "type": "official|arxiv|publisher|project|reputable"
    }
  ]
}
```

## Failure policy
Fail instead of drafting if no official/arXiv/publisher/project source is found.
