---
title: "17 · 连续批处理与 PagedAttention"
url: "AI基础设施/17-连续批处理与PagedAttention.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 17 · 连续批处理与 PagedAttention

## 核心问题：请求补位和 KV 分块，分别解决了哪种浪费？

## 一句话：连续批处理填补调度空槽，PagedAttention 管理缓存块。两者可以协作，但一个管「现在轮到谁算」，一个管「KV 放在哪里」。

## 读完会做什么：把调度空槽与缓存映射分开，再权衡吞吐和尾延迟。

## 先修：15 章；16 KV-Cache。

## 本章地图：17-1 连续批处理与 Prefill 干扰 → 17-3 块表 → 17-4 块共享与调度 → 17-2 跨机 P/D 分离 → 17-5 两池配比与交接

## [17-1 · 静态批处理浪费在哪？连续批处理与 Prefill 的干扰](17-1.md) <!-- embed --> <!-- markmap: fold -->

## [17-3 · PagedAttention：用块表把逻辑位置映射到物理块](17-3.md) <!-- embed --> <!-- markmap: fold -->

## [17-4 · 写时复制的共享、实际怎么用、调度策略](17-4.md) <!-- embed --> <!-- markmap: fold -->

## [17-2 · P/D 分离的那笔账：KV 要跨机搬](17-2.md) <!-- embed --> <!-- markmap: fold -->

## [17-5 · P/D 解耦：怎样给两阶段分配副本？](17-5.md) <!-- embed --> <!-- markmap: fold -->
