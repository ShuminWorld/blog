# 헤더 브랜드 아이콘 추가

## 사용자 요청과 결과

- favicon으로 만든 회로 나무 아이콘을 페이지 상단 `Shumin's World` 옆에 표시했다.
- 헤더 로고 영역은 기존처럼 홈 링크로 유지했다.

## 변경 파일

- `src/components/Header.astro`: 브랜드 링크에 투명 배경 favicon 이미지를 추가했다.

## 동작과 운영 영향

- 모든 페이지 상단에서 블로그 이름 옆에 회로 나무 아이콘이 함께 보인다.
- 헤더에서는 큰 원본 이미지 대신 `/favicon-96x96.png`를 사용해 다운로드 비용을 줄였다.

## 검증

- `npm run lint`: 통과, 기존 `scripts/issue-to-blog` console warning 27건만 확인
- `npm run build`: 통과, 160개 페이지 빌드와 Pagefind 인덱싱 확인

## 장기 문서 갱신

- 작은 UI 표시 변경이므로 장기 운영 문서 갱신은 필요하지 않다.
