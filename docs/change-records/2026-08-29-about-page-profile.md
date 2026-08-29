# GitHub 프로필 기반 About 페이지 개편

## 사용자 요청과 결과

- 사용자가 제공한 GitHub profile 내용을 바탕으로 About 페이지를 더 시각적으로 이해하기 쉽게 개편했다.
- Kyungmin Lee의 하드웨어/소프트웨어 엔지니어링 관심사, SoC 아키텍처, 성능 모델링, 메모리/캐시, HW/SW co-design 중심성을 페이지에 반영했다.
- 관심 분야는 원문의 막대형 표현을 살려 한눈에 비교할 수 있는 시각 막대로 구성했다.

## 변경 파일

- `src/pages/about.astro`: About 페이지를 프로필 히어로, About Me, Interests, Tech Stack, 블로그 안내 섹션으로 재구성했다.

## 동작과 운영 영향

- About 페이지가 블로그의 개인 브랜드와 기술적 방향성을 더 명확히 보여준다.
- 기존 연락 링크는 GitHub, LinkedIn, Email 버튼으로 확장했다.
- 페이지 상단에는 투명 배경 회로 나무 브랜드 아이콘을 사용한다.

## 검증

- `npm run lint`: 통과, 기존 `scripts/issue-to-blog` console warning 27건만 확인
- `npm run build`: 통과, 160개 페이지 빌드와 Pagefind 인덱싱 확인

## 장기 문서 갱신

- 단일 페이지 UI 개편이므로 장기 운영 문서 갱신은 필요하지 않다.
