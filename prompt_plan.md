# Shumin's World - 구현 이력과 다음 계획

초기 스캐폴딩 계획을 현재 상태 기준으로 정리한 문서입니다. 오래된 Astro 4, Tailwind v3, Docker 배포 계획은 더 이상 기준으로 삼지 않습니다.

## 완료된 기반 작업

- [x] Astro 6 프로젝트 구성
- [x] MDX 통합
- [x] Tailwind CSS v4 통합
- [x] TypeScript/Astro path alias 구성
- [x] ESLint + Prettier 구성
- [x] Astro content collection 스키마 구성
- [x] 샘플/이전 포스트 MDX 추가
- [x] `draft` 제외 로직 적용
- [x] 공통 레이아웃과 SEO 메타 구성
- [x] Header, Footer, PostCard 구성
- [x] Callout, ImageCaption MDX 컴포넌트 구성
- [x] 포스트 상세 페이지 구성
- [x] 태그 목록과 태그별 포스트 페이지 구성
- [x] Pagefind 검색 페이지와 헤더 검색 모달 구성
- [x] 다크모드 토글 구성
- [x] RSS와 sitemap 구성
- [x] Cloudflare 배포 workflow 구성
- [x] PR preview workflow 구성
- [x] WordPress 이전용 Codex skill과 subagent 설정 구성
- [x] 포스트 조회수 표시와 Cloudflare KV 기반 기록 구성
- [x] Cloudflare Access와 D1 기반 읽기 전용 비공개 글 보관함 구성
- [x] 프로젝트 동작 지도와 agent/skill 운영 문서 구성
- [x] 요청별 Markdown 변경 기록 체계 구성
- [x] 공개 도메인을 `https://shumin.co.kr` 기준으로 정리

## 현재 남은 작업

### 콘텐츠

- [ ] About 페이지 내용을 실제 프로필과 링크 중심으로 보강
- [ ] Playground 카테고리별 대표 포스트 확충
- [ ] Personal 공개 기준 정리 후 첫 포스트 작성 또는 이전
- [ ] WordPress 이전 대상 우선순위 선정
- [ ] `docs/wordpress-migration-status.md`를 주기적으로 최신화

### SEO / 배포

- [x] `astro.config.mjs`의 `site` 값을 `https://shumin.co.kr`로 변경
- [x] `public/robots.txt`의 Sitemap URL을 `https://shumin.co.kr`로 변경
- [ ] Cloudflare Workers/Pages에 `shumin.co.kr` 커스텀 도메인 연결
- [ ] 기본 OG 이미지 또는 포스트별 OG 이미지 전략 결정
- [ ] Lighthouse 점검

### 기능

- [ ] 홈 포스트 목록 페이지네이션 또는 필터 추가
- [ ] Cloudflare Web Analytics 활성화
- [x] Cloudflare Access 애플리케이션과 D1 운영 리소스 생성 및 Worker 환경 변수 설정
- [ ] 이미지 최적화/외부 호스팅 전략 결정
- [ ] 소셜 공유 버튼 필요성 검토

## 권장 작업 순서

1. 도메인과 SEO URL 정리
2. About 페이지와 대표 콘텐츠 보강
3. WordPress 글 선별 이전
4. 콘텐츠 수 증가 후 목록/탐색 UX 개선
5. Cloudflare KV binding 연결과 Analytics 활성화
6. 비공개 관리자용 Cloudflare Access/D1 운영 설정
7. agent/skill 추가 시 운영 문서와 change record 갱신

## 검증 기준

- 문서 또는 콘텐츠만 바꾼 경우: frontmatter와 링크를 확인합니다.
- 라우트, 레이아웃, 검색, RSS, sitemap을 바꾼 경우: `npm run lint`와 `npm run build`를 실행합니다.
- 기능, 배포, agent, skill, 운영 방식이 바뀐 경우: `docs/change-records/`에 요청별 Markdown 기록을 남깁니다.
- WordPress 이전 PR을 만들 경우: 반드시 `npm run build`를 통과한 뒤 정확한 migration 파일만 stage합니다.
