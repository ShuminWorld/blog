# favicon 회로 나무 아이콘 적용

## 사용자 요청과 결과

- 자연을 아끼는 가치관과 기술 블로그 이미지를 함께 담은 회로 나무 아이콘을 브라우저 탭 favicon으로 적용했다.
- 생성된 최종 후보 이미지를 프로젝트 자산으로 보관하고, 브라우저/Apple touch/PWA용 favicon 세트를 만들었다.

## 변경 파일

- `public/images/favicon-circuit-tree.png`: 생성된 최종 후보 원본 이미지를 보관했다.
- `public/favicon.svg`, `public/favicon.ico`: 브라우저 탭에서 사용하는 기본 favicon을 새 아이콘으로 교체했다.
- `public/favicon-16x16.png`, `public/favicon-32x32.png`, `public/favicon-48x48.png`, `public/favicon-96x96.png`: 크기별 PNG fallback을 추가했다.
- `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png`: 모바일/PWA용 아이콘을 추가했다.
- `public/site.webmanifest`: PWA 아이콘 메타데이터를 추가했다.
- `src/layouts/BaseLayout.astro`: favicon, apple touch icon, webmanifest 링크를 head에 등록했다.

## 동작과 운영 영향

- 브라우저 탭, 북마크, 모바일 홈 화면에서 새 회로 나무 아이콘을 사용할 수 있다.
- 기존 Astro 기본 favicon은 더 이상 사용하지 않는다.

## 검증

- `npm run lint`: 통과, 기존 `scripts/issue-to-blog` console warning 27건만 확인
- `npm run build`: 통과, 160개 페이지 빌드와 favicon 링크 포함 확인

## 장기 문서 갱신

- 기능 코드와 공개 자산만 변경했으며 장기 운영 문서 갱신은 필요하지 않다.

## 추가 수정

- 최종 favicon 원본을 나뭇잎 없는 무지개 캐노피와 갈색 회로 줄기 버전으로 교체했다.
- 동일 원본에서 avicon.ico, SVG, PNG, Apple touch icon, PWA icon 세트를 다시 생성했다.
