# WordPress Migration Agents

WordPress 이전 workflow는 세 agent로 나뉩니다. 각 agent는 한 phase만 담당합니다.

| Agent | 담당 | 하지 않는 일 |
|-------|------|--------------|
| `wp_reader` | NAS WordPress에서 대상 글, 메타데이터, 참조 이미지를 `/tmp/wp-migration/`으로 추출 | MDX 변환, repo 반영, git 작업 |
| `content_processor` | `/tmp/wp-migration/post.json`을 Astro MDX와 public image 후보로 변환 | NAS 접속, repo 반영, git 작업 |
| `migration_pr` | 변환 결과를 저장소에 적용하고 build 검증, branch/commit/PR 진행 | WordPress 원본 조회, HTML 변환 재수행 |

공통 guardrail은 `AGENTS.md`와 `.codex/skills/wordpress-migration/SKILL.md`를 따릅니다.
