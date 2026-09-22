# Content Format Guidelines

## 사용자 요청과 결과

- 영어로 시작하는 문장, 목록, heading, Figure label의 첫 글자를 대문자로 쓰는 규칙을 추가했습니다.
- 표는 문맥에 따라 한국어 또는 영어를 선택하고, Figure/block diagram의 human-readable content는 영어로 작성하는 규칙을 추가했습니다.
- inline code의 장식용 backtick glyph를 숨기고 기존 초록색 글자색과 배경색은 유지했습니다.
- `Kimi K3 리포트로 보는 최신 LLM 구조의 흐름` 글의 표, Figure, heading, 본문 casing을 새 기준에 맞췄습니다.
- 해당 글의 수치 중심 사양표는 영어로 유지하고, 설명형 비교·Impact 표는 한국어로 작성해 문맥 기반 선택을 적용했습니다.
- Architecture block diagram은 각 카드의 핵심 동작과 역할을 두 줄로 압축해 text overflow를 제거했습니다.

## 변경 파일과 이유

- `src/content/posts/2026-08-29-kimi-k3-model-architecture-report.md`: 확인 대상 글의 형식을 교정했습니다.
- `src/styles/global.css`: Tailwind Typography가 inline code 앞뒤에 생성하는 backtick을 제거했습니다.
- `docs/content-style-guide.md`: 사람이 읽고 agent/skill이 재사용할 단일 콘텐츠 가이드라인을 추가했습니다.
- `.codex/skills/blog-post-writer/SKILL.md`: Issue-to-blog 생성 글에 새 규칙을 적용합니다.
- `.codex/skills/youtube-summary-blog/SKILL.md`: YouTube 요약 글에 새 규칙을 적용합니다.
- `AGENTS.md`, `README.md`: 장기 운영 문서에서 새 가이드라인을 안내합니다.

## 동작과 운영 영향

- 이후 두 작성 skill이 만드는 글은 Korean-first 본문을 유지하며, 표는 독자와 문맥에 따라 한국어 또는 영어를 선택하고 기술 Figure는 영어로 작성합니다.
- 고유명사, 브랜드, 명령어, 패키지명, 코드 식별자의 공식 casing은 예외로 보존합니다.
- research agent는 정규화된 조사 자료만 만들고 최종 포맷을 결정하지 않으므로 수정하지 않았습니다.

## 검증

- `npm run test`: 44개 테스트 통과
- `npm run lint`: 통과
- `npm run build`: 166개 페이지 및 Pagefind index 생성 통과
- 두 project-local skill의 `quick_validate.py`: 모두 통과
- 대상 글 전체 화면 확인: 표/Figure 렌더링, label 영역, inline-code backtick 제거 확인
- Visual Verdict: 96점, pass
