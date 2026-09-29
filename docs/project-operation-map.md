# Project Operation Map

이 문서는 Shumin's World 블로그가 현재 어떻게 동작하는지, 어떤 파일을 먼저 읽어야 하는지 정리한 운영 지도입니다. 구현이 바뀌면 관련 변경 기록과 함께 이 문서를 갱신합니다.

## 핵심 목적

- Astro 6 기반 개인 기술 블로그를 정적 사이트로 생성합니다.
- 글은 `src/content/posts/`의 Markdown/MDX 파일로 관리합니다.
- 검색, 태그, RSS, sitemap, 댓글, 조회수 같은 읽기 경험 중심 기능을 제공합니다.
- 배포는 GitHub Actions와 Cloudflare Workers/Assets 경로를 기준으로 합니다.
- 공개 도메인은 `https://shumin.co.kr`입니다.
- 가비아는 등록기관으로만 유지하고, 권한 DNS는 Cloudflare 무료 DNS로 이전합니다.
- 비공개 글은 Cloudflare D1에만 저장하고 Cloudflare Access로 보호되는 관리자와 Worker API에서만 다룹니다.

## 로컬 실행

| 목적                 | 명령              | 메모                                                       |
| -------------------- | ----------------- | ---------------------------------------------------------- |
| 개발 서버            | `npm run dev`     | 기본 주소는 `http://localhost:4321`                        |
| 정적 빌드            | `npm run build`   | Astro build 후 Pagefind 인덱스를 `dist/pagefind`에 생성    |
| 빌드 결과 미리보기   | `npm run preview` | 검색 UI까지 확인하려면 build 이후 실행                     |
| lint                 | `npm run lint`    | 현재 `scripts/issue-to-blog`의 console warning은 기존 상태 |
| issue-to-blog 테스트 | `npm run test`    | `scripts/issue-to-blog/**/*.test.mjs` 실행                 |

Codex App에서 이 저장소를 다룰 때 프로젝트 실제 위치는 WSL 기준 `/home/shumin/workspace/blog`입니다. Windows에서 보이는 UNC 경로는 `\\wsl.localhost\Ubuntu-26.04\home\shumin\workspace\blog`입니다. Node/Astro/Git 작업은 가능하면 WSL 내부 경로에서 실행합니다.

## 콘텐츠 모델

포스트 스키마는 `src/content.config.ts`가 기준입니다.

| 필드          | 상태             | 설명                                                                          |
| ------------- | ---------------- | ----------------------------------------------------------------------------- |
| `title`       | 필수             | 포스트 제목                                                                   |
| `date`        | 필수             | 날짜, `z.coerce.date()`로 파싱                                                |
| `description` | 필수             | SEO와 카드 설명                                                               |
| `tags`        | 필수 기본값 있음 | 배열, 기본값 `[]`                                                             |
| `category`    | 선택             | `AI`, `Computer Architecture`, `Programming`, `NAS`, `Series`, `Paper Review` |
| `subcategory` | 선택             | Playground 하위 분류에 사용                                                   |
| `draft`       | 선택 기본값 있음 | `true`면 공개 목록과 정적 경로에서 제외                                       |
| `cover`       | 선택             | OG 이미지 후보                                                                |

## 페이지 동작

| 경로                    | 구현 파일                      | 동작                                                               |
| ----------------------- | ------------------------------ | ------------------------------------------------------------------ |
| `/`                     | `src/pages/index.astro`        | 공개 포스트를 최신순으로 표시                                      |
| `/posts/[slug]`         | `src/pages/posts/[slug].astro` | MDX 렌더링, 읽기 시간, 태그, 목차, 이전/다음 글, 댓글, 조회수 표시 |
| `/playground`           | `src/pages/playground.astro`   | category/subcategory 기반 클라이언트 필터 UI                       |
| `/search`               | `src/pages/search.astro`       | build 후 생성되는 Pagefind UI를 동적 import                        |
| `/tags`와 `/tags/[tag]` | `src/pages/tags/`              | 태그 목록과 태그별 포스트 목록                                     |
| `/personal`             | `src/pages/personal.astro`     | `personal` 태그가 있는 공개 포스트 목록                            |
| `/admin`                | `src/pages/admin.astro`        | Cloudflare Access 보호 대상 카테고리별 비공개 글 읽기 전용 보관함  |
| `/rss.xml`              | `src/pages/rss.xml.ts`         | RSS 피드 생성                                                      |

## 공통 UI

| 영역               | 구현 파일                                                          | 메모                                                  |
| ------------------ | ------------------------------------------------------------------ | ----------------------------------------------------- |
| HTML/SEO/dark mode | `src/layouts/BaseLayout.astro`                                     | canonical, OG/Twitter meta, dark mode 초기화          |
| 헤더/검색 모달     | `src/components/Header.astro`                                      | navigation, search modal, theme toggle                |
| 포스트 카드        | `src/components/PostCard.astro`                                    | 홈 목록 카드                                          |
| 댓글               | `src/components/Comments.astro`                                    | Giscus 사용                                           |
| 조회수             | `src/components/ViewCounter.astro`, `src/worker.js`                | `/api/views`와 Cloudflare KV를 사용                   |
| 비공개 관리자      | `src/pages/admin.astro`, `src/worker.js`                           | `/api/private/*`, D1, Cloudflare Access JWT 검증 사용 |
| 다이어그램         | `src/components/*Diagram.astro`, `Mermaid.astro`, `PlantUML.astro` | polished diagram은 전용 Astro 컴포넌트 우선           |

## 조회수 동작

- 브라우저는 포스트 상세에서 `/api/views?path=/posts/{slug}`를 호출합니다.
- 같은 세션에서 같은 포스트는 `sessionStorage`로 1회만 `POST` 증가합니다.
- 서버는 `src/worker.js`의 Cloudflare Worker가 처리합니다.
- 저장소는 `BLOG_VIEWS` KV binding입니다.
- KV가 연결되지 않은 환경에서는 API가 `501`을 반환하고 UI는 숨겨집니다.
- 개인 식별 정보는 저장하지 않고 `views:/posts/{slug}` 형태의 숫자만 저장합니다.

배포 전에 `wrangler.toml`의 주석 처리된 `[[kv_namespaces]]` 블록에 실제 namespace ID를 넣습니다.

## 비공개 글 보관함 동작

- `/admin`은 정적 Astro 페이지이지만 `noindex` 메타를 포함하고 sitemap filter에서 제외됩니다.
- 비공개 글은 `PRIVATE_POSTS_DB` D1 binding의 `private_posts` 테이블에 저장되며 `category`로 분류합니다.
- 기본 카테고리는 `회고록`이고 작성 선택지는 `회고록`, `부동산`, `연구 자료`입니다. 목록 카테고리는 저장된 글에서 생성됩니다.
- `/admin`은 Markdown 원문과 실시간 미리보기로 새 글 작성을 지원하며 `POST /api/private/posts`로 D1에 저장합니다.
- 관리자 UI의 기존 글 수정과 삭제는 아직 제공하지 않습니다. 승인된 수동 importer는 기존 본문 SHA-256을 확인하는 조건부 교체를 지원합니다.
- `content_format=html` 문서는 원본 CSS를 유지하는 격리 iframe에서 표시하며, 원본 스크립트는 제거하고 검색·분류 기능만 앱에서 제공합니다.
- `/api/private/*`는 `Cf-Access-Jwt-Assertion` JWT의 RS256 서명, issuer, audience, exp/nbf,
  `email` claim을 검증합니다.
- `ADMIN_EMAIL`과 JWT 로그인 이메일이 일치해야 요청을 처리합니다.
- `PRIVATE_POSTS_DB`, `CF_ACCESS_ISSUER`, `CF_ACCESS_AUD`, `ADMIN_EMAIL` 중 하나라도 없으면
  API는 401로 fail-closed 됩니다.
- 설정 절차와 migration 적용은 `docs/cloudflare-private-admin.md`를 기준으로 합니다.
- D1 글은 Astro content collection이 아니므로 공개 포스트 경로, Pagefind, sitemap, RSS에 포함되지 않습니다.

## 배포 동작

| 경로        | 기준 파일                                               | 동작                                                                                            |
| ----------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| main 배포   | `.github/workflows/deploy.yml`                          | `npm ci`, `npm run build`, `wrangler deploy`                                                    |
| PR preview  | `.github/workflows/preview.yml`, `preview-reusable.yml` | PR별 Cloudflare preview 생성. `/admin`은 D1 대신 브라우저 메모리 예제를 사용                    |
| Worker 설정 | `wrangler.toml`                                         | `dist`를 assets로 서빙하고 `/api/*`는 Worker 우선 실행, `shumin.co.kr` custom domain route 포함 |
| 도메인 설정 | `astro.config.mjs`, `public/robots.txt`                 | canonical, sitemap, RSS 기준 URL을 `https://shumin.co.kr`로 생성                                |

## Issue-to-Blog 자동화

- GitHub Issue label `paper review` 또는 `it news`가 트리거입니다.
- 연구 결과는 `.codex/agents/paper-review-researcher.md` 또는 `.codex/agents/it-news-researcher.md`의 JSON 계약을 따릅니다.
- 작성 단계는 `.codex/skills/blog-post-writer/SKILL.md`가 안전한 Markdown/MDX 초안을 생성하는 기준입니다.
- Paper Review는 URL을 기준으로 공개 full text, 학회/저널, 출간일/상태를 확인하며, 논문 내용에 따라 허용된 category를 선택합니다.
- 원본 core figure/evaluation graph는 라이선스 또는 명시적 허가 근거가 있는 경우에만 Preview에 원격 이미지로 포함하고, Figure 바로 아래와 Reference에 출처를 남깁니다.
- 권리 근거가 불명확한 Figure는 `link-only`, `recreate`, `omit` 중 하나로 처리합니다.
- 로컬 실행은 `npm run issue-to-blog -- --url <issue-url>` 또는 `npm run issue-to-blog -- --issue <number> --push`입니다.
- 생성물은 먼저 `.tmp/issue-to-blog/<issue-number>/`에 생기고 검증 후 `src/content/posts/`로 복사됩니다.
- 생성 PR의 Preview와 review checklist를 사람이 확인한 뒤 merge하며 자동 merge는 하지 않습니다.

## WordPress 이전 자동화

- 스킬 기준은 `.codex/skills/wordpress-migration/SKILL.md`입니다.
- 단계별 agent는 `.codex/agents/wp-reader.toml`, `content-processor.toml`, `migration-pr.toml`입니다.
- 임시 산출물은 `/tmp/wp-migration/`을 사용합니다.
- 전체 uploads 복사가 아니라 대상 글이 참조한 이미지만 이전합니다.

## 변경 시 갱신해야 할 문서

| 변경 유형                         | 같이 갱신할 문서                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| 라우트/콘텐츠 모델 변경           | `docs/project-operation-map.md`, `spec.md`                                           |
| 배포/도메인/Cloudflare 설정 변경  | `docs/project-operation-map.md`, `README.md`, `prompt_plan.md`                       |
| agent 또는 skill 추가/수정        | `docs/agent-skill-operating-model.md`, `.codex/README.md`, `.codex/agents/README.md` |
| 기능 완료/삭제                    | `README.md`, `spec.md`, `prompt_plan.md`                                             |
| 사용자 요청 단위의 의미 있는 변경 | `docs/change-records/` 아래 새 Markdown 기록                                         |
