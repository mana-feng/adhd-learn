---
title: "10 · Actor-Critic"
url: "强化学习基础/10-Actor-Critic.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 10 · Actor-Critic

## 核心问题：Actor 更新策略时，Critic 提供的究竟是什么信号？

## 一句话：Actor 负责选动作，Critic 负责估计未来回报；把估计变成「比预期好多少」，再去调整策略。TD 误差、优势与基线各有作用，结束条件要分清。

## 读完会做什么：能顺着图、方程和最小实现解释更新权重，并指出终止与截断的区别。

## 先修：09 策略梯度；05 蒙特卡洛与时序差分。

## 本章地图：10-1 两个角色与一步 TD → 10-2 优势、基线、GAE 与结束条件 → 10-3 最小实现、变体与对比

## [10-1 · 两个角色；Actor–Critic 到底改了什么](10-1.md) <!-- embed --> <!-- markmap: fold -->

## [10-2 · 优势函数与基线；GAE；到底在哪里结束](10-2.md) <!-- embed --> <!-- markmap: fold -->

## [10-3 · 最小实现；主要变体；三条路线的对比](10-3.md) <!-- embed --> <!-- markmap: fold -->
