# Shumin's World 브랜드 아이콘 자산

이 폴더의 파일들은 현재 기본 브랜드 아이콘인 `public/images/favicon-circuit-tree.png`에서 생성했다. 원본은 투명 배경의 회로 나무 아이콘이다.

## 투명 PNG

- `circuit-tree-mark-master.png`: 원본 크기 보관본, 1254x1254.
- `circuit-tree-mark-1200.png`: 프로필, 소셜 디자인 초안 등에 쓰기 좋은 대형 투명 PNG.
- `circuit-tree-mark-1024.png`: 고해상도 웹/앱 자산.
- `circuit-tree-mark-512.png`: 범용 웹/앱 아이콘.
- `circuit-tree-mark-256.png`: 문서, compact UI용 아이콘.
- `circuit-tree-mark-128.png`: 작은 UI용 아이콘.
- `circuit-tree-mark-64.png`: 조밀한 UI용 아이콘.
- `circuit-tree-mark-32.png`: 매우 작은 fallback 아이콘.

## 배경 합성본

- `circuit-tree-mark-on-white-512.png`, `circuit-tree-mark-on-white-1024.png`, `circuit-tree-mark-on-white-1200.png`: 투명 배경을 지원하지 않거나 밝은 캔버스가 필요한 곳에 사용한다.
- `circuit-tree-mark-on-black-512.png`, `circuit-tree-mark-on-black-1024.png`, `circuit-tree-mark-on-black-1200.png`: 어두운 카드, 프로필 이미지, 발표 자료 등에 사용한다.

## SVG 래퍼

- `circuit-tree-mark.svg`: SVG 파일 참조가 필요한 곳을 위한 래스터 기반 SVG 래퍼다. 순수 벡터 드로잉은 아니다.

## 미리보기

- `circuit-tree-brand-preview.png`: 투명/흰색/검정 배경 버전을 한 장에 비교한 이미지다.

## 사용 기준

- 웹 UI에는 투명 PNG를 우선 사용한다.
- 문서와 발표 자료에는 512px 또는 1024px 파일을 우선 사용한다.
- 고정된 정사각 캔버스가 필요한 소셜/프로필 목업에는 1200px 배경 합성본을 사용한다.
- 새 고해상도 원본을 만들지 않는 한 `master`보다 크게 업스케일하지 않는다.