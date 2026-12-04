---
title: "16 · KV Cache"
url: "AI基础设施/16-KV-Cache.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 16 · KV Cache

## 核心问题：复用了前缀计算，为什么显存反而不够了？

## 一句话：固定参数和一致前缀规则下，旧 K/V 可以复用；它们也会随着上下文长度与并发请求一起增长，可能成为最大的动态显存开销之一。

## 读完会做什么：说明缓存复用的前提，区分被省掉的计算与新增的容量。

## 先修：15 章；08 FlashAttention。

## 本章地图：16-1 为什么需要它 → 16-2 有多大、GQA / MQA → 16-3 MLA：压缩与吸收 → 16-4 RoPE 解耦与节省 → 16-5 朴素管理的浪费、四个优化与 batch 估算

## [16-1 · 为什么需要 KV Cache？Q、K、V 各管什么](16-1.md) <!-- embed --> <!-- markmap: fold -->

## [16-2 · KV Cache 有多大？容量公式与 GQA / MQA](16-2.md) <!-- embed --> <!-- markmap: fold -->

## [16-3 · MLA：存潜向量，「吸收」为什么不用额外花钱](16-3.md) <!-- embed --> <!-- markmap: fold -->

## [16-4 · RoPE 解耦与 MLA 到底省了多少](16-4.md) <!-- embed --> <!-- markmap: fold -->

## [16-5 · 朴素管理的浪费与四个能立刻用的优化；算你能开多大 batch](16-5.md) <!-- embed --> <!-- markmap: fold -->
