# 홈 페이지 타이틀 변경

## 사용자 요청과 결과

- 홈 페이지 타이틀을 `Shumin's World`에서 `Shumin World`로 변경했다.
- 브라우저 탭 title과 홈 화면 상단 H1을 함께 맞췄다.

## 변경 파일

- `src/layouts/BaseLayout.astro`: 홈 페이지의 SEO title 계산 결과를 `Shumin World`로 변경했다.
- `src/pages/index.astro`: 홈 화면 H1을 `Shumin World`로 변경했다.

## 동작과 운영 영향

- 홈 페이지 브라우저 탭과 홈 첫 제목이 `Shumin World`로 표시된다.
- 하위 페이지의 `<페이지 제목> | Shumin's World` 형식은 유지된다.

## 검증

- `npm run lint`: 통과, 기존 `scripts/issue-to-blog` console warning 27건만 확인
- `npm run build`: 통과, 160개 페이지 빌드와 Pagefind 인덱싱 확인
- 빌드된 `dist/index.html`의 `<title>`과 H1이 `Shumin World`로 출력되는 것을 확인

## 장기 문서 갱신

- 작은 UI/SEO 문구 변경이므로 장기 운영 문서 갱신은 필요하지 않다.
