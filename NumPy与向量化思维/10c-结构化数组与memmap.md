---
title: "10c · 结构化数组与 memmap"
url: "NumPy与向量化思维/10c-结构化数组与memmap.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 10c · 结构化数组与 memmap

## 核心问题：数据放在文件里，NumPy 如何定位某一条记录或某个字段？

## 知识地图 · 先读 dtype 的字段和字节位置，再用形状与偏移定位文件，最后选写回方式。

## 一句话：结构化 dtype 定义记录的字节布局；`memmap` 用布局解释文件中的一段字节，访问和写回仍受 I/O 与模式约束。

## 读完会做什么：算出字段的字节位置，并区分只读、写回和写时复制。

## 先修：[内存布局与 stride](05-内存布局与stride.md)、[整数 dtype](08-整数dtype的真相.md)。

## 1. 同一个字段，在相邻记录中隔多远？ <!-- #layout -->
- 对没有间隔的一维记录数组，每前进一条记录就跳过整条记录的字节数，不是该字段自己的字节数。
- 结构化数组（structured array）仍有一个 `dtype`，但这个类型描述的是整条记录。字段（field）是记录中有名称、自己的 dtype 与字节偏移的一段数据。如 `id` 是小端 4 字节整数 `<i4`，`score` 是小端 4 字节浮点数 `<f4`；小端指多字节值的低位字节先存。
- 这个示例不启用对齐填充：`id` 占字节 `0–3`，`score` 占字节 `4–7`，记录项大小是 `8` 字节。其他 dtype 的字段偏移和记录大小以 `dtype.fields`、`dtype.itemsize` 为准，不能假设总是字段字节数直接相加。
- $$b=b_0+i\,s+f$$
- 参数：`b₀` 是数据起点；`b` 是目标字段起点；`i` 是从 0 开始、低于记录数量的下标；`s` 是当前数组相邻记录首地址之差（字节）；`f` 是字段在记录内部的偏移（字节）。先走 `i` 个步长定位记录，再加字段偏移。本例连续记录的 `s=8`，切片后的步长不一定等于记录大小。
- 🖼 图：结构数组中 `score` 每次跳过整条记录；单独的连续 `score` 数组则每次只跳过一个 `float32`。依据：[NumPy 结构化数组](<https://numpy.org/doc/stable/user/basics.rec.html>)。 <!-- fig: 10c-结构化数组与memmap-01 -->
- 从 `b₀=0` 开始：四条记录的 `score` 起点为 `0×8+4=4`、`1×8+4=12`、`2×8+4=20`、`3×8+4=28`。AoS（array of structures）按记录排放字段，SoA（structure of arrays）把每个字段放入独立数组；若单独的 `score` 列从 0 起，起点为 `0、4、8、12`。
- 逐记录互操作时按文件或接口规定选布局；只反复扫单列时可以考虑连续列。布局不同不保证哪一种总是更快；`records['score']` 本身是字段视图，不会变成独立连续列。

## 2. 文件没有一次全读进来，算出的偏移怎么用？ <!-- #mapping -->
- 内存映射（memory mapping）把文件中的字节范围映射成可访问的内存区域，通常由操作系统按访问加载页面；它不等于没有 I/O，也不限制后续运算分配新数组。
- `np.memmap` 用给定的 `dtype`、`shape`、文件起始 `offset`（字节）和必要的 `order` 解释原始文件，不会推断这些元数据。对 `.npy` 优先用 `np.load(path, mmap_mode='r')` 等接口，让 NumPy 解析头部。
- 原始文件依序保存 `<i4` 的 `[5, 7, 11, 13]`，没有头部。用上节公式看单字段：`b₀=0`、`s=4`、`f=0`，`i=3` 时位置是 `0+3×4+0=12` 字节，读到 `13`。有头部时，`b₀` 就是数据在文件中的起点，不是 0。
- 🖼 图：先找数据区里的第 3 号下标，再沿模式分支看 `13→17` 是否落到文件。依据：[NumPy `memmap`](<https://numpy.org/doc/stable/reference/generated/numpy.memmap.html>)。 <!-- fig: 10c-结构化数组与memmap-02 -->
- 最容易卡在哪：`mode='c'` 允许写内存视图但不修改磁盘文件；`flush()` 不会把这类私有修改变成文件更新。`r+` 模式可用 `flush()` 将变更写入文件，不把它当作事务或故障恢复承诺。

## 速查：选好文件打开方式 <!-- #choose -->
- 按是否允许修改原文件先选模式，随后核对字节布局。
- 📊 表：已有文件的三种打开方式
  - 列：模式 ｜ 内存视图可写 ｜ 回写源文件
  - `r` ｜ 否 ｜ 否
  - `c` ｜ 是 ｜ 否，写时复制
  - `r+` ｜ 是 ｜ 是，用 `flush()` 写回变更

## 代码核对 <!-- #code -->
- 第一组检查记录大小和字段步长。第二组只在临时目录创建原始文件，先验证私有修改，再验证写回；释放映射引用后再清理临时目录。断言是预期，本轮未在 NumPy 环境执行。
- 💻 代码（python，24 行）
  - ```python
    from pathlib import Path
    from tempfile import TemporaryDirectory
    import numpy as np

    dtype = np.dtype([('id', '<i4'), ('score', '<f4')])
    rows = np.zeros(4, dtype=dtype)
    assert dtype.itemsize == 8 and dtype.fields['score'][1] == 4
    assert rows['score'].strides == (8,)

    with TemporaryDirectory() as folder:
        path = Path(folder) / 'values.bin'
        np.array([5, 7, 11, 13], dtype='<i4').tofile(path)
        private = np.memmap(path, dtype='<i4', mode='c', shape=(4,))
        assert private[3] == 13
        private[3] = 17
        private.flush()
        assert private[3] == 17
        del private
        before = np.fromfile(path, dtype='<i4')
        assert before[3] == 13
        shared = np.memmap(path, dtype='<i4', mode='r+', shape=(4,))
        shared[3] = 17
        shared.flush()
        del shared
        assert np.fromfile(path, dtype='<i4')[3] == 17
    ```

## ✅ 检查点 <!-- #checkpoint -->
- 先标注偏移的参考点，再写算式或选模式。
- ❓ （计算）连续记录每条 `12` 字节，字段偏移 `8`，数据区从文件第 `16` 字节开始。下标 `2` 的字段从哪里读？
  - ▸ 答案与解析
    - 数据起点 `16`，跨过 `2×12=24` 字节到记录开头 `40`，加字段偏移 `8`，结果为文件字节 `48`。
- ❓ （解释）只想在程序里临时改掉首项，不改源文件，选 `r`、`c` 还是 `r+`？为什么？
  - ▸ 答案与解析
    - 选 `c`；允许私有修改，又不回写文件。`r` 不允许修改，`r+` 会写回。
- ❓ （复习）字段视图与源记录共享内存，改该视图一定会改源数组吗？
  - ▸ 答案与解析
    - 视图可写且修改的是共享的同一地址时，会改源数组；不可写时赋值报错。文件是否随之改变还要看模式。[回看视图](04-1.md)。
- ❓ （总结）用一两句话区分结构化 dtype 和文件映射各解决的问题。
  - ▸ 答案与解析
    - dtype 决定字节被解释成哪些字段与值；memmap 决定怎样访问文件字节以及是否写回。要点是分清布局和访问方式。

## 回顾与衔接 <!-- #next -->
- 先从 dtype 与步长算出读哪一段，再由映射模式决定修改去哪里。下一页 [11 · 从 NumPy 到 PyTorch](11-从NumPy到PyTorch.md) 接着问：跨库时，另一端能否沿用这份布局和存储？
