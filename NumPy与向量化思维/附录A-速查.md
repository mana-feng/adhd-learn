---
title: "附录A · 速查"
url: "NumPy与向量化思维/附录A-速查.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 附录A · 速查

## NUMPY / 附录A · 附录A · 速查

## 先找到症状，再定位规则。

## 这不是另一轮从头学习。用一个稳定的报错片段，找到最可能需要核对的输入条件。

## 搜索只提供跳转入口；完整 API、错误原文与解释始终保留在下面。

## 🖼 图：同一条报错可能有多种成因。图中的分支只是排查起点，不替代原文的具体输入与版本条件。 <!-- fig: 附录A-速查-01 -->

## 🎛 动手：在完整速查表中定位 <!-- widget: 附录A-search -->

## 先找到症状，再定位规则。 <!-- markmap: fold -->
- 阅读范围、用时与原有实验记录 <!-- markmap: fold -->
  - 报错原文抄进搜索框查不到？这一页按「你看到的那句话」反查原因
- 按操作找到写法。 <!-- markmap: fold -->
  - 一句话 <!-- markmap: fold --> <!-- #_1 -->
    - 这一页不讲道理，只做两件事：把常用 API 按「你想干什么」排好，把报错原文按「你看到什么」排好。
    - 正文各章负责让你懂，这一页负责让你快。所有报错原文都是本机（numpy 2.4.6）真触发出来的，可以直接 Ctrl+F。
  - 一、API 速查：按用途排，不按字母排
  - 造数组 <!-- markmap: fold --> <!-- #_2 -->
    - 📊 表：你想干什么 ｜ 写法 <!-- markmap: fold -->
      - 从列表来｜写法：np.array(\[1,2,3\])
      - 全 0 / 全 1 / 未初始化｜写法：np.zeros(n) · np.ones(n) · np.empty(n)
      - 等差｜写法：np.arange(0,10,2)（不含尾） · np.linspace(0,1,11)（含尾）
      - 和别人同形状｜写法：np.zeros_like(a) · np.ones_like(a) · np.full_like(a, 7)
      - 单位阵 / 对角｜写法：np.eye(3) · np.diag(\[1,2,3\])
    - 注意：np.empty 不是全 0，是没初始化的内存 —— 里面是上一个用户留下的字节。
  - 改形状 <!-- markmap: fold --> <!-- #_3 -->
    - 📊 表：你想干什么 ｜ 写法 ｜ 视图？ <!-- markmap: fold -->
      - 换形状｜写法：a.reshape(2,-1)；视图？：尽量视图，不行悄悄拷贝
      - 换形状但不许拷贝｜写法：`np.reshape(a, (2, -1), copy=False)`（NumPy 2.1+）；视图？：做不到就报错
      - 压平｜写法：a.ravel()；视图？：✅ 尽量视图
      - 压平并保证独立｜写法：a.flatten()；视图？：❌ 永远拷贝
      - 转置｜写法：a.T · a.transpose(2,0,1)；视图？：✅ 只改说明书
      - 加一个长度 1 的轴｜写法：a\[:, None\] · np.expand_dims(a,1)；视图？：✅
      - 去掉长度 1 的轴｜写法：a.squeeze()；视图？：✅
      - 拼接｜写法：np.concatenate(\[a,b\], axis=0) · np.stack(\[a,b\])；视图？：❌ 都拷贝
    - 直接给 `a.shape` 赋值的旧写法已弃用。依据：[NumPy `ndarray.shape`](<https://numpy.org/doc/stable/reference/generated/numpy.ndarray.shape.html>)、[NumPy `reshape`](<https://numpy.org/doc/stable/reference/generated/numpy.reshape.html>)。
  - 聚合 <!-- markmap: fold --> <!-- #_4 -->
    - 📊 表：你想干什么 ｜ 写法 <!-- markmap: fold -->
      - 求和 / 均值 / 标准差｜写法：a.sum(axis=0) · a.mean(axis=1) · a.std()
      - 最值｜写法：a.max() · a.min()
      - 最值在哪｜写法：a.argmax() · np.unravel_index(a.argmax(), a.shape)（多维）
      - 忽略 NaN｜写法：np.nansum · np.nanmean · np.nanmax
      - 累积｜写法：a.cumsum() · a.cumprod()
      - 保住维度好广播｜写法：a.sum(axis=1, keepdims=True)
      - 有没有 / 是不是全部｜写法：a.any() · a.all()
      - 计数｜写法：np.count_nonzero(mask) · np.bincount(idx)
    - keepdims=True 是减少广播出错最有用的一个参数：a - a.mean(axis=1, keepdims=True) 一次就对。
  - 挑元素 <!-- markmap: fold --> <!-- #_5 -->
    - 📊 表：你想干什么 ｜ 写法 ｜ 视图？ <!-- markmap: fold -->
      - 切一块｜写法：a\[1:3, ::2\]；视图？：✅
      - 按下标列表挑｜写法：a\[\[0,2,5\]\]；视图？：❌ 拷贝
      - 每行按自己的列下标取值｜写法：`np.take_along_axis(a, idx, axis=1)`；视图？：取值结果
      - 按条件挑｜写法：a\[a \> 5\]；视图？：❌ 拷贝
      - 只要下标｜写法：np.flatnonzero(mask) · np.where(mask)
      - 三元选择｜写法：np.where(cond, x, y)
      - 只在有效位置执行除法｜写法：`np.divide(a, b, out=out, where=b!=0)`；视图？：写入事先初始化的 `out`
      - 按条件赋值｜写法：a\[a \< 0\] = 0；视图？：就地改
      - 夹住范围｜写法：np.clip(a, 0, 1)
    - 进阶：[分段与窗口](07b-ufunc协议与进阶向量化.md)、[浮点与 NaN](09b-浮点数精度与NaN语义.md)、[轴收缩与方程](10b-einsum与数值线性代数.md)、[记录与文件映射](10c-结构化数组与memmap.md)。
  - 随机 <!-- markmap: fold --> <!-- #_6 -->
    - 📊 表：你想干什么 ｜ 写法 <!-- markmap: fold -->
      - 建生成器（推荐）｜写法：rng = np.random.default_rng(42)
      - 均匀 / 正态 / 整数｜写法：rng.random(n) · rng.normal(0,1,n) · rng.integers(0,10,n)
      - 打乱 / 抽样｜写法：rng.shuffle(a) · rng.choice(a, 3, replace=False)
    - 注意：np.random.seed() 那一套是全局状态，任何库都能改它。新代码一律用 default_rng（详见 10 章）。
    - 02 / 完整解释
- 从报错回查输入条件。 <!-- markmap: fold -->
  - 二、报错原文 → 原因（全部真触发过） <!-- markmap: fold --> <!-- #_7 -->
    - 用法：把你看到的报错开头几个词在这一节 Ctrl+F。
  - operands could not be broadcast together with shapes (3,4) (3,5) <!-- markmap: fold --> <!-- #operands-could-not-be-broadcast-together-with-shapes-34-35 -->
    - 广播失败。从右往左对齐后，有一对轴既不相等、也没有一个是 1。→ 打印 a.shape, b.shape 对着 03 章的三条规则 逐轴比。最常见的真实原因：忘了 keepdims=True，或者某个轴被 squeeze 掉了。
  - setting an array element with a sequence. The requested array has an inhomogeneous shape after 1 dimensions. <!-- markmap: fold --> <!-- #setting-an-array-element-with-a-sequence-the-requested-array-has-an-inhomogeneous-shape-after-1-dimensions -->
    - 你喂了一个「锯齿」嵌套列表（各行长度不同），比如 np.array(\[\[1,2\],\[3\]\])。→ 要么补齐成矩形，要么用 dtype=object（但那样就没有向量化了）。
  - The truth value of an array with more than one element is ambiguous. Use a.any() or a.all() <!-- markmap: fold --> <!-- #the-truth-value-of-an-array-with-more-than-one-element-is-ambiguous-use-aany-or-aall -->
    - 你把一个数组当成了 True/False。最常见的三种写法：
    - 💻 代码（python，3 行） <!-- markmap: fold -->
      - ```python
        if arr: ...              # ❌
        if arr > 0: ...          # ❌
        if (a > 3) and (a < 8):  # ❌ and/or 对数组无效
        ```
    - → 分别改成 if arr.any():、if (arr \> 0).all():、(a \> 3) & (a \< 8)。用 & \| 时括号不能省，因为它们的优先级比比较运算符高。
  - To change to a dtype of a different size, the last axis must be contiguous <!-- markmap: fold --> <!-- #to-change-to-a-dtype-of-a-different-size-the-last-axis-must-be-contiguous -->
    - .view() 换 dtype 时数组不连续。通常是转置或跳步切片之后。→ np.ascontiguousarray(a) 先压实一份。机制见 05 章。
  - cannot reshape array of size 12 into shape (5,3) <!-- markmap: fold --> <!-- #cannot-reshape-array-of-size-12-into-shape-53 -->
    - 元素个数对不上：12 ≠ 15。→ 用 -1 让它自己算一个轴：a.reshape(-1, 3)。
  - index 5 is out of bounds for axis 0 with size 3 <!-- markmap: fold --> <!-- #index-5-is-out-of-bounds-for-axis-0-with-size-3 -->
    - 下标越界。注意它明确告诉了你是哪个轴、那个轴多长。
  - boolean index did not match indexed array along axis 0; size of axis is 5 but size of corresponding boolean axis is 2 <!-- markmap: fold --> <!-- #boolean-index-did-not-match-indexed-array-along-axis-0-size-of-axis-is-5-but-size-of-corresponding-boolean-axis-is-2 -->
    - 布尔掩码长度和被索引的轴对不上。通常是掩码在数组变形之后才算的，或者算掩码时用错了轴。
  - could not convert string to float: np.str\_('a') <!-- markmap: fold --> <!-- #could-not-convert-string-to-float-npstr_a -->
    - astype(float) 撞上了非数字字符串。→ 用 pd.to_numeric(..., errors="coerce") 把无法解析项标成缺失，再按任务处理；或逐项调用 float 并捕获 ValueError。np.isreal 检查实数性，不是数字字符串解析器：np.isreal(np.array(\["1.2", "a"\])) 在本次 NumPy 2.3.5 中两项都为 False，会连合法的数字字符串一起排除。
  - RuntimeWarning: overflow encountered in exp <!-- markmap: fold --> <!-- #runtimewarning-overflow-encountered-in-exp -->
    - 注意：这是警告不是报错，程序会带着 inf 继续跑。阈值取决于精度：
    - 📊 表：dtype ｜ exp(88) ｜ exp(89) ｜ exp(90) ｜ exp(709) ｜ exp(710) <!-- markmap: fold -->
      - float32｜exp(88)：1.65e+38；exp(89)：inf；exp(90)：inf；exp(709)：inf；exp(710)：inf
      - float64｜exp(88)：正常；exp(89)：正常；exp(90)：1.22e+39；exp(709)：8.22e+307；exp(710)：inf
    - float32 训练时这个坑近在咫尺，float64 要到 710 才炸。若目标是 softmax 等归一化比值，可先减同一个最大值，共同因子在分子与分母中抵消；若算 logsumexp，要在取 log 后加回最大值。np.exp(z - z.max()) 单独计算得到的是缩放后的指数，不等于原来的 np.exp(z)；若只求后者且超出目标 dtype 值域，应改用可表示的类型或 log 域表达，并明确输出限制。详见 09 章 log 域运算。
    - 03 / 完整解释
- 不报错时，也要检查这些边界。 <!-- markmap: fold -->
  - 三、视图还是拷贝 <!-- markmap: fold --> <!-- #_8 -->
    - 📊 表：操作 ｜ 结果 ｜ 为什么 <!-- markmap: fold -->
      - a\[1:3\] · a\[::2\] · a\[:, 0\]｜结果：✅ 视图；为什么：偏移等差，能写成一组 strides
      - a.T · a.transpose()｜结果：✅ 视图；为什么：只把说明书倒过来
      - a.reshape(...)｜结果：尽量视图；为什么：不连续时悄悄拷贝，不报错
      - a.ravel()｜结果：尽量视图；为什么：同上
      - a.flatten()｜结果：❌ 永远拷贝；为什么：它的契约就是给你一份独立的
      - a\[\[0,2,5\]\]｜结果：❌ 拷贝；为什么：任意顺序，写不出等差 strides
      - a\[a \> 5\]｜结果：❌ 拷贝；为什么：长度要到运行时才知道
      - a.astype(...)｜结果：❌ 拷贝；为什么：除非 copy=False 且 dtype 没变
      - np.concatenate · np.stack｜结果：❌ 拷贝；为什么：要开新内存
    - 判据永远用 np.shares_memory(a, b)，不要用 b.base is a —— .base 不记录完整视图链，也可能指向非 ndarray 的缓冲区来源（05 章第三节有实测）。
  - 四、「以为对，其实错」 <!-- markmap: fold --> <!-- #_9 -->
    - 💻 代码（python，21 行） <!-- markmap: fold -->
      - ```python
        import numpy as np

        # ① == 返回的是数组，不是 bool
        print(np.array([1,2]) == np.array([1,3]))   # [ True False]
        # → 要一个 bool 就用 np.array_equal(a, b)

        # ② NaN 不等于自己
        print(np.nan == np.nan)                     # False
        # → 判 NaN 只能用 np.isnan(x)

        # ③ 整数相除会变浮点
        r = np.array([5]) / np.array([2])
        print(r, r.dtype)                           # [2.5] float64
        # → 要整除用 //

        # ④ dtype 会悄悄提升
        print((np.ones(1, dtype=np.int8) + np.ones(1, dtype=np.int64)).dtype)   # int64

        # ⑤ ⚠️ 但同类型整数溢出【没有任何警告】
        a = np.array([100], dtype=np.int8)
        print(a + a)                                # [-56]   ← 一声不吭
        ```
    - ⑤ 是这一页最值得记的一条：int8 的 100 + 100 得到 -56，连个 RuntimeWarning 都没有。np.exp 溢出还会警告你一声，整数溢出完全静默。详见 08 章。
    - 04 / 完整解释
- 回到解释，而不是只记一行。 <!-- markmap: fold -->
  - 这一章连到哪里 <!-- markmap: fold --> <!-- #_10 -->
    - 📊 表：相关的地方 ｜ 为什么 <!-- markmap: fold -->
      - 05 · 内存布局与 stride｜为什么：「视图还是拷贝」那张表背后的唯一规则：能不能写成一组 strides
      - 08 · 整数 dtype 的真相｜为什么：静默溢出那条的完整版，含怎么防
      - 09 · log 域运算｜为什么：exp 溢出表背后的数值稳定性套路
      - 11 · 从 NumPy 到 PyTorch｜为什么：这些 API 在 torch 里叫什么
      - ML 基础 · 附录C 手撕代码速查｜为什么：面试要手写的那十道题，用的就是这一页的 API
  - ✅ 检查点 <!-- markmap: fold --> <!-- #_11 -->
    - 1\. a.ravel() 和 a.flatten() 差在哪？
    - 2\. 看到 The truth value of an array with more than one element is ambiguous，三种常见写法各怎么改？
    - 3\. np.exp(90) 在 float32 和 float64 下分别是什么？
    - 4\. int8 的 100 + 100 等于几？会不会警告你？
    - 5\. 判断两个数组是不是共享内存，该用什么？为什么不用 .base？
    - ▸ 答案与解析 <!-- markmap: fold -->
      - 1\. ravel() 尽量返回视图（不连续时才拷贝），flatten() 永远拷贝 —— 它的契约就是给你一份独立的。
      - 2\. if arr: → if arr.any():（或 .all()）；if arr \> 0: → if (arr \> 0).all():；if (a\>3) and (a\<8): → (a \> 3) & (a \< 8)，括号不能省，& 的优先级比比较运算符高。
      - 3\. float32 下是 inf（exp(89) 就炸了，exp(88) 还有 1.65e+38）；float64 下是 1.22e+39，要到 exp(710) 才 inf。所以 float32 训练时这个坑近在咫尺。
      - 4\. -56，而且一句警告都没有。np.exp 溢出还会给 RuntimeWarning，整数溢出完全静默。
      - 5\. 用 np.shares_memory(a, b)。不用 .base 是因为它不保证指向上一层，也不直接判断与指定数组的重叠 —— a.T.base is a 会给 False，但它们确实共享内存。
  - 本节回顾 <!-- markmap: fold --> <!-- #_12 -->
    - 走神救援
    - 这一页是查的不是读的，但有几条值得直接背下来。
    - 报错反查：广播对不齐要从右往左逐轴看，最常见的真凶是忘了 keepdims=True；「真值不明确」是把数组当成了布尔量，三种改法分别是 .any()、.all()、把 and 换成 &——括号不能省，位运算的优先级比比较运算符高；「最后一维必须连续」是换 dtype 撞上了不连续，压实一份即可。
    - 先按操作契约区分视图与副本。普通数值 ndarray 的基础切片和转置返回视图；整数数组与布尔高级索引读取返回副本，即使下标恰好等距。shape 与 strides 解释共享数据的方式，不能反向保证返回视图。reshape 能给视图时给视图，否则复制；flatten 保证独立复制。
    - 注意：判断共享内存一律用 np.shares_memory，别用 .base——它不保证指向上一层，也不直接判断两个数组是否重叠，所以转置之后拿 .base 去比会得到 False。
    - 数值上三条最容易栽：nan 不等于自身（判它只能用专门的函数）；== 返回的是数组不是布尔值；最要命的是整数溢出完全静默——小整数类型加一下就绕回负数，连个警告都没有，而浮点溢出好歹还给你一句警告。
    - 顺带记住指数函数的两个阈值：单精度到八十几就变成无穷，双精度要到七百多——所以那个「exp(90) 会溢出」的直觉在双精度下是错的。减最大值适用于 softmax 等共同因子会抵消的归一化；logsumexp 取 log 后须加回最大值。单独求 exp(z) 超出 dtype 值域时，减 max 改变了数值，不能当成同一结果的万能修复。
    - 下一节 回到板块索引

## 01 / 完整解释
