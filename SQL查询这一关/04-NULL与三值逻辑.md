---
title: "04 · NULL 与三值逻辑"
url: "SQL查询这一关/04-NULL与三值逻辑.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 04 · NULL 与三值逻辑

## 核心问题：一个 NULL，怎样让本来应该留下的行消失？

## 一句话：普通等号遇到 NULL 会得到未知（UNKNOWN），WHERE 只留下条件为真的行：一个 NULL 就能让本来应该留下的行消失，而且不报错。

## 读完会做什么：逐行算出 TRUE、FALSE、UNKNOWN，再追踪连接、筛组和计数后的结果。

## 先修：01 一条查询是怎么跑的；02 JOIN 的几种语义；03 聚合与分组。

## 本章地图：04-1 缺值与三值逻辑 → 04-2 WHERE、ON、HAVING 与 CHECK → 04-3 反连接与聚合里的缺值 → 04-4 两套 NULL 语义、排序与日常工具

## [04-1 · 这不是缺失值处理；一个 NULL 清空结果集；三值逻辑](04-1.md) <!-- embed --> <!-- markmap: fold -->

## [04-2 · WHERE 筛行、ON 配对、HAVING 筛组、CHECK 放行](04-2.md) <!-- embed --> <!-- markmap: fold -->

## [04-3 · 反连接：找不到匹配时留谁；那些 NULL 行在哪一步没的](04-3.md) <!-- embed --> <!-- markmap: fold -->

## [04-4 · 两套 NULL 语义；ORDER BY 里 NULL 排哪儿；COALESCE、NULLIF 与空串](04-4.md) <!-- embed --> <!-- markmap: fold -->
