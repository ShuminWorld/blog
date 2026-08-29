# About 페이지 이름 노출 제거

## 사용자 요청과 결과

- About 페이지에서 개인 이름과 직접적인 이름 표기를 제거했다.
- 페이지 소개는 사람 이름보다 하드웨어와 소프트웨어가 만나는 관심 분야 중심으로 읽히도록 조정했다.

## 변경 파일

- `src/pages/about.astro`: 메타 설명, 히어로 제목, GitHub 버튼 보조 문구, 이미지 대체 텍스트, 하단 섹션 제목을 이름 노출이 적은 문구로 변경했다.

## 동작과 운영 영향

- About 페이지의 시각 구조와 링크 동작은 유지된다.
- GitHub, LinkedIn, Email 링크는 그대로 유지하되 버튼에 표시되는 GitHub 사용자명은 `Profile`로 바뀐다.

## 검증

- `npm run lint`: 통과, 기존 `scripts/issue-to-blog` console warning 27건만 확인
- `npm run build`: 통과, 160개 페이지 빌드와 Pagefind 인덱싱 확인

## 장기 문서 갱신

- 단일 페이지 문구 조정이므로 장기 운영 문서 갱신은 필요하지 않다.