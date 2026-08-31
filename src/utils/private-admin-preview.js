const PREVIEW_UPDATED_AT = '2026-08-31T00:00:00.000Z';

const previewPosts = [
  {
    id: -1,
    slug: 'example-retrospective-blog-renewal',
    title: '[예제] 2026년 여름, 블로그를 다시 정비하며',
    category: '회고록',
    description: '블로그를 다시 운영하면서 배운 점과 다음 계획을 정리한 회고록 예제입니다.',
    content: `# 2026년 여름, 블로그를 다시 정비하며

> 이 글은 비공개 관리자 기능을 확인하기 위한 회고록 예제입니다. 자유롭게 수정하거나 삭제해도 됩니다.

## 다시 기록을 시작한 이유

한동안 글을 쓰지 않으면서 배운 내용을 다시 찾는 데 시간이 오래 걸렸습니다. 짧더라도 그날 이해한 내용을 남겨 두면 미래의 나에게 좋은 출발점이 된다는 사실을 다시 느꼈습니다.

이번 정비에서는 글을 많이 쓰는 것보다 꾸준히 관리할 수 있는 환경을 만드는 데 집중했습니다. 공개하기 전 생각을 충분히 다듬을 수 있도록 비공개 공간도 마련했습니다.

## 이번에 배운 점

- 작은 개선도 기록하면 다음 작업의 기준이 됩니다.
- 공개 글과 개인 메모는 목적에 맞게 분리하는 편이 편합니다.
- 기능만 만드는 것보다 운영 방법을 함께 문서화해야 오래 사용할 수 있습니다.

## 다음 계획

매주 한 번씩 초안을 돌아보고, 공개할 가치가 있는 글은 내용을 보강해 Personal 페이지로 옮길 예정입니다. 완벽한 글을 기다리기보다 작은 기록을 꾸준히 쌓는 것을 다음 목표로 삼았습니다.`,
    createdAt: PREVIEW_UPDATED_AT,
    updatedAt: PREVIEW_UPDATED_AT,
    authorEmail: 'preview@local.invalid',
  },
  {
    id: -2,
    slug: 'example-real-estate-home-search-criteria',
    title: '[예제] 첫 집을 알아보기 전에 정리한 기준',
    category: '부동산',
    description: '주거용 부동산을 살펴보기 전에 예산, 입지, 현장 확인 기준을 정리한 예제입니다.',
    content: `# 첫 집을 알아보기 전에 정리한 기준

> 이 글은 비공개 관리자 기능을 확인하기 위한 부동산 예제입니다. 실제 의사결정에는 최신 자료와 전문가 확인이 필요합니다.

## 1. 감당할 수 있는 예산

매매가만 보지 않고 취득 비용, 이사 비용, 수리비와 비상 자금을 함께 계산합니다. 대출은 가능한 최대 금액보다 매달 안정적으로 상환할 수 있는 수준을 기준으로 잡습니다.

## 2. 생활에 맞는 입지

- 평일 출퇴근 시간과 환승 횟수
- 장보기, 병원, 공원 등 자주 이용하는 생활 시설
- 낮과 밤의 소음 및 보행 환경
- 향후 몇 년 동안 필요한 방 개수와 공간 구성

## 3. 현장에서 확인할 항목

채광과 환기, 누수 흔적, 수압, 창호 상태, 공용부 관리 상태를 직접 확인합니다. 같은 단지도 동과 층에 따라 환경이 다르므로 시간대를 달리해 주변을 걸어보는 것이 좋습니다.

## 정리

좋아 보이는 매물을 바로 비교하기보다 먼저 포기할 수 없는 기준과 타협 가능한 기준을 나눕니다. 방문 후에는 같은 양식으로 메모해 감정이 아니라 일관된 기준으로 비교할 계획입니다.`,
    createdAt: PREVIEW_UPDATED_AT,
    updatedAt: PREVIEW_UPDATED_AT,
    authorEmail: 'preview@local.invalid',
  },
];

export function isPrivateAdminPreviewHostname(hostname) {
  return String(hostname).toLowerCase().endsWith('.pages.dev');
}

export function createPrivateAdminPreviewPosts() {
  return previewPosts.map((post) => ({ ...post }));
}
