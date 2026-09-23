---
title: 'A4: Microarchitecture-Aware LLC Management for Datacenter Servers with Emerging I/O Devices 리뷰'
date: 2026-09-23
description: 'NIC와 SSD가 공유 LLC에서 일으키는 숨은 간섭을 이해하고, A4가 캐시 way 배치와 장치별 DCA 제어로 이를 줄이는 방법을 살펴본다.'
tags: ['paper-review', 'cache', 'ddio', 'datacenter', 'computer-architecture']
category: 'Computer Architecture'
draft: false
---

## Publication

- 논문: **A4: Microarchitecture-Aware LLC Management for Datacenter Servers with Emerging I/O Devices**
- 저자: Haneul Park, Jiaqi Lou, Sangjin Lee, Yifan Yuan, Kyoung Soo Park, Yongseok Son, Ipoom Jeong, Nam Sung Kim
- 학회: **52nd ACM/IEEE International Symposium on Computer Architecture (ISCA 2025)**
- 출판 상태: 정식 proceedings 수록. 온라인 출판일은 [Crossref 등록 정보](https://api.crossref.org/works/10.1145/3695053.3731114) 기준 2025년 6월 20일이다.
- 수록 페이지: 679–693
- DOI: [10.1145/3695053.3731114](https://doi.org/10.1145/3695053.3731114)
- 공개 본문: [arXiv 저자 원고 v1](https://arxiv.org/html/2506.11329v1), 2025년 6월 12일 공개
- 공개 구현: [ISCA-2025-A4 실험 아티팩트](https://github.com/ece-fast-lab/ISCA-2025-A4)

이 글은 정식 출판 논문과 연결된 공개 저자 원고 v1 전체를 읽고 작성했다. 아래 기술 설명과 실험 수치는 해당 원고를 기준으로 한다.

A4는 **I/O 데이터의 이동 경로와 캐시 내부 구조를 고려해 서버의 LLC 간섭을 줄이는 런타임 관리 기법**이다. CPU가 읽은 패킷이 예상하지 못한 캐시 영역으로 이동하는 현상과, SSD가 네트워크용 캐시 공간을 소모하면서도 큰 이득을 얻지 못하는 상황을 분석한다. 캐시와 DCA의 배경부터 두 가지 발견, 관리 정책, 평가 결과 순서로 살펴본다.

## Background

### LLC와 DCA: CPU와 I/O 장치가 캐시를 공유한다

서버에서 네트워크 처리와 SSD 작업을 함께 실행하면, 서로 다른 CPU 코어를 사용해도 성능이 떨어질 수 있다. 두 작업이 공유하는 마지막 단계 캐시인 LLC(Last-Level Cache)가 간섭의 통로가 되기 때문이다. CPU 코어 가까이에는 작은 private cache가 있고, 여러 코어가 더 큰 LLC를 공유한다. 논문에서 MLC(Mid-Level Cache)는 코어별 중간 단계 캐시를 가리킨다.

I/O 장치가 DMA로 데이터를 메모리에 쓴 뒤 CPU가 이를 읽으면 DRAM 접근 지연이 발생한다. DCA(Direct Cache Access)는 LLC를 I/O 데이터 전송에 활용해 이 비용을 줄인다. 이 논문에서 중요한 경로는 장치의 DMA 쓰기 데이터가 DRAM 대신 LLC에 먼저 들어오는 경로다. Intel의 구현은 DDIO(Data Direct I/O)라고 부른다. NIC가 받은 패킷을 LLC에 넣고 CPU가 곧바로 소비하는 상황에서 유용하다.

하지만 캐시는 유한하다. 패킷이 너무 빠르게 들어오면 CPU가 읽기도 전에 이전 패킷이 밀려날 수 있다. SSD의 DMA도 같은 공간에 들어오면 경쟁자는 더 늘어난다. DCA의 장점과 간섭 문제는 같은 자원을 공유한다는 사실에서 함께 나온다. [원문 §2](https://arxiv.org/html/2506.11329v1#S2)

### 같은 용량의 way라도 역할이 다를 수 있다

Set-associative cache의 각 set에는 여러 캐시 라인을 보관할 수 있는 슬롯, 즉 way가 있다. Intel CAT(Cache Allocation Technology)는 코어가 데이터를 할당할 수 있는 LLC way를 제한하는 데 쓰인다.

논문이 분석한 Skylake 기반 시스템에서는 11개 way를 다음과 같이 구분한다. 이 번호와 개수는 해당 시스템의 설명이며, 모든 CPU에 동일하게 적용되는 규칙은 아니다.

| 구분 | 논문에서의 위치 | 중요한 특성 |
| --- | --- | --- |
| DCA way | 0–1 | DMA 쓰기로 새 캐시 라인을 할당하는 영역 |
| 일반 way | 2–8 | DCA 및 inclusive way를 제외한 영역 |
| Inclusive way | 9–10 | LLC와 private cache에 동시에 존재하는 라인을 보관할 수 있는 영역 |

여기서 **non-inclusive LLC가 private cache와 데이터를 절대로 중복 보관하지 않는다는 뜻은 아니다.** 중복 보관을 의무화하지 않는다는 뜻이다. 분석 대상 CPU에서는 디렉터리 구조 때문에 두 캐시에 동시에 존재하는 라인의 LLC 사본이 특정 inclusive way에 놓인다. 이 제약이 첫 번째 발견의 출발점이다. [원문 §2.1, Figure 1](https://arxiv.org/html/2506.11329v1#S2.SS1)

## Motivation

### C1: 패킷을 읽는 순간, 분리해 둔 캐시 영역 밖에서 경쟁한다

NIC가 패킷을 DCA way에 넣고, CPU가 그 패킷을 private cache로 가져왔다고 하자. 연구진은 이때 LLC 쪽 라인이 inclusive way로 이동하는 동작을 확인한다. 그곳에 다른 작업의 데이터가 있으면 서로 밀어낸다.

실험에서는 패킷을 읽은 뒤 버리는 `DPDK-T`와 payload를 읽지 않고 버리는 `DPDK-NT`를 비교한다. 함께 실행하는 X-Mem의 할당 위치를 바꾸자, payload를 읽는 경우에 inclusive way에서 추가 간섭이 나타났다. DCA를 끄면 이 간섭이 사라지는지도 확인했다.

따라서 코어에 서로 다른 CAT 영역을 배정했다고 해서 I/O와 관련된 모든 간섭이 사라지는 것은 아니다. **소프트웨어가 지정한 할당 영역과 하드웨어 내부의 라인 이동을 함께 살펴야 한다.** [원문 §3.1, Figures 3–4](https://arxiv.org/html/2506.11329v1#S3.SS1)

### C2: SSD가 DCA를 많이 사용해도 SSD 성능이 좋아지는 것은 아니다

NIC뿐 아니라 PCIe 기반 SSD도 DCA로 LLC에 데이터를 쓸 수 있다. 고대역폭 SSD가 대량의 데이터를 밀어 넣으면, NIC가 저장해 둔 패킷이 CPU에 소비되기 전에 쫓겨날 수 있다. 논문은 이를 storage-I/O-driven DCA contention으로 설명한다.

반면 큰 블록과 깊은 I/O queue로 처리량을 높이는 스토리지 작업은 DCA를 사용해도 이득이 작을 수 있다. 버퍼가 크고 재사용까지의 간격이 길면, 데이터를 LLC에 넣어도 다음 사용 시점까지 남아 있기 어렵기 때문이다. 원문의 FIO 실험은 이러한 조건에서 스토리지 처리량 변화가 작은 반면, 함께 실행하는 네트워크 작업의 지연은 악화되는 모습을 보여준다.

이는 SSD의 DCA를 항상 꺼야 한다는 결론은 아니다. **어떤 장치와 작업이 캐시의 이득을 얻고, 어떤 작업이 공간만 많이 소비하는지 구별해야 한다**는 동기다. [원문 §3.2](https://arxiv.org/html/2506.11329v1#S3.SS2)

## Main Idea

A4는 새 캐시 회로를 추가하는 대신, 기존 CPU의 CAT, 성능 카운터, PCIe 포트별 DCA 설정을 이용한다. 작업의 우선순위와 캐시 민감도를 관찰하면서 way 배치와 I/O 경로를 조정하는 소프트웨어 프레임워크다.

### Priority-Based Allocation: 우선순위에 따라 공유 범위를 조절한다

A4는 작업을 높은 우선순위의 HPW와 낮은 우선순위의 LPW로 구분한다. HPW가 넓은 캐시 공간을 활용하도록 두고, LPW의 할당 범위를 작은 영역에서 시작해 점진적으로 늘린다. HPW의 LLC hit rate가 설정한 허용 범위보다 나빠지면 확장을 제한한다.

HP와 LP 영역은 완전히 분리된 고정 칸막이가 아니다. 일부 공간을 겹쳐 사용해 유휴 용량을 활용하고, 같은 우선순위의 작업끼리도 공유한다. 따라서 작업마다 전용 way를 하나씩 배정하는 방식보다 많은 작업을 함께 다루기 쉽다. [원문 §5.2](https://arxiv.org/html/2506.11329v1#S5.SS2)

### I/O Buffer Protection: DCA와 Inclusive Way를 보호한다

중요한 I/O 작업이 실행되면 DCA way는 I/O HPW만 할당받을 수 있도록 예약한다. Non-I/O HPW도 DCA way를 제외한 HP 영역을 사용한다. 또한 LPW를 inclusive way에서 제외해, 패킷이 그곳으로 이동할 때 LPW의 eviction traffic과 충돌하는 일을 줄인다.

Inclusive way를 모두 비워 두지는 않는다. HPW에는 해당 공간을 계속 허용해 용량을 활용한다. 핵심은 모든 간섭을 없애기 위해 캐시를 낭비하는 것이 아니라, 중요한 I/O 경로를 해치는 할당을 우선 줄이는 데 있다. [원문 §5.3, Figure 10](https://arxiv.org/html/2506.11329v1#S5.SS3)

### Selective DCA Control: 간섭하는 스토리지의 경로를 바꾼다

A4는 스토리지 작업의 낮은 캐시 활용도, 소비되지 못한 I/O 데이터의 eviction 징후, 전체 I/O에서 스토리지가 차지하는 비중 등을 함께 관찰한다. 스토리지가 상당한 DMA leak을 일으키면서 DCA의 이득은 적다고 판단하면, 해당 장치가 연결된 PCIe 포트의 DCA를 끈다.

이때 간섭을 일으키는 스토리지 작업은 처음 HPW로 지정되어 있었더라도 LPW로 재분류한다. 그러면 SSD 데이터는 메모리를 거쳐 CPU로 들어오고, NIC는 DCA를 계속 사용할 수 있다. 모든 장치의 DCA를 한꺼번에 끌 때 생기는 네트워크 지연 증가를 피하면서, 간섭을 일으키는 경로를 조정하는 것이다. [원문 §4.2, §5.4](https://arxiv.org/html/2506.11329v1#S5.SS4)

### Pseudo LLC Bypassing: 소비가 끝난 데이터의 간섭을 제한한다

DCA를 껐다고 LLC 간섭이 끝나는 것은 아니다. CPU가 SSD 데이터를 읽은 뒤 private cache에서 밀어내면, 그 데이터가 victim cache 역할의 LLC로 들어올 수 있다. 논문은 이런 현상을 DMA bloat라고 부른다.

A4는 재사용 가능성이 낮고 캐시 간섭을 크게 일으키는 작업을 좁은 일반 way, 즉 trash way로 제한한다. 최소 한 개 way까지 줄여 다른 작업의 데이터를 밀어내는 범위를 축소한다. 실제로 LLC를 완전히 건너뛰는 기능은 아니므로 **pseudo LLC bypassing**이라는 이름을 쓴다. 같은 접근을 캐시 친화적이지 않은 non-I/O 작업에도 적용한다. [원문 §5.5](https://arxiv.org/html/2506.11329v1#S5.SS5)

### Phase Changes: 작업 특성이 바뀌면 배치를 다시 찾는다

A4는 기본적으로 1초마다 성능 카운터를 관찰하고, 안정된 상태에서 LP 영역을 2초 간격으로 확장한다. 실행 단계 변화나 작업 추가·종료를 감지하면 배치를 재평가한다. 안정 상태가 10초 지속되면 초기 배치로 잠시 되돌려, 현재 제한 때문에 보이지 않던 개선 가능성도 확인한다.

따라서 A4의 설정은 모든 작업에 적용되는 고정 최적값이 아니다. 캐시 hit rate와 I/O 지표를 이용해 실행 중 조정하는 정책이며, 임계값과 점검 주기에 따른 절충이 있다. [원문 §5.1, §5.6–5.7](https://arxiv.org/html/2506.11329v1#S5)

## Experimental Results

### 실험 환경과 비교 대상

| 항목 | 설정 |
| --- | --- |
| 서버 CPU | Intel Xeon Gold 6140, 18코어, 2.30 GHz |
| 캐시 | 코어별 L2 1 MiB, 공유 LLC 약 25 MiB, 11-way |
| 네트워크 | 100 Gbps NIC로 연결된 서버와 패킷 생성 클라이언트 |
| 스토리지 | Samsung 980 PRO 1 TB SSD 4개, RAID-0 |
| 실행 조건 | Hyper-Threading과 Turbo Boost 비활성화 |
| 관찰·제어 | Intel PCM 성능 카운터와 CAT |

`Default`는 기본 LLC 공유 설정이고, `Isolate`는 작업별로 캐시 영역을 분리하는 비교 방식이다. A4는 우선순위 배분, I/O 버퍼 보호, 선택적 DCA 비활성화, pseudo bypassing을 단계적으로 추가해 각 기능의 효과도 평가한다. [원문 §6–7](https://arxiv.org/html/2506.11329v1#S6)

### “51% 향상”은 무엇과 비교한 결과인가?

실제 워크로드 평가는 Fastclick, Redis, SPEC CPU2017, 스토리지 벤치마크 등을 함께 실행한다. 대표 결과는 다음과 같다.

| 평가 상황 | Default 대비 HPW 성능 향상 | Default 대비 전체 작업 성능 향상 |
| --- | --- | --- |
| HPW 중심 조합 | 51% | 22% |
| LPW 중심 조합 | 47% | 33% |

첫 번째 조합에서 저자들은 LPW 성능을 훼손하지 않으면서 HPW 성능을 개선했다고 보고한다. 다만 **51%는 모든 서버에서 보장되는 향상률이나 모든 요청의 지연이 51% 줄었다는 뜻이 아니다.** Figure 13의 특정 동시 실행 조합에서 기본 설정과 비교한 정규화 성능 결과다. I/O 작업은 처리량이나 지연의 역수로 성능을 평가하므로, 이를 일괄적으로 IPC 향상률로 읽어서도 안 된다. 공개 원고의 Figure 13(a) 설명에는 HPW 향상이 52%로 표기되어 있으나, 초록과 §7.2 본문은 51%로 서술한다. 위 표는 본문 수치를 따랐다. [원문 §7.2, Figure 13](https://arxiv.org/html/2506.11329v1#S7.SS2)

원인별 실험도 중요하다. SSD의 DCA만 끈 실험에서 32 KB보다 큰 스토리지 블록을 사용할 때, DCA를 모두 켠 경우보다 DPDK-T의 평균 지연은 17–60%, p99 지연은 18–29% 감소했고 FIO 처리량은 유지됐다. 이는 “네트워크에 중요한 캐시 공간을 SSD가 소모하고 있었다”는 설명을 뒷받침한다. 이 수치는 A4 전체의 Figure 13 결과와 다른 실험이다. [원문 §4.2, Figure 8](https://arxiv.org/html/2506.11329v1#S4.SS2)

### 결과의 적용 범위

- **검증된 하드웨어 범위:** 주 평가 환경은 Skylake 기반 Xeon Gold 6140이다. 다른 세대의 CPU나 다른 제조사에 적용하려면 directory 구조, way 배치, 장치별 제어 기능을 다시 확인해야 한다.
- **워크로드 의존성:** 큰 버퍼와 낮은 재사용성을 가진 스토리지 작업에서 얻은 결과를 모든 SSD 접근 패턴으로 일반화할 수 없다.
- **측정 기반 정책:** 캐시 hit rate는 서비스 지연 자체와 같은 지표가 아니다. A4는 우선순위와 임계값을 필요로 하며, 실제 서비스의 목표에 맞춘 설정이 중요하다.
- **제어 비용:** 논문은 A4 실행 시간이 800 μs를 넘지 않았다고 보고하며 1초 모니터링 주기와 비교한다. 하지만 주기적으로 배치를 되돌리는 영향은 별도의 민감도 실험에서 다룬다. 이 숫자만으로 모든 운영 비용이 없다고 볼 수는 없다.

위 결과는 저자들이 보고한 실험이며, 이 리뷰에서 해당 서버 실험을 재현한 것은 아니다.

## Summary

A4가 보여주는 가장 중요한 사실은 **캐시 공간을 나누는 것만으로 I/O 간섭을 설명하거나 막을 수 없다는 점**이다. 패킷은 CPU가 읽는 순간 inclusive way로 이동할 수 있고, SSD 데이터는 DCA를 끈 뒤에도 private cache에서 LLC로 다시 내려올 수 있다.

이에 A4는 세 가지 질문을 함께 다룬다. 어느 작업에 어떤 way를 허용할 것인가, 어느 장치에 DCA를 제공할 것인가, 소비가 끝난 데이터가 다른 작업의 캐시를 얼마나 밀어내도록 허용할 것인가. 기존 하드웨어의 숨은 동작을 측정하고 그에 맞춰 소프트웨어 정책을 바꾼다는 점에서, 마이크로아키텍처와 시스템 관리가 연결되는 사례다.

## Reference

- [ACM 정식 논문: A4](https://doi.org/10.1145/3695053.3731114) — 정식 출판 논문과 DOI.
- [A4 공개 저자 원고 v1](https://arxiv.org/html/2506.11329v1) — 본문의 기술 설명, 실험 수치와 그림 출처.
- [arXiv 서지 정보 및 버전 이력](https://arxiv.org/abs/2506.11329) — 공개 원고의 저자와 제출일 확인.
- [Crossref 등록 정보](https://api.crossref.org/works/10.1145/3695053.3731114) — 정식 출판일, 학회와 수록 페이지 확인.
- [ISCA-2025-A4 공식 실험 아티팩트](https://github.com/ece-fast-lab/ISCA-2025-A4) — 실험 구성과 재현 자료.
