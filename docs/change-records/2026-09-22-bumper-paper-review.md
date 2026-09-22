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

## 동작과 운영 영향

- 포스트 category는 논문 주제에 맞춰 `Computer Architecture`로 선택했습니다.
- 원본 Figure 이미지는 저장소에 복사하지 않았습니다. 출처와 재구성 사실을 각 Figure caption과
  Reference에 명시했습니다.
- 논문의 mobile workload 이름과 simulator가 비공개라는 재현성 한계를 본문에서 분리해
  설명했습니다.

## 검증

- `visual-verdict`: desktop 및 390px mobile screenshot 기준 94점, pass
- `npm run test`
- `npm run lint`
- `npm run build`
- `git diff --check`
