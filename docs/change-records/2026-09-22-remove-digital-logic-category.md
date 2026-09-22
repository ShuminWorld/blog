# Digital Logic 카테고리 제거

## 요청과 결과

- 사용 계획이 없는 `Digital Logic` 카테고리를 제거했다. 재추가는 별도 요청 시 진행한다.
- 현재 포스트에는 해당 category를 사용하는 글이 없어 콘텐츠 재분류는 필요하지 않았다.

## 변경 파일과 이유

- `src/utils/postCategories.ts`: 공통 카테고리 목록과 전용 orange 색상 정의를 제거했다. 사이드바와 Playground가 갱신된 목록을 사용한다.
- `src/content.config.ts`: 프론트매터 허용 category에서 제거했다.
- `scripts/issue-to-blog/constants.mjs`, `.github/ISSUE_TEMPLATE/paper-review.yml`: 자동화 검증과 이슈 선택지를 동일하게 맞췄다.
- `.codex/agents/paper-review-researcher.md`, `.codex/agents/youtube-summary-researcher.md`, `.codex/skills/blog-post-writer/SKILL.md`, `.codex/skills/wordpress-migration/references/content-processor.md`: 글 생성 가이드의 허용 category를 갱신했다.
- `AGENTS.md`, `README.md`, `spec.md`, `docs/project-operation-map.md`, `docs/wordpress-content-review.md`: 현재 지원 카테고리 설명을 갱신했다.

## 운영 영향과 남은 작업

- 새 콘텐츠는 `Digital Logic`을 category로 사용할 수 없다.
- `docs/wordpress-migration-status.md`의 분류, 제목, slug는 과거 WordPress 원본 목록이므로 보존했다.
- 남은 구현 작업은 없다.
- 장기 문서는 `README.md`, `spec.md`, `docs/project-operation-map.md`를 함께 갱신했다.

## 검증

- `npm run test`: 56개 통과, 실패 0개.
- `npm run lint`: 통과.
- `npm run build`: Astro 빌드 및 Pagefind 인덱싱 통과, 174페이지 인덱싱.
- `git diff --check`: 통과.
- 저장소 참조 검색: 운영 코드와 허용 카테고리 안내에서 제거 확인. 원본 WordPress 기록과 이 변경 기록만 유지한다.
