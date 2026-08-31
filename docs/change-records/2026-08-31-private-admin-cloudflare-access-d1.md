# 2026-08-31 Private Admin Cloudflare Access D1

## 사용자 요청과 결과

- 요청: Astro 블로그에 Cloudflare Access로 보호되는 개인 글 열람 기능 구현.
- 결과: `/admin` 정적 보관함 UI와 `/api/private/*` 읽기 전용 Worker API를 추가하고, Cloudflare D1의 비공개 글을 `회고록`, `부동산` 중심으로 열람하는 구조를 구현했다.
- 추가 결과: 관리자 기능을 바로 확인할 수 있도록 `회고록`, `부동산` 예제 글을 각각 한 건씩 D1 seed migration에 추가했다.
- 추가 결과: 정적 Cloudflare Pages PR preview에서도 같은 예제 글을 읽기 전용으로 확인할 수 있게 했다.
- 실제 Cloudflare 리소스 생성이나 배포는 수행하지 않았다.

## 변경 파일과 이유

- `src/pages/admin.astro`: Playground와 유사한 비공개 글 카테고리 필터, 목록, 본문 열람 UI 추가.
- `src/utils/private-admin-preview.js`: `*.pages.dev` 전용 예제 글과 프리뷰 모드 판별 로직 추가.
- `src/worker.js`: `Cf-Access-Jwt-Assertion` JWT 서명, issuer, audience, exp/nbf, 이메일 검증과 카테고리 포함 D1 읽기 전용 API 추가.
- `migrations/0001_private_posts.sql`: D1 `private_posts` 테이블, `회고록` 기본 카테고리 필드, 최신순/카테고리 목록 인덱스 추가.
- `migrations/0002_example_private_posts.sql`: 재실행 시 중복되지 않는 `회고록`, `부동산` 관리자 예제 글 추가.
- `wrangler.toml`: 운영 `PRIVATE_POSTS_DB` binding과 Access issuer, audience, 허용 이메일 환경 변수를 연결.
- `.github/workflows/deploy.yml`: main 배포 전에 운영 D1 migration을 자동 적용하도록 구성.
- `package.json`, `package-lock.json`: GitHub Actions가 호환되지 않는 Wrangler 3을 임시 설치하지 않도록 Wrangler 4를 고정.
- `astro.config.mjs`: `/admin`을 sitemap에서 제외.
- `src/layouts/BaseLayout.astro`: 관리자 페이지용 `noindex` 메타 옵션 추가.
- `scripts/worker/private-posts.test.mjs`: fail-closed, Access JWT 검증, mutation 차단 테스트 추가.
- `scripts/admin/private-admin-preview.test.mjs`: 프리뷰 호스트 판별과 예제 데이터 격리 테스트 추가.
- `package.json`: `npm test`가 `scripts/**/*.test.mjs`를 실행하도록 확장.
- `docs/cloudflare-private-admin.md`: D1 migration, Access 애플리케이션, 환경 변수, API 계약 문서 추가.
- `README.md`, `spec.md`, `prompt_plan.md`, `docs/project-operation-map.md`: 현재 기능과 운영 경계 갱신.

## 동작/운영 영향과 남은 작업

- 비공개 글은 D1에만 저장되며 `category`로 분류할 수 있고 `src/content/posts/`에 자동 생성되지 않는다.
- D1 migration 적용 직후 두 예제 글이 보관함 목록에 표시된다.
- PR preview에서는 Worker/D1 없이 브라우저 메모리의 예제 글을 읽기 전용으로 확인한다.
- 웹 화면과 API 모두 작성, 수정, 삭제 기능을 제공하지 않는다.
- 비공개 글 본문은 raw Markdown 대신 GFM 문서로 렌더링하며 raw HTML과 위험한 링크는 차단한다.
- 카테고리는 Playground와 같은 데스크톱 사이드바와 모바일 가로 필터로 한눈에 탐색한다.
- 카테고리 전환 중 sidebar DOM과 본문 높이를 유지하고 sticky containing block을 고정해 필터 위치가 움직이지 않도록 한다.
- 관리자 페이지 소개 문구는 `나만의 공간`으로 표시한다.
- 비공개 글은 Astro 정적 콘텐츠, Pagefind, sitemap, RSS에 포함되지 않는다.
- `/api/private/*`는 인증 설정 누락, JWT 누락, 서명/issuer/audience/email 불일치 시 401로 닫힌다.
- 운영 연결 완료: D1 database와 Access 애플리케이션을 연결했으며 main 배포에서 migration과 Worker 배포를 순차 실행한다.
- 남은 확인: 허용된 이메일로 실제 Access 로그인을 거쳐 두 예제 글이 표시되는지 브라우저에서 확인한다.

## 검증 명령과 결과

- 통과: `npm test`
- 통과: `npm run lint`
- 통과: `npm run build`
- 통과: `npx wrangler deploy --dry-run` (`PRIVATE_POSTS_DB`와 Access 환경 변수 binding 확인)
- 배포 재검증: 첫 실행에서 Action의 기본 Wrangler 3.90.0 호환 오류를 확인하고 Wrangler 4 고정 후 재실행.
- 참고: `npx prettier --write ...`는 `wrangler.toml`에 TOML parser가 없어 종료 코드 2를 반환했지만, 나머지 지정 파일은 포맷 완료.

## 함께 갱신한 장기 문서

- `README.md`
- `spec.md`
- `prompt_plan.md`
- `docs/project-operation-map.md`
- `docs/cloudflare-private-admin.md`
