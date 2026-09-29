# Berti MICRO 2022 리뷰

## 요청과 결과

Berti 논문을 읽고 한국어 리뷰와 PR을 작성한다. Publication 목록 및 필수 일곱 섹션을 유지하고 local delta·timeliness·학습·발행·평가를 설명한다.

## 변경 파일과 이유

- `src/content/posts/berti-local-delta-prefetcher-review.mdx`: 직접 만든 시간 예제로 stride와 timely delta를 구분하고, coverage·MSHR 임계값과 결과의 baseline을 명시한다.
- `src/components/BertiReviewFigure.astro`: 원문 메커니즘을 풀어 쓴 개념도와 보고 수치를 새로 그린 그래프. 원본 그림의 재배포 허가는 확인되지 않아 원본 이미지를 복사하지 않는다.
- `src/pages/posts/[slug].astro`, `scripts/issue-to-blog/constants.mjs`: 전용 정적 시각 컴포넌트를 등록한다.
- 데이터는 논문 §IV-C의 SPEC memory-intensive 11.6%, GAP 1.9% IP-stride 대비 향상률을 사용한다. 시뮬레이션을 직접 재현한 결과로 표시하지 않는다.

## 운영 영향

새 공개 콘텐츠를 PR에서 검토한다. 기존 글과 비공개 자료는 변경하지 않는다. 전용 컴포넌트는 이 글에만 사용되며 새로운 의존성은 없다. 장기 운영 문서의 일반 규칙은 바뀌지 않는다.

## 검증

- 공개 본문·발표·프로젝트·artifact 출처 확인, 연구 agent의 사실관계 대조 통과.
- 콘텐츠 안전성, 필수 섹션, 메타데이터 및 시각 자료 출처 검증 통과.
- `npm test`: 67개 통과.
- `npm run lint`, `npm run build`: 통과.
- Edge 브라우저: 1440px 데스크톱 및 390px 모바일에서 가로 넘침·실행 오류 없음. 그림 2개와 그래프 비율 확인.
- 밝은 화면과 다크 모드의 시각 검토 통과. 모바일 세로 흐름, 캡션, 수치와 출처 링크 가독성 확인.
