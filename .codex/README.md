# Codex 로컬 설정

이 디렉터리는 Shumin's World 저장소에서만 사용하는 Codex workflow, agents, skills를 담습니다.

## 구성

| 경로                                       | 역할                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------- |
| `.codex/skills/wordpress-migration/`       | NAS WordPress 단일 글을 Astro MDX로 이전하는 skill                                    |
| `.codex/skills/blog-post-writer/`          | Paper Review 또는 AI news research JSON을 안전한 Markdown/MDX 초안으로 변환하는 skill |
| `.codex/agents/wp-reader.toml`             | WordPress migration phase 1. 원본 글과 참조 이미지 추출                               |
| `.codex/agents/content-processor.toml`     | WordPress migration phase 2. 추출 결과를 Astro MDX와 public image 구조로 변환         |
| `.codex/agents/migration-pr.toml`          | WordPress migration phase 3. 변환 결과를 repo에 적용하고 build/PR 진행                |
| `.codex/agents/paper-review-researcher.md` | GitHub Issue `paper review` label용 public source research JSON 생성                  |
| `.codex/agents/it-news-researcher.md`      | GitHub Issue `it news` label용 public source research JSON 생성                       |

## 운영 문서

| 문서                                  | 역할                                        |
| ------------------------------------- | ------------------------------------------- |
| `docs/project-operation-map.md`       | 현재 블로그 동작, 배포, 자동화, 조회수 흐름 |
| `docs/agent-skill-operating-model.md` | agent/skill 라우팅과 설계 원칙              |
| `docs/change-records/`                | 요청별 변경 기록                            |

## 사용 원칙

- WordPress 이전 요청은 `.codex/skills/wordpress-migration/SKILL.md`를 기준으로 단계별 agent를 사용합니다.
- Issue-to-blog 요청은 label별 researcher가 JSON을 만들고 `blog-post-writer` skill이 초안을 만듭니다.
- Paper Review researcher는 공개 full text에서 출간 정보와 category를 판단하고, 원본 visual은 재사용 권리가 검증된 경우에만 `allowed`로 표시합니다.
- 각 agent는 자기 phase와 출력 계약 밖의 작업을 하지 않습니다.
- 비밀값은 문서, 로그, 최종 답변에 남기지 않습니다.
- 기능, 배포, agent, skill, 운영 방식이 의미 있게 바뀌면 `docs/change-records/`에 Markdown 기록을 남깁니다.
- 최종 repo 반영 전에는 `git status --short`와 필요한 검증 명령을 확인합니다.
