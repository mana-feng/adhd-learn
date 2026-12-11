---
title: "大模型全景导论"
url: "大模型全景导论/index.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 大模型全景导论

## 📄 目录页 <!-- markmap: fold -->
- 首页卡片：🗺️ ｜ 看清 Transformer、RAG、微调与多模态，找到想深入的方向。
- 栏目：51 篇导论单元 + 1 篇架构速查
- 简介：从模型原理、训练和部署到 RAG、多模态、评测与安全。
- 按钮：[从全景地图开始](01-一张图看懂大模型全景.md)
- 说明 <!-- markmap: fold -->
  - 下面的时间按正文字符数粗估，只表示阅读；代码运行、数据准备与训练另计。模型、工具、价格及法规使用前需核对当时版本。
- 卡片 <!-- markmap: fold -->
  - 00-怎么用这份导论 ｜ 🧭 ｜ 阅读约 21 分钟
  - 01-一张图看懂大模型全景 ｜ 🗺️ ｜ 阅读约 24 分钟
  - 02-Transformer原理 ｜ ⚙️ ｜ 阅读约 15 分钟
  - 03-Tokenizer与上下文 ｜ 🔤 ｜ 阅读约 13 分钟
  - 04-训练三阶段 ｜ 🏭 ｜ 阅读约 12 分钟
  - 04b-中训练、继续预训练与退火 ｜ 🔥 ｜ 阅读约 5 分钟
  - 04c-偏好对齐与可验证奖励 ｜ ⚖️ ｜ 阅读约 7 分钟
  - 04d-合成数据、蒸馏与模型退化 ｜ 🧬 ｜ 阅读约 5 分钟
  - 05-微调与LoRA ｜ 🎯 ｜ 阅读约 27 分钟
  - 05b-LoRA从数据到验收 ｜ 🧪 ｜ 阅读约 19 分钟
  - 02b-现代LLM架构的四处改动 ｜ 🔩 ｜ 阅读约 9 分钟
  - 02c-为什么都是Decoder-only ｜ ➡️ ｜ 阅读约 13 分钟
  - 02e-SwiGLU与RoPE ｜ 🚪 ｜ 阅读约 7 分钟
  - 02f-RoPE与位置感 ｜ 🌀 ｜ 阅读约 8 分钟
  - 02d-MoE混合专家 ｜ 🧑‍🔬 ｜ 阅读约 7 分钟
  - 02i-MoE细粒度与共享专家 ｜ 🧩 ｜ 阅读约 7 分钟
  - 02g-注意力如何减少KV缓存 ｜ 🗜️ ｜ 阅读约 6 分钟
  - 02h-全注意力、线性注意力与状态空间 ｜ 📐 ｜ 阅读约 7 分钟
  - 06-推理优化 ｜ ⚡ ｜ 阅读约 31 分钟
  - 06d-降延迟与三个指标 ｜ 🏎️ ｜ 阅读约 23 分钟
  - 06b-解码策略 ｜ 🎲 ｜ 阅读约 18 分钟
  - 06c-解码参数怎么调 ｜ 🎛️ ｜ 阅读约 30 分钟
  - 06e-约束解码与结构化输出 ｜ 🔒 ｜ 阅读约 5 分钟
  - 06f-工具调用、MCP与GUI边界 ｜ 🧰 ｜ 阅读约 7 分钟
  - 06g-进阶采样、pass@k与前缀复用 ｜ 🎲 ｜ 阅读约 5 分钟
  - 07-本地部署与开源生态 ｜ 💻 ｜ 阅读约 20 分钟
  - 07b-开源生态怎么选 ｜ 🧰 ｜ 阅读约 23 分钟
  - 08-RAG深水区 ｜ 🔍 ｜ 阅读约 24 分钟
  - 08b-重排与Embedding选型 ｜ 🎯 ｜ 阅读约 22 分钟
  - 08c-RAG怎么评估 ｜ 🧪 ｜ 阅读约 40 分钟
  - 08d-RAG进阶方向 ｜ 🕸️ ｜ 阅读约 19 分钟
  - 08e-复杂文档与多模态RAG诊断 ｜ 🔎 ｜ 阅读约 7 分钟
  - 09-推理范式 ｜ 🧩 ｜ 阅读约 28 分钟
  - 09b-验证器搜索与测试时预算 ｜ 🔍 ｜ 阅读约 5 分钟
  - 10-多模态 ｜ 🖼️ ｜ 阅读约 15 分钟
  - 10d-CLIP与对比学习 ｜ 🧲 ｜ 阅读约 23 分钟
  - 10e-原生多模态与联合建模 ｜ 🧩 ｜ 阅读约 5 分钟
  - 10b-图像生成 ｜ 🎨 ｜ 阅读约 16 分钟
  - 10f-流匹配、Rectified-Flow与视觉自回归 ｜ 🎨 ｜ 阅读约 7 分钟
  - 10c-语音与视频 ｜ 🔊 ｜ 阅读约 17 分钟
  - 10g-实时语音与视频时间建模 ｜ 🎙️ ｜ 阅读约 5 分钟
  - 11-评测体系 ｜ 📊 ｜ 阅读约 25 分钟
  - 11b-私有评测集怎么建 ｜ 🔨 ｜ 阅读约 19 分钟
  - 11c-长上下文专项评测与失败诊断 ｜ 📏 ｜ 阅读约 5 分钟
  - 12-对齐与AI安全 ｜ 🛡️ ｜ 阅读约 24 分钟
  - 12b-越狱与纵深防御 ｜ 🥷 ｜ 阅读约 9 分钟
  - 12c-可解释性与模型治理边界 ｜ 🛡️ ｜ 阅读约 5 分钟
  - 13-LLMOps ｜ 🔧 ｜ 阅读约 26 分钟
  - 14-合规与伦理 ｜ ⚖️ ｜ 阅读约 27 分钟
  - 15-数学地基 ｜ ➗ ｜ 阅读约 30 分钟
  - 16-你该挖哪一块 ｜ 🎓 ｜ 阅读约 22 分钟

## 入口 <!-- markmap: fold -->
- [00 · 怎么用这份导论](00-怎么用这份导论.md) <!-- embed --> <!-- markmap: fold -->
- [01 · 一张图看懂大模型全景](01-一张图看懂大模型全景.md) <!-- embed --> <!-- markmap: fold -->

## 底层 · 模型是怎么造出来的 <!-- markmap: fold -->
- [02 · 模型怎样处理一句话](02-Transformer原理.md) <!-- embed --> <!-- markmap: fold -->
- [02c · 选读：模型怎样逐个 token 生成](02c-为什么都是Decoder-only.md) <!-- embed --> <!-- markmap: fold -->
- [03 · 文字怎样进入模型](03-Tokenizer与上下文.md) <!-- embed --> <!-- markmap: fold -->
- [04 · 它怎样从续写机变成助手](04-训练三阶段.md) <!-- embed --> <!-- markmap: fold -->
- [04b · 中训练与退火：预训练和 SFT 之间多出的一段](04b-中训练、继续预训练与退火.md) <!-- embed --> <!-- markmap: fold -->
- [04c · 偏好对齐与可验证奖励](04c-偏好对齐与可验证奖励.md) <!-- embed --> <!-- markmap: fold -->
- [04d · 合成数据、蒸馏与模型退化](04d-合成数据、蒸馏与模型退化.md) <!-- embed --> <!-- markmap: fold -->
- [05 · 怎样把模型变成你的助手](05-微调与LoRA.md) <!-- embed --> <!-- markmap: fold -->
- [05b · LoRA：从数据到验收](05b-LoRA从数据到验收.md) <!-- embed --> <!-- markmap: fold -->
- [专题 A · 现代模型为什么更容易训稳](02b-现代LLM架构的四处改动.md) <!-- embed --> <!-- markmap: fold -->
- [专题 B · SwiGLU：模型怎样筛选信息](02e-SwiGLU与RoPE.md) <!-- embed --> <!-- markmap: fold -->
- [专题 C · RoPE：模型怎样知道位置](02f-RoPE与位置感.md) <!-- embed --> <!-- markmap: fold -->
- [专题速查 · 四项升级一页对照（Pre-LN、RMSNorm、SwiGLU、RoPE）](../transformer-four-upgrades.md) <!-- embed --> <!-- markmap: fold -->
- [专题 D · MoE：怎样把模型做大而不每次全开](02d-MoE混合专家.md) <!-- embed --> <!-- markmap: fold -->
- [专题 D 选读 · MoE 细粒度与共享专家](02i-MoE细粒度与共享专家.md) <!-- embed --> <!-- markmap: fold -->
- [专题 E · 注意力如何减少 KV 缓存：MHA、MQA、GQA 与 MLA](02g-注意力如何减少KV缓存.md) <!-- embed --> <!-- markmap: fold -->
- [专题 F · 全注意力、线性注意力与状态空间](02h-全注意力、线性注意力与状态空间.md) <!-- embed --> <!-- markmap: fold -->

## 中层 · 怎么让它跑起来 <!-- markmap: fold -->
- [06 · 推理优化：先弄清瓶颈，再省显存](06-推理优化.md) <!-- embed --> <!-- markmap: fold -->
- [06d · 降延迟，以及三个指标怎么权衡](06d-降延迟与三个指标.md) <!-- embed --> <!-- markmap: fold -->
- [06b · 解码策略：模型是怎么选出下一个词的](06b-解码策略.md) <!-- embed --> <!-- markmap: fold -->
- [06c · 解码参数怎么调，出问题怎么查](06c-解码参数怎么调.md) <!-- embed --> <!-- markmap: fold -->
- [06e · 约束解码：为什么能锁住 JSON，却锁不住事实](06e-约束解码与结构化输出.md) <!-- embed --> <!-- markmap: fold -->
- [06f · 从模型提出调用到系统完成动作](06f-工具调用、MCP与GUI边界.md) <!-- embed --> <!-- markmap: fold -->
- [06g · 进阶采样、pass@k 与前缀复用](06g-进阶采样、pass@k与前缀复用.md) <!-- embed --> <!-- markmap: fold -->
- [07 · 本地部署：把模型跑在自己机器上](07-本地部署与开源生态.md) <!-- embed --> <!-- markmap: fold -->
- [07b · 开源生态怎么选，以及要不要自建](07b-开源生态怎么选.md) <!-- embed --> <!-- markmap: fold -->

## 上层 · 怎么用好它 <!-- markmap: fold -->
- [08 · RAG：先搭出一个能用的](08-RAG深水区.md) <!-- embed --> <!-- markmap: fold -->
- [08b · 重排与 Embedding 选型](08b-重排与Embedding选型.md) <!-- embed --> <!-- markmap: fold -->
- [08c · 查询侧处理，和 RAG 怎么评估](08c-RAG怎么评估.md) <!-- embed --> <!-- markmap: fold -->
- [08d · RAG 进阶方向](08d-RAG进阶方向.md) <!-- embed --> <!-- markmap: fold -->
- [08e · 复杂文档与多模态 RAG：证据在哪一步丢失](08e-复杂文档与多模态RAG诊断.md) <!-- embed --> <!-- markmap: fold -->
- [09 · 推理范式：先找瓶颈，再决定怎样求解](09-推理范式.md) <!-- embed --> <!-- markmap: fold -->
- [09b · 验证器搜索与测试时预算](09b-验证器搜索与测试时预算.md) <!-- embed --> <!-- markmap: fold -->
- [10 · 多模态：视觉理解（VLM）](10-多模态.md) <!-- embed --> <!-- markmap: fold -->
- [10d · CLIP 与对比学习](10d-CLIP与对比学习.md) <!-- embed --> <!-- markmap: fold -->
- [10e · 原生多模态与联合建模](10e-原生多模态与联合建模.md) <!-- embed --> <!-- markmap: fold -->
- [10b · 图像生成：扩散模型](10b-图像生成.md) <!-- embed --> <!-- markmap: fold -->
- [10f · 流匹配、Rectified Flow 与视觉自回归](10f-流匹配、Rectified-Flow与视觉自回归.md) <!-- embed --> <!-- markmap: fold -->
- [10c · 语音与视频](10c-语音与视频.md) <!-- embed --> <!-- markmap: fold -->
- [10g · 实时语音与视频时间建模](10g-实时语音与视频时间建模.md) <!-- embed --> <!-- markmap: fold -->

## 外围 · 怎么放心用 <!-- markmap: fold -->
- [11 · 评测体系：Benchmark 的真相](11-评测体系.md) <!-- embed --> <!-- markmap: fold -->
- [11b · 私有评测集：建一把自己的尺子](11b-私有评测集怎么建.md) <!-- embed --> <!-- markmap: fold -->
- [11c · 长上下文专项评测与失败诊断](11c-长上下文专项评测与失败诊断.md) <!-- embed --> <!-- markmap: fold -->
- [12 · 对齐：让模型长成想要的样子](12-对齐与AI安全.md) <!-- embed --> <!-- markmap: fold -->
- [12b · 越狱、红队与纵深防御](12b-越狱与纵深防御.md) <!-- embed --> <!-- markmap: fold -->
- [12c · 可解释性与模型治理边界](12c-可解释性与模型治理边界.md) <!-- embed --> <!-- markmap: fold -->
- [13 · LLMOps：把它当软件来运维](13-LLMOps.md) <!-- embed --> <!-- markmap: fold -->
- [14 · 合规、法律与伦理](14-合规与伦理.md) <!-- embed --> <!-- markmap: fold -->

## 下一步 <!-- markmap: fold -->
- [16 · 你该挖哪一块](16-你该挖哪一块.md) <!-- embed --> <!-- markmap: fold -->

## 随时查 <!-- markmap: fold -->
- [15 · 数学地基：只补当前用得到的](15-数学地基.md) <!-- embed --> <!-- markmap: fold -->
