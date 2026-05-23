---
name: wordpress-migration
description: Migrate a single legacy WordPress post from the Synology NAS WordPress instance into this Astro blog as MDX, including metadata, tags/categories, referenced images, build validation, branch creation, commit, push, and PR creation. Use when the user mentions WordPress migration, legacy posts, NAS WordPress content, importing posts, converting WordPress HTML to Astro MDX, or creating a migration PR.
---

# WordPress Migration

NAS WordPress의 기존 글을 Astro MDX 포스트로 단일 이전할 때 사용하는 Codex skill입니다. 전체 WordPress를 한 번에 복사하지 않고, 공개할 글 하나를 골라 추출, 변환, 검증, PR까지 단계적으로 진행합니다.

## 언제 사용하나

사용자가 다음 주제를 언급하면 이 skill을 사용합니다.

- WordPress migration
- NAS WordPress 콘텐츠
- legacy post 이전
- WordPress HTML을 Astro MDX로 변환
- 이전 PR 생성

## 3단계 workflow

| 단계 | 담당 subagent | 입력 | 출력 |
|------|---------------|------|------|
| 1. 읽기 | `wp_reader` | WordPress post ID, slug, 또는 title | `/tmp/wp-migration/post.json`, 참조 이미지 |
| 2. 변환 | `content_processor` | `post.json`, 복사된 이미지 | Astro MDX, public image 후보 |
| 3. 적용/PR | `migration_pr` | 변환된 MDX와 이미지 | repo 반영, build 검증, branch/commit/PR |

단계별 세부 지침은 필요한 파일만 읽습니다.

- `references/wp-reader.md`: 대상 글 조회, 메타데이터 추출, 참조 이미지 복사
- `references/content-processor.md`: HTML to MDX 변환, frontmatter 생성, 이미지 경로 변환
- `references/migration-pr.md`: repo 적용, build 검증, branch, commit, push, PR

## Subagent 사용 기준

명시적으로 subagent 작업을 요청받았거나 단계 분리가 유용한 경우에 사용합니다.

- `wp_reader`: WordPress에서 원본 데이터만 추출합니다.
- `content_processor`: 추출 결과를 MDX와 public image 구조로만 변환합니다.
- `migration_pr`: 변환 결과를 저장소에 적용하고 PR 준비까지 담당합니다.

각 subagent는 자기 단계 밖의 작업을 하지 않습니다.

## Guardrails

- 대상 post ID, slug, title이 없으면 먼저 사용자에게 물어봅니다.
- 이전 전 WordPress slug와 `src/content/posts/*.md(x)` slug를 비교합니다.
- 이미 같은 slug가 있으면 덮어쓰기 전에 경고하고 확인을 받습니다.
- DB password, token, SSH private key, secret 값은 출력하지 않습니다.
- command error를 요약할 때도 secret은 반드시 redaction합니다.
- 대상 글이 실제로 참조한 이미지만 복사합니다. 전체 uploads 디렉터리는 복사하지 않습니다.
- 임시 산출물은 사용자가 요청하지 않는 한 `/tmp/wp-migration/`에 둡니다.
- 생성 MDX frontmatter는 `src/content.config.ts` 스키마와 맞아야 합니다.
- migration commit 또는 PR 생성 전 `npm run build`를 통과해야 합니다.
- build가 실패하면 PR을 만들지 않습니다.
- branch 변경, SSH/network 읽기, `git push`, `gh pr create`는 사용자가 명시적으로 요청했거나 승인한 경우에만 진행합니다.
- unrelated local changes를 보존합니다. branch, copy, commit, push 전에는 `git status --short`를 확인합니다.

## 완료 보고

이전이 끝나면 다음을 짧게 보고합니다.

- 이전한 글 제목, 날짜, slug
- 생성 또는 적용한 MDX 경로
- 복사/변환한 이미지 수
- 검증 결과
- branch 이름, commit hash, PR URL
