# 비공개 관리자 Markdown 새 글 작성

## 사용자 요청과 결과

`/admin`에서 카테고리와 제목 등을 입력해 나만의 글을 작성할 수 있도록 새 글 작성 기능을 추가했다.
본문은 기존 비공개 글 저장 형식과 동일하게 Markdown 원문으로 D1에 저장하며, 입력 화면 옆에서 실제
렌더링 결과를 실시간으로 확인할 수 있다.

## 변경 파일과 이유

- `src/pages/admin.astro`: 새 글 버튼, 메타데이터 입력, Markdown 편집기, 실시간 미리보기, 저장되지 않은 변경 경고 추가
- `src/worker.js`: Access 인증을 통과한 `POST /api/private/posts`와 입력 검증, D1 저장 추가
- `scripts/worker/private-posts.test.mjs`: 정상 생성, 검증된 작성자 이메일, 교차 출처 차단 테스트 추가
- `README.md`: 비공개 글 보관함의 작성 지원 상태 반영
- `docs/cloudflare-private-admin.md`: 작성 UI와 API 계약, 운영 확인 절차 추가
- `docs/project-operation-map.md`: 관리자 쓰기 경로와 현재 수정/삭제 미지원 상태 반영

## 동작 및 운영 영향

- 운영 도메인의 Cloudflare Access 관리자만 새 비공개 글을 저장할 수 있다.
- 카테고리는 기존 값을 선택하거나 새 이름을 입력할 수 있다.
- slug는 제목에서 자동 생성되며 저장 전에 수정할 수 있다.
- 원시 HTML은 기존 Markdown 안전 렌더러에서 제거된다.
- 작성자 이메일은 클라이언트 입력이 아니라 검증된 Access JWT에서 기록된다.
- Cloudflare Pages 프리뷰는 D1 API가 없으므로 계속 읽기 전용이다.
- 기존 글 수정과 삭제는 이번 범위에 포함하지 않았다.

## 검증

- `npm test`: 41개 테스트 통과
- `npm run build`: 166개 페이지와 Pagefind 인덱스 생성 성공
- 1600px 편집 화면 시각 판정: 95점, `pass`

## 함께 갱신한 장기 문서

- `README.md`
- `docs/cloudflare-private-admin.md`
- `docs/project-operation-map.md`
