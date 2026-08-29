# Project Agents

이 디렉터리의 agents는 Shumin's World 저장소에서 반복되는 독립 작업 단위를 맡습니다. 공통 운영 기준은 `AGENTS.md`와 `docs/agent-skill-operating-model.md`를 따릅니다.

## WordPress Migration Agents

WordPress 이전 workflow는 세 agent로 나뉩니다. 각 agent는 한 phase만 담당합니다.

| Agent | 담당 | 하지 않는 일 |
|-------|------|--------------|
| `wp_reader` | NAS WordPress에서 대상 글, 메타데이터, 참조 이미지를 `/tmp/wp-migration/`으로 추출 | MDX 변환, repo 반영, git 작업 |
| `content_processor` | `/tmp/wp-migration/post.json`을 Astro MDX와 public image 후보로 변환 | NAS 접속, repo 반영, git 작업 |
| `migration_pr` | 변환 결과를 저장소에 적용하고 build 검증, branch/commit/PR 진행 | WordPress 원본 조회, HTML 변환 재수행 |

공통 guardrail은 `AGENTS.md`와 `.codex/skills/wordpress-migration/SKILL.md`를 따릅니다.

## Issue-to-Blog Research Agents

GitHub Issue 기반 초안 생성은 label별 researcher가 정규화된 JSON을 반환하고, `.codex/skills/blog-post-writer/SKILL.md`가 안전한 Markdown/MDX 초안으로 변환합니다.

| Agent | Trigger | Output |
|-------|---------|--------|
| `paper-review-researcher` | Issue label `paper review` | 논문 배경, 동기, 핵심 아이디어, 실험 결과, 참고자료 JSON |
| `it-news-researcher` | Issue label `it news` | 배경, 중요성, 사건, 영향, 요약, 참고자료 JSON |

두 researcher 모두 public/free source만 사용하며 원문 figure를 저장소에 복사하지 않습니다.


## YouTube Summary Agent

YouTube 링크 기반 초안 생성은 `youtube-summary-researcher`가 공개 transcript/caption 또는 사용자 제공 노트를 정규화하고, `.codex/skills/youtube-summary-blog/SKILL.md`가 Astro draft post 작성 기준을 제공합니다.

| Agent | Trigger | Output |
|-------|---------|--------|
| `youtube-summary-researcher` | YouTube URL과 요약 포스트 요청 | 영상 메타데이터, 요약 섹션, 한계, 참고자료 JSON |

공개 transcript나 사용자 제공 노트가 없으면 초안을 만들지 않고 중단합니다. 로그인/유료/비공개/지역 제한 콘텐츠는 우회하지 않습니다.

## 새 Agent 추가 기준

새 agent를 추가할 때는 `docs/agent-skill-operating-model.md`의 독립 agent 설계 원칙을 따릅니다.

- 입력과 출력 경로를 명확히 적습니다.
- 하지 않는 일을 명시합니다.
- 검증 기준을 포함합니다.
- 비밀값과 외부 권한 경계를 적습니다.
- agent 추가 또는 변경 후 `docs/change-records/`에 변경 기록을 남깁니다.
