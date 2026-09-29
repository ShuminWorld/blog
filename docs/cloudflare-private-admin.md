# Cloudflare Access Private Admin

이 문서는 `/admin` 비공개 글 보관함과 `/api/private/*` Worker API 운영 방법을 정리합니다.
운영 Cloudflare Access 애플리케이션과 D1 database가 연결되어 있으며 main 배포 시
GitHub Actions가 D1 migration을 먼저 적용한 뒤 Worker를 배포합니다.

## 구성 요약

- Markdown 작성 및 열람 UI: `/admin`
- API: `/api/private/posts`, `/api/private/posts/{id}`
- 저장소: Cloudflare D1 `PRIVATE_POSTS_DB`
- 인증: Cloudflare Access가 전달하는 `Cf-Access-Jwt-Assertion` JWT
- 추가 권한 확인: JWT의 `email` claim이 `ADMIN_EMAIL`과 같아야 함
- 기본 카테고리: `회고록`
- 카테고리 작성 선택지: `회고록`, `부동산`, `연구 자료` (목록에는 저장된 글의 카테고리가 표시됨)

비공개 글은 D1에만 저장합니다. `src/content/posts/` Astro 콘텐츠 컬렉션에 쓰지 않으므로
Pagefind, sitemap, RSS, 공개 포스트 상세 페이지에 포함되지 않습니다. `/admin` 페이지도
`noindex` 메타와 sitemap filter로 검색 노출을 피합니다.

Cloudflare Pages PR preview는 정적 `dist`만 배포하므로 Worker API와 D1을 사용하지 않습니다.
대신 `*.pages.dev`의 `/admin`은 `회고록`, `부동산` 예제 글을 브라우저 메모리에 불러옵니다.
프리뷰는 카테고리 필터, 목록, 본문 열람만 제공합니다. 운영 화면에서는 새 비공개 글도 작성할 수 있습니다.

## 새 글 작성

운영 `/admin`에서 `새 글`을 누르면 다음 필드를 입력할 수 있습니다.

- 제목
- 기존 또는 새 카테고리
- 목록에 표시할 설명
- 제목에서 자동 생성되고 직접 수정 가능한 slug
- Markdown 본문

Markdown 입력과 실제 본문 렌더링은 같은 안전 렌더러를 사용합니다. 원시 HTML은 제거하고 링크와
이미지는 `http`, `https`, `mailto`, 사이트 내부 경로만 허용합니다. 저장은 명시적인 `저장` 버튼 또는
`Ctrl+S`/`Cmd+S`로 실행하며, 작성 중 페이지를 벗어나면 브라우저가 저장되지 않은 변경을 경고합니다.

작성 중에는 글 목록을 접어 Markdown 입력과 미리보기가 전체 콘텐츠 폭을 사용합니다. Cloudflare Pages
프리뷰에는 D1 Worker API가 없으므로 새 글 저장이 비활성화됩니다.

## D1 설정

운영 D1 database는 `wrangler.toml`의 `PRIVATE_POSTS_DB` binding에 연결되어 있습니다.

```toml
[[d1_databases]]
binding = "PRIVATE_POSTS_DB"
database_name = "blog-private-posts"
database_id = "f7a692c4-e222-4730-a421-52129fae19c0"
migrations_dir = "migrations"
```

마이그레이션은 테이블을 만드는 `migrations/0001_private_posts.sql`과 관리자 동작 확인용
예제 글 두 건을 추가하는 `migrations/0002_example_private_posts.sql`로 구성됩니다. 예제 글은
`INSERT OR IGNORE`로 추가되므로 같은 마이그레이션을 다시 확인해도 중복되지 않습니다.

main 배포 워크플로가 다음 명령을 실행하므로 운영 migration은 별도로 적용할 필요가 없습니다.
로컬에서 수동 복구가 필요한 경우에만 Cloudflare 인증 후 실행합니다.

```bash
npx wrangler d1 migrations apply blog-private-posts --remote
```

로컬 D1 테스트가 필요하면 remote 없이 적용합니다.

```bash
npx wrangler d1 migrations apply blog-private-posts
```

## Cloudflare Access 설정

Cloudflare Zero Trust에서 self-hosted application을 만들고 최소한 다음 경로를 보호합니다.

- `https://shumin.co.kr/admin*`
- `https://shumin.co.kr/api/private/*`

Access 정책에는 관리자 이메일만 허용합니다. API도 JWT를 직접 검증하므로 Access 설정이
잘못되거나 누락되어도 인증 설정이 없으면 401로 fail-closed 됩니다.

Worker 환경 변수는 `wrangler.toml`의 `[vars]`에 설정되어 있습니다.

| 이름               | 값                                            |
| ------------------ | --------------------------------------------- |
| `CF_ACCESS_ISSUER` | `https://shumin-private.cloudflareaccess.com` |
| `CF_ACCESS_AUD`    | Access application audience tag               |
| `ADMIN_EMAIL`      | Access 정책에서 허용한 관리자 이메일          |

이 값들은 암호나 API 자격 증명이 아니라 JWT 검증 대상 식별값입니다. Cloudflare API token과
account ID 같은 배포 자격 증명은 계속 GitHub Secrets에만 저장합니다.

## API 계약

모든 `/api/private/*` 응답은 JSON이며 `cache-control: no-store`를 사용합니다.

`GET /api/private/posts?limit=100`

- 비공개 글 목록을 `updatedAt` 최신순으로 반환합니다.
- `category=<name>` query를 추가하면 특정 카테고리만 반환합니다.

`GET /api/private/posts/{id}`

- 단일 글 본문을 반환합니다.

`POST /api/private/posts`

- 같은 origin의 `application/json` 요청만 허용합니다.
- `slug`, `title`, `category`, `description`, `content`를 검증한 뒤 D1에 저장합니다.
- 작성자 이메일은 요청 본문을 신뢰하지 않고 검증된 Access JWT의 `email` claim을 사용합니다.
- 성공 시 `201 Created`, 중복 slug는 `409 Conflict`를 반환합니다.

단일 글의 `PUT`, `DELETE` 요청은 `405 Method Not Allowed`와 `Allow: GET`을 반환합니다.

## 검증 체크리스트

배포 전:

```bash
npm test
npm run lint
npm run build
```

운영 확인:

- main 배포 workflow에서 D1 migration과 Worker deploy 성공 확인
- `/admin*`과 `/api/private/*` Cloudflare Access 보호 확인
- Access 로그인 이메일과 `ADMIN_EMAIL` 일치 확인
- `/admin`에서 `회고록`, `부동산` 예제 글 확인
- `/admin`에서 Markdown 새 글 저장 후 목록과 본문에 즉시 반영되는지 확인

## 비공개 자료 가져오기

HTML 문헌 자료는 `contentFormat: html`로 원본 레이아웃을 보존하여 D1에 저장한다. 기본 형식은 Markdown이다. 본문, 원본 파일,
운영 데이터 SQL을 Git·공개 assets·migration·Actions artifact에 넣지 않는다.
`.codex-remote-attachments/`와 `.tmp/`는 Git에서 제외된다. 원본 HTML의 스크립트는 제거하며 admin DOM에 직접 삽입하지 않는다. HTML은 same-origin 권한이 없는 sandbox iframe과 제한적인 CSP로 격리한다. 검색·분류·초기화는 앱에서 제공하는 제한된 스크립트로 동작한다.

운영 Access 세션이나 로컬 Cloudflare 로그인이 없을 때는 수동 전용
`.github/workflows/import-private-post.yml`을 사용할 수 있다.

1. 로컬에서 `{slug, title, category, description, content, contentFormat}` JSON을 준비하고 출처·누락 여부를 확인한다.
2. JSON을 gzip 후 base64로 인코딩하여 임시 GitHub Actions Secret `PRIVATE_POST_IMPORT_GZIP_BASE64`에 저장한다. Workflow input이나 명령행 인수로 본문을 전달하지 않는다.
3. main에서 `Import private admin post`를 수동 실행한다. 기존 Cloudflare 배포 Secrets로 D1에 parameterized INSERT를 실행한다.
4. 스크립트는 저장된 본문과 메타데이터를 읽어 일치 여부를 확인한다. 동일 slug의 동일 내용은 재시도 가능하며, 다른 내용은 기본적으로 덮어쓰지 않고 실패한다. 명시적 교체 시 `expectedContentSha256`에 기존 본문의 SHA-256을 제공하며, 작성자와 기존 본문이 일치할 때만 조건부 UPDATE를 수행한다.
5. 성공 또는 실패 확인 후 임시 Secret을 삭제한다. 로그에는 본문·제목·토큰·원시 API 오류를 출력하지 않는다.

이 workflow는 공개 페이지 배포와 별개다. 글 내용은 D1에만 남으며, 인증·관리자 이메일 확인과
`no-store` 정책은 기존 `/api/private/*`에 그대로 적용된다. 연구 자료는 `연구 자료` 카테고리로 보관한다.
