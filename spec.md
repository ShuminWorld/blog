# Shumin's World - 현재 기능 명세

이 문서는 현재 코드 기준의 기능 명세입니다. 초기 계획과 다르게 구현된 부분은 현재 구현을 기준으로 정리합니다.

## 콘텐츠 모델

포스트는 Astro content collection으로 관리합니다.

```yaml
---
title: '포스트 제목'
date: 2026-03-15
description: 'SEO 설명'
tags: ['programming', 'astro']
category: 'Programming'
subcategory: 'Bomb Lab'
draft: false
cover: '/images/posts/example/cover.png'
---
```

필수 필드:

- `title`
- `date`
- `description`
- `tags`

선택 필드:

- `category`: `AI`, `Computer Architecture`, `Programming`, `Digital Logic`, `NAS`, `Series`, `Paper Review`
- `subcategory`
- `draft`
- `cover`

## 현재 지원 기능

| 기능              | 요구사항                                                                                 | 현재 구현                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 홈 포스트 목록    | 공개 포스트를 최신순으로 표시                                                            | 구현됨. 페이지네이션은 아직 없음                                                                        |
| 포스트 상세       | MDX 렌더링, 코드 하이라이트, 읽기 시간, 이전/다음 글                                     | 구현됨                                                                                                  |
| 목차              | H2/H3 기반 목차                                                                          | 구현됨. xl 이상 화면에서 우측 고정                                                                      |
| 태그 시스템       | 전체 태그, 태그별 목록, 포스트 태그 링크                                                 | 구현됨                                                                                                  |
| 검색              | Pagefind 검색                                                                            | 구현됨. 검색 페이지와 헤더 모달 지원                                                                    |
| 다크모드          | 시스템 설정 감지, 수동 토글, 저장                                                        | 구현됨                                                                                                  |
| 모바일 네비게이션 | 작은 화면 메뉴                                                                           | 구현됨                                                                                                  |
| 댓글              | 포스트별 댓글                                                                            | 구현됨. Giscus 사용                                                                                     |
| SEO               | title, description, canonical, OG, Twitter Card                                          | 구현됨. 실제 도메인 값은 `https://shumin.co.kr` 기준                                                    |
| RSS               | RSS feed                                                                                 | 구현됨                                                                                                  |
| Sitemap           | sitemap 자동 생성                                                                        | 구현됨                                                                                                  |
| Playground        | 기술 카테고리별 탐색                                                                     | 구현됨                                                                                                  |
| Personal          | 개인 글 목록                                                                             | 구현됨. `personal` 태그 기반                                                                            |
| WordPress 이전    | 단일 글 추출, 변환, PR workflow                                                          | Codex skill과 문서로 지원                                                                               |
| PR Preview        | PR별 Cloudflare Pages preview                                                            | GitHub Actions로 구현됨                                                                                 |
| 조회수/방문자 수  | 포스트별 조회수 기록과 표시                                                              | Cloudflare Worker + KV 기반으로 구현됨. KV binding 연결 필요                                            |
| 비공개 글 관리자  | Cloudflare Access 보호 관리자에서 `회고록`, `부동산` 중심 비공개 글 카테고리 관리와 CRUD | `/admin`, `/api/private/*`, Cloudflare D1 기반으로 구현됨. Personal 이동용 MDX 복사 지원                |
| 운영 문서화       | 프로젝트 동작과 agent/skill 운용 기억                                                    | `docs/project-operation-map.md`, `docs/agent-skill-operating-model.md`, `docs/change-records/`로 구현됨 |

## 추후 구현 후보

| 기능                       | 상태      | 메모                                                    |
| -------------------------- | --------- | ------------------------------------------------------- |
| 홈 페이지네이션            | 미구현    | 포스트 수가 늘어난 뒤 우선순위 상승                     |
| 커스텀 도메인 연결         | 미구현    | `astro.config.mjs`의 `site`, `robots.txt` 업데이트 필요 |
| OG 이미지 자동 생성        | 미구현    | 기본 OG 이미지 또는 포스트별 자동 생성 검토             |
| Cloudflare Web Analytics   | 준비됨    | `BaseLayout.astro`에 주석 처리된 스크립트 있음          |
| 이미지 최적화/외부 호스팅  | 미구현    | 콘텐츠 증가 후 Cloudinary 또는 R2 검토                  |
| 소셜 공유 버튼             | 미구현    | 포스트 상세 하단 또는 제목 영역 후보                    |
| 더 풍부한 About 페이지     | 일부 구현 | 자기소개, 기술 스택, 주요 링크 보강 필요                |
| WordPress 콘텐츠 선별 이전 | 진행 중   | `docs/wordpress-migration-status.md` 기준으로 대상 선정 |

## 비기능 목표

| 항목                     | 목표                            |
| ------------------------ | ------------------------------- |
| Lighthouse Performance   | 90점 이상                       |
| Lighthouse SEO           | 100점                           |
| Lighthouse Accessibility | 90점 이상                       |
| LCP                      | 2.5초 이하                      |
| 모바일 가독성            | 최소 16px급 본문, 충분한 줄간격 |

## 구현 원칙

- 포스트/검색/태그/RSS는 build-time static generation을 기본으로 합니다.
- 비공개 글은 D1에만 저장하고 Astro 콘텐츠 컬렉션, Pagefind, sitemap, RSS에는 넣지 않습니다.
- 비공개 글을 공개 Personal 페이지로 옮길 때는 `personal` 태그가 포함된 MDX로 변환한 뒤 `src/content/posts/`에 추가합니다.
- 사용자의 글 읽기 경험을 우선해 조용하고 가독성 높은 UI를 유지합니다.
- 기능 추가보다 콘텐츠 품질, URL/SEO 정확도, 마이그레이션 안정성을 우선합니다.
