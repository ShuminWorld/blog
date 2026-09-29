# Agent and Skill Operating Model

이 문서는 Shumin's World에서 독립적인 agents와 skills를 어떻게 운용할지 정리합니다. 목적은 사용자가 요청했을 때 Codex가 적절한 실행 표면을 고르고, 결과와 판단 근거를 Markdown으로 남겨 다음 작업자가 이어받을 수 있게 하는 것입니다.

## 운영 목표

- 요청을 먼저 유형화하고, 필요한 agent/skill만 사용합니다.
- 각 agent는 독립적인 입력, 출력, 금지 범위를 가집니다.
- skill은 반복 가능한 workflow와 guardrail을 정의합니다.
- 의미 있는 변경은 `docs/change-records/`에 요청 단위 Markdown으로 남깁니다.
- 장기 지식은 `README.md`, `spec.md`, `prompt_plan.md`, `docs/project-operation-map.md`에 반영합니다.

## 요청 라우팅

| 요청 유형                            | 기본 처리                           | 사용할 문서/skill                                                          |
| ------------------------------------ | ----------------------------------- | -------------------------------------------------------------------------- |
| 일반 버그 수정/기능 추가             | 직접 구현 후 lint/build             | `AGENTS.md`, `docs/project-operation-map.md`                               |
| 현재 동작 설명/원인 조사             | read-only 분석 먼저                 | `$analyze`, `docs/project-operation-map.md`                                |
| 큰 설계/운영 방식 결정               | 계획 문서 또는 합의형 계획          | `prompt_plan.md`, 필요 시 `$plan`/`$ralplan`                               |
| WordPress 단일 글 이전               | 3단계 migration workflow            | `.codex/skills/wordpress-migration/SKILL.md`                               |
| Issue 기반 Paper Review/AI news 초안 | label별 researcher + writer         | `.codex/agents/*-researcher.md`, `.codex/skills/blog-post-writer/SKILL.md` |
| 배포/도메인/Cloudflare 설정          | 운영 문서 갱신 후 구현              | `wrangler.toml`, `astro.config.mjs`, GitHub workflows                      |
| 문서 정리/운영 기억 추가             | 관련 장기 문서와 change record 갱신 | `docs/change-records/README.md`                                            |

## 현재 Agents

| Agent                     | 파일                                       | 입력                                  | 출력                                                         | 범위                        |
| ------------------------- | ------------------------------------------ | ------------------------------------- | ------------------------------------------------------------ | --------------------------- |
| `wp_reader`               | `.codex/agents/wp-reader.toml`             | WordPress post ID/slug/title          | `/tmp/wp-migration/post.json`, 참조 이미지                   | NAS WordPress 읽기 전용     |
| `content_processor`       | `.codex/agents/content-processor.toml`     | `/tmp/wp-migration/post.json`, 이미지 | MDX 후보, public image 후보                                  | 변환만 수행                 |
| `migration_pr`            | `.codex/agents/migration-pr.toml`          | 변환된 MDX와 이미지                   | repo 적용, build 검증, branch/PR                             | repo 반영 단계              |
| `paper-review-researcher` | `.codex/agents/paper-review-researcher.md` | 공개 논문 URL과 선택 메모             | 출간 정보, category 판단, 권리 검증된 visual, reference JSON | public full-text research   |
| `it-news-researcher`      | `.codex/agents/it-news-researcher.md`      | 뉴스 주제/URL                         | 정규화된 JSON                                                | public/free source research |

## 현재 Skills

| Skill                 | 파일                                         | 역할                                                      |
| --------------------- | -------------------------------------------- | --------------------------------------------------------- |
| `wordpress-migration` | `.codex/skills/wordpress-migration/SKILL.md` | NAS WordPress 글을 Astro MDX로 이전하는 3단계 workflow    |
| `blog-post-writer`    | `.codex/skills/blog-post-writer/SKILL.md`    | researcher JSON을 안전한 Astro Markdown/MDX 초안으로 변환 |

직접 논문 리뷰 요청과 Issue 초안 모두 첫 작성부터 핵심 동작/block diagram과 정량 그래프를 자동 선정합니다. 필요하면 Background·Motivation용 그림도 추가하며, 각 그림 옆에 축·정규화 기준 또는 구성요소·동작 단계를 설명합니다. 유용한 그림이 없거나 재사용·재구성이 불가능하면 출처 링크와 이유를 남깁니다. 상세 기준은 `blog-post-writer`의 Automatic figure selection 절을 따릅니다.

Paper Review researcher는 abstract-only 자료로 본문 분석을 완료하지 않습니다. 원본 Figure와
evaluation graph는 재사용 라이선스 또는 명시적 허가 근거가 확인된 경우에만 `allowed`로
표시하며, 그 외에는 `link-only`, `recreate`, `omit`로 넘깁니다. Writer는 이 권리 상태를
검증한 뒤 출처와 라이선스를 Figure 인접 위치 및 Reference에 함께 렌더링합니다.

권리 검증을 통과한 PDF Figure는 Poppler 기반 `npm run extract-paper-figure` helper로
추출합니다. Helper는 페이지, DPI, crop 좌표를 명시적으로 받아 같은 이미지를 재현할 수 있게
하며, 출력 경로를 `tmp/` 또는 `public/images/posts/`로 제한합니다. 구체적인 순서는
`.codex/skills/blog-post-writer/references/pdf-figure-extraction.md`를 따릅니다.

## 독립 Agent 설계 원칙

새 agent를 만들 때는 다음 항목을 반드시 정의합니다.

| 항목           | 설명                                         |
| -------------- | -------------------------------------------- |
| 이름           | machine-readable name과 사람이 읽을 nickname |
| 담당 범위      | 수행할 일과 하지 않을 일                     |
| 입력           | 필요한 파일, URL, JSON, 사용자 파라미터      |
| 출력           | 다음 단계가 소비할 정확한 산출물             |
| 검증           | 완료를 증명하는 명령이나 체크리스트          |
| 비밀/권한 경계 | 출력 금지 정보, push/PR/외부 접근 조건       |
| 변경 기록      | 완료 후 남길 `docs/change-records/` 항목     |

## Skill 설계 원칙

새 skill은 반복 가능한 workflow일 때만 추가합니다.

- 한 번만 할 작업은 일반 문서나 change record로 남깁니다.
- 여러 agent가 공유해야 하는 guardrail이 있으면 skill로 승격합니다.
- skill은 “언제 사용하나”, “입력/출력”, “단계”, “검증”, “완료 보고”를 포함합니다.
- skill이 참조하는 상세 문서는 필요한 파일만 progressive disclosure 방식으로 읽도록 나눕니다.

## Markdown 기억 체계

| 문서                                  | 기억 종류                      | 갱신 조건                               |
| ------------------------------------- | ------------------------------ | --------------------------------------- |
| `README.md`                           | 사람을 위한 현재 기능과 실행법 | 공개 기능, 배포/운영 절차 변경          |
| `spec.md`                             | 현재 구현 명세와 후보 기능     | 기능 상태가 바뀔 때                     |
| `prompt_plan.md`                      | 완료/남은 작업과 권장 순서     | roadmap 상태가 바뀔 때                  |
| `docs/project-operation-map.md`       | 실제 코드 동작 지도            | 라우트, 자동화, 배포, agent 체계 변경   |
| `docs/agent-skill-operating-model.md` | agents/skills 운용 원칙        | agent/skill 추가, 라우팅 변경           |
| `docs/change-records/*.md`            | 요청별 변경 기록               | 의미 있는 코드/문서/운영 변경이 끝날 때 |

## 요청 완료 시 기록 규칙

의미 있는 변경이 있으면 다음 순서로 기록합니다.

1. 변경의 목적과 사용자 요청을 한 문장으로 적습니다.
2. 수정한 파일과 이유를 적습니다.
3. 동작/운영 영향과 남은 작업을 적습니다.
4. 실행한 검증 명령과 결과를 적습니다.
5. 장기 문서 갱신이 필요하면 `README.md`, `spec.md`, `prompt_plan.md`, `docs/project-operation-map.md` 중 해당 문서를 함께 갱신합니다.

사소한 오타, 질문 답변만 있는 경우에는 change record를 만들지 않아도 됩니다. 다만 기능/배포/agent/skill/콘텐츠 운영 방식이 바뀌면 기록합니다.
