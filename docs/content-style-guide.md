# Blog Content Style Guide

이 문서는 사람이 직접 작성하거나 agent/skill이 생성하는 모든 블로그 글의 문장, 제목, 표,
Figure, block diagram, inline code 표기 기준을 정의합니다.

## Paper Review Titles

- 논문 리뷰 포스트의 제목은 `<원문 논문 제목> 리뷰` 형식으로 작성합니다.
- 논문 제목은 번역하거나 설명형 문구로 바꾸지 않고 공식 제목을 그대로 유지합니다.
- `리뷰` 접미사는 한 번만 붙입니다.

## English Capitalization

- 문장이나 목록 항목이 영어로 시작하면 첫 영어 단어를 대문자로 시작합니다.
- H1-H6 heading이 영어 단어 또는 영어 구문으로 시작하면 첫 영어 단어를 대문자로 시작합니다.
- 한국어 뒤에 새 영어 문장이 시작되는 경우에도 같은 규칙을 적용합니다.
- 제품명, 브랜드, 명령어, 패키지명, 코드 식별자는 공식 표기를 보존합니다. 예: `sudoremove`,
  `iPhone`, `eBPF`, `x86`, `npm`, `camelCase`.
- 약어, 수식, 숫자로 시작하는 label은 임의로 변경하지 않습니다. 예: `KDA`, `3:1 Hybrid`.

권장 예시:

- `Attention layer의 변화가 핵심이다.`
- `### KDA: Channel-Wise Gate로 더 세밀하게`
- `sudoremove 채널의 영상`처럼 공식 브랜드 표기는 유지합니다.

피해야 할 예시:

- `attention layer의 변화가 핵심이다.`
- `### KDA: channel-wise gate로 더 세밀하게`

## Tables, Figures, and Block Diagrams

- Markdown/MDX table은 글의 독자, 주제, 주변 본문에 맞춰 한국어 또는 영어로 작성할 수 있습니다.
- 하나의 표 안에서는 header와 설명형 cell의 언어를 가능한 한 일관되게 유지합니다.
- 렌더링된 article table의 header와 cell은 Markdown 정렬 표기와 관계없이 모두 왼쪽 정렬합니다.
- Figure와 block diagram에서 독자가 읽는 title, label, caption, annotation은 영어로 작성합니다.
- 표에서 영어 문장이나 label을 선택한 경우와 모든 시각 자료의 영어 문장 또는 label은 대문자로 시작합니다.
- 모델명, 코드 식별자, 수식, 단위, 숫자는 원래 표기를 유지할 수 있습니다.
- 본문 설명은 계속 Korean-first 원칙을 따릅니다. 영어 전용 규칙은 Figure와 block diagram의
  human-readable content에 적용합니다.

## Paper Figure Display Size

- 논문 그림은 내부 주요 라벨이 데스크톱 본문 글자(기본 16px)와 비슷하게 보이도록 표시 폭을 정합니다. 본문 전체 폭으로 일괄 확대하지 않습니다.
- `ImageCaption`의 `maxWidth`로 그림별 최대 폭을 지정하고 가운데 정렬합니다. 모바일에서는 가용 폭에 맞게 축소합니다.
- 원본 해상도는 유지하고 `expandable`을 사용해 작은 라벨을 확대해서 읽을 수 있게 합니다. 구체적인 폭 산정과 검수 방법은 `.codex/skills/blog-post-writer/SKILL.md`의 Paper figure display size를 따릅니다.

## Inline Code

- Markdown source에서는 inline code를 backtick으로 감쌉니다. 예: `` `npm run build` ``.
- 렌더링된 화면에서는 backtick glyph를 표시하지 않고, inline code의 초록색 글자색과 배경색만
  사용합니다.
- fenced code block에는 이 규칙을 적용하지 않습니다.

## Review Checklist

- 문장과 목록 항목의 첫 영어 단어가 대문자인가?
- heading의 첫 영어 단어 또는 구문이 대문자로 시작하는가?
- 표의 언어가 글의 독자와 문맥에 맞고 표 내부에서 일관적인가?
- Figure/block diagram의 human-readable content가 모두 영어인가?
- 고유명사와 코드 식별자의 공식 casing을 보존했는가?
- inline code의 backtick glyph가 렌더링 결과에 나타나지 않는가?
