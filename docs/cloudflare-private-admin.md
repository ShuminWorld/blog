# Cloudflare Access Private Admin

이 문서는 `/admin` 비공개 글 관리자와 `/api/private/*` Worker API 운영 방법을 정리합니다.
실제 Cloudflare 리소스 생성과 배포는 이 저장소 변경에 포함하지 않습니다.

## 구성 요약

- 관리자 UI: `/admin`
- API: `/api/private/posts`, `/api/private/posts/{id}`
- 저장소: Cloudflare D1 `PRIVATE_POSTS_DB`
- 인증: Cloudflare Access가 전달하는 `Cf-Access-Jwt-Assertion` JWT
- 추가 권한 확인: JWT의 `email` claim이 `ADMIN_EMAIL`과 같아야 함
- 기본 카테고리: `회고록`
- 초기 카테고리 preset: `회고록`, `부동산`

비공개 글은 D1에만 저장합니다. `src/content/posts/` Astro 콘텐츠 컬렉션에 쓰지 않으므로
Pagefind, sitemap, RSS, 공개 포스트 상세 페이지에 포함되지 않습니다. `/admin` 페이지도
`noindex` 메타와 sitemap filter로 검색 노출을 피합니다.

공개 `Personal` 페이지로 옮길 글은 관리자에서 `Personal MDX 복사`를 눌러 frontmatter가 포함된
MDX를 만든 뒤 `src/content/posts/{slug}.mdx`로 추가합니다. `/personal`은 `personal` 태그가
있는 공개 포스트만 보여주므로, 복사되는 MDX에는 `tags: ["personal", "<private-category>"]`가
포함됩니다.

Cloudflare Pages PR preview는 정적 `dist`만 배포하므로 Worker API와 D1을 사용하지 않습니다.
대신 `*.pages.dev`의 `/admin`은 `회고록`, `부동산` 예제 글을 브라우저 메모리에 불러옵니다.
프리뷰에서 작성, 수정, 삭제를 시험할 수 있지만 변경 내용은 페이지 새로고침 시 초기화됩니다.

## D1 설정

운영자가 Cloudflare 계정에서 D1 database를 만든 뒤 `wrangler.toml`의 주석 처리된 블록을
uncomment하고 placeholder를 교체합니다.

```toml
[[d1_databases]]
binding = "PRIVATE_POSTS_DB"
database_name = "blog-private-posts"
database_id = "REPLACE_WITH_D1_DATABASE_ID"
migrations_dir = "migrations"
```

마이그레이션은 테이블을 만드는 `migrations/0001_private_posts.sql`과 관리자 동작 확인용
예제 글 두 건을 추가하는 `migrations/0002_example_private_posts.sql`로 구성됩니다. 예제 글은
`INSERT OR IGNORE`로 추가되므로 같은 마이그레이션을 다시 확인해도 중복되지 않습니다.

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

Worker 환경 변수:

| 이름               | 값                                                            |
| ------------------ | ------------------------------------------------------------- |
| `CF_ACCESS_ISSUER` | Access issuer. 예: `https://<team-name>.cloudflareaccess.com` |
| `CF_ACCESS_AUD`    | Access application audience tag                               |
| `ADMIN_EMAIL`      | 관리자 로그인 이메일                                          |

Cloudflare dashboard 또는 Wrangler secret/vars로 값을 설정합니다. 민감한 값은 저장소에
커밋하지 않습니다.

```bash
npx wrangler secret put CF_ACCESS_ISSUER
npx wrangler secret put CF_ACCESS_AUD
npx wrangler secret put ADMIN_EMAIL
```

## API 계약

모든 `/api/private/*` 응답은 JSON이며 `cache-control: no-store`를 사용합니다.

`GET /api/private/posts?limit=100`

- 비공개 글 목록을 `updatedAt` 최신순으로 반환합니다.
- `category=<name>` query를 추가하면 특정 카테고리만 반환합니다.

`POST /api/private/posts`

```json
{
  "title": "제목",
  "slug": "private-note",
  "category": "회고록",
  "description": "짧은 설명",
  "content": "Markdown 본문"
}
```

`GET /api/private/posts/{id}`

- 단일 글 본문을 반환합니다.

`PUT /api/private/posts/{id}`

- `title`, `slug`, `category`, `description`, `content`를 수정합니다.

`DELETE /api/private/posts/{id}`

- 단일 글을 삭제합니다.

## 검증 체크리스트

배포 전:

```bash
npm test
npm run lint
npm run build
```

운영 전:

- `wrangler.toml`의 `database_id` 교체
- D1 migration remote 적용
- `/admin*`과 `/api/private/*` Cloudflare Access 보호
- Worker 환경 변수 `CF_ACCESS_ISSUER`, `CF_ACCESS_AUD`, `ADMIN_EMAIL` 설정
- Access 로그인 이메일과 `ADMIN_EMAIL` 일치 확인
