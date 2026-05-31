# Shumin's World

개발 경험과 배움을 기록하는 개인 기술 블로그입니다.

**블로그 주소:** [blog.km-hero-lee.workers.dev](https://blog.km-hero-lee.workers.dev)

## 한눈에 보기

| 항목 | 현재 상태 |
|------|-----------|
| 프레임워크 | Astro 6 |
| 콘텐츠 | Astro 콘텐츠 컬렉션 + MDX |
| 스타일링 | Tailwind CSS v4 + `@tailwindcss/typography` |
| 검색 | Pagefind, 빌드 시점 인덱싱 |
| 댓글 | Giscus, GitHub Discussions 기반 |
| 배포 | Cloudflare Pages/Workers 정적 배포 |
| 자동화 | GitHub Actions, main 배포와 PR 미리보기 |
| 코드 품질 | ESLint + Prettier |

## 현재 지원되는 기능

| 영역 | 기능 | 구현 위치 |
|------|------|-----------|
| 포스트 목록 | 공개 포스트를 최신순으로 표시하고 초안은 제외 | `src/pages/index.astro` |
| 포스트 상세 | MDX 렌더링, Shiki 코드 하이라이트, 읽기 시간, 이전/다음 글 | `src/pages/posts/[slug].astro` |
| 목차 | H2/H3 기반 목차와 현재 섹션 강조 | `src/pages/posts/[slug].astro` |
| 검색 | Pagefind 검색 페이지와 헤더 검색 모달, `Cmd/Ctrl+K` 단축키 | `src/pages/search.astro`, `src/components/Header.astro` |
| 태그 | 전체 태그 목록과 태그별 포스트 목록 | `src/pages/tags/` |
| 카테고리 탐색 | Playground에서 `category`와 `subcategory` 기준 필터링 | `src/pages/playground.astro` |
| 개인 글 | `personal` 태그 포스트만 모아 표시 | `src/pages/personal.astro` |
| 다크모드 | 시스템 설정 감지, 토글, `localStorage` 유지 | `src/layouts/BaseLayout.astro`, `src/components/Header.astro` |
| 댓글 | 포스트 하단 Giscus 댓글 | `src/components/Comments.astro` |
| 코드 복사 | 코드 블록 복사 버튼 | `src/layouts/BaseLayout.astro` |
| 검색 엔진 최적화 | title, description, canonical, OG, Twitter Card | `src/layouts/BaseLayout.astro` |
| RSS | `/rss.xml` 피드 | `src/pages/rss.xml.ts` |
| Sitemap | Astro sitemap 통합 | `astro.config.mjs` |
| WordPress 이전 | NAS WordPress 단일 글을 MDX로 이전하는 Codex 스킬 | `.codex/skills/wordpress-migration/` |

## 추후 구현하거나 정리할 기능

| 우선순위 | 작업 | 이유 |
|----------|------|------|
| 높음 | 커스텀 도메인 연결 후 `astro.config.mjs`의 `site` 값과 `public/robots.txt` 업데이트 | canonical, sitemap, 검색 엔진 최적화 URL 정확도 개선 |
| 높음 | 실제 공개 콘텐츠 확충과 About 페이지 보강 | 현재 사이트의 콘텐츠 밀도 개선 |
| 높음 | WordPress 이전 대상 선별과 마이그레이션 진행 | 기존 NAS 글을 재활용하고 검색 가능한 콘텐츠 확장 |
| 중간 | OG 이미지 자동 생성 또는 기본 OG 이미지 정리 | SNS 공유 품질 개선 |
| 중간 | Cloudflare Web Analytics 활성화 | 방문 흐름 확인 |
| 중간 | 방문자 수 또는 포스트 조회수 표시 | 인기 글과 콘텐츠 반응 파악 |
| 중간 | 홈 목록 페이지네이션 또는 연도/카테고리 필터 | 포스트 수 증가 시 탐색성 유지 |
| 낮음 | 이미지 외부 호스팅 또는 최적화 파이프라인 | 저장소 용량과 로딩 성능 관리 |
| 낮음 | 소셜 공유 버튼 | 포스트 공유 편의성 |
| 낮음 | Lighthouse 점검과 접근성 세부 개선 | 성능/SEO 목표 검증 |

## 프로젝트 구조

```text
blog/
├── .codex/
│   ├── agents/                         # WordPress 이전 단계별 하위 에이전트 설정
│   └── skills/wordpress-migration/      # WordPress 단일 글 이전 스킬
├── .github/workflows/
│   ├── deploy.yml                       # main push 배포
│   └── preview.yml                      # PR 미리보기 배포
├── docs/
│   ├── nas-ssh-setup.md
│   ├── wordpress-content-review.md
│   └── wordpress-migration-status.md
├── public/
│   ├── favicon.ico
│   ├── favicon.svg
│   ├── images/
│   └── robots.txt
├── src/
│   ├── components/                      # Header, Footer, PostCard, Comments 등
│   ├── content/posts/                   # MDX 포스트
│   ├── layouts/BaseLayout.astro          # 공통 레이아웃과 검색 엔진 최적화
│   ├── pages/                           # 라우트 페이지
│   ├── styles/global.css
│   ├── utils/
│   └── content.config.ts                # 콘텐츠 스키마
├── astro.config.mjs
├── package.json
└── wrangler.toml
```

## 로컬 개발

Node.js 22 이상을 사용합니다.

```bash
npm install
npm run dev
npm run build
npm run preview
npm run lint
npm run format
```

- `npm run dev`: Astro 개발 서버 실행, 기본 주소는 `http://localhost:4321`
- `npm run build`: Astro 빌드 후 `pagefind --site dist` 실행
- `npm run preview`: 빌드 결과 미리보기, Pagefind 검색 확인에 사용
- `npm run lint`: ESLint 검사
- `npm run format`: Prettier 포맷 적용

## 포스트 작성

포스트는 `src/content/posts/` 아래에 `.md` 또는 `.mdx`로 추가합니다. 파일명이 포스트 slug가 됩니다.

```yaml
---
title: "포스트 제목"
date: 2026-03-15
description: "짧은 SEO 설명"
tags: ["programming", "astro"]
category: "Programming"
draft: false
cover: "/images/posts/example/cover.png"
---
```

필수 프론트매터는 `title`, `date`, `description`, `tags`입니다.

`category`는 선택 필드이며 현재 허용 값은 다음과 같습니다.

- `AI`
- `Computer Architecture`
- `Programming`
- `Digital Logic`
- `NAS`
- `Series`
- `IT News`
- `Paper Review`

MDX에서 사용할 수 있는 기본 컴포넌트:

```mdx
<Callout type="info">정보 메시지</Callout>
<Callout type="tip">팁 메시지</Callout>
<Callout type="warn">경고 메시지</Callout>
<Callout type="danger">위험 메시지</Callout>

<ImageCaption src="/images/example.png" alt="설명" caption="이미지 캡션" />
<Mermaid title="흐름도" chart={`flowchart TD
  A[시작] --> B[끝]
`} />
<PlantUML title="시퀀스" code={`@startuml
actor User
User -> Blog : Read
@enduml`} />
```

복잡한 설명형 다이어그램은 Mermaid만으로 해결하려고 하지 말고, `src/components/`에
전용 Astro 컴포넌트를 만들고 `src/pages/posts/[slug].astro`의 MDX component map에 등록한
뒤 포스트에서 `<ComponentName />` 형태로 사용합니다.

## 문서 지도

| 문서 | 용도 |
|------|------|
| `AGENTS.md` | Codex 작업 규칙과 프로젝트 안전 기준 |
| `spec.md` | 현재 기능 명세와 다음 구현 후보 |
| `prompt_plan.md` | 구현 이력과 남은 작업 체크리스트 |
| `docs/wordpress-content-review.md` | WordPress 글 공개 이전 판단 기준 |
| `docs/wordpress-migration-status.md` | WordPress 글 이전 현황 대시보드 |
| `docs/nas-ssh-setup.md` | NAS SSH 접속 설정 참고 |
| `.codex/skills/wordpress-migration/SKILL.md` | WordPress 단일 글 이전 Codex 작업 흐름 |

## WordPress 콘텐츠 이전

기존 NAS WordPress 글은 전체 자동 이전하지 않고, 공개 가치와 보안 정보를 먼저 검토한 뒤 단일 글 단위로 이전합니다.

1. 이전 대상 글의 ID, slug, 또는 title을 정합니다.
2. `.codex/skills/wordpress-migration/SKILL.md`의 3단계 작업 흐름을 따릅니다.
3. 생성된 MDX와 이미지를 검증하고 `npm run build`를 통과한 뒤 PR을 만듭니다.

자세한 현황은 `docs/wordpress-migration-status.md`를 참고합니다.

## 배포

`main` 브랜치에 push하면 `.github/workflows/deploy.yml`이 실행되어 빌드 후 Cloudflare로 배포합니다. PR에는 `.github/workflows/preview.yml`이 Cloudflare Pages 미리보기를 생성하고 PR 댓글에 미리보기 URL을 남깁니다.

필요한 GitHub 비밀값:

| Secret | 설명 |
|--------|------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API 토큰 |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 계정 ID |

## 라이선스

MIT 라이선스

Copyright (c) 2026 Kyungmin Lee

## Diagram authoring

Posts can use Mermaid for lightweight flow/block diagrams and PlantUML for diagrams that are
reviewed or exported separately. For polished explanatory visuals, comparison cards, timelines,
or diagrams that require exact alignment, prefer a dedicated Astro component with scoped CSS over
forcing Mermaid to behave like a design tool.

Diagram rules:

- Use Pretendard-based typography for diagram text.
- Keep labels short and slightly smaller than prose so the diagram is readable at a glance.
- Center diagrams in the article body; avoid horizontal scrollbars on desktop.
- Use desktop horizontal layouts and mobile stacked layouts for comparison diagrams.
- Do not add step numbers unless the visual elements are truly sequential.
- Use custom Astro components for complex visuals such as rich architecture comparisons or
  timeline figures that need centered labels, vertical alignment, and responsive sizing.
- Register custom diagram components in `src/pages/posts/[slug].astro` before using them in MDX.

```mdx
<Mermaid
  title="Request flow"
  chart={`graph TD
    Issue[GitHub Issue] --> Workflow[Issue to Blog Workflow]
    Workflow --> PR[Generated PR]
    PR --> Preview[Cloudflare Preview]
  `}
/>
```

Custom diagram components live in `src/components/` and should be scoped, responsive, and
self-contained:

```mdx
<MoeArchitectureDiagram />
<MoeTimelineDiagram />
```

PlantUML is non-runtime by default. Keep PlantUML source in the post and provide a reviewed
static image URL only when the diagram has been exported safely.

```mdx
<PlantUML
  title="Component sketch"
  code={`@startuml
actor User
User -> Blog : Read generated article
@enduml`}
/>
```

## GitHub Issue to Blog automation

Issues with existing labels can request generated blog drafts:

- `paper review` -> category `Paper Review`
- `it news` -> category `IT News`

The workflow is implemented with GitHub Actions:

- `.github/workflows/issue-to-blog.yml`
- `.github/workflows/preview-reusable.yml`
- `.github/workflows/preview.yml`

Default operation is local-first so the project can avoid paid API usage. If live API generation is
not configured, the GitHub Actions workflow comments with local workflow instructions and creates no
PR.

Local issue-to-blog flow:

```bash
npm run issue-to-blog -- --url https://github.com/shumin215/blog/issues/<number>
# If article.json still has TODO placeholders, the command asks local Codex CLI to fill it.
npm run issue-to-blog -- --issue <number> --push
```

Use `--no-codex` when you want to create or inspect the editable template without launching Codex.
Use `--prepare-pr` to create the local draft branch without pushing.
The Codex prompt is saved beside the article as `.tmp/issue-to-blog/<number>/codex-article-prompt.md`.

When `--push` is used, the local runner now avoids a GitHub CLI dependency:

1. validates the generated article with the issue-to-blog safety checks
2. runs `npm run test`, `npm run lint`, and `npm run build`
3. creates or resets the generated branch, preserving conflicting untracked draft files under
   `.tmp/issue-to-blog/<number>/working-tree-backup-*.md`
4. pushes the branch with normal Git credentials
5. creates or reuses the pull request through the GitHub REST API

PR creation checks credentials in this order:

1. `GITHUB_TOKEN`
2. `GH_TOKEN`
3. Git Credential Manager via `git credential fill`

If no API token is available, the branch is still pushed and the command prints a GitHub compare URL
that can be opened manually to create the PR. `git push` may work without `GITHUB_TOKEN` because Git
Credential Manager stores Git credentials separately from shell environment variables.

Recommended fine-grained token permissions for fully automatic local PR creation:

- Repository access: this repository only
- Contents: read and write
- Pull requests: read and write
- Metadata: read-only

`article.json` uses the same shape as the researcher prompts:

```json
{
  "title": "string",
  "slug": "string",
  "description": "string",
  "tags": ["it-news"],
  "sections": {
    "Background": "string",
    "Why It Matters": "string",
    "What Happened": "string",
    "Impact": "string",
    "Summary": "string"
  },
  "references": [{ "title": "string", "url": "https://example.com", "type": "primary" }]
}
```

Optional live issue-triggered PR creation remains disabled unless all opt-in gates are configured:

- repository variable `APPROVED_AI_PROVIDER=openai`
- secret `OPENAI_API_KEY`
- repository variable `ALLOW_LIVE_AI_PROVIDER=true`

Without those gates, the workflow comments on the issue and creates no PR. Fixture/mock output is
for tests and explicit dry runs only.

Safety boundaries:

- no paid API signup or new external service signup
- no login/subscription-only source access
- no copied paper/news figures committed to the repository
- no automatic merge
- generated content is staged under `.tmp/issue-to-blog/<issue-number>/`
- final generated posts must stay under `src/content/posts/`
- generated Markdown/MDX must pass the safety validator, `npm run test`, `npm run lint`, and
  `npm run build`
