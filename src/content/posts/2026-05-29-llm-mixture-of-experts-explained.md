---
title: "LLM의 Mixture of Experts(MoE), 큰 모델을 모두 켜지 않는 설계"
date: 2026-05-29
description: "Mixture of Experts가 LLM에서 무엇을 바꾸는지, 일반적인 dense Transformer와 어떻게 다르고 어떤 장단점을 만드는지 실제 모델 사례와 함께 설명합니다."
tags: ["it-news","llm","mixture-of-experts","transformer","ai"]
category: "IT News"
draft: false
---
## Background

대부분의 Transformer 기반 LLM은 입력 토큰이 들어오면 각 층의 주요 가중치를 거의 모두 통과하는 dense 구조로 설명할 수 있습니다. 모델을 키우면 표현력은 커지지만, 추론할 때도 많은 연산을 매번 사용해야 하므로 비용과 지연 시간이 같이 커집니다. Mixture of Experts(MoE)는 이 지점을 다르게 접근합니다. 하나의 거대한 네트워크 안에 여러 개의 expert, 즉 부분 네트워크를 두고, router 또는 gate가 각 토큰에 맞는 expert 몇 개만 선택해 실행합니다. 글로 그린 블록 다이어그램을 상상하면 dense 모델은 입력 토큰이 하나의 FFN 블록 전체를 지나 출력으로 가는 직선 구조이고, MoE 모델은 입력 토큰이 router를 먼저 거친 뒤 Expert 1, Expert 2, Expert N 중 일부로 갈라졌다가 다시 합쳐지는 구조입니다.

## Why It Matters

MoE의 핵심은 전체 파라미터 수와 실제 활성화되는 파라미터 수를 분리한다는 점입니다. 예를 들어 dense 모델은 70B 파라미터 모델이면 토큰마다 대체로 70B 규모의 계산 경로를 쓰는 방향으로 이해할 수 있지만, MoE는 전체 용량은 훨씬 크게 두면서도 토큰마다 선택된 expert만 실행합니다. 그래서 같은 추론 예산에서 더 큰 모델 용량을 담거나, 비슷한 품질을 더 낮은 활성 연산량으로 얻으려는 설계가 가능합니다. 다만 공짜는 아닙니다. router가 토큰을 고르게 배분하지 못하면 특정 expert만 과부하되고, 여러 GPU에 expert가 나뉘어 있을 때 통신 비용이 커지며, 학습 안정성도 dense 모델보다 까다로워질 수 있습니다.

## What Happened

MoE는 새 개념이라기보다 대규모 LLM 시대에 다시 실용성이 커진 구조입니다. Google의 Switch Transformer는 토큰을 하나의 expert로 보내는 단순한 routing으로 sparse 모델을 대규모로 학습하는 방향을 보여 주었습니다. 이후 Mistral AI의 Mixtral 8x7B는 공개 가중치 sparse MoE 모델로 널리 알려졌고, 각 토큰이 여러 expert 중 일부를 사용하는 구조를 대중적인 LLM 사례로 만들었습니다. DeepSeek-V3도 총 671B 파라미터 중 토큰당 37B 파라미터를 활성화하는 MoE 언어 모델로 공개되어, 전체 용량과 활성 계산량을 나누는 설계가 실제 frontier급 모델 개발에서도 중요하게 쓰인다는 점을 보여 주었습니다.

## Impact

개발자 관점에서 MoE는 '파라미터 수가 크다'는 문장을 읽는 방식을 바꿉니다. MoE 모델의 총 파라미터 수는 모델이 담을 수 있는 지식과 표현 공간을 설명하는 데 도움이 되지만, 실제 서빙 비용과 지연 시간은 토큰당 활성 파라미터 수, expert 배치, 라우팅 방식, 배치 크기, GPU 간 통신 구조까지 함께 봐야 합니다. 장점은 더 큰 용량을 효율적으로 활용할 수 있다는 점이고, 단점은 구현과 운영이 복잡해진다는 점입니다. 작은 팀이나 단일 GPU 환경에서는 dense 모델이 더 예측 가능할 수 있고, 대규모 서빙 환경에서는 MoE가 비용 대비 성능을 끌어올리는 선택지가 될 수 있습니다.

## Summary

MoE는 LLM을 '하나의 거대한 모델을 매번 전부 실행하는 방식'에서 '큰 모델 안의 필요한 일부 전문가를 토큰별로 선택하는 방식'으로 바꾸는 설계입니다. dense 모델과의 가장 큰 차이는 모든 토큰이 같은 계산 경로를 통과하느냐, router가 토큰마다 일부 expert를 고르느냐에 있습니다. 이 구조는 모델 용량 확장과 추론 효율 사이의 균형을 다시 설계하게 해 주지만, load balancing, GPU 통신, 학습 안정성 같은 새로운 엔지니어링 문제를 동반합니다. 따라서 MoE를 볼 때는 총 파라미터 수만이 아니라 토큰당 활성 파라미터 수와 실제 서빙 조건을 함께 확인하는 것이 중요합니다.

## Reference

- [Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity](https://arxiv.org/abs/2101.03961)
- [Mixtral of Experts](https://mistral.ai/news/mixtral-of-experts/)
- [DeepSeek-V3 Technical Report](https://arxiv.org/abs/2412.19437)
- [What are mixture of experts models?](https://www.ibm.com/think/topics/mixture-of-experts)
- [A Survey on Mixture of Experts in Large Language Models](https://arxiv.org/abs/2407.06204)
