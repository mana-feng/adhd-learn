---
title: "09 · log 域运算：logaddexp、logsumexp 与 log1p"
url: "NumPy与向量化思维/09-log域运算.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 09 · log 域运算：logaddexp、logsumexp 与 log1p

## 核心问题：结果明明有限，中途为什么先溢出了？

## 一句话：不是所有计算都适合先 exp 再 log：一串小概率的乘积可能舍入成 0，一串大指数的和可能在取对数前就溢出。换一条等价路径，才能保住那个本来存在的有限结果。

## 读完会做什么：你能解释 max-shift 的还原过程，也能区分溢出与相近数相减丢精度。

## 先修：02 shape 与 axis 到底怎么数；08 整数 dtype 的真相。

## 本章地图：09-1 logaddexp → 09-2 log 域相加、溢出阈值与 log1p → 09-3 稳定的 BCE 与 np.errstate

## [09-1 · logaddexp：这一族最小的形式](09-1.md) <!-- embed --> <!-- markmap: fold -->

## [09-2 · log 域相加是通解；真实的溢出阈值；log1p / expm1](09-2.md) <!-- embed --> <!-- markmap: fold -->

## [09-3 · BCE 为什么要写成 log 域；np.errstate：让它报错](09-3.md) <!-- embed --> <!-- markmap: fold -->
