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

## 후속 요청: Design overview와 핵심 평가 Figure 보강

- Fig. 5의 하드웨어 구조를 기준으로 일반 흐름도를 교체하고 History table, Table of deltas, MSHR, PQ, L1D latency 저장, 주소 변환의 역할을 설명했다.
- 학습 경로와 prefetch 발행 경로를 분리해 실제 정보 이동을 읽을 수 있게 했다.
- 주요 결과로 Fig. 8(single-core speedup)과 Fig. 15(memory hierarchy dynamic energy)를 선정했다. Fig. 8은 Berti 두 집합, Fig. 15는 L1D 기법 세 가지의 명시된 수치를 발췌해 새로 그렸다.
- Fig. 10의 accuracy·timeliness 읽는 법과 원문 링크를 추가했다. 수치가 명시되지 않은 막대는 추정하지 않았다.
- 원본 재배포 권한은 확인되지 않았으므로 그림에는 재구성 및 발췌 범위를 명시한다.
- 변경 파일: 리뷰 MDX, BertiReviewFigure.astro, 이 기록. 장기 운영 규칙 변경 없음.
- 검증: 콘텐츠·출처 검사 통과, npm test 67개 통과. npm run lint와 npm run build 통과. Edge 1440px·390px 및 다크 모드에서 그림 3개, 가로 넘침 없음, 클라이언트 실행 오류 없음 확인. 그래프의 정확한 값과 비교 기준, 설계 경로는 연구 agent 대조 및 시각 검토를 거쳤다.
## 후속 요청: Cycle별 동작 예시

- 설명용 cycle 표 두 개를 추가했다. 첫 표는 demand miss의 latency 측정과 timely delta 학습, 두 번째는 워밍업 후 prefetch 발행·fill·demand hit 피드백을 설명한다.
- 30-cycle 지연, 같은 IP의 접근, history 유지, 변환 성공 등의 가정을 명시했다. 실제 RTL 타이밍이나 실험 trace가 아니며 표의 두 구간은 별도 장면이다.
- 학습 시점 70과 demand 시점 40을 구분했다. 한 번의 관찰만으로 발행하지 않으며, +6의 경계 사례와 다른 delta 후보는 별도 취급한다.
- 변경 파일: 리뷰 MDX와 이 기록. 컴포넌트 및 장기 운영 규칙 변경 없음.
- 검증: 연구 agent의 논리·사실 검토, 콘텐츠 안전성·출처 검사, npm test 67개, npm run lint, npm run build 모두 통과.
## 후속 요청: 원본 Figure 이미지로 교체

- 사용자는 Figure 포함의 의미가 원본 이미지 첨부임을 명확히 했다. 이번 명시적 요청을 우선해 재구성 그림 대신 원본 Fig. 5·8·10·15를 사용한다. 권리자의 별도 허가나 재사용 라이선스가 확인됐다고 주장하지 않는다.
- 저자 공개 PDF에서 300 DPI로 원본 그림과 캡션을 함께 추출했다. 도형·수치·범례를 변경하지 않았고 각 이미지 바로 아래에 논문·저자·원본 페이지·crop 사실을 표시했다.
- ImageCaption의 그림별 maxWidth(34rem/36rem)와 expandable을 사용한다. 원본 speedup 배율 및 energy 축·범례에 맞게 본문을 수정하고 cycle별 예시는 유지했다.
- 사용하지 않는 BertiReviewFigure 컴포넌트 및 등록을 제거했다. 이미지 네 개, 리뷰, component map, allowlist와 이 기록이 변경 대상이다. 공통 skill 및 장기 운영 규칙은 변경하지 않는다.
- 검증: 추출본 네 개의 원본 캡션·범례·축·그림 경계를 직접 확인했다. 콘텐츠·메타데이터·이미지·출처 검사, npm test 67개, npm run lint, npm run build 통과. Edge 1440px·390px·다크 모드에서 이미지 네 개 로드, 가로 넘침 없음, 확대 링크 모두 정상 확인. 데스크톱 표시 폭 544px/576px, 모바일 342px.
## 후속 요청: Figure 6과 테이블 조회 설명

- 원본 Fig. 6을 300 DPI로 추출해 Fig. 5 설명 뒤에 배치했다. 우측 coverage/status 라벨과 원본 캡션을 모두 보존했다.
- History table의 set index·7-bit tag, fully associative delta table의 10-bit IP hash tag, 후보별 delta/coverage/status와 검색 counter를 설명했다.
- History entry 번호를 delta table 인덱스로 사용하지 않고 같은 요청 IP를 기준으로 조회한다는 점을 +8 학습 예시에 연결했다.
- 변경 파일: 리뷰 MDX, public/images/posts/berti/figure-6.png, 이 기록. 공통 컴포넌트·장기 운영 문서 변경 없음.
- 검증: npm test 67개, npm run lint, npm run build, git diff --check 통과. Edge 1440px/390px에서 원본 이미지 로드·가로 넘침 없음·확대 링크 확인, 캡션과 라벨 시각 검토 통과.