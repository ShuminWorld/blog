# ICP Paper Review

## 요청과 결과

- 공개 원문을 확보하지 못한 LIBRA 대신 arXiv `2605.15645`를 기존 Bumper 리뷰 형식으로 정리했다.
- 새 글 제목은 공식 논문 제목에 `리뷰`를 붙였고, 주제에 맞춰 `Computer Architecture`로 분류했다.
- Publication, Background, Motivation, Main Idea, Experimental Results, Summary, Reference를 포함한다.
- Proceedings 정보와 arXiv v1 공개일을 구분하고, 간접 접근 예제, 각 하드웨어 역할, 실험 조건, 비교 분모, 한계를 설명한다.
- 원문 v1의 1.6KB/2.1KB 비용 불일치, 표의 byte 합계와 bit 수 차이, DRAM traffic의 percentage-point 해석을 명시했다.

## 변경 파일과 이유

- `src/content/posts/2026-09-22-icp-instruction-correlation-prefetching.mdx`: 상세 한국어 논문 리뷰 추가.
- 이 변경 기록: 출처, 검증 및 공개 범위 기록.
- 임시 출처 메타데이터와 초안은 `.tmp/issue-to-blog/arxiv-2605-15645/`에 준비했다. 실제 GitHub Issue가 없는 직접 URL 요청이므로 Issue 번호를 만들지 않았다.

## 운영 영향과 남은 작업

- 스킬의 출처·재사용권 확인 기준을 적용했다. arXiv 공개 본문 HTML을 사용했으므로 Poppler 설치나 PDF 추출은 필요하지 않았다.
- 원고는 CC BY-NC-SA 4.0이다. 블로그의 비영리 사용 여부를 확인하지 못해 원본 그림을 복제하지 않고 Figure 2/3/8/9 링크를 제공한다.
- `draft: false`는 기존 콘텐츠 검토 흐름에 따른다. 후속 사용자 요청에 따라 `content/icp-paper-review` 브랜치에서 commit·push 후 main 대상 PR로 검토한다. 자동 merge나 main 직접 반영은 하지 않는다.
- 사이트 코드와 운영 방식은 변경하지 않았다. README, spec, prompt_plan, operation map, agent operating model 갱신은 필요하지 않다.
- 시뮬레이션을 재실행하거나 silicon 성능을 검증하지 않았다. 숫자는 공개 arXiv v1에 근거한다.

## 검증

- `npm run test`: 54개 통과.
- `npm run lint`: 통과.
- `npm run build`: 174개 페이지 및 Pagefind 생성 성공. 기존 deprecated Markdown 설정과 큰 bundle 경고가 남아 있다.
- 콘텐츠 안전성, 필수 section, 공개 full text, publication metadata, visual reuse gate 검사 통과.
- 저장 비용 합계 2,191B 및 hybrid 기준 traffic 감소 약 5.66% 계산 확인.
- 빌드된 포스트 route와 주요 본문·Figure 링크 존재 확인.
- 전체 HTML에 TODO가 없는지 검사하던 초안 검증은 기존 layout의 analytics TODO 주석을 발견했다. 포스트 본문만 검사하도록 범위를 수정했으며 기존 주석은 건드리지 않았다.
- 새 레이아웃이나 그림을 추가하지 않았으며 브라우저 기반 시각 검사는 수행하지 않았다.
