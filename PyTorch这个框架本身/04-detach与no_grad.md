---
title: "04 · detach / no_grad / requires_grad：三个都在断，断的不是一个东西"
url: "PyTorch这个框架本身/04-detach与no_grad.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 04 · detach / no_grad / requires_grad：三个都在断，断的不是一个东西

## 核心问题：想冻结一段计算，究竟要断图、停记录还是停参数梯度？

## 一句话：requires_grad 标记的是「这个叶子要不要梯度」，no_grad 关的是「当前这段代码建不建图」，detach 剪的是「这一个张量往回的那条边」。三个词都叫「断梯度」，断的不是一个东西。

## 读完会做什么：对照 requires_grad、no_grad 与 detach 的原网络例子，分别核梯度路径和共享内存。

## 先修：02 autograd 怎么建图；03 就地操作。

## 本章地图：04-1 三者对照、requires_grad 与 no_grad → 04-2 detach 与冻住一层用哪个 → 04-3 日常两处、inference_mode、BN 统计量与反查表

## [04-1 · requires_grad 与 no_grad：一个属性，一个开关](04-1.md) <!-- embed --> <!-- markmap: fold -->

## [04-2 · detach：剪的是边，不是内存；想冻住一层，到底该用哪个](04-2.md) <!-- embed --> <!-- markmap: fold -->

## [04-3 · 日常最常撞的两处；inference_mode；三个都断不了的那件事；反查表](04-3.md) <!-- embed --> <!-- markmap: fold -->
