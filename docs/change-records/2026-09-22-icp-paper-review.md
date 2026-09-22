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

- 최초 작성은 공개 HTML을 사용했다. 후속 요청에서 Poppler 26.01.0 설치 및 비영리 운영을 확인하고 PDF의 Figures 3/8/9를 원본 캡션과 함께 300 DPI로 추출했다.
- 원고는 CC BY-NC-SA 4.0이다. 삽입 그림마다 저자·논문·출처·라이선스·crop 사실을 표시하고 추출 asset에도 같은 라이선스를 유지한다. 재사용 근거와 재현 좌표는 `public/images/posts/icp/provenance.json`에 기록했다.
- `draft: false`는 기존 콘텐츠 검토 흐름에 따른다. 후속 사용자 요청에 따라 `content/icp-paper-review` 브랜치에서 commit·push 후 main 대상 PR로 검토한다. 자동 merge나 main 직접 반영은 하지 않는다.
- 후속 요청으로 `.prose table th/td`를 모두 왼쪽 정렬하도록 CSS와 content style guide를 갱신했다. 기존 Markdown의 오른쪽/가운데 정렬 표시도 화면에서는 왼쪽 정렬로 통일된다. 다른 UI 표는 변경하지 않는다. README, spec, prompt_plan, operation map, agent operating model은 변경하지 않았다.
- 시뮬레이션을 재실행하거나 silicon 성능을 검증하지 않았다. 숫자는 공개 arXiv v1에 근거한다.

## 검증

- `npm run test`: 54개 통과.
- `npm run lint`: 통과.
- `npm run build`: 174개 페이지 및 Pagefind 생성 성공. 기존 deprecated Markdown 설정과 큰 bundle 경고가 남아 있다.
- 콘텐츠 안전성, 필수 section, 공개 full text, publication metadata, visual reuse gate 검사 통과.
- 저장 비용 합계 2,191B 및 hybrid 기준 traffic 감소 약 5.66% 계산 확인.
- 빌드된 포스트 route와 주요 본문·Figure 링크 존재 확인.
- 전체 HTML에 TODO가 없는지 검사하던 초안 검증은 기존 layout의 analytics TODO 주석을 발견했다. 포스트 본문만 검사하도록 범위를 수정했으며 기존 주석은 건드리지 않았다.
- 최초 작성 때는 브라우저 검사를 하지 않았다. Figure 삽입 후 Edge headless로 1440px/390px, light/dark의 네 조합을 검사했다. 84개 table cell 모두 왼쪽 정렬, 수평 overflow 없음, 세 원본 이미지 로딩 및 full-size 링크를 확인했다.

## Figure 및 정렬 후속 개선

- Figure 3의 실선 학습 경로와 점선 prefetch 경로, 중앙 Correlation Table의 역할을 설명했다.
- Figure 8은 SPEC/GAP/Overall 패널과 별도 y축을, Figure 9는 baseline 1.0 및 traffic 비용을 설명한다.
- 원본 Figure 8의 Overall ICP 막대(약 1.49배)가 §V-B의 25.51% 보고와 일치하지 않음을 새로 명시했다. 원본 이미지는 수정하지 않았으며 본문 표는 §V-B 기준이다.
- `scripts/content/content-format.test.mjs`: 표 왼쪽 정렬 회귀 검사.
- `scripts/content/icp-figures.test.mjs`: 원본 PNG 크기·출처·라이선스·본문 삽입·수치 주의문 검사.
- `visual-verdict`로 원본 페이지와 추출 이미지, 브라우저 화면을 비교했다. 모바일의 긴 Figure 8은 축소되므로 기존 full-size 열기 링크로 세부 라벨을 확인한다.
- 후속 변경 검증: `npm run test` 56개 통과, `npm run lint` 경고 없이 통과, `npm run build` 174개 페이지 성공, `git diff --check` 통과. 기존 build의 deprecated 설정 및 큰 bundle 경고는 유지된다.
- 최종 PNG와 provenance는 보존하고 다운로드 PDF, 추출 텍스트, 페이지 렌더 및 중복 crop 임시 파일은 제거했다. 공개 원문과 provenance의 좌표로 재생성할 수 있다.
