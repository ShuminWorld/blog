# shumin.co.kr 도메인 전환 준비

## 사용자 요청과 결과

- 기존 공개 주소 `blog.km-hero-lee.workers.dev` 대신 `https://shumin.co.kr`을 블로그 주소로 사용하도록 코드와 문서를 갱신했다.
- DNS와 Cloudflare zone 활성화는 외부 콘솔 작업이 필요하므로, 저장소 안에서는 canonical, sitemap, Worker custom domain route, 문서 기준 URL을 먼저 정리했다.

## 변경 파일

- `astro.config.mjs`: Astro `site` 값을 `https://shumin.co.kr`로 설정해 canonical, sitemap, RSS 기준 URL을 실제 도메인으로 생성한다.
- `public/robots.txt`: Sitemap URL을 `https://shumin.co.kr/sitemap-index.xml`로 변경했다.
- `README.md`: 블로그 주소와 배포 설명을 새 도메인 기준으로 갱신했다.
- `docs/project-operation-map.md`: 운영 지도에 공개 도메인과 URL 생성 기준을 반영했다.
- `spec.md`: SEO 구현 상태를 새 도메인 기준으로 정리했다.
- `prompt_plan.md`: 도메인 관련 완료 항목과 남은 Cloudflare 연결 작업을 분리했다.
- `wrangler.toml`: Worker custom domain route로 `shumin.co.kr`을 추가했다.

## 동작과 운영 영향

- 빌드 산출물의 sitemap, canonical URL, RSS 링크가 `https://shumin.co.kr` 기준으로 생성된다.
- 실제 접속 전환을 완료하려면 Cloudflare에 `shumin.co.kr` zone을 추가하고, 가비아의 권한 네임서버를 Cloudflare가 배정한 네임서버로 교체해야 한다. 가비아 유료 DNS는 필요하지 않다. 현재 WHOIS 기준 권한 네임서버는 가비아(`ns.gabia.co.kr`, `ns1.gabia.co.kr`, `ns.gabia.net`)다.

## 검증

- `npm run lint`: 통과, 기존 `scripts/issue-to-blog` console warning 27건만 확인
- `npm run build`: 통과, `sitemap-index.xml` 생성 확인`r`n- `npx wrangler deploy`: 로컬 `CLOUDFLARE_API_TOKEN` 미설정으로 직접 배포 불가, GitHub Actions 배포 경로로 전환

## 장기 문서 갱신

- `README.md`, `spec.md`, `prompt_plan.md`, `docs/project-operation-map.md`를 함께 갱신했다.