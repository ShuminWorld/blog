# Paper Review Publication And Visual Provenance

## 사용자 요청과 결과

논문 URL 기반 초안에 학회/저널과 출간일을 포함하고, 적절한 category를 판단하며, core
figure와 evaluation graph를 권리 범위 안에서 활용하고, 모든 출처를 Reference에 남기도록
Issue-to-Blog 계약과 검증을 확장했습니다. 기존 Issue 요청 → 생성 PR → Cloudflare Preview →
사람 검토 → `main` merge 흐름은 유지하며 자동 merge는 추가하지 않았습니다.

## 변경 파일과 이유

- `.codex/agents/paper-review-researcher.md`: 공개 full text, 출간 메타데이터, category 판단,
  visual 권리/provenance JSON 계약을 정의했습니다.
- `.codex/skills/blog-post-writer/SKILL.md`: 권리 검증된 visual만 렌더링하고 Figure 인접 출처와
  Reference를 모두 남기도록 작성 규칙을 갱신했습니다.
- `scripts/issue-to-blog/`: publication/category/visual/reference 검증과 Markdown 렌더링,
  생성 PR review checklist를 구현했습니다.
- `.github/ISSUE_TEMPLATE/paper-review.yml`: URL을 필수로 바꾸고 visual/category 선호 입력을
  추가했습니다.
- `README.md`, `.codex/README.md`, `.codex/agents/README.md`,
  `docs/project-operation-map.md`, `docs/agent-skill-operating-model.md`: 현재 운영 계약을
  동기화했습니다.

## 동작과 운영 영향

- Paper Review는 official/arXiv/publisher/project 유형 중 최소 한 개의 공개 full-text source가
  없으면 생성되지 않습니다.
- venue, publication date, public paper URL, category reason이 필수입니다.
- 원본 visual은 `allowed`와 라이선스/허가 증빙 URL이 모두 있을 때만 원격 이미지로
  렌더링합니다. 파일을 저장소에 복제하지 않습니다.
- 생성 PR 본문에서 metadata, category, visual attribution, Preview 확인을 체크합니다.
- GitHub branch protection/ruleset은 저장소 밖 설정이므로 required approval 자체는 이
  변경에서 강제하지 않습니다.

## 검증

- `npm run test`
- `npm run lint`
- `npm run build`
- `skill-creator`의 `quick_validate.py`로 `blog-post-writer` skill 검증
