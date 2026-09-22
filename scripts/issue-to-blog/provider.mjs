import fs from 'node:fs';
import path from 'node:path';
import {
  ALLOWED_CATEGORIES,
  DEFAULT_OPENAI_MODEL,
  LIVE_AI_GATES,
  REQUIRED_SECTIONS,
} from './constants.mjs';

export function liveAiEnabled(env = process.env) {
  return (
    env.APPROVED_AI_PROVIDER === LIVE_AI_GATES.APPROVED_AI_PROVIDER &&
    Boolean(env.OPENAI_API_KEY) &&
    env.ALLOW_LIVE_AI_PROVIDER === LIVE_AI_GATES.ALLOW_LIVE_AI_PROVIDER
  );
}

export function mockArticle(kind, issue) {
  const sections = Object.fromEntries(
    (REQUIRED_SECTIONS[kind] ?? [])
      .filter((section) => !['Publication', 'Reference'].includes(section))
      .map((section) => [
        section,
        `Mock ${section.toLowerCase()} draft for issue #${issue.issueNumber}.`,
      ])
  );

  return {
    title: `[Draft] ${issue.issueTitle}`,
    slug: issue.issueTitle,
    description: `Mock ${kind} article generated from issue #${issue.issueNumber}.`,
    tags: [kind.replace(/\s+/g, '-'), 'generated-draft'],
    ...(kind === 'paper review'
      ? {
          category: 'Paper Review',
          categoryReason: 'Mock fallback because the paper domain is not analyzed in dry-run mode.',
          publication: {
            venue: 'Mock venue',
            publishedAt: '2026',
            status: 'Published',
            paperUrl: 'https://example.com/paper',
          },
          visuals: [],
        }
      : {}),
    sections,
    references:
      kind === 'paper review'
        ? [
            {
              title: 'Mock official paper page',
              url: 'https://example.com/paper',
              type: 'official',
              access: 'full-text',
            },
            {
              title: 'Mock supporting source',
              url: 'https://example.com/supporting',
              type: 'reputable',
            },
          ]
        : [{ title: 'Mock primary source', url: 'https://example.com/news', type: 'primary' }],
  };
}

export function resolveOpenAIModel(env = process.env) {
  return env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL;
}

export async function createArticle({ kind, issue, repoRoot, env = process.env, dryRun = false }) {
  if (dryRun) {
    return mockArticle(kind, issue);
  }

  if (!liveAiEnabled(env)) {
    const missing = [
      'APPROVED_AI_PROVIDER=openai',
      'OPENAI_API_KEY',
      'ALLOW_LIVE_AI_PROVIDER=true',
    ].filter((gate) => {
      const [key, expected] = gate.split('=');
      return expected ? env[key] !== expected : !env[key];
    });

    const error = new Error(
      `Live AI is not enabled for this repository. Missing: ${missing.join(', ')}`
    );
    error.code = 'missing-ai-credential';
    throw error;
  }

  return callOpenAI({ kind, issue, repoRoot, env });
}

async function callOpenAI({ kind, issue, repoRoot, env }) {
  const prompt = loadPrompt(repoRoot, kind);
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: resolveOpenAIModel(env),
      reasoning: { effort: env.OPENAI_REASONING_EFFORT || 'medium' },
      tools: [{ type: 'web_search' }],
      input: [
        {
          role: 'system',
          content:
            'You research public sources and return only valid JSON for an Astro blog draft. Use public full text only. Include original figures only when an explicit reuse license or permission is verified, and cite every source.',
        },
        {
          role: 'user',
          content: JSON.stringify(
            {
              kind,
              issue,
              prompt,
              requiredSections: REQUIRED_SECTIONS[kind],
              allowedCategories: ALLOWED_CATEGORIES,
              outputSchema:
                '{ "title": string, "slug": string, "description": string, "tags": string[], "category": string, "categoryReason": string, "publication": { "venue": string, "publishedAt": string, "status": string, "doi"?: string, "paperUrl": string }, "sections": object, "visuals": [{ "kind": "core-figure|evaluation", "placement": "Main Idea|Experimental Results", "title": string, "figureNumber"?: string, "alt": string, "caption": string, "imageUrl": string, "sourceUrl": string, "reuse": { "status": "allowed|link-only|recreate|omit", "license"?: string, "licenseUrl"?: string, "evidenceUrl"?: string } }], "references": [{ "title": string, "url": string, "type": "official|arxiv|publisher|project|primary|reputable", "access": "full-text|abstract|metadata", "license"?: string }] }',
            },
            null,
            2
          ),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI Responses API failed: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  const text =
    data.output_text ??
    data.output
      ?.flatMap((item) => item.content ?? [])
      .map((content) => content.text ?? '')
      .join('\n');

  if (!text) {
    throw new Error('OpenAI response did not include output text.');
  }

  const jsonStart = text.indexOf('{');
  const jsonEnd = text.lastIndexOf('}');
  if (jsonStart < 0 || jsonEnd < jsonStart) {
    throw new Error('OpenAI response was not JSON.');
  }

  return JSON.parse(text.slice(jsonStart, jsonEnd + 1));
}

function loadPrompt(repoRoot, kind) {
  const file =
    kind === 'paper review'
      ? path.join(repoRoot, '.codex', 'agents', 'paper-review-researcher.md')
      : path.join(repoRoot, '.codex', 'agents', 'it-news-researcher.md');

  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}
