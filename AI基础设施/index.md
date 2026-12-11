---
title: "AI 基础设施"
url: "AI基础设施/index.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# AI 基础设施

## 📄 目录页 <!-- markmap: fold -->
- 首页卡片：⚙️ ｜ 理解显存、带宽、并行和推理服务，让模型跑得起。
- 栏目：AI 基础设施 · 章节索引
- 问题：这次排障，该从哪一章开始？
- 导语：先找到眼前的问题，再进入完整章节地图。这里不要求从第一页顺读，也不把打卡比例当作已掌握。
- 读完会做什么：能把当前问题定位到硬件瓶颈、分布式训练或推理服务，并选到相应章节。相关小节为[容量与速度的区别](00-怎么用这份教程.md#_2)。
- 简介：**模型是「算什么」，Infra 是「怎么把它算出来、算得起」。**
- 简介：这套教程回答三个问题：怎样判断 GPU 在计算、搬运、通信还是等待数据、 一张卡装不下的模型怎么切、以及怎样按负载核算训练与推理成本。 **不需要你会写 CUDA**，但帮助你逐步解释 profiler 中的关键指标。
- 按钮：[⚡ 从「在解决什么问题」开始](01-AI-Infra在解决什么问题.md)
- 🧭 它和其他教程的关系 <!-- markmap: fold -->
  - 知道模型怎么算之后，这套教程接着讲：怎么让它在有限的显存、时间和预算内跑起来？
  - 🖼 图：按眼前的问题选一条路线，点阶段名称直达目录。三条路线不是必修顺序。依据：[00 · 阅读建议](00-怎么用这份教程.md#_3)、[01 · 从症状找证据](01-AI-Infra在解决什么问题.md#_3)。 <!-- fig: index-relation -->
    - 单卡 · 反向传播与参数更新 → 显存不够或 GPU 慢 → 硬件与瓶颈（02–04）、单卡优化（06–09）
    - 多卡 · Transformer 的结构与参数规模 → 单卡装不下或训练中断 → 分布式训练与稳定性（05、10–14、21–22）
    - 线上 · 调用 API 并接收流式回复 → 排队慢或生成慢 → 推理与服务（15–20），模型压缩拓展（18b–18c）选读
    - 通用入口 · 01 诊断四道关、23 可观测性与成本、24 实战与挑战、附录 A 速查
- ⭐ 三章别跳 <!-- markmap: fold -->
  - **第 3 章 · 显存与带宽墙** 理解这一章之后，你会发现大部分「性能优化」其实都是同一件事： **少搬点数据**。它是后面 FlashAttention、量化、KV Cache 的共同前提。
  - **第 4 章 · Roofline 与 MFU** 估计计算与搬运上限的参考工具。 MFU 需配合时间线、吞吐与质量一起判断。
  - **第 15 章 · 推理≠训练** 把训练的经验直接套到推理上是最常见的昂贵错误。 这一章讲清楚不同阶段、批量与输入长度怎样改变瓶颈。
- 章节标记与阅读记录 <!-- markmap: fold -->
  - **章节标记。** 🎁 表示拓展内容，⭐ 表示核心内容。
  - **阅读记录。** 章节回顾汇总关键结论。打卡进度与阅读位置分开看；只有相应工具已保存的位置才可恢复。
- 卡片 <!-- markmap: fold -->
  - 06b-新硬件与FP8-FP4低精度 ｜ 🎁 ｜
  - 07b-编译器视角与TVM-XLA对照 ｜ 🎁 ｜
  - 08b-推理Attention后端与CUDA-Graph ｜ 🎁 ｜
  - 14b-长序列CP与MoE专家并行 ｜ 🎁 ｜
  - 19b-前沿投机解码与耦合边界 ｜ 🎁 ｜
  - 23b-性能分析与压测回归工程链 ｜ 🎁 ｜
  - 11b-分布式训练最小实训与框架映射 ｜ 🎁 ｜
  - 13b-前沿流水线与大Batch优化器 ｜ 🎁 ｜
  - 25a-CUDA编程模型与访存优化 ｜ 🎁 ｜
  - 25b-CUDA经典算子Reduce-GEMM-Softmax ｜ 🎁 ｜
  - 25c-Triton算子实战与正确性验证 ｜ 🎁 ｜
  - 10-数据并行与AllReduce ｜ ⭐ ｜ ⏱26 分钟
  - 11-ZeRO与FSDP ｜ ⭐⭐ ｜ ⏱28 分钟
  - 12-张量并行 ｜ ⭐ ｜ ⏱26 分钟
  - 13-流水线并行 ｜ ⭐ ｜ ⏱26 分钟
  - 14-并行策略怎么组合 ｜ ⭐⭐ ｜ ⏱22 分钟
  - 24-实战与挑战项目 ｜ ⭐ ｜ ⏱项目 1–2 天 / 挑战 4–7 天
  - 02-GPU到底是什么 ｜ ⭐ ｜ ⏱26 分钟
  - 03-显存与带宽墙 ｜ ⭐⭐ ｜ ⏱30 分钟
  - 04-Roofline与MFU ｜ ⭐⭐ ｜ ⏱28 分钟
  - 05-互联与集群拓扑 ｜ ⭐ ｜ ⏱24 分钟
  - 15-推理和训练是两回事 ｜ ⭐⭐ ｜ ⏱28 分钟
  - 16-KV-Cache ｜ ⭐⭐ ｜ ⏱52 分钟
  - 17-连续批处理与PagedAttention ｜ ⭐⭐ ｜ ⏱38 分钟
  - 18-量化 ｜ ⭐ ｜ ⏱32 分钟（参考，可分次读）
  - 18b-知识蒸馏 ｜ 🎁 ｜ ⏱68 分钟
  - 18c-剪枝与稀疏化 ｜ 🎁 ｜ ⏱36 分钟（参考，可分次读）
  - 19-投机解码 ｜  ｜ ⏱34 分钟
  - 20-推理服务化 ｜ ⭐ ｜ ⏱42 分钟
  - 21-训练稳定性与故障恢复 ｜ ⭐ ｜ ⏱26 分钟
  - 22-数据管线与存储 ｜  ｜ ⏱24 分钟
  - 23-可观测性与成本 ｜ ⭐ ｜ ⏱26 分钟
  - 附录A-速查 ｜  ｜ 
  - 06-混合精度 ｜ ⭐ ｜ ⏱26 分钟
  - 07-算子融合与编译 ｜  ｜ ⏱24 分钟
  - 08-FlashAttention ｜ ⭐⭐ ｜ ⏱30 分钟
  - 09-显存优化全家桶 ｜ ⭐ ｜ ⏱28 分钟
  - 00-怎么用这份教程 ｜  ｜ ⏱3–5 分钟
  - 01-AI-Infra在解决什么问题 ｜ ⭐ ｜ ⏱22 分钟

## 起步 <!-- markmap: fold -->
- [00 · 怎么用这份教程](00-怎么用这份教程.md) <!-- embed --> <!-- markmap: fold -->
- [01 · AI Infra 在解决什么问题](01-AI-Infra在解决什么问题.md) <!-- embed --> <!-- markmap: fold -->

## 硬件与瓶颈 <!-- markmap: fold -->
- [02 · GPU 到底是什么](02-GPU到底是什么.md) <!-- embed --> <!-- markmap: fold -->
- [03 · 显存与带宽墙](03-显存与带宽墙.md) <!-- embed --> <!-- markmap: fold -->
- [04 · Roofline 与 MFU](04-Roofline与MFU.md) <!-- embed --> <!-- markmap: fold -->

## 单卡优化 <!-- markmap: fold -->
- [06 · 混合精度](06-混合精度.md) <!-- embed --> <!-- markmap: fold -->
- [06b · 新 GPU 和低精度](06b-新硬件与FP8-FP4低精度.md) <!-- embed --> <!-- markmap: fold -->
- [07 · 算子融合与编译](07-算子融合与编译.md) <!-- embed --> <!-- markmap: fold -->
- [07b · 编译器视角：模型图经过了什么才成为 kernel？](07b-编译器视角与TVM-XLA对照.md) <!-- embed --> <!-- markmap: fold -->
- [08 · FlashAttention](08-FlashAttention.md) <!-- embed --> <!-- markmap: fold -->
- [08b · Attention 后端与图回放](08b-推理Attention后端与CUDA-Graph.md) <!-- embed --> <!-- markmap: fold -->
- [09 · 显存优化全家桶](09-显存优化全家桶.md) <!-- embed --> <!-- markmap: fold -->

## 分布式训练与稳定性 <!-- markmap: fold -->
- [05 · 互联与集群拓扑](05-互联与集群拓扑.md) <!-- embed --> <!-- markmap: fold -->
- [10 · 数据并行与 AllReduce](10-数据并行与AllReduce.md) <!-- embed --> <!-- markmap: fold -->
- [11 · ZeRO 与 FSDP](11-ZeRO与FSDP.md) <!-- embed --> <!-- markmap: fold -->
- [11b · 分布式训练最小实训：从梯度对账到断点恢复](11b-分布式训练最小实训与框架映射.md) <!-- embed --> <!-- markmap: fold -->
- [12 · 张量并行](12-张量并行.md) <!-- embed --> <!-- markmap: fold -->
- [13 · 流水线并行](13-流水线并行.md) <!-- embed --> <!-- markmap: fold -->
- [13b · 流水线拓展：拆开反向，再看大批量优化](13b-前沿流水线与大Batch优化器.md) <!-- embed --> <!-- markmap: fold -->
- [14 · 并行策略怎么组合](14-并行策略怎么组合.md) <!-- embed --> <!-- markmap: fold -->
- [14b · 长序列与专家并行](14b-长序列CP与MoE专家并行.md) <!-- embed --> <!-- markmap: fold -->
- [21 · 训练稳定性与故障恢复](21-训练稳定性与故障恢复.md) <!-- embed --> <!-- markmap: fold -->
- [22 · 数据管线与存储](22-数据管线与存储.md) <!-- embed --> <!-- markmap: fold -->

## 推理与服务 <!-- markmap: fold -->
- [15 · 推理和训练是两回事](15-推理和训练是两回事.md) <!-- embed --> <!-- markmap: fold -->
- [16 · KV Cache](16-KV-Cache.md) <!-- embed --> <!-- markmap: fold -->
- [17 · 连续批处理与 PagedAttention](17-连续批处理与PagedAttention.md) <!-- embed --> <!-- markmap: fold -->
- [18 · 量化](18-量化.md) <!-- embed --> <!-- markmap: fold -->
- [19 · 投机解码](19-投机解码.md) <!-- embed --> <!-- markmap: fold -->
- [19b · 投机解码新方案](19b-前沿投机解码与耦合边界.md) <!-- embed --> <!-- markmap: fold -->
- [20 · 推理服务化](20-推理服务化.md) <!-- embed --> <!-- markmap: fold -->

## 模型压缩拓展 <!-- markmap: fold -->
- [18b · 知识蒸馏](18b-知识蒸馏.md) <!-- embed --> <!-- markmap: fold -->
- [18c · 剪枝与稀疏化](18c-剪枝与稀疏化.md) <!-- embed --> <!-- markmap: fold -->

## 可观测性、成本与实战 <!-- markmap: fold -->
- [23 · 可观测性与成本](23-可观测性与成本.md) <!-- embed --> <!-- markmap: fold -->
- [23b · 性能回归工程链](23b-性能分析与压测回归工程链.md) <!-- embed --> <!-- markmap: fold -->
- [24 · 实战与挑战项目](24-实战与挑战项目.md) <!-- embed --> <!-- markmap: fold -->

## 选修：CUDA 与 Triton 算子实战 <!-- markmap: fold -->
- [25a · CUDA 编程模型与访存优化（选修）](25a-CUDA编程模型与访存优化.md) <!-- embed --> <!-- markmap: fold -->
- [25b · CUDA 经典算子：归约、GEMM 与 Softmax（选修）](25b-CUDA经典算子Reduce-GEMM-Softmax.md) <!-- embed --> <!-- markmap: fold -->
- [25c · Triton 算子实战与正确性验证（选修）](25c-Triton算子实战与正确性验证.md) <!-- embed --> <!-- markmap: fold -->

## 随时查 <!-- markmap: fold -->
- [附录 A · 速查](附录A-速查.md) <!-- embed --> <!-- markmap: fold -->
