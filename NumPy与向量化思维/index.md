---
title: "NumPy 与向量化思维"
url: "NumPy与向量化思维/index.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# NumPy 与向量化思维

## 📄 目录页 <!-- markmap: fold -->
- 首页卡片：🔢 ｜ 从广播、索引到内存布局，学会把数组作为整体思考。
- 栏目：NUMPY / index · NumPy 与向量化思维
- 问题：从一个数组意外，找到这一层的规则。
- 导语：不是从头背一套 API。沿着你眼前的结果、形状或运行方式，找到本次真正需要理解的那一段。
- 读完会做什么：能判断形状、索引与共享内存，再按计算目标选择向量化、数值和存储工具。
- 按钮：[🔁 从「为什么写循环是错的」开始](01-为什么写循环是错的.md)
- 按钮：[🧱 直接看 stride](05-内存布局与stride.md)
- 说明 <!-- markmap: fold -->
  - **不是学 API，是把「一个一个处理」的脑子换成「整块一起想」的脑子。**
  - 写 for 循环遍历数组，在 NumPy 里几乎总是错的 —— 不只是慢， 更是**你还在用错误的方式思考这个问题**。 从广播规则到内存 stride，从视图与拷贝到 log 域运算， **最后一章直接接到 PyTorch**：张量就是同一套说明书。
  - 旧标题中的“错”是提醒，不是普遍规则。小数组、I/O、状态递推或无法表达为数组操作的任务，循环可能更合适；第 01 章保留了具体反例与测量条件。
- 先看一次共享内存的意外 <!-- markmap: fold -->
  - 用四个数核对：改了切片，原数组里的哪一格也变了？
  - [只改了一个数组，另一个为什么也变了？](04-视图还是拷贝.md)
- 卡片 <!-- markmap: fold -->
  - 00-怎么用这份教程 ｜ 🧭 ｜ ⏱44 分钟
  - 01-为什么写循环是错的 ｜ 🔁 ｜ ⏱42 分钟
  - 02-shape与axis到底怎么数 ｜ 📐 ｜ ⏱48 分钟
  - 03-广播的三条规则 ｜ 📡 ｜ ⏱94 分钟
  - 04-视图还是拷贝 ｜ 🪞 ｜ ⏱106 分钟
  - 05-内存布局与stride ｜ 🧱 ｜ ⏱50 分钟
  - 06-索引的四种形态 ｜ 🎯 ｜ ⏱80 分钟
  - 07-把循环改写成数组运算 ｜ ⚡ ｜ ⏱66 分钟
  - 07b-ufunc协议与进阶向量化 ｜ 🧰
  - 08-整数dtype的真相 ｜ 🔢 ｜ ⏱64 分钟
  - 09-log域运算 ｜ 📉 ｜ ⏱76 分钟
  - 09b-浮点数精度与NaN语义 ｜ 🔬
  - 10-随机数种子与可复现 ｜ 🎲 ｜ ⏱64 分钟
  - 10b-einsum与数值线性代数 ｜ 🧮
  - 10c-结构化数组与memmap ｜ 🗂️
  - 11-从NumPy到PyTorch ｜ 🔥 ｜ ⏱96 分钟
  - 附录A-速查 ｜ 📖 ｜ ⏱26 分钟

## 阶段 0 · 准备 <!-- markmap: fold -->
- [00 · 怎么用这份教程](00-怎么用这份教程.md) <!-- embed --> <!-- markmap: fold -->

## 阶段 1 · 思维转换 <!-- markmap: fold -->
- [01 · 为什么写循环是错的](01-为什么写循环是错的.md) <!-- embed --> <!-- markmap: fold -->
- [02 · shape 和 axis 到底怎么数](02-shape与axis到底怎么数.md) <!-- embed --> <!-- markmap: fold -->
- [03 · 广播的三条规则](03-广播的三条规则.md) <!-- embed --> <!-- markmap: fold -->

## 阶段 2 · 内存这一层 <!-- markmap: fold -->
- [04 · 视图还是拷贝](04-视图还是拷贝.md) <!-- embed --> <!-- markmap: fold -->
- [05 · 内存布局与 stride](05-内存布局与stride.md) <!-- embed --> <!-- markmap: fold -->
- [06 · 索引的四种形态](06-索引的四种形态.md) <!-- embed --> <!-- markmap: fold -->

## 阶段 3 · 真的写起来 <!-- markmap: fold -->
- [07 · 把循环改写成数组运算：六个套路](07-把循环改写成数组运算.md) <!-- embed --> <!-- markmap: fold -->
- [07b · ufunc 协议与进阶向量化](07b-ufunc协议与进阶向量化.md) <!-- embed --> <!-- markmap: fold -->
- [08 · 整数 dtype 的真相：回绕与截断](08-整数dtype的真相.md) <!-- embed --> <!-- markmap: fold -->
- [09 · log 域运算：logaddexp、logsumexp 与 log1p](09-log域运算.md) <!-- embed --> <!-- markmap: fold -->
- [09b · 浮点数精度与 NaN 语义](09b-浮点数精度与NaN语义.md) <!-- embed --> <!-- markmap: fold -->

## 阶段 4 · 接出去 <!-- markmap: fold -->
- [10 · 随机数、种子与可复现](10-随机数种子与可复现.md) <!-- embed --> <!-- markmap: fold -->
- [10b · einsum 与数值线性代数](10b-einsum与数值线性代数.md) <!-- embed --> <!-- markmap: fold -->
- [10c · 结构化数组与 memmap](10c-结构化数组与memmap.md) <!-- embed --> <!-- markmap: fold -->
- [11 · 从 NumPy 到 PyTorch：四个语义陷阱](11-从NumPy到PyTorch.md) <!-- embed --> <!-- markmap: fold -->

## 随时查 <!-- markmap: fold -->
- [附录A · 速查](附录A-速查.md) <!-- embed --> <!-- markmap: fold -->
