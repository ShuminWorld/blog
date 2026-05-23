# Codex 로컬 설정

이 디렉터리는 Shumin's World 저장소에서만 사용하는 Codex workflow를 담습니다.

## 구성

| 경로 | 역할 |
|------|------|
| `.codex/skills/wordpress-migration/` | NAS WordPress 단일 글을 Astro MDX로 이전하는 skill |
| `.codex/agents/wp-reader.toml` | Phase 1. WordPress 원본 글과 참조 이미지 추출 |
| `.codex/agents/content-processor.toml` | Phase 2. 추출 결과를 Astro MDX와 public image 구조로 변환 |
| `.codex/agents/migration-pr.toml` | Phase 3. 변환 결과를 repo에 적용하고 build/PR 진행 |

## 사용 원칙

- WordPress 이전 요청이 아니면 이 workflow를 사용하지 않습니다.
- 각 agent는 자기 phase 범위 밖의 작업을 하지 않습니다.
- 비밀값은 문서, 로그, 최종 답변에 남기지 않습니다.
- `/tmp/wp-migration/`은 단계 간 임시 산출물 공유 위치입니다.
- 최종 repo 반영 전에는 `git status --short`와 `npm run build`를 확인합니다.
