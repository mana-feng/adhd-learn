---
title: "07b · ufunc 协议与进阶向量化"
url: "NumPy与向量化思维/07b-ufunc协议与进阶向量化.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 07b · ufunc 协议与进阶向量化

## 核心问题：怎样把一段一段、一个窗口一个窗口的循环交给 NumPy？

## 知识地图 · 先标出分段边界，再看窗口能否共享输入，最后指定哪些输出位置能写。

## 一句话：组内规约可以给起点，重叠窗口可以借用源数组；有条件写结果时，要同时定好掩码和未写位置的初值。

## 读完会做什么：手算分段和与窗口和，并为带零分母的除法准备输出。

## 先修：[数组运算改写](07-把循环改写成数组运算.md)、[形状与轴](02-shape与axis到底怎么数.md)、[切片与视图](04-1.md)。

## 1. 只给起点，怎么得到每段的和？ <!-- #segments -->
- 对严格递增的有效起点，`np.add.reduceat` 每段从当前起点加到下一起点之前，最后一段加到轴末尾。
- 通用函数（universal function，ufunc）是在数组上执行元素运算、支持广播等约定的函数对象，如 `np.add`；规约（reduction）是沿一条轴把多个值合成一个。`np.add.reduce(x)` 合并整条轴，`np.add.reduceat(x, starts)` 直接按给定边界合并，不必在 Python 循环里切出每段。
- 🖼 图：从起点开始读，到下个起点前停下；沿着三段核对 `5、12、11`。依据：[NumPy `ufunc.reduceat`](<https://numpy.org/doc/stable/reference/generated/numpy.ufunc.reduceat.html>)。 <!-- fig: 07b-ufunc协议与进阶向量化-01 -->
- 最容易卡在哪：起点不是每段长度。`[0, 2, 4]` 表示区间 `[0, 2)`、`[2, 4)`、`[4, 5)`；左端取到，右端不取。依次计算 `2 + 3 = 5`、`5 + 7 = 12`、`11`。
- 相邻起点不递增时，不会得到空段的加法单位元：该段直接取当前起点的元素。因此起点改成 `[0, 2, 2]`，第 2 段输出 `x[2] = 5`；最后一段从下标 2 加到末尾。
- 如果目标不是按位置切段，而是让重复下标每次都累加，用 `np.add.at`。例如对 `[0, 0]` 的第 `0、0` 格分别加 `2、3`，得到 `[5, 0]`。不要用 `a[[0, 0]] += ...` 表达逐次累加：普通高级索引更新会经过缓冲。依据：[NumPy `ufunc.at`](<https://numpy.org/doc/stable/reference/generated/numpy.ufunc.at.html>)。
- 工程扩展：这里讲的是调用 ufunc 的约定。自定义数组类型还可实现 `__array_ufunc__`，接收 ufunc、方法名（如 `reduceat`）和参数以接管运算；不支持时返回 `NotImplemented`。依据：[NumPy 数组协议](<https://numpy.org/doc/stable/reference/arrays.classes.html#numpy.class.__array_ufunc__>)。

## 2. 窗口与掩码分别控制什么？ <!-- #windows -->
- 窗口决定每个输出读哪些源值；ufunc 的 `where` 决定哪些位置执行运算并写结果，`out` 决定写到哪里。
- 滑动窗口（sliding window）是逐位置移动的固定尺寸邻域。对 `0` 到 `8` 排成的 `3 × 3` 矩阵，`2 × 2` 窗口的左上角可在行 `0、1`、列 `0、1` 移动；窗口视图的 `shape` 为 `(2, 2, 2, 2)`，前两维定位窗口，后两维定位窗口内部元素。
- 🖼 图：追踪源元素 `4` 如何被四个窗口引用；窗口在视图中重叠，不代表复制了四份源元素。依据：[NumPy `sliding_window_view`](<https://numpy.org/doc/stable/reference/generated/numpy.lib.stride_tricks.sliding_window_view.html>)。 <!-- fig: 07b-ufunc协议与进阶向量化-02 -->
- 规约最后两轴：左上窗口 `0 + 1 + 3 + 4 = 8`，右上 `1 + 2 + 4 + 5 = 12`，左下 `3 + 4 + 6 + 7 = 20`，右下 `4 + 5 + 7 + 8 = 24`。窗口视图默认不可写；共享内存不意味着重复求和没有成本。
- 现在换成按格除法，只改变写入条件：分子 `[6, 5, 8]`、分母 `[3, 0, 2]`。令 `where` 为 `[True, False, True]`，并把 `out` 初始化为 `[0, 0, 0]`。于是写入 `6 / 3 = 2`、保留 `0`、写入 `8 / 2 = 4`。
- `np.where(mask, a / b, 0)` 不同：Python 先求 `a / b`，再调用 `np.where` 选结果。ufunc 的 `where=False` 保持已有 `out` 值；不提供 `out` 时，此处不保证有可用值。依据：[NumPy ufunc 参数](<https://numpy.org/doc/stable/reference/ufuncs.html>)。

## 速查：先说清共同的结构 <!-- #choose -->
- 要改写循环，先确定哪些输入属于同一段、同一窗口或同一个写入位置。
- 📊 表：从结构选工具
  - 列：要表达什么 ｜ 工具 ｜ 先检查
  - 严格递增的分段边界 ｜ `reduceat` ｜ 最后一段读到轴末
  - 重复下标逐次更新 ｜ `at` ｜ 重复下标不应合并
  - 邻域随位置移动 ｜ `sliding_window_view` ｜ 窗口重叠、后两轴规约
  - 只在有效位置算 ｜ ufunc `where` + `out` ｜ 先初始化未写位置

## 代码核对 <!-- #code -->
- 第一组核对分段；第二组取窗口后沿最后两轴求和；第三组验证掩码为假的位置保留原值。下列断言是预期结果；本轮未在 NumPy 环境执行。
- 💻 代码（python，12 行）
  - ```python
    import numpy as np
    from numpy.lib.stride_tricks import sliding_window_view

    x = np.array([2, 3, 5, 7, 11])
    assert np.add.reduceat(x, [0, 2, 4]).tolist() == [5, 12, 11]
    windows = sliding_window_view(np.arange(9).reshape(3, 3), (2, 2))
    assert windows.shape == (2, 2, 2, 2)
    assert windows.sum(axis=(-2, -1)).tolist() == [[8, 12], [20, 24]]
    a, b = np.array([6, 5, 8]), np.array([3, 0, 2])
    out = np.zeros(3, dtype=float)
    np.divide(a, b, where=b != 0, out=out)
    assert out.tolist() == [2.0, 0.0, 4.0]
    ```

## ✅ 检查点 <!-- #checkpoint -->
- 先写出区间、求和项或写入位置，再核对解析。
- ❓ （计算）`x = [4, 1, 6, 2]`，起点 `[0, 3]`，两段各返回什么？
  - ▸ 答案与解析
    - 左闭右开区间 `[0, 3)` 得 `4 + 1 + 6 = 11`；末段 `[3, 4)` 得 `2`。结果 `[11, 2]`。
- ❓ （计算）对 `[[2, 4, 6], [1, 3, 5]]` 取 `2 × 2` 窗口，两个窗口的和各是多少？
  - ▸ 答案与解析
    - 左上角只在第 0 行，列为 `0、1`。左窗 `2 + 4 + 1 + 3 = 10`；右窗 `4 + 6 + 3 + 5 = 18`，输出 `[[10, 18]]`。
- ❓ （计算）`out` 初始为 `[-1, -1]`，分子 `[12, 15]`、分母 `[0, 5]`，只在分母非零处执行除法。结果是什么？
  - ▸ 答案与解析
    - 第 0 格不执行除法，保留 `-1`；第 1 格写 `15 / 5 = 3`。输出 `[-1, 3]`。
- ❓ （复习）形状 `(2, 3, 4)` 沿最后一轴求和且不保留维数，输出形状是什么？
  - ▸ 答案与解析
    - 最后一轴长度 4 被规约，余下 `(2, 3)`。[回看形状与轴](02-shape与axis到底怎么数.md)。
- ❓ （总结）用一两句话说明分段、窗口和掩码分别在指定什么。
  - ▸ 答案与解析
    - 分段指定各组的边界；窗口指定每个位置的输入邻域；掩码指定哪些输出执行运算并写入，未写位置由 `out` 初值决定。要点是分清输入分组、邻域和写入条件。

## 回顾与衔接 <!-- #next -->
- 改写前先问清输出的一个元素要读哪些输入、能否与别的输出共享，以及是否应该写入。下一步看 [08 · 整数 dtype](08-整数dtype的真相.md)：选对输出位置之后，还要能表示算出的值。
