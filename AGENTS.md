# Codex 에이전트 가이드

이 저장소는 Shumin's World, Astro 6 기반 개인 기술 블로그입니다. Codex가 작업할 때는 이 문서를 첫 운영 기준으로 사용하고, 배경 설명은 `README.md`와 `docs/` 문서를 함께 확인합니다.

## 작업 원칙

- 시작할 때 `git status --short`로 사용자 변경사항을 확인합니다.
- 사용자가 만든 변경은 되돌리지 않습니다. 관련 없는 변경은 그대로 둡니다.
- 요청과 직접 연결되는 파일만 수정합니다.
- 코드보다 문서가 문제를 해결한다면 문서만 고칩니다.
- 기존 Astro, MDX, Tailwind 스타일을 우선 따릅니다.
- 기능/레이아웃 변경은 가능하면 `npm run lint`와 `npm run build`로 확인합니다.
- 콘텐츠 변경은 프론트매터가 `src/content.config.ts` 스키마를 만족하는지 확인합니다.

## 프로젝트 구조

| 경로 | 역할 |
|------|------|
| `src/pages/` | 라우트 페이지. 홈, 검색, Playground, 개인 글, RSS, 포스트 상세, 태그 페이지 |
| `src/components/` | `Header`, `Footer`, `PostCard`, `Callout`, `ImageCaption`, `Comments` 등 |
| `src/layouts/BaseLayout.astro` | 공통 HTML 뼈대, 검색 엔진 최적화, OG/Twitter 메타, 다크모드 초기화 |
| `src/content/posts/` | `.md`/`.mdx` 포스트 원본 |
| `src/content.config.ts` | Astro 콘텐츠 컬렉션 스키마 |
| `src/styles/global.css` | Tailwind CSS, 타이포그래피, 다크모드, 코드 블록 스타일 |
| `src/utils/` | 읽기 시간, URL 헬퍼 |
| `.github/workflows/` | main 배포와 PR 미리보기 |
| `.codex/skills/wordpress-migration/` | NAS WordPress 단일 글 이전 작업 흐름 |
| `.codex/agents/` | WordPress 이전 단계별 하위 에이전트 설정 |
| `docs/` | WordPress 이전 리뷰, 현황, NAS 접속 참고 |
| `public/` | favicon, robots.txt, 정적 이미지 |
| `dist/` | 빌드 산출물. 직접 편집하지 않습니다. |

## 명령어

Node.js 22 이상을 사용합니다.

```bash
npm install
npm run dev
npm run build
npm run preview
npm run lint
npm run format
```

- `npm run dev`: Astro 개발 서버 실행
- `npm run build`: Astro 빌드 후 Pagefind 인덱싱
- `npm run preview`: 빌드 결과와 Pagefind 검색 확인
- `npm run lint`: ESLint 검사
- `npm run format`: Prettier 포맷 적용

## 코드 규칙

- TypeScript는 엄격한 타입 검사에 맞게 작성하고 `any`는 명확한 이유가 있을 때만 사용합니다.
- 컴포넌트 파일은 PascalCase를 사용합니다. 예: `PostCard.astro`
- 일반 route 파일은 kebab-case를 사용합니다.
- Prettier 설정을 따릅니다: 공백 2칸, 세미콜론, 작은따옴표, 가능한 곳의 trailing comma, 100자 줄 너비.
- Tailwind 클래스는 기존 모바일 우선 패턴과 읽기 중심 디자인을 유지합니다.
- `dist/`, 패키지 관리자 산출물, 빌드 결과는 요청 없이는 편집하지 않습니다.

## 콘텐츠 규칙

포스트는 `src/content/posts/` 아래 `.md` 또는 `.mdx` 파일입니다. 파일명이 slug가 됩니다.
문장, heading, 표, Figure, block diagram, inline code의 세부 표기 기준은
`docs/content-style-guide.md`를 따릅니다.

- 문장, 목록, heading이 영어로 시작하면 첫 영어 단어를 대문자로 씁니다.
- 고유명사, 브랜드, 명령어, 패키지명, 코드 식별자는 공식 casing을 유지합니다.
- 표는 독자, 주제, 주변 본문에 따라 한국어 또는 영어를 선택하고 표 내부에서는 언어를 일관되게 유지합니다.
- Figure/block diagram의 사람이 읽는 text는 영어로 작성하고 영어 label은 대문자로 시작합니다.
- inline code는 Markdown source에서 backtick을 유지하되 렌더링 화면에는 glyph를 표시하지 않습니다.

필수 프론트매터:

```yaml
---
title: "포스트 제목"
date: 2026-03-15
description: "짧은 검색 엔진 최적화 설명"
tags: ["tag1", "tag2"]
---
```

선택 프론트매터:

```yaml
category: "Programming"
subcategory: "Bomb Lab"
draft: false
cover: "/images/posts/cover.png"
```

`category` 허용 값:

- `AI`
- `Computer Architecture`
- `Programming`
- `Digital Logic`
- `NAS`
- `Series`
- `Paper Review`

MDX에서 사용할 수 있는 컴포넌트:

```mdx
<Callout type="info">정보</Callout>
<Callout type="tip">팁</Callout>
<Callout type="warn">주의</Callout>
<Callout type="danger">위험</Callout>

<ImageCaption src="/images/example.png" alt="설명" caption="캡션" />
```

## 현재 기능 메모

- 검색은 Pagefind 기반이며 `npm run build` 이후 `dist/pagefind`에 인덱스가 생성됩니다.
- 헤더는 네비게이션, 모바일 메뉴, 검색 모달, 검색 단축키, 다크모드 토글을 담당합니다.
- 포스트 상세는 H2/H3 목차, 읽기 시간, 이전/다음 글, Giscus 댓글을 포함합니다.
- Playground는 `category`와 `subcategory` 기반 필터 UI입니다.
- 개인 글 페이지는 `personal` 태그가 있는 공개 포스트만 보여줍니다.
- RSS는 `src/pages/rss.xml.ts`, sitemap은 `@astrojs/sitemap`이 담당합니다.

## WordPress 이전 스킬

WordPress, NAS, 기존 글, 이전, 가져오기, MDX 변환, 이전 PR이 언급되면 저장소 안의 로컬 스킬을 사용합니다.

스킬 위치:

```text
.codex/skills/wordpress-migration/SKILL.md
```

3단계 작업 흐름:

1. `wp_reader`: NAS WordPress에서 대상 글과 참조 이미지만 추출해 `/tmp/wp-migration/post.json` 작성
2. `content_processor`: JSON과 이미지를 Astro MDX와 공개 이미지 구조로 변환
3. `migration_pr`: 변환 결과를 저장소에 적용하고 빌드 검증 후 브랜치, 커밋, PR 생성

안전 기준:

- 대상 글 ID, slug, title이 없으면 먼저 확인합니다.
- WordPress slug가 이미 `src/content/posts/`에 있으면 덮어쓰기 전 사용자에게 알립니다.
- DB 비밀번호, 토큰, SSH 개인 키 등 비밀값은 출력하지 않습니다.
- 전체 uploads 디렉터리를 복사하지 말고 대상 글이 참조한 이미지만 복사합니다.
- 임시 산출물은 사용자가 요청하지 않는 한 `/tmp/wp-migration/`에 둡니다.
- MDX 프론트매터는 `src/content.config.ts`로 검증합니다.
- 이전 커밋 또는 PR 전에는 `npm run build`를 통과시킵니다.
- 브랜치 변경, push, PR 생성은 사용자가 명시적으로 요청했거나 승인한 범위에서만 진행합니다.

## 문서 정리 기준

- `README.md`: 사람을 위한 프로젝트 개요, 현재 기능, 다음 작업
- `AGENTS.md`: Codex를 위한 작업 규칙과 안전 기준
- `spec.md`: 현재 기능 명세와 구현 후보
- `prompt_plan.md`: 구현 이력과 남은 체크리스트
- `docs/project-operation-map.md`: 현재 라우트, 콘텐츠 모델, 자동화, 배포, 조회수 등 런타임 동작 지도
- `docs/agent-skill-operating-model.md`: 독립 agent와 skill 운용 원칙, 요청 라우팅, Markdown 기억 체계
- `docs/change-records/*.md`: 의미 있는 사용자 요청 단위의 변경 기록
- `docs/wordpress-*.md`: WordPress 이전 관련 장기 기록
- `.codex/skills/**`: 실제 Codex 작업 흐름

문서를 고칠 때는 오래된 계획과 현재 구현 상태가 충돌하지 않도록, "완료", "현재 지원", "추후 구현"을 분리해서 씁니다.

## 요청별 Markdown 기록 규칙

기능, 배포 설정, 자동화, agent, skill, 콘텐츠 운영 방식이 의미 있게 바뀌면 `docs/change-records/YYYY-MM-DD-short-topic.md`를 생성하거나 갱신합니다.

변경 기록에는 다음을 포함합니다.

- 사용자 요청과 최종 결과
- 변경 파일과 변경 이유
- 동작/운영 영향과 남은 작업
- 실행한 검증 명령과 결과
- 장기 문서(`README.md`, `spec.md`, `prompt_plan.md`, `docs/project-operation-map.md`, `docs/agent-skill-operating-model.md`) 중 함께 갱신한 항목

단순 질문 답변, 오타 수정, 파일 변경 없는 검증만 수행한 경우에는 change record를 만들지 않아도 됩니다.

## Issue-to-Blog 자동화

GitHub Issues에서 기존 라벨을 사용해 블로그 초안 PR을 만들 수 있습니다.

- `paper review`: `Paper Review` 카테고리 글 생성
- `it news`: `AI` 카테고리 글 생성

관련 파일:

- `.github/workflows/issue-to-blog.yml`
- `.github/workflows/preview-reusable.yml`
- `.github/workflows/preview.yml`
- `.github/ISSUE_TEMPLATE/paper-review.yml`
- `.github/ISSUE_TEMPLATE/it-news.yml`
- `scripts/issue-to-blog/`
- `.codex/agents/paper-review-researcher.md`
- `.codex/agents/it-news-researcher.md`
- `.codex/skills/blog-post-writer/SKILL.md`

운영 경계:

- 기본 운영은 local-first입니다. 유료 AI API를 쓰지 않는 경로는
  `npm run issue-to-blog -- --url <issue-url>` 또는
  `npm run issue-to-blog -- --issue <number> --push`입니다.
- 로컬 실행은 `.tmp/issue-to-blog/<issue-number>/article.json`을 만들고, TODO가 남아 있으면
  로컬 Codex CLI로 해당 JSON만 채우도록 시도합니다. `--no-codex`는 템플릿 생성/검토 전용입니다.
- `--prepare-pr`은 로컬 draft branch까지만 만들고 push하지 않습니다.
- `--push`는 GitHub CLI(`gh`)에 의존하지 않습니다. 일반 `git push` 후 GitHub REST API로
  기존 PR을 찾거나 새 PR을 생성합니다.
- 로컬 PR 생성 인증 순서는 `GITHUB_TOKEN`, `GH_TOKEN`, Git Credential Manager입니다.
  토큰을 찾지 못하면 branch는 push하고 compare URL을 출력합니다.
- `git push`가 가능하더라도 `GITHUB_TOKEN`이 shell 환경 변수에 존재한다는 뜻은 아닙니다.
  Git Credential Manager의 Git 인증과 GitHub REST API 토큰은 별도일 수 있습니다.
- checkout 전에 같은 경로의 untracked 생성 글이 있으면 삭제/덮어쓰기하지 않고
  `.tmp/issue-to-blog/<issue-number>/working-tree-backup-*.md`로 이동합니다.
- 실제 issue-triggered PR 생성은 `APPROVED_AI_PROVIDER=openai`, `OPENAI_API_KEY`,
  `ALLOW_LIVE_AI_PROVIDER=true`가 모두 있을 때만 수행합니다.
- fixture/mock 생성은 테스트와 명시적 dry-run 전용입니다.
- 유료 API 가입, 새 외부 서비스 가입/결제, 로그인/구독 자료 접근은 하지 않습니다.
- 원문 figure를 저장소에 직접 재배포하지 않습니다.
- 생성 PR은 자동 merge하지 않습니다.
- 생성 콘텐츠는 `.tmp/issue-to-blog/<issue-number>/`에 먼저 쓰고 검증 후
  `src/content/posts/`로 복사합니다.
- 생성 Markdown/MDX는 import/export, 임의 JSX, script, event handler, 실행 가능한 raw HTML,
  비허용 컴포넌트를 포함하면 안 됩니다.
- 허용 MDX 컴포넌트는 `Callout`, `ImageCaption`, `Mermaid`, `PlantUML`과
  `src/pages/posts/[slug].astro`에 명시적으로 등록된 전용 다이어그램 컴포넌트입니다.
- 변경 후 `npm run test`, `npm run lint`, `npm run build`로 검증합니다.

시각화:

- 다이어그램은 기본적으로 Mermaid가 아니라 `src/components/` 전용 Astro 컴포넌트와 scoped CSS로 구현합니다.
- Mermaid는 임시적이고 매우 단순한 block/flow 스케치에만 fallback으로 사용합니다. polished blog diagram에는 우선 사용하지 않습니다.
- PlantUML은 별도 리뷰/정적 export가 필요한 복잡한 다이어그램용이며, 기본은 non-runtime source/static export 방식입니다.
- 복잡한 설명형 시각 자료, architecture 비교, timeline, 카드형 비교처럼 정렬/반응형/시각 품질이 중요한 다이어그램은
  반드시 전용 Astro 컴포넌트를 우선 검토합니다.
- 전용 다이어그램 컴포넌트는 `src/pages/posts/[slug].astro`의 MDX component map에 등록한 뒤 포스트에서 사용합니다.
- 블로그 다이어그램 글꼴은 Pretendard 계열로 통일합니다.
- 다이어그램은 본문 안에서 가운데 정렬하고, 데스크톱에서는 가로 스크롤바가 생기지 않도록 크기와 레이아웃을 조정합니다.
  모바일에서만 필요한 경우 가로 스크롤을 허용하되 도형 자체는 중앙에 둡니다.
- 다이어그램 라벨은 본문보다 작은 크기와 짧은 문장으로 작성해 불필요한 줄바꿈을 피합니다.
- 다이어그램 title, label, caption, annotation은 영어로 작성하고 첫 영어 단어를 대문자로 시작합니다.
- 비교 다이어그램은 데스크톱에서 가로 카드 배치, 모바일에서 세로 배치를 기본으로 합니다.
- 연도별 흐름/타임라인은 Mermaid `timeline`을 우선 사용하지 않습니다. 가운데 정렬/수직 정렬/반응형 크기를 보장하는
  전용 Astro timeline 컴포넌트를 사용합니다.
- 관련성이 없는 카드나 영역에는 01/02 같은 번호를 붙이지 않습니다. 번호는 실제 순서나 단계 의미가 있을 때만 사용합니다.
- Impact/비교 표는 본문 배경과 구분되는 header, border, zebra row, dark mode 색상을 적용해 가독성을 확보합니다.
