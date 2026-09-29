# 비공개 HTML 연구 문서 디자인 복원

## 요청과 결과

HTML 문헌 조사 자료를 Markdown으로 변환하면서 제목과 카드·표 레이아웃이 손실된 문제를 해결한다. 원본 HTML과 CSS를 비공개 D1 문서로 보존하고 관리자 화면의 넓은 문서 뷰어에서 표시한다.

## 변경과 운영 영향

- `src/utils/private-document.js`: 원본 스크립트와 이벤트 속성을 제거하고 same-origin 권한이 없는 sandbox iframe과 CSP로 격리한다. 문헌 카드 검색, 분류, 초기화와 높이 조절만 앱의 스크립트로 제공한다.
- `src/pages/admin.astro`: HTML 형식의 문서 뷰어와 목록 복귀를 지원한다. Markdown 글의 기존 표시 방식은 유지한다.
- Worker, migration, importer: Markdown 기본값과 HTML 형식을 구분한다. 기존 본문 SHA-256과 작성자를 확인하는 조건부 교체를 지원한다.
- 비공개 원본과 전송 payload는 Git, 공개 assets, 검색 인덱스와 Actions artifact에 포함하지 않는다.
- `docs/cloudflare-private-admin.md`, `docs/project-operation-map.md`에 형식별 표시와 가져오기 절차를 갱신한다.

## 검증

- Edge 브라우저: 전체 제목, 논문 카드 32개, 검색 결과, 분류·초기화, 목록 복귀 확인.
- 데스크톱 1440px 및 모바일 390px 화면 확인. 페이지 가로 넘침 없음.
- iframe에 `allow-same-origin` 없음 확인. 보안 리뷰에서 blocking issue 없음.
- main 릴리스 `051ee12`: 배포 run `36507944642` 성공, D1 migration 및 Worker deploy 완료.
- 문서 교체 run `36508094824`: `updated id=3`, 저장 본문·형식 검증 성공. 임시 GitHub Secret 삭제 및 부재 확인.

- 최종 로컬 검증: 테스트 67개 통과, npm run lint 및 npm run build 통과. 공개 dist에 비공개 문서 제목·slug 없음 확인.
- 합성 공격 HTML의 script/event/iframe/javascript URL 제거 및 부모 DOM 접근 차단을 Edge에서 확인.
