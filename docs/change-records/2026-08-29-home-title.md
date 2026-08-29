# 홈 페이지 브라우저 제목 정리

## 사용자 요청과 결과

- 홈 페이지 브라우저 탭 제목이 `Home | Shumin's World`로 표시되는 문제를 정리했다.
- 홈 페이지에서는 `Shumin's World`만 표시하고, 하위 페이지는 기존처럼 `<페이지 제목> | Shumin's World` 형식을 유지한다.

## 변경 파일

- `src/layouts/BaseLayout.astro`: 공통 페이지 제목 값을 계산해 홈 화면만 사이트 이름 단독으로 렌더링한다.

## 동작과 운영 영향

- 홈 페이지의 `<title>`, Open Graph title, Twitter title이 `Shumin's World`로 통일된다.
- 다른 페이지의 title 형식은 유지된다.

## 검증

- `npm run lint`: 통과, 기존 `scripts/issue-to-blog` console warning 27건만 확인
- `npm run build`: 통과, 160개 페이지 빌드와 Pagefind 인덱싱 확인
- 빌드된 `dist/index.html` title이 `Shumin's World`로 출력되는 것을 확인

## 장기 문서 갱신

- 작은 SEO/UI 문구 변경이므로 장기 운영 문서 갱신은 필요하지 않다.
