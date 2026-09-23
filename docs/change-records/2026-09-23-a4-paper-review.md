# A4 논문 리뷰

## 요청과 결과

- R-Max 리뷰를 보류하고 DOI 10.1145/3695053.3731114의 A4 논문으로 대체했다.
- 공개 arXiv v1 전문을 읽고 Korean-first 리뷰를 작성했다. category는 Computer Architecture, draft는 false이며 PR에서 검토한다.
- 리서치 에이전트가 독립적으로 실험 수치·비교 기준·메커니즘을 확인하고 초안을 검토했다.

## 변경 파일과 이유

- `src/content/posts/a4-llc-management-review.mdx`: LLC/DCA 배경, C1/C2 간섭, A4 정책, 실험 조건과 한계를 설명한다.
- 이 변경 기록: 출처 범위와 검증 근거를 남긴다.

## 출처와 운영 영향

- 정식 DOI: https://doi.org/10.1145/3695053.3731114
- 읽은 공개 전문: https://arxiv.org/html/2506.11329v1
- Crossref published-online의 2025-06-20을 출판일로 사용했다.
- 본문의 51%와 Figure 13(a)의 52% 표기 차이를 명시했다. Figure 8과 Figure 13의 비교 조건을 구분했다.
- 최초 작성에서는 원문 그림을 링크로 안내했고, 후속 요청으로 CC BY 4.0 공개 원고의 Figure 1·2를 포함했다. 논문 실험은 재현하지 않았다.
- 애플리케이션 코드, 의존성, 기존 포스트, 장기 운영 문서는 변경하지 않았다.
- 사용자 리뷰 후 merge가 남아 있다. 자동 merge하지 않는다.

## 검증

- 콘텐츠 출처·메타데이터·안전성·필수 섹션 검사 통과.
- `npm run test`: 56개 통과.
- `npm run lint`: 통과.
- `npm run build`: Astro 및 Pagefind 빌드 통과.
- 리서치 에이전트 검토: 핵심 메커니즘과 수치 확인, 스토리지 작업의 우선순위 재분류 설명 보강.

## 기존 리뷰 형식에 맞춘 수정

- 사용자 요청에 따라 main의 BUMPER·ICP와 기존 브랜치의 Lotus·SSBench 리뷰를 비교했다.
- Publication을 첫 섹션으로 옮기고 서지정보 표를 목록으로 변경했다. 도입은 Publication 뒤와 Background로 정리했다.
- Main Idea의 번호형 소제목을 개념 중심 소제목으로, Reference를 출처 설명이 붙은 비순서 목록으로 통일했다.
- 비교에 필요한 캐시 역할·실험 설정·성능 결과 표와 검증된 기술 내용은 유지했다.
- 콘텐츠 안전성·필수 섹션 검증, Publication 목록·소제목 형식 검사, 생성 HTML 확인과 빌드를 통과했다. 앱 동작 변경이 없어 별도 회귀 테스트는 추가하지 않는다.

## 실험 용어와 Figure 1·2 보강

- DPDK, DPDK-T(Touch), DPDK-NT(Not Touch), X-Mem의 정의와 실험 역할을 첫 사용 전에 설명했다. C1의 X-Mem working set과 L2/LLC 용량 관계를 덧붙였다.
- arXiv의 라이선스 링크가 CC BY 4.0임을 확인했다: https://arxiv.org/abs/2506.11329 → https://creativecommons.org/licenses/by/4.0/.
- 공개 원고 v1 PDF 3쪽에서 저장소 Poppler helper로 Figure 1·2와 원래 캡션을 300 DPI로 추출했다. 내용과 라벨은 수정하지 않았다.
- `public/images/posts/a4/figure-1-directory.png`: 1030×514, crop (210, 340).
- `public/images/posts/a4/figure-2-dma-paths.png`: 1030×828, crop (210, 860).
- 두 PNG를 시각 검수해 원문 라벨과 캡션이 포함되고 인접 본문이 섞이지 않았음을 확인했다.
- 기존 ImageCaption과 확대 링크를 사용하기 위해 .md를 .mdx로 변경했다. slug와 URL은 유지된다. 각 그림에 저자·논문·원본·라이선스·crop 설명을 붙였다.
- Figure 1의 디렉터리와 데이터 way 차이, Figure 2의 메모리/DCA 경로 및 kernel bypass와 DCA의 차이를 설명했다.
- 콘텐츠 안전성 검사, lint, build 통과. 최종 순서 수정 후 56개 test·build 통과. 생성 HTML의 이미지·원본 확대 링크·출처와 배포 이미지 파일을 확인했다.

## 본문 글자 크기에 맞춘 그림 표시

- 사용자 요청: 이미지 내부 텍스트를 본문과 비슷한 크기로 표시하고 blog-post-writer 스킬에도 같은 기준을 반영.
- ImageCaption에 선택적인 maxWidth prop을 추가했다. 값이 없으면 기존 전체 폭 동작을 유지하며, 지정 시 가운데 정렬과 모바일 축소를 지원한다.
- A4 Figure 1·2에 maxWidth="34rem"을 적용했다. 원본 PNG와 확대 링크는 유지한다.
- blog-post-writer/SKILL.md와 PDF 추출 참고 문서에 라벨 크기에 따른 폭 계산·반응형·확대·시각 검수 지침을 추가했다.
- 장기 문서 docs/content-style-guide.md에도 같은 표시 원칙과 스킬 참조를 추가했다.
- 검증: lint와 build 통과. 실제 Edge 브라우저에서 데스크톱 1440px 뷰포트의 그림 폭 544px, 본문 글꼴 16px 확인. 모바일 390px에서는 그림 폭 342px, 좌우 좌표 24–366px로 넘침 없음. 두 그림과 모바일 스크린샷 시각 검수 완료.
