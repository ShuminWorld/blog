---
title: "Kimi K3 리포트로 보는 최신 LLM 구조의 흐름"
date: 2026-08-29
description: "sudoremove의 Kimi K3 리포트 소개 영상을 바탕으로 Kimi Delta Attention, Gated MLA, Attention Residuals, Stable LatentMoE, NoPE가 어떤 문제를 겨냥하는지 정리합니다."
tags: ["youtube", "summary", "llm", "kimi-k3", "mixture-of-experts", "attention"]
category: "AI"
draft: false
---

## Background

sudoremove 채널의 영상, **모델 구조 공부하시는 분들께 권하는 리포트, Kimi K3**는 Moonshot AI의 Kimi K3 테크 리포트를 통해 최근 LLM 구조가 어떻게 변해 왔는지 짚는 내용이다. 영상은 Kimi K3만 따로 떼어 설명하기보다, 기존 Transformer가 attention, MoE, 위치 인코딩, distillation 쪽에서 어떤 방향으로 변형되고 있는지 되짚는 흐름에 가깝다.

Kimi K3는 2026년 7월 공개된 open-weight frontier급 모델로 소개된다. 공식 자료 기준으로 전체 2.78T 파라미터, 토큰당 104.2B 활성 파라미터, 93 layers, 1M context window를 가진다. MoE 구조에서는 896개 routed expert 중 16개를 선택해 활성화한다. 숫자만 보면 "큰 모델"이지만, 영상의 관심은 그보다 왜 이런 구조가 나왔는지에 있다.

이 글은 공개 한국어 자막과 영상 설명, Moonshot AI의 공식 Kimi K3 자료, 그리고 관련 논문을 바탕으로 정리한 draft다. 원문 표현을 길게 옮기기보다, 영상이 다룬 구조적 관점을 블로그 형식에 맞춰 재구성했다.

## Why It Matters

최근 LLM 구조를 공부할 때 dense Transformer 하나만 기준으로 보면 흐름을 놓치기 쉽다. 모델은 커지고, context window는 길어지고, 추론 비용과 KV cache 부담은 계속 커진다. 그래서 최신 모델은 attention 하나, MoE 하나를 독립적으로 고치는 대신 여러 구성 요소를 함께 바꾼다.

영상에서 특히 강조하는 부분은 Kimi K3가 최신 구조 변화들을 한 모델 안에 차곡차곡 모아 둔 좋은 학습 예시라는 점이다. Attention layer의 변화, attention을 보완하는 residual 구조, MoE 구조의 변화, 위치 인코딩의 변화, post-training과 distillation까지 한 번에 볼 수 있기 때문이다.

개발자 관점에서 중요한 질문은 다음과 같다.

- 전체 파라미터와 실제 활성 파라미터가 얼마나 분리되어 있는가?
- Attention을 전부 full attention으로 처리하는가, linear attention이나 MLA 계열을 섞는가?
- Context가 길어질수록 정보 압축, 손실, 희석 문제를 어떻게 다루는가?
- Expert 수를 늘릴 때 routing과 학습 안정성 문제를 어떻게 줄이는가?
- Post-training에서 distillation이나 synthetic task가 어떤 역할을 하는가?

## K2에서 K3로: Scaling 방향

Kimi K3를 Kimi K2와 나란히 보면, 단순히 "더 큰 MoE"가 아니라 sequence, depth, width를 동시에 키운 모델이라는 점이 더 잘 보인다. K2는 61층 MLA 중심 MoE였고, K3는 93층 hybrid KDA-MLA 구조로 바뀌었다. 총 파라미터는 약 2.7배, 활성 파라미터는 약 3.2배, training context length는 128K에서 1M으로 8배 늘었다.

| Item | Kimi K2 | Kimi K3 | Change |
| --- | ---: | ---: | ---: |
| Architecture | MoE | MoE | - |
| Layers | 61 | 93 | +52% |
| Total parameters | 1.04T | 2.78T | +167% |
| Activated parameters | 32.6B | 104.2B | +220% |
| Hidden dimension | 7,168 | 7,168 | Unchanged |
| Latent MoE dimension | - | 3,584 | 0.5× Hidden |
| MoE hidden dimension per expert | 2,048 | 3,072 | +50% |
| Routed experts | 384 | 896 | +133% |
| Experts active per token | 8 | 16 | +100% |
| Shared experts | 1 | 2 | +100% |
| Attention heads | 64 | 96 | +50% |
| Dense layers | 1 | 1 | Unchanged |
| Vocabulary size | 160K | 160K | Unchanged |
| Training context length | 128K | 1M | 8× |
| Attention mechanism | MLA | Hybrid KDA-MLA | Architecture Change |
| Activation function | SwiGLU | SiTU-GLU | Architecture Change |
| Attention-layer composition | 61 MLA | 69 KDA + 24 MLA | 3:1 Hybrid |
| Vision tower | - | MoonViT-V2, 401M | Native Vision |

핵심은 hidden dimension을 그대로 둔 채 layer 수, expert 수, 활성 expert 수, context length를 함께 올렸다는 점이다. Kimi K3 논문은 KDA와 Attention Residuals, Stable LatentMoE, 데이터/학습 recipe의 조합으로 Kimi K2 대비 약 2.5배의 scaling efficiency 개선을 주장한다. 즉 같은 방향으로 크게 키운 것이 아니라, 긴 문맥과 깊은 네트워크와 넓은 MoE를 동시에 버티도록 아키텍처를 다시 짠 셈이다.

## Kimi K3 Architecture

Kimi K3의 구조는 세 축으로 나눠 읽으면 덜 복잡하다.

<figure class="not-prose" aria-label="Kimi K3 architecture diagram" style="margin:2rem 0;overflow-x:auto;border:1px solid #dbe4f0;border-radius:12px;background:#fff;padding:16px">
<svg viewBox="0 0 920 500" role="img" style="min-width:760px;width:100%;height:auto;font-family:Pretendard,Inter,system-ui,sans-serif">
  <rect x="20" y="20" width="880" height="460" rx="18" fill="#f8fafc" stroke="#cbd5e1"/>
  <text x="460" y="58" text-anchor="middle" font-size="24" font-weight="800" fill="#111827">Kimi K3: Sequence · Depth · Width</text>
  <rect x="50" y="95" width="510" height="170" rx="12" fill="#eff6ff" stroke="#93c5fd"/>
  <text x="72" y="128" font-size="18" font-weight="800" fill="#1e3a8a">Layerwise Hybrid Attention</text>
  <rect x="80" y="155" width="90" height="62" rx="10" fill="#dbeafe" stroke="#60a5fa"/><text x="125" y="190" text-anchor="middle" font-size="17" font-weight="800" fill="#1e40af">KDA</text>
  <rect x="190" y="155" width="90" height="62" rx="10" fill="#dbeafe" stroke="#60a5fa"/><text x="235" y="190" text-anchor="middle" font-size="17" font-weight="800" fill="#1e40af">KDA</text>
  <rect x="300" y="155" width="90" height="62" rx="10" fill="#dbeafe" stroke="#60a5fa"/><text x="345" y="190" text-anchor="middle" font-size="17" font-weight="800" fill="#1e40af">KDA</text>
  <rect x="410" y="155" width="115" height="62" rx="10" fill="#ffe4e6" stroke="#fb7185"/><text x="468" y="190" text-anchor="middle" font-size="16" font-weight="800" fill="#9f1239">Gated MLA</text>
  <text x="305" y="239" text-anchor="middle" font-size="14" fill="#334155">3 KDA + 1 Gated MLA</text>
  <text x="305" y="258" text-anchor="middle" font-size="13" fill="#64748b">69 KDA · 24 MLA Total</text>
  <rect x="610" y="95" width="250" height="170" rx="12" fill="#f0fdfa" stroke="#5eead4"/>
  <text x="735" y="128" text-anchor="middle" font-size="18" font-weight="800" fill="#134e4a">KDA Memory Update</text>
  <text x="735" y="165" text-anchor="middle" font-size="15" fill="#134e4a">Q, K, V · Alpha · Beta</text>
  <path d="M650 188 H820" stroke="#0f766e" stroke-width="3" marker-end="url(#arrow)"/>
  <text x="735" y="220" text-anchor="middle" font-size="14" fill="#334155">Channel-Wise Forget + Delta</text>
  <text x="735" y="245" text-anchor="middle" font-size="13" fill="#64748b">Fixed-Size Memory</text>
  <rect x="50" y="310" width="260" height="120" rx="12" fill="#ecfdf5" stroke="#86efac"/>
  <text x="180" y="345" text-anchor="middle" font-size="18" font-weight="800" fill="#166534">Stable LatentMoE</text>
  <text x="180" y="378" text-anchor="middle" font-size="14" fill="#334155">16 of 896 Experts</text>
  <text x="180" y="404" text-anchor="middle" font-size="13" fill="#64748b">Sparse Capacity Scaling</text>
  <rect x="350" y="310" width="220" height="120" rx="12" fill="#fef3c7" stroke="#fbbf24"/>
  <text x="460" y="345" text-anchor="middle" font-size="18" font-weight="800" fill="#92400e">Attention Residuals</text>
  <text x="460" y="378" text-anchor="middle" font-size="14" fill="#334155">Reads Earlier Blocks</text>
  <text x="460" y="404" text-anchor="middle" font-size="13" fill="#64748b">Preserves Deep Signals</text>
  <rect x="610" y="310" width="250" height="120" rx="12" fill="#f5f3ff" stroke="#a78bfa"/>
  <text x="735" y="345" text-anchor="middle" font-size="18" font-weight="800" fill="#5b21b6">NoPE + MoonViT-V2</text>
  <text x="735" y="378" text-anchor="middle" font-size="14" fill="#334155">NoPE Global Attention</text>
  <text x="735" y="404" text-anchor="middle" font-size="13" fill="#64748b">Native Vision Input</text>
  <defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#0f766e"/></marker></defs>
</svg>
</figure>

### 1. KDA: 긴 문맥을 고정 크기 상태로 압축

Kimi Delta Attention(KDA)은 Kimi Linear 논문에서 제안된 linear attention module이다. Full attention처럼 모든 과거 토큰을 KV cache로 그대로 들고 직접 조회하는 대신, 과거 정보를 고정 크기의 recurrent state로 누적하고 갱신한다. 그래서 긴 context에서 비용 증가를 줄일 수 있지만, 중요한 정보를 압축된 상태에 어떻게 잘 남길지가 관건이 된다.

KDA는 Gated DeltaNet의 scalar gate를 더 세밀한 channel-wise forget gate로 확장한다. 쉽게 말하면 "이 head의 기억을 얼마나 지울까"보다 더 작은 단위로 "이 feature 차원의 기억을 얼마나 남길까"를 조절한다. 이 점이 Kimi 계열이 긴 문맥에서 linear attention을 실전 backbone으로 밀어붙이는 핵심 장치다.

### 2. Gated MLA: 주기적인 전역 조회 경로

K3는 KDA만 쓰지 않는다. 93개 attention layer 중 69개는 KDA이고 24개는 Gated MLA다. 패턴으로 보면 `3 KDA + 1 Gated MLA`를 반복하고, 마지막에 Gated MLA를 하나 더 붙인다. KDA가 대부분의 토큰 흐름을 효율적으로 처리한다면, Gated MLA는 압축 상태만으로 부족할 수 있는 전역 조회 능력을 보완한다.

MLA는 DeepSeek-V2에서 널리 알려진 Multi-Head Latent Attention 계열이다. Key/value를 latent representation으로 압축해 KV cache 부담을 줄이는 방식인데, Kimi K3에서는 여기에 input-dependent gate를 붙여 attention output을 선택적으로 통과시킨다. 발표자료는 이 부분을 `DeepSeek-V2의 MLA + Qwen3-Next 계열의 Gated Attention` 조합으로 설명한다. MLA가 전역 정보를 가져오되, 그 결과를 sigmoid gate로 한 번 더 거르면서 attention sink처럼 특정 위치로 과하게 쏠리는 현상을 줄이려는 관점이다. 또한 K3의 MLA 경로는 NoPE, 즉 별도 positional encoding을 쓰지 않는 선택을 한다.

### 3. Attention Residuals: 깊이 방향 정보 흐름

기존 PreNorm Transformer의 residual stream은 모든 layer 출력을 거의 고정 가중치처럼 누적한다. Attention Residuals 논문은 이 방식이 깊이가 늘어날수록 각 layer의 기여를 희석할 수 있다고 보고, 이전 layer 표현들을 attention으로 선택해 읽는 방식을 제안한다. Kimi K3에서는 block-level AttnRes를 사용해 모든 이전 layer를 직접 보는 비용을 줄이면서 깊이 방향 정보 흐름을 보강한다.

### 4. Stable LatentMoE: 넓이 방향 확장

각 attention layer 뒤에는 Stable LatentMoE가 붙는다. K3는 896개 routed expert 중 16개와 2개 shared expert를 활성화한다. K2보다 expert 수와 활성 expert 수를 모두 늘렸기 때문에, routing imbalance와 학습 불안정성도 함께 커진다. K3는 latent MoE dimension, SiTU-GLU, Quantile Balancing 같은 장치로 높은 sparsity에서도 training을 안정화하려고 한다.

발표자료의 정리를 빌리면 Stable LatentMoE의 안정화 장치는 세 가지로 볼 수 있다. 첫째, expert 출력을 합산한 뒤 RMSNorm을 넣어 token마다 출력 크기가 크게 흔들리는 것을 제한한다. 둘째, SiTU-GLU는 SwiGLU의 곱셈 항이 너무 커지는 문제를 scaled tanh로 누른다. 셋째, Quantile Balancing은 각 expert의 routing score 분포에서 목표 부하에 해당하는 quantile을 찾아 다음 step의 expert bias를 조정한다. 그래서 단순한 "expert 수 증가"가 아니라, expert를 더 많이 두면서도 특정 expert로 몰리지 않게 만드는 제어 장치까지 포함된 구조다.

### 5. MoonViT-V2: Native Vision 입력

K3는 text-only 모델이 아니라 native vision을 포함한다. MoonViT-V2가 image/video를 patch 단위 feature로 바꾸고, projector가 이를 language backbone의 embedding space로 연결한다. 그래서 K2 대비 scaling 표에 ViT parameter, layer, patch size, vision attention head가 새로 등장한다.

### 6. NoPE: 위치 인코딩 병목을 줄이는 선택

발표자료는 위치 인코딩 흐름도 함께 짚는다. 초기 Transformer는 sinusoidal position embedding을 입력에 더했고, 이후 RoPE는 attention 단계에서 query/key를 회전시켜 상대 위치 정보를 넣었다. YaRN은 position interpolation, bandwise scaling, attention temperature 같은 장치로 RoPE 기반 context extension을 밀어붙였다. NoPE는 여기서 한 걸음 더 나아가 "일부 경로에서는 명시적 positional encoding 자체가 병목일 수 있다"고 보는 선택이다.

다만 Kimi K3를 "위치 정보가 전혀 없는 모델"로 읽으면 곤란하다. KDA의 recurrent state update는 token 순서에 따라 누적되고 감쇠되므로 암묵적인 순서 정보를 가진다. K3의 포인트는 Gated MLA 경로에서 RoPE/YaRN 같은 명시적 위치 확장 부담을 덜고, KDA와 hybrid stack 전체가 긴 문맥의 순서성과 전역 조회를 나눠 맡는다는 쪽에 가깝다.

## Long Context: Linear Attention과 Sliding-Window Attention

Long context의 비용을 줄이는 대표적인 길은 "과거 전체를 어떻게 덜 비싸게 보느냐"다. Qwen/Kimi 계열의 linear attention과 Gemma 계열의 sliding-window attention은 이 질문에 서로 다르게 답한다.

| 방식 | 대표 계열 | 계산 관점 | 강점 | 약점 |
| --- | --- | --- | --- | --- |
| Linear Attention / Recurrent State | Qwen3-Next, Kimi Linear, Kimi K3 | 과거 토큰을 고정 크기 상태로 압축하고 매 token마다 state를 갱신 | context가 길어져도 decode state가 크게 늘지 않아 1M context 같은 목표에 유리 | 압축된 상태라 개별 토큰을 그대로 다시 보는 능력은 full attention보다 약해질 수 있음 |
| Sliding-Window Attention | Gemma 2/3 계열 local layer | 각 token이 최근 window 안의 token만 attention으로 직접 조회 | window 안 정보는 full attention처럼 직접 볼 수 있고 구현과 해석이 비교적 단순 | window 밖 정보는 local layer만으로 직접 접근할 수 없어 global layer와 섞어야 함 |

Qwen3.8-Flash-Next 공식 글은 4개 layer 중 3개를 Gated DeltaNet으로 두어 history를 고정 크기 상태로 압축하고, 나머지 attention layer가 전역 정보를 더 정밀하게 조회한다고 설명한다. Kimi K3도 큰 틀은 비슷하지만, Gated DeltaNet을 KDA로 확장하고 full attention slot을 Gated MLA로 둔다.

반대로 Gemma 3는 5개 local sliding-window layer와 1개 global layer를 반복한다. Google Developers Blog는 이 구조가 긴 context에서 커지는 KV cache memory를 줄이기 위한 변화라고 설명한다. 즉 Gemma는 "최근 window는 직접 보고, 주기적으로 global attention을 섞는" 쪽이고, Kimi/Qwen은 "대부분의 history를 recurrent state로 압축하고, 주기적으로 attention을 섞는" 쪽에 가깝다.

## Attention 계보: 왜 Hybrid로 돌아왔나

Kimi K3를 이해하려면 attention이 한 번에 KDA로 튄 것이 아니라는 점을 보는 편이 좋다. 아래 그림은 앞으로 각각 따로 깊게 볼 항목들을 한 줄 계보로 정리한 것이다.

<figure class="not-prose" aria-label="Attention lineage diagram" style="margin:2rem 0;overflow-x:auto;border:1px solid #dbe4f0;border-radius:12px;background:#fff;padding:16px">
<svg viewBox="0 0 1080 250" role="img" style="min-width:860px;width:100%;height:auto;font-family:Pretendard,Inter,system-ui,sans-serif">
  <rect x="20" y="20" width="1040" height="210" rx="18" fill="#f8fafc" stroke="#cbd5e1"/>
  <text x="540" y="58" text-anchor="middle" font-size="24" font-weight="800" fill="#111827">LLM Attention Lineage: Direct Lookup Meets Recurrent Memory</text>
  <g font-size="14" fill="#111827">
    <rect x="55" y="95" width="145" height="82" rx="10" fill="#dbeafe" stroke="#60a5fa"/><text x="127" y="125" text-anchor="middle" font-weight="800">Attention</text><text x="127" y="151" text-anchor="middle" fill="#334155">2017</text>
    <path d="M210 136 H250" stroke="#64748b" stroke-width="3" marker-end="url(#lineageArrow)"/>
    <rect x="260" y="95" width="145" height="82" rx="10" fill="#ecfdf5" stroke="#86efac"/><text x="332" y="125" text-anchor="middle" font-weight="800">Linear Attention</text><text x="332" y="151" text-anchor="middle" fill="#334155">2020</text>
    <path d="M415 136 H455" stroke="#64748b" stroke-width="3" marker-end="url(#lineageArrow)"/>
    <rect x="465" y="95" width="145" height="82" rx="10" fill="#fef3c7" stroke="#fbbf24"/><text x="537" y="125" text-anchor="middle" font-weight="800">DeltaNet</text><text x="537" y="151" text-anchor="middle" fill="#334155">2021</text>
    <path d="M620 136 H660" stroke="#64748b" stroke-width="3" marker-end="url(#lineageArrow)"/>
    <rect x="670" y="95" width="145" height="82" rx="10" fill="#fee2e2" stroke="#f87171"/><text x="742" y="125" text-anchor="middle" font-weight="800">GDN</text><text x="742" y="151" text-anchor="middle" fill="#334155">2024</text>
    <path d="M825 136 H865" stroke="#64748b" stroke-width="3" marker-end="url(#lineageArrow)"/>
    <rect x="875" y="95" width="145" height="82" rx="10" fill="#ede9fe" stroke="#a78bfa"/><text x="947" y="125" text-anchor="middle" font-weight="800">KDA → Hybrid</text><text x="947" y="151" text-anchor="middle" fill="#334155">2025-2026</text>
  </g>
  <text x="540" y="207" text-anchor="middle" font-size="15" fill="#475569">Direct Lookup Is Accurate but Expensive; Recurrent State Is Efficient but Lossy. Modern Architectures Mix Both.</text>
  <defs><marker id="lineageArrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#64748b"/></marker></defs>
</svg>
</figure>

### Attention: 직접 조회의 기준점

Transformer의 scaled dot-product attention은 모든 query가 이전 key/value를 직접 조회한다. 표현력은 강하지만 sequence length가 길어질수록 attention matrix와 KV cache 부담이 커진다. 긴 agentic context, retrieval-heavy task, multimodal 입력이 늘어나면서 이 비용은 점점 더 큰 병목이 된다.

### Linear Attention / Recurrent State: Attention을 RNN처럼 계산

Linear Transformer 계열은 softmax attention을 kernel feature map의 dot product로 다시 써서, 행렬 곱의 결합 법칙을 이용해 sequence 길이에 대해 선형적으로 계산하려는 접근이다. Katharopoulos et al.은 이를 통해 autoregressive transformer가 recurrent form으로 구현될 수 있음을 보였다. 이후 계열은 "attention처럼 쓰되 내부 상태는 RNN처럼 유지한다"는 방향으로 발전한다.

### DeltaNet: 덮어쓰기 가능한 Fast Weight Memory

초기 linear attention은 과거 정보를 계속 더하는 성격이 강해서 memory capacity 문제가 생길 수 있다. DeltaNet은 fast weight memory에 delta rule을 적용해, 현재 key로 조회했을 때 예상되는 value와 새 value의 차이를 업데이트한다. 이 관점에서는 새 정보가 단순히 누적되는 것이 아니라 기존 association을 교정하거나 덮어쓰는 쪽에 가깝다.

### GDN: 지우기와 갱신을 함께 제어

Gated DeltaNet(GDN)은 delta rule에 gate를 결합한다. 논문은 gating이 오래되거나 관련 없는 memory를 빠르게 지우는 데 유리하고, delta rule은 특정 key-value association을 정밀하게 갱신하는 데 유리하다고 본다. 그래서 GDN은 "무엇을 남기고, 무엇을 지우고, 무엇을 고쳐 쓸지"를 한 recurrent state 안에서 더 유연하게 다룬다.

### KDA: Channel-Wise Gate로 더 세밀하게

Kimi Delta Attention은 GDN의 gate를 channel-wise로 세분화한다. Kimi Linear 논문은 KDA가 Gated DeltaNet보다 더 fine-grained한 gating을 제공해 제한된 finite-state RNN memory를 더 효과적으로 쓰게 한다고 설명한다. Kimi K3는 이 KDA를 69개 layer에 배치해 long-context backbone의 주력 mixer로 사용한다.

### Hybrid Attention: KDA와 Gated MLA 3:1 결합

최신 흐름은 linear attention으로 full attention을 완전히 대체하기보다, 대부분의 layer를 recurrent/linear mixer로 두고 일부 layer를 global attention으로 남기는 쪽에 가깝다. Kimi K3는 KDA 3개 뒤에 Gated MLA 1개를 두는 3:1 pattern을 반복하고, 마지막에 Gated MLA를 추가한다. KDA가 효율적인 장기 memory를 맡고, Gated MLA가 압축 상태만으로는 어려운 전역 token 조회를 보완하는 구조다.

## What Happened

영상은 먼저 Kimi K3의 체급과 비용을 훑는다. 2.78T 전체 파라미터와 104.2B 활성 파라미터는 open-weight 모델로는 매우 큰 체급이고, 896개 expert 중 16개만 사용하는 sparsity도 눈에 띈다. 동시에 추론 비용은 frontier급 closed model과 비교할 때 상대적으로 낮은 편으로 소개된다. 즉 Kimi K3는 "크게 만들되 매번 전부 쓰지는 않는" 방향을 극단적으로 밀어붙인 사례다.

그다음 핵심은 attention이다. 영상은 최근 흐름을 "평소에는 작은 계산으로 압축해서 보고, 중간중간 전역 정보를 섞어 보완하는 방식"으로 설명한다. Full attention은 모든 토큰 쌍을 직접 보므로 표현력은 좋지만 비용이 크다. 반대로 linear attention은 지금까지의 문맥을 압축된 상태로 다루기 때문에 효율적이지만, 압축 과정에서 정보가 충돌하거나 희석될 수 있다.

Kimi Delta Attention(KDA)은 이 문제를 다루는 구성 요소로 소개된다. Kimi Linear 논문은 KDA를 Gated DeltaNet을 확장한 linear attention module로 설명한다. 영상에서는 DeltaNet, Gated DeltaNet을 거쳐 KDA로 이어지는 흐름을 짚으면서, context 경계가 바뀔 때 오래된 memory를 어떻게 지우고 필요한 정보를 어떻게 보존할지가 중요하다고 본다. 단순히 attention을 싸게 만드는 것이 아니라, 싸게 만들면서 잃어버리는 정보를 보완하는 방향이다.

Kimi K3의 attention layer 구성도 이 흐름과 이어진다. 공식 자료는 attention layer를 69개 KDA와 24개 Gated MLA로 제시한다. 영상에서는 이를 3:1 비율의 결합으로 설명하며, linear attention만으로 끝내지 않고 Multi-Head Latent Attention 계열을 섞어 정보 손실을 보완하는 구조로 읽는다. 이 지점은 DeepSeek-V2에서 알려진 MLA와도 연결된다.

또 하나의 구성 요소는 Attention Residuals다. 영상에서는 layer가 깊어지고 여러 가중합이 반복될수록 정보의 크기나 표현이 약해질 수 있다는 관점에서 이 구조를 설명한다. Residual은 오래된 아이디어지만, 여기서는 attention 출력의 안정성과 보존을 위해 다시 쓰이는 장치로 볼 수 있다.

MoE 쪽에서는 더 sparse한 방향이 핵심이다. 이전 MoE 모델들이 expert 일부를 선택하는 방식으로 계산량을 줄였다면, Kimi K3는 expert 수를 896개까지 늘리고 그중 16개만 활성화한다. 영상은 이런 구조가 다양한 패턴을 더 세밀하게 나눠 학습할 수 있게 하지만, 동시에 routing과 안정성 문제를 키운다고 본다. 그래서 shared expert, latent representation, normalization, quantile 기반 보정 같은 장치들이 중요해진다.

위치 인코딩에서는 NoPE가 다뤄진다. 영상은 NoPE를 별도 기술 이름이라기보다 position encoding을 쓰지 않는 접근이라고 설명한다. 긴 context를 다루는 모델에서 RoPE, YaRN 같은 위치 인코딩 확장 방식이 한 축이라면, NoPE는 일부 attention 경로에서 위치 정보를 명시적으로 주입하지 않는 다른 축이다. Kimi K3는 이러한 흐름 속에서 RoPE 기반 확장과는 다른 선택지를 보여 주는 사례로 볼 수 있다.

마지막으로 post-training에서는 on-policy distillation과 지식 그래프 task synthesis가 언급된다. 영상은 distillation을 단순히 큰 teacher의 답을 작은 student가 따라 하는 것으로만 보지 않는다. Student가 실제로 만든 trajectory 위에서 teacher의 분포를 비교하고, 특정 도메인이나 skill을 더 잘하도록 학습시키는 방식이 점점 중요해진다는 관점이다.

발표자료가 마지막에 따로 짚은 학습 인프라도 중요하다. KDA를 긴 sequence에서 실제로 학습하려면 chunkwise KDA처럼 병렬 학습이 가능한 kernel/algorithm이 필요하고, AttnRes도 모든 이전 layer를 순진하게 보지 않도록 Block AttnRes로 비용을 줄여야 한다. 여기에 Per-Head Muon Optimizer처럼 head 단위 최적화 안정성을 높이는 장치가 붙는다. 결국 K3의 구조 변화는 paper architecture만의 문제가 아니라, 긴 context를 학습 가능한 형태로 만드는 infra co-design과 함께 간다.

## Impact

Kimi K3 같은 모델 리포트를 읽을 때는 큰 숫자보다 병목의 위치를 먼저 보는 편이 좋다.

| 구성 요소 | 겨냥하는 문제 | 읽을 때 볼 질문 |
| --- | --- | --- |
| Kimi Delta Attention | 긴 context에서 full attention 비용과 memory 압축 문제 | 효율화하면서 어떤 정보를 잃고 어떻게 보완하는가 |
| Gated MLA | attention 표현 압축과 KV cache 부담 | linear attention만으로 부족한 표현력을 어디서 보완하는가 |
| Attention Residuals | 깊은 layer에서 attention 정보가 약해지는 문제 | layer가 깊어질수록 출력 안정성을 어떻게 유지하는가 |
| Stable LatentMoE | 큰 모델 용량과 낮은 활성 계산량의 병행 | expert routing, shared expert, latent 압축이 안정적인가 |
| NoPE | 긴 context와 위치 정보 주입 방식 | 위치 인코딩을 줄였을 때 길이 일반화와 표현력이 유지되는가 |
| On-Policy Distillation | post-training과 agentic reasoning 효율 | student가 실제 생성한 경로 위에서 무엇을 배우는가 |

이 관점은 다른 모델 리포트를 읽을 때도 그대로 쓸 수 있다. "총 파라미터가 몇 개인가"보다 "토큰마다 실제로 얼마나 계산하는가", "긴 context에서 어떤 attention을 쓰는가", "MoE routing이 안정적인가", "post-training에서 어떤 데이터를 합성하고 어떤 teacher 신호를 쓰는가"를 함께 봐야 한다.

특히 Kimi K3는 여러 최신 아이디어를 하나의 모델에 조합한 사례라서, 개별 논문만 볼 때보다 구조 간 trade-off가 더 잘 보인다. KDA로 attention 비용을 줄이면 정보 손실 문제가 생기고, 이를 MLA나 residual로 보완한다. Expert 수를 늘리면 표현력은 커지지만 routing 안정성이 중요해진다. Context를 늘리면 position encoding과 memory 관리 전략이 다시 문제가 된다.

## Summary

이 영상의 핵심은 Kimi K3를 "큰 open model"로만 보지 말고, 최신 LLM 구조 변화의 묶음으로 읽어 보자는 것이다. KDA는 attention 비용과 memory 압축 문제를, Gated MLA와 Attention Residuals는 표현 보존 문제를, Stable LatentMoE는 큰 용량과 sparse 활성화의 균형을, NoPE와 distillation은 긴 context와 post-training 쪽 문제를 맡는다.

그래서 Kimi K3 리포트를 읽을 때는 benchmark 표에서 멈추기보다 architecture summary를 천천히 보는 편이 좋다. 어떤 layer가 어떤 attention을 쓰는지, expert가 얼마나 sparse하게 선택되는지, shared expert나 latent representation이 왜 들어갔는지, 긴 context와 post-training을 어떤 방식으로 다루는지를 따라가면 최근 LLM 설계의 큰 방향이 보인다.

개인적으로는 이 영상이 특정 모델 홍보보다 "모델 구조 공부를 어디서 시작하면 좋은가"에 더 가깝게 느껴진다. Kimi K3 하나를 읽으면 Kimi Linear, DeepSeek-V2, Gated DeltaNet, YaRN, on-policy distillation 같은 주변 흐름까지 자연스럽게 이어지기 때문이다.

## Reference

- [모델 구조 공부하시는 분들께 권하는 리포트, Kimi K3 - YouTube](https://www.youtube.com/watch?v=njM0LT4s6_0&t=7s)
- [Kimi K3: Open Frontier Intelligence](https://arxiv.org/abs/2607.24653)
- [MoonshotAI/Kimi-K3 공식 저장소](https://github.com/MoonshotAI/Kimi-K3)
- [Kimi K3 Open Source Announcement](https://www.kimi.com/news/kimi-k3-open-source)
- [Kimi Linear: An Expressive, Efficient Attention Architecture](https://arxiv.org/abs/2510.26692)
- [Attention Residuals](https://arxiv.org/abs/2603.15031)
- [Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention](https://arxiv.org/abs/2006.16236)
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- [Gated Delta Networks: Improving Mamba2 with Delta Rule](https://arxiv.org/abs/2412.06464)
- [Qwen3.8-Flash-Next: A New Architecture, Towards Ultimate Cost-Efficiency](https://qwen.ai/blog?id=qwen3.8-flash-next)
- [Gated Attention for Large Language Models: Non-linearity, Sparsity, and Attention-Sink-Free](https://arxiv.org/abs/2505.06708)
- [Rope to Nope and Back Again: A New Hybrid Attention Strategy](https://arxiv.org/abs/2501.18795)
- [LatentMoE: Toward Optimal Accuracy per FLOP and Parameter in Mixture of Experts](https://arxiv.org/abs/2601.18089)
- [Gemma explained: What’s new in Gemma 3](https://developers.googleblog.com/gemma-explained-whats-new-in-gemma-3/)
- [DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model](https://arxiv.org/abs/2405.04434)
- [YaRN: Efficient Context Window Extension of Large Language Models](https://arxiv.org/abs/2309.00071)
- [On-Policy Distillation - Thinking Machines Lab](https://thinkingmachines.ai/blog/on-policy-distillation/)
