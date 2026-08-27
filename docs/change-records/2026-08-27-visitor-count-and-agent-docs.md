# 2026-08-27 Visitor Count and Agent Docs

## User Request

방문자 수 같은 것을 기록되도록 만들고, 이후 독립적인 agents와 skills를 운용하면서 요청별 업데이트 내용을 Markdown으로 남길 수 있는 구조를 원했다.

## Outcome

- 포스트 상세 페이지에 조회수 표시를 추가했다.
- Cloudflare Worker `/api/views` API와 KV 기반 저장 흐름을 추가했다.
- 프로젝트 동작 지도, agent/skill 운영 모델, 요청별 change record 규칙을 문서화했다.

## Changed Files

| File | Reason |
|------|--------|
| `src/components/ViewCounter.astro` | 포스트 상세에서 조회수를 조회하고 세션당 1회 증가시키는 클라이언트 컴포넌트 추가 |
| `src/worker.js` | `/api/views` GET/POST API와 Cloudflare KV 저장 로직 추가 |
| `src/pages/posts/[slug].astro` | 포스트 헤더에 조회수 컴포넌트 연결 |
| `wrangler.toml` | Worker script, assets binding, `/api/*` Worker-first routing 설정 추가 |
| `README.md` | 조회수 기능과 KV 설정 방법 반영 |
| `docs/project-operation-map.md` | 현재 블로그 동작, 배포, 자동화, 조회수 흐름을 한 문서로 정리 |
| `docs/agent-skill-operating-model.md` | agents/skills 라우팅, 설계 원칙, Markdown 기억 체계 정의 |
| `docs/change-records/README.md` | 요청별 변경 기록 작성 규칙과 템플릿 추가 |
| `docs/change-records/2026-08-27-visitor-count-and-agent-docs.md` | 이번 요청의 변경 이력 기록 |
| `spec.md` | 조회수 기능 상태를 현재 구현에 맞게 갱신 |
| `prompt_plan.md` | 완료/남은 작업 목록에 조회수와 운영 문서 체계 반영 |
| `AGENTS.md` | future agent가 요청별 Markdown 기록 규칙을 따르도록 프로젝트 문서 규칙 추가 |
| `.codex/README.md` | `.codex` 범위를 WordPress 이전뿐 아니라 issue-to-blog/운영 문서와 연결 |
| `.codex/agents/README.md` | 현재 agent 목록과 역할을 최신화 |

## Behavior Notes

- 조회수는 `BLOG_VIEWS` KV binding이 연결된 Cloudflare 배포 환경에서 기록된다.
- KV가 없는 환경에서는 `/api/views`가 비활성화되고 UI는 자동으로 숨겨진다.
- 같은 브라우저 세션에서 같은 포스트는 한 번만 증가한다.
- change record는 의미 있는 변경에만 남기며, 단순 질문 답변에는 만들지 않는다.

## Verification

| Command | Result |
|---------|--------|
| `npm run lint` | 통과. 기존 `scripts/issue-to-blog` console warning 27개만 확인 |
| `npm run build` | 통과. Astro 160 pages와 Pagefind index 생성 확인 |
| `node --check src/worker.js` | 통과 |
| mock KV API test | `GET 0`, `POST 1`, `GET 1` 흐름 확인 |

## Follow-up

- Cloudflare 배포 전에 `npx wrangler kv namespace create BLOG_VIEWS`로 KV namespace를 만들고 `wrangler.toml`에 실제 ID를 넣는다.
- `shumin.co.kr` 연결 시 `astro.config.mjs`의 `site`와 `public/robots.txt`의 sitemap URL을 갱신한다.
- agent나 skill이 추가되면 `docs/agent-skill-operating-model.md`, `.codex/README.md`, `.codex/agents/README.md`를 함께 갱신한다.
