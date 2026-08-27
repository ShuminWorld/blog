# Change Records

이 디렉터리는 사용자 요청 단위의 의미 있는 변경을 Markdown으로 남기는 곳입니다. 목적은 시간이 지난 뒤에도 왜 바뀌었는지, 어떤 파일이 영향을 받았는지, 무엇을 검증했는지 빠르게 이해하는 것입니다.

## 파일 이름

```text
YYYY-MM-DD-short-topic.md
```

예시:

```text
2026-08-27-visitor-count-and-agent-docs.md
```

## 작성 기준

change record를 남깁니다.

- 새 기능, 배포 설정, 자동화, agent, skill, 콘텐츠 운영 방식이 바뀐 경우
- `README.md`, `spec.md`, `prompt_plan.md`, `AGENTS.md`의 장기 지식이 바뀐 경우
- 사용자 요청을 해결하기 위해 여러 파일을 수정한 경우

남기지 않아도 됩니다.

- 단순 질문 답변
- 오타 1개 수정
- 검증만 실행하고 파일 변경이 없는 경우

## Template

```md
# YYYY-MM-DD Short Title

## User Request

요청을 한두 문장으로 적습니다.

## Outcome

무엇이 최종적으로 가능해졌는지 적습니다.

## Changed Files

| File | Reason |
|------|--------|
| `path` | 변경 이유 |

## Behavior Notes

- 런타임 동작, 운영 영향, 제약을 적습니다.

## Verification

| Command | Result |
|---------|--------|
| `npm run lint` | pass/fail, 주요 warning |

## Follow-up

- 남은 작업이나 배포 시 필요한 수동 설정을 적습니다.
```
