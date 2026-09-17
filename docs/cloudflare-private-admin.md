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
- 초기 카테고리 preset: `회고록`, `부동산`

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

| 이름               | 값                                                            |
| ------------------ | ------------------------------------------------------------- |
| `CF_ACCESS_ISSUER` | `https://shumin-private.cloudflareaccess.com`                  |
| `CF_ACCESS_AUD`    | Access application audience tag                               |
| `ADMIN_EMAIL`      | Access 정책에서 허용한 관리자 이메일                          |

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
