# 비공개 연구 자료 보관 지원

## 요청과 결과

업로드 문헌 자료를 admin의 비공개 카테고리에서 열람하고 main에 배포하는 요청이다.
`연구 자료` 작성 선택지와 수동 D1 가져오기 경로를 추가한다. 실제 자료는 Git에 포함하지 않는다.

## 변경 파일

- `src/pages/admin.astro`: 연구 자료 카테고리 작성 선택지.
- `.gitignore`: 비공개 사용자 첨부 경로 제외.
- `.github/workflows/import-private-post.yml`: main에서만 수동 실행하는 D1 가져오기.
- `scripts/admin/import-private-post.mjs`, 대응 테스트: 매개변수 SQL, 입력 검증, 동일 내용 재시도 및 덮어쓰기 방지.
- `docs/cloudflare-private-admin.md`, `docs/project-operation-map.md`: 운영 경로와 카테고리 문서.

## 개인정보와 운영 경계

- 첨부 HTML은 로컬에서 Markdown으로 변환했다. 32개 논문 제목과 외부 출처 누락이 없음을 검사했다.
- HTML의 스크립트는 실행하거나 admin에 넣지 않는다. 원본 검색/필터 UI는 Markdown 변환에 포함하지 않는다.
- 첨부·변환 본문은 제외 경로에만 보관한다. 공개 콘텐츠·migration·프리뷰 fixture·Actions artifact에 넣지 않는다.
- 운영 저장은 기존 Cloudflare 배포 자격 증명을 사용한다. 중간 전달에 임시 암호화 GitHub Secret이 필요하며, 이 외부 전송은 별도 사용자 승인 후에만 수행한다.
- 기존 Access JWT·관리자 이메일 검사·no-store 정책은 변경하지 않는다.

## 검증과 남은 작업

- 신규 가져오기 테스트 6개를 포함한 전체 62개 테스트, lint, build 통과.
- Markdown 렌더링과 공개 정적 출력 비노출 검사 통과.
- 비로그인 운영 API 요청이 Cloudflare Access로 302 redirect됨을 확인했다.
- 사용자의 임시 GitHub Secret 전송 명시 승인 후 운영 D1 가져오기를 완료했다. 저장된 본문·메타데이터 일치 검증에 통과했으며 임시 Secret 삭제와 부재를 확인했다.

## 운영 반영

- main 기능 릴리스와 Cloudflare 배포 완료.
- 가져오기 run 36505593251: 성공, 비공개 글 ID 3.
- 임시 전송 Secret은 삭제됐다. 실제 문서와 원본 첨부는 공개 Git에 포함하지 않았다.
