# 사이트 브랜드명 Shumin World 통일

## 사용자 요청과 결과

- 사용자가 블로그 상단 아이콘 옆 텍스트가 여전히 `Shumin's World`로 표시된다고 알려주었다.
- 전역 브랜드 표기를 `Shumin World`로 통일했다.

## 변경 파일

- `src/components/Header.astro`: 헤더 로고 옆 텍스트를 `Shumin World`로 변경했다.
- `src/components/Footer.astro`: 푸터 저작권 문구의 사이트명을 `Shumin World`로 변경했다.
- `src/layouts/BaseLayout.astro`: 기본 description과 페이지 title suffix를 `Shumin World`로 변경했다.
- `src/pages/rss.xml.ts`: RSS feed title을 `Shumin World`로 변경했다.

## 동작과 운영 영향

- 블로그 상단 브랜드 텍스트와 브라우저 title, RSS title이 같은 브랜드명으로 표시된다.
- 기존 URL, 라우팅, 콘텐츠 구조에는 영향이 없다.

## 검증

- `npm run lint`: 통과, 기존 `scripts/issue-to-blog` console warning 27건만 확인
- `npm run build`: 통과, 160개 페이지 빌드와 Pagefind 인덱싱 확인

## 장기 문서 갱신

- 단순 브랜드 표기 변경이므로 장기 운영 문서 갱신은 필요하지 않다.