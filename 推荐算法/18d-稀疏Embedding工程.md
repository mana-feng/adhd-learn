---
title: "18d · 稀疏 Embedding 工程：TorchRec 与 Monolith"
status: "新页，网址待定"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 18d · 稀疏 Embedding 工程：TorchRec 与 Monolith

## 核心问题：大表放不下、热门 ID 又集中到同一张卡时，应该切表还是改变表的管理方式？

## 一句话：TorchRec 用分片和流水线分担训练存储与搬运；Monolith 用按键区分的动态表管理长尾和时间变化。两者解决的是不同问题。

## 读完会做什么：算权重和训练状态，比较分片容量与热点负载，手算布谷鸟哈希插入，并解释频次与过期为何都不能替代容量预算。

## 先修：[推荐特征工程](07-特征工程.md)、[Embedding 存储与在线更新](15-4.md#embedding)；选读[并行策略](../AI基础设施/14-并行策略怎么组合.md)。

## 本章地图：先算每卡放多少、查多少 → 再决定动态表保留哪些键。

## [18d-1 · 亿级稀疏表怎么切：TorchRec 分片与流水线](18d-1.md) <!-- embed --> <!-- markmap: fold -->

## [18d-2 · 无冲突哈希与动态淘汰：Monolith 与仿真实验](18d-2.md) <!-- embed --> <!-- markmap: fold -->

## 本章术语（6 条） <!-- markmap: fold -->
- 稀疏嵌入（sparse embedding）：按编号查向量，一个批次通常只访问整表的一小部分。例如只查这批样本里的物品 ID。
- 分片（sharding）：把参数拆开存放。例如按表（TW）、按行（RW）、按列（CW），或在节点内按行切表（TRW）。
- 全交换（All-to-All）：各进程按目的地互发不同数据。例如把各卡批次里的 ID 发给对应分片。
- 热点倾斜（hot-key skew）：负载集中到少数高频键。例如行级切分的容量均衡，某个热门 ID 仍只在一张卡上。
- 布谷鸟哈希（Cuckoo Hashing）：全键有多个候选位置，插入时可搬迁已有键。例如两个 ID 的第一槽相同，仍能分别保存。
- 频次过滤与生存时间（Time to Live，TTL）：没达到频次的 ID 暂不分配；长期未活跃的已分配 ID 可以淘汰。例如先不为只出现一次的键分配独立向量。
- 依据：[TorchRec 概念文档](<https://meta-pytorch.org/torchrec/concepts.html>)与 [Monolith](<https://arxiv.org/abs/2209.07663>)。
