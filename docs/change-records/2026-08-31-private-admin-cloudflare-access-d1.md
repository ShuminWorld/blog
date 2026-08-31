# 2026-08-31 Private Admin Cloudflare Access D1

## 사용자 요청과 결과

- 요청: Astro 블로그에 Cloudflare Access로 보호되는 개인 글 관리자 기능 구현.
- 결과: `/admin` 정적 관리자 UI와 `/api/private/*` Worker API를 추가하고, Cloudflare D1에 비공개 글을 `회고록`, `부동산` 중심으로 저장하는 구조를 구현했다.
- 추가 결과: 공개 `Personal` 페이지로 옮길 수 있도록 `personal` 태그가 포함된 MDX 복사 기능을 관리자에 추가했다.
- 추가 결과: 관리자 기능을 바로 확인할 수 있도록 `회고록`, `부동산` 예제 글을 각각 한 건씩 D1 seed migration에 추가했다.
- 추가 결과: 정적 Cloudflare Pages PR preview에서도 같은 예제 글과 메모리 기반 CRUD를 확인할 수 있게 했다.
- 실제 Cloudflare 리소스 생성이나 배포는 수행하지 않았다.

## 변경 파일과 이유

- `src/pages/admin.astro`: 비공개 글 카테고리 필터, 작성, 목록, 열람, 수정, 삭제 UI와 Personal 이동용 MDX 복사 기능 추가.
- `src/utils/private-admin-preview.js`: `*.pages.dev` 전용 예제 글과 프리뷰 모드 판별 로직 추가.
- `src/worker.js`: `Cf-Access-Jwt-Assertion` JWT 서명, issuer, audience, exp/nbf, 이메일 검증과 카테고리 포함 D1 CRUD API 추가.
- `migrations/0001_private_posts.sql`: D1 `private_posts` 테이블, `회고록` 기본 카테고리 필드, 최신순/카테고리 목록 인덱스 추가.
- `migrations/0002_example_private_posts.sql`: 재실행 시 중복되지 않는 `회고록`, `부동산` 관리자 예제 글 추가.
- `wrangler.toml`: 운영 D1 생성 후 활성화할 `PRIVATE_POSTS_DB` binding 주석 블록 추가.
- `astro.config.mjs`: `/admin`을 sitemap에서 제외.
- `src/layouts/BaseLayout.astro`: 관리자 페이지용 `noindex` 메타 옵션 추가.
- `scripts/worker/private-posts.test.mjs`: fail-closed, payload 검증, Access JWT 검증 테스트 추가.
- `scripts/admin/private-admin-preview.test.mjs`: 프리뷰 호스트 판별과 예제 데이터 격리 테스트 추가.
- `package.json`: `npm test`가 `scripts/**/*.test.mjs`를 실행하도록 확장.
- `docs/cloudflare-private-admin.md`: D1 migration, Access 애플리케이션, 환경 변수, API 계약 문서 추가.
- `README.md`, `spec.md`, `prompt_plan.md`, `docs/project-operation-map.md`: 현재 기능과 운영 경계 갱신.

## 동작/운영 영향과 남은 작업

- 비공개 글은 D1에만 저장되며 `category`로 분류할 수 있고 `src/content/posts/`에 자동 생성되지 않는다.
- D1 migration 적용 직후 두 예제 글이 관리자 목록에 표시되며, 운영자가 자유롭게 수정하거나 삭제할 수 있다.
- PR preview에서는 Worker/D1 없이 브라우저 메모리로 같은 흐름을 확인하며, 새로고침하면 초기 예제로 돌아간다.
- 공개 전환이 필요한 글은 `Personal MDX 복사`로 frontmatter 포함 MDX를 만든 뒤 `src/content/posts/`에 추가한다.
- 비공개 글은 Astro 정적 콘텐츠, Pagefind, sitemap, RSS에 포함되지 않는다.
- `/api/private/*`는 인증 설정 누락, JWT 누락, 서명/issuer/audience/email 불일치 시 401로 닫힌다.
- 남은 운영 작업: D1 database 생성, `wrangler.toml` D1 블록 활성화와 `database_id` 교체, migration remote 적용, Cloudflare Access 앱/정책 설정, Worker 환경 변수 설정.

## 검증 명령과 결과

- 통과: `npm test`
- 통과: `npm run lint`
- 통과: `npm run build`
- 참고: `npx prettier --write ...`는 `wrangler.toml`에 TOML parser가 없어 종료 코드 2를 반환했지만, 나머지 지정 파일은 포맷 완료.

## 함께 갱신한 장기 문서

- `README.md`
- `spec.md`
- `prompt_plan.md`
- `docs/project-operation-map.md`
- `docs/cloudflare-private-admin.md`
