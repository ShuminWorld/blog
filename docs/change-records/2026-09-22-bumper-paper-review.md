# Bumper Paper Review Test Post

## 사용자 요청과 결과

IEEE Xplore document 11617789의 논문을 test 대상으로 상세히 분석해 실제 공개 포스트를
작성했습니다. 유료 IEEE 본문을 우회하지 않고 저자 공개 PDF와 University of Edinburgh의
CC BY accepted manuscript를 사용했습니다.

## 변경 파일과 이유

- `src/content/posts/2026-09-22-bumper-commit-aware-unified-cache.mdx`: 논문의 배경,
  motivation, commit-aware hint 전달, replacement policy, hardware 비용, 평가와 한계를
  한국어로 상세히 정리했습니다.
- `src/components/BumperArchitectureDiagram.astro`: 원 논문 Figure 9를 복사하지 않고 핵심
  commit-hint flow를 새로 구성했습니다.
- `src/components/BumperEvaluationDiagram.astro`: 논문이 보고한 평균 speedup, L2C occupancy,
  lifetime, storage overhead를 재구성했습니다.
- `src/pages/posts/[slug].astro`: 두 전용 다이어그램을 MDX component map에 등록했습니다.
- `scripts/content/content-format.test.mjs`: 다이어그램의 사람이 읽는 text가 영어로 유지되는지
  검증합니다.
- `public/images/posts/bumper/figure-1-fdip.png`: CC BY accepted manuscript의 Figure 1을
  고해상도로 추출해 원문 구조를 그대로 보여 줍니다.
- `public/images/posts/bumper/figure-9-bumper-architecture.png`: Bumper의 commit hint 전달
  구조를 설명하는 원문 Figure 9를 캡션과 함께 고해상도로 추출했습니다.
- `.codex/skills/blog-post-writer/SKILL.md`, `.codex/agents/paper-review-researcher.md`,
  `scripts/issue-to-blog/content.mjs`: 이후 논문 리뷰도 `<원문 논문 제목> 리뷰` 형식을
  일관되게 사용하도록 생성 규칙을 강화했습니다.
- `scripts/paper-assets/extract-figure.mjs`: Poppler `pdftoppm`을 이용해 페이지, DPI, crop
  좌표로 논문 Figure PNG를 재현하는 helper를 추가했습니다.
- `.codex/skills/blog-post-writer/references/pdf-figure-extraction.md`: 권리 확인 이후 PDF
  Figure를 찾고, 추출하고, 검수하고, 출처를 표기하는 workflow를 추가했습니다.

## 동작과 운영 영향

- 포스트 category는 논문 주제에 맞춰 `Computer Architecture`로 선택했습니다.
- University of Edinburgh가 accepted manuscript를 CC BY로 공개한 것을 확인한 뒤 Figure 1과
  Figure 9를 재사용했습니다. 각 이미지 바로 아래와 Reference에 원 논문, 저자, 라이선스 근거,
  페이지에서 crop했다는 변경 사항을 명시했습니다.
- Bumper 동작과 평가 요약 Figure는 설명 목적에 맞게 재구성한 컴포넌트를 계속 사용합니다.
- 다음 논문부터 Poppler가 설치되어 있으면 `npm run extract-paper-figure`를 우선 사용합니다.
  현재 환경에는 Poppler가 없어 실제 PDF 변환 실행은 다음 작업에서 확인해야 합니다.
- 논문의 mobile workload 이름과 simulator가 비공개라는 재현성 한계를 본문에서 분리해
  설명했습니다.

## 검증

- `visual-verdict`: desktop 및 390px mobile screenshot 기준 94점, pass
- `npm run test`
- `npm run lint`
- `npm run build`
- `git diff --check`
- `npm run extract-paper-figure -- --help`
- `skill-creator/scripts/quick_validate.py .codex/skills/blog-post-writer`: valid
- Poppler가 아직 설치되지 않아 실제 `pdftoppm` PDF 변환은 다음 논문 작업에서 검증 예정
