---
title: "Kimi K3 리포트로 보는 최신 LLM 구조의 흐름"
date: 2026-08-29
description: "sudoremove의 Kimi K3 리포트 소개 영상을 바탕으로 Kimi Delta Attention, Attention Residuals, Stable LatentMoE, NoPE가 어떤 문제를 겨냥하는지 정리합니다."
tags: ["youtube", "summary", "llm", "kimi-k3", "mixture-of-experts", "attention"]
category: "AI"
draft: false
---

## Background

sudoremove 채널의 영상, **모델 구조 공부하시는 분들께 권하는 리포트, Kimi K3**는 Moonshot AI의 Kimi K3 테크 리포트를 통해 최근 LLM 구조가 어떻게 변해 왔는지 짚는 내용이다. 영상은 Kimi K3만 따로 떼어 설명하기보다, 기존 Transformer가 attention, MoE, 위치 인코딩, distillation 쪽에서 어떤 방향으로 변형되고 있는지 되짚는 흐름에 가깝다.

Kimi K3는 2026년 7월 공개된 open-weight frontier급 모델로 소개된다. 공식 자료 기준으로 전체 2.8T 파라미터, 토큰당 104B 활성 파라미터, 93 layers, 1M context window를 가진다. MoE 구조에서는 896개 expert 중 16개를 선택해 활성화한다. 숫자만 보면 “큰 모델”이지만, 영상의 관심은 그보다 왜 이런 구조가 나왔는지에 있다.

이 글은 공개 한국어 자막과 영상 설명, Moonshot AI의 공식 Kimi K3 자료, 그리고 영상 설명에 포함된 관련 논문을 바탕으로 정리한 draft다. 원문 표현을 길게 옮기기보다, 영상이 다룬 구조적 관점을 블로그 형식에 맞춰 재구성했다.

## Why It Matters

최근 LLM 구조를 공부할 때 dense Transformer 하나만 기준으로 보면 흐름을 놓치기 쉽다. 모델은 커지고, context window는 길어지고, 추론 비용과 KV cache 부담은 계속 커진다. 그래서 최신 모델은 attention 하나, MoE 하나를 독립적으로 고치는 대신 여러 구성 요소를 함께 바꾼다.

영상에서 특히 강조하는 부분은 Kimi K3가 최신 구조 변화들을 한 모델 안에 차곡차곡 모아 둔 좋은 학습 예시라는 점이다. attention layer의 변화, attention을 보완하는 residual 구조, MoE 구조의 변화, 위치 인코딩의 변화, post-training과 distillation까지 한 번에 볼 수 있기 때문이다.

개발자 관점에서 중요한 질문은 다음과 같다.

- 전체 파라미터와 실제 활성 파라미터가 얼마나 분리되어 있는가?
- attention을 전부 full attention으로 처리하는가, linear attention이나 MLA 계열을 섞는가?
- context가 길어질수록 정보 압축, 손실, 희석 문제를 어떻게 다루는가?
- expert 수를 늘릴 때 routing과 학습 안정성 문제를 어떻게 줄이는가?
- post-training에서 distillation이나 synthetic task가 어떤 역할을 하는가?

## What Happened

영상은 먼저 Kimi K3의 체급과 비용을 훑는다. 2.8T 전체 파라미터와 104B 활성 파라미터는 open-weight 모델로는 매우 큰 체급이고, 896개 expert 중 16개만 사용하는 sparsity도 눈에 띈다. 동시에 추론 비용은 frontier급 closed model과 비교할 때 상대적으로 낮은 편으로 소개된다. 즉 Kimi K3는 “크게 만들되 매번 전부 쓰지는 않는” 방향을 극단적으로 밀어붙인 사례다.

그다음 핵심은 attention이다. 영상은 최근 흐름을 “평소에는 작은 계산으로 압축해서 보고, 중간중간 전역 정보를 섞어 보완하는 방식”으로 설명한다. full attention은 모든 토큰 쌍을 직접 보므로 표현력은 좋지만 비용이 크다. 반대로 linear attention은 지금까지의 문맥을 압축된 상태로 다루기 때문에 효율적이지만, 압축 과정에서 정보가 충돌하거나 희석될 수 있다.

Kimi Delta Attention(KDA)은 이 문제를 다루는 구성 요소로 소개된다. Kimi Linear 논문은 KDA를 Gated DeltaNet을 확장한 linear attention module로 설명한다. 영상에서는 DeltaNet, Gated DeltaNet을 거쳐 KDA로 이어지는 흐름을 짚으면서, context 경계가 바뀔 때 오래된 memory를 어떻게 지우고 필요한 정보를 어떻게 보존할지가 중요하다고 본다. 단순히 attention을 싸게 만드는 것이 아니라, 싸게 만들면서 잃어버리는 정보를 보완하는 방향이다.

Kimi K3의 attention layer 구성도 이 흐름과 이어진다. 공식 자료는 attention layer를 69개 KDA와 24개 Gated MLA로 제시한다. 영상에서는 이를 3:1 비율의 결합으로 설명하며, linear attention만으로 끝내지 않고 Multi-Head Latent Attention 계열을 섞어 정보 손실을 보완하는 구조로 읽는다. 이 지점은 DeepSeek-V2에서 알려진 MLA와도 연결된다.

또 하나의 구성 요소는 Attention Residuals다. 영상에서는 layer가 깊어지고 여러 가중합이 반복될수록 정보의 크기나 표현이 약해질 수 있다는 관점에서 이 구조를 설명한다. residual은 오래된 아이디어지만, 여기서는 attention 출력의 안정성과 보존을 위해 다시 쓰이는 장치로 볼 수 있다.

MoE 쪽에서는 더 sparse한 방향이 핵심이다. 이전 MoE 모델들이 expert 일부를 선택하는 방식으로 계산량을 줄였다면, Kimi K3는 expert 수를 896개까지 늘리고 그중 16개만 활성화한다. 영상은 이런 구조가 다양한 패턴을 더 세밀하게 나눠 학습할 수 있게 하지만, 동시에 routing과 안정성 문제를 키운다고 본다. 그래서 shared expert, latent representation, normalization, ranking/quantile 기반 보정 같은 장치들이 중요해진다.

위치 인코딩에서는 NoPE가 다뤄진다. 영상은 NoPE를 별도 기술 이름이라기보다 position encoding을 쓰지 않는 접근이라고 설명한다. 긴 context를 다루는 모델에서 RoPE, YaRN 같은 위치 인코딩 확장 방식이 한 축이라면, NoPE는 일부 attention 경로에서 위치 정보를 명시적으로 주입하지 않는 다른 축이다. Kimi K3는 이러한 흐름 속에서 RoPE 기반 확장과는 다른 선택지를 보여 주는 사례로 볼 수 있다.

마지막으로 post-training에서는 on-policy distillation과 지식 그래프 task synthesis가 언급된다. 영상은 distillation을 단순히 큰 teacher의 답을 작은 student가 따라 하는 것으로만 보지 않는다. student가 실제로 만든 trajectory 위에서 teacher의 분포를 비교하고, 특정 도메인이나 skill을 더 잘하도록 학습시키는 방식이 점점 중요해진다는 관점이다.

## Impact

Kimi K3 같은 모델 리포트를 읽을 때는 큰 숫자보다 병목의 위치를 먼저 보는 편이 좋다.

| 구성 요소 | 겨냥하는 문제 | 읽을 때 볼 질문 |
| --- | --- | --- |
| Kimi Delta Attention | 긴 context에서 full attention 비용과 memory 압축 문제 | 효율화하면서 어떤 정보를 잃고 어떻게 보완하는가 |
| Gated MLA | attention 표현 압축과 KV cache 부담 | linear attention만으로 부족한 표현력을 어디서 보완하는가 |
| Attention Residuals | 깊은 layer에서 attention 정보가 약해지는 문제 | layer가 깊어질수록 출력 안정성을 어떻게 유지하는가 |
| Stable LatentMoE | 큰 모델 용량과 낮은 활성 계산량의 병행 | expert routing, shared expert, latent 압축이 안정적인가 |
| NoPE | 긴 context와 위치 정보 주입 방식 | 위치 인코딩을 줄였을 때 길이 일반화와 표현력이 유지되는가 |
| On-policy Distillation | post-training과 agentic reasoning 효율 | student가 실제 생성한 경로 위에서 무엇을 배우는가 |

이 관점은 다른 모델 리포트를 읽을 때도 그대로 쓸 수 있다. “총 파라미터가 몇 개인가”보다 “토큰마다 실제로 얼마나 계산하는가”, “긴 context에서 어떤 attention을 쓰는가”, “MoE routing이 안정적인가”, “post-training에서 어떤 데이터를 합성하고 어떤 teacher 신호를 쓰는가”를 함께 봐야 한다.

특히 Kimi K3는 여러 최신 아이디어를 하나의 모델에 조합한 사례라서, 개별 논문만 볼 때보다 구조 간 trade-off가 더 잘 보인다. KDA로 attention 비용을 줄이면 정보 손실 문제가 생기고, 이를 MLA나 residual로 보완한다. expert 수를 늘리면 표현력은 커지지만 routing 안정성이 중요해진다. context를 늘리면 position encoding과 memory 관리 전략이 다시 문제가 된다.

## Summary

이 영상의 핵심은 Kimi K3를 “큰 open model”로만 보지 말고, 최신 LLM 구조 변화의 묶음으로 읽어 보자는 것이다. KDA는 attention 비용과 memory 압축 문제를, Gated MLA와 Attention Residuals는 표현 보존 문제를, Stable LatentMoE는 큰 용량과 sparse 활성화의 균형을, NoPE와 distillation은 긴 context와 post-training 쪽 문제를 맡는다.

그래서 Kimi K3 리포트를 읽을 때는 benchmark 표에서 멈추기보다 architecture summary를 천천히 보는 편이 좋다. 어떤 layer가 어떤 attention을 쓰는지, expert가 얼마나 sparse하게 선택되는지, shared expert나 latent representation이 왜 들어갔는지, 긴 context와 post-training을 어떤 방식으로 다루는지를 따라가면 최근 LLM 설계의 큰 방향이 보인다.

개인적으로는 이 영상이 특정 모델 홍보보다 “모델 구조 공부를 어디서 시작하면 좋은가”에 더 가깝게 느껴진다. Kimi K3 하나를 읽으면 Kimi Linear, DeepSeek-V2, Gated DeltaNet, YaRN, on-policy distillation 같은 주변 흐름까지 자연스럽게 이어지기 때문이다.

## Reference

- [모델 구조 공부하시는 분들께 권하는 리포트, Kimi K3 - YouTube](https://www.youtube.com/watch?v=njM0LT4s6_0&t=7s)
- [MoonshotAI/Kimi-K3 공식 저장소 및 테크 리포트](https://github.com/MoonshotAI/Kimi-K3)
- [Kimi Linear: An Expressive, Efficient Attention Architecture](https://arxiv.org/abs/2510.26692)
- [DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model](https://arxiv.org/abs/2405.04434)
- [Gated Delta Networks: Improving Mamba2 with Delta Rule](https://arxiv.org/abs/2412.06464)
- [YaRN: Efficient Context Window Extension of Large Language Models](https://arxiv.org/abs/2309.00071)
- [On-Policy Distillation - Thinking Machines Lab](https://thinkingmachines.ai/blog/on-policy-distillation/)
