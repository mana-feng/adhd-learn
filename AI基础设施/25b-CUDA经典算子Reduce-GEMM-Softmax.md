---
title: "25b · CUDA 经典算子：归约、GEMM 与 Softmax（选修）"
url: "AI基础设施/25b-CUDA经典算子Reduce-GEMM-Softmax.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 25b · CUDA 经典算子：归约、GEMM 与 Softmax（选修）

## 核心问题：输出依赖不止一个输入时，线程怎样协作又少搬数据？

## 🖼 图：顺着三种依赖看中间结果交给谁；不是三种算法的性能排名。依据：[NVIDIA CUDA 最佳实践](<https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html>)、[在线 Softmax](<https://arxiv.org/abs/1805.02867>)。 <!-- fig: 25b-CUDA经典算子Reduce-GEMM-Softmax-overview -->

## 一句话：求和先合并局部结果，矩阵乘复用输入块，Softmax 在最大值变动时先把旧的分母部分换到新尺度。

## 读完会做什么：手算归约三轮、比较两种 GEMM 载入账，并用在线分母得到整行 Softmax。

## 先修：[25a · 块与共享内存](25a-CUDA编程模型与访存优化.md#banks)；[02-2 · 矩阵乘加](02-2.md#s2)；[02-3 · 树形求和](02-3.md#warp-reduction-sample)。

## 1. 八个数怎样合成一个和？ <!-- #reduce -->
- 归约（reduction）把多项合成一项；和可先在块或 warp 内算部分和，再合并，避免每项都争用同一输出。
- 最容易卡在哪：只把共享内存替换成 shuffle，不检查要读的 lane 是否参与。lane 是线程在 warp 内的位置。
- 演示：8 个位置各存 1 到 8。第一轮隔 4 项相加：1 + 5、2 + 6、3 + 7、4 + 8，得 `[6, 8, 10, 12]`；第二轮隔 2 项相加得 `[16, 20]`；最后是 16 + 20 = 36。
- 📊 表：求和路径 ｜ 谁保存部分和 ｜ 必须保证什么
  - 原子加 `atomicAdd` ｜ 所有线程更新同一输出 ｜ 输出先清零；更新不丢，但可能争用
  - 共享内存树 ｜ 每块的共享数组 ｜ 全块在跨线程读取上一轮前同步
  - 带掩码的 shuffle ｜ 同一 warp 内的寄存器 ｜ 参与线程用同一掩码；只取参与者的值
- 原子加把一次读、加、写当成不可拆的更新。树先在块内求和，多块仍需用原子加或第二次归约合并。加法若换成浮点，改变求和顺序可能改变舍入。
- 掩码指定哪些 lane 必须执行同一条 `__shfl_down_sync`。若一个完整 warp 只有前 8 个 lane 有数据，可在分支前用 `__ballot_sync` 求参与掩码；让这 8 个 lane 每轮都调用，只有源 lane 仍在前 8 个时才用其值。这里采用连续的 8 个 lane，不把偏移法直接套到稀疏掩码。
- 依据：[NVIDIA Warp-Level Primitives](<https://developer.nvidia.com/blog/using-cuda-warp-level-primitives/>)、[CUDA Reduction 示例](<https://github.com/NVIDIA/cuda-samples/tree/master/cpp/2_Concepts_and_Techniques/reduction>)。

## 2. 矩阵乘要算同样多，为什么可以少读？ <!-- #gemm -->
- 每个输出的点积不变；同一线程块复用输入块，可减少从全局内存发起的逻辑元素载入。
- 最容易卡在哪：把少发的载入直接当成少走同样倍数的 HBM 流量，或当成提速倍数。
- 这里做 GEMM（General Matrix-Matrix Multiplication，通用矩阵乘法）的基本情形：不带缩放和旧输出，只算两个矩阵的乘积。`T` 是一块输出每边的元素个数，`K` 是每个点积包含的乘积数；假设边界整齐，输入块各读一次，无重复逻辑载入。
- 运算量：输出 `T²` 项，每项 `K` 次乘加。按一次乘加（FMA）计 2 次浮点运算（FLOP），共 `2 × T² × K` FLOP。
- 载入量：逐输出独立读是 `2 × T² × K` 个元素；分块只搬 `T × K` 个左矩阵元素和 `K × T` 个右矩阵元素，总计 `2 × T × K`。两者相除为 `T`；没有计输出写入、缓存、额外事务或尾块。
- 演示：`T = 2`、`K = 4`，4 个输出各做 4 次乘加，共 2 × 4 × 4 = 32 FLOP。分别载入 32 和 2 × 2 × 4 = 16 个元素，逻辑载入量减半。
- 实现再依形状检查：不整除的尾块须处理，向量化载入要核对对齐与有效范围，Tensor Core 的数据类型和矩阵块形状也有限制。与 [cuBLAS](<https://docs.nvidia.com/cuda/cublas/index.html>) 比较要对齐形状、精度与运算语义，不套固定速度比例。依据：[NVIDIA 共享内存矩阵乘](<https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#shared-memory-in-matrix-multiplication-c-ab>)。

## 3. 最大值变了，旧的指数和还能用吗？ <!-- #softmax -->
- 对非空有限实数行，在线分母保留「目前最大值、按该值平移的指数和」；最大值变大时，先把旧和换到同一个尺度。
- 最容易卡在哪：把两个在不同最大值下算出的指数和直接相加，或者在整行分母未定时就写出最终概率。
- Softmax 把一行分数变为总和为 1 的权重。沿用 [减最大值再求指数](08-FlashAttention.md#softmax) 的稳定写法；最大差为 0，所以指数最大为 1。这里逐项更新，不另先扫描整行找最大值。
- 记旧状态为 `(m, d)`：`m` 是已看分数的最大值，`d` 是旧分数各减去 `m` 后的指数和。新分数是 `x`，新状态记作 `(m′, d′)`。在每个旧指数内再加上 `m − m′`，等价于统一乘上 `exp(m − m′)`，所以：
- $$m'=\max(m,x),\qquad d'=d\,\exp(m-m')+\exp(x-m').$$
- 演示 `[1, 2, 4, 0]`：从首项开始，`(m, d) = (1, 1)`。读 2 后得 `(2, exp(−1)+1)`；读 4 后是 `(4, (exp(−1)+1) × exp(−2)+1)`，分母约 1.185122；读 0 后最大值不变，分母再加 `exp(−4)`，约 1.203438。
- 输出阶段按最终最大值 4 重算每项的平移指数，分别是 `exp(−3)`、`exp(−2)`、`1`、`exp(−4)`；各除以最终分母，结果见下方。只省了另找最大值的一次扫描；要写整行输出仍需取到各分数。
- 依据：[Milakov 与 Gimelshein，在线 Softmax 算法 3](<https://arxiv.org/abs/1805.02867>)。

## 4. 改了协作方式，怎样验证结果没变？ <!-- #verify -->
- CPU 可复算轮次、逻辑计数和概率；CUDA 的同步、访存和稳定耗时要在设备上另验。
- `row` 模拟树的每一轮；`t, k` 对照载入账；`m, d` 执行在线更新后，与独立的先求整行最大值再累加的参考比较。没有调用 CUDA。
- 💻 代码（python，23 行）
  - ```python
    from math import exp, isclose

    row = list(range(1, 9))
    while len(row) > 1:
        half = len(row) // 2
        row = [a + b for a, b in zip(row[:half], row[half:])]
        print(row)
    assert row == [sum(range(1, 9))]

    t, k = 2, 4
    print(f'FLOP={2*t*t*k}; loads={2*t*t*k} -> {2*t*k}')

    x = [1, 2, 4, 0]
    m, d = x[0], 1.0
    for v in x[1:]:
        next_m = max(m, v)
        d = d * exp(m - next_m) + exp(v - next_m)
        m = next_m
    shifted = [exp(v - max(x)) for v in x]
    ref = [v / sum(shifted) for v in shifted]
    out = [exp(v - m) / d for v in x]
    assert all(isclose(a, b, abs_tol=1e-12) for a, b in zip(out, ref))
    print(f'd={d:.6f}; output={[round(v, 6) for v in out]}')
    ```
  - 运行结果（Python 实跑）
    - ```text
      [6, 8, 10, 12]
      [16, 20]
      [36]
      FLOP=32; loads=32 -> 16
      d=1.203438; output=[0.041371, 0.112457, 0.830953, 0.015219]
      ```

## ✅ 检查点 <!-- #checkpoint -->
- 1\. 对 `[1, 2, 3, 4]` 先隔两项相加再合并。若换成寄存器 shuffle，能否从未参与的源 lane 取值？
- 2\. 若 `T = 3`、`K = 6`，按本页口径分别算 FLOP、逐输出载入量、分块载入量。
- 3\. 用 `[0, 1]` 算一次在线分母更新，再得到两个权重。
- 4\. 间隔复习：为什么共享内存读同一地址不等于 32 个不同地址都落同一 bank？回看 [25a](25a-CUDA编程模型与访存优化.md#banks)。
- 5\. 用一两句话总结：归约、GEMM 和在线 Softmax 分别保留了哪些可继续用的中间信息？
- ▸ 答案与解析
  - 1\. 先得 `[4, 6]`，再得 4 + 6 = 10；不能从未参与的源 lane 取有效值。
  - 2\. 2 × 9 × 6 = 108 FLOP；逐输出读 108 个元素；分块读 2 × 3 × 6 = 36 个元素，少到三分之一。
  - 3\. 从 `(0, 1)` 改成 `(1, exp(−1) + 1)`，两个分子是 `exp(−1)` 和 1；依次除以分母，约 0.268941、0.731059。
  - 4\. 同地址是广播一个读值；不同地址则需要同一 bank 服务多个字。
  - 5\. 必含：归约保留部分和，GEMM 保留可重复使用的输入块，在线 Softmax 保留最大值和用它平移后的指数和。

## 回顾与衔接 <!-- #summary -->
- 先查中间信息怎样合并或复用，再决定需要几个块、几轮通信。[选修 25c](25c-Triton算子实战与正确性验证.md#mask)用另一条路线：一整个有限分数行能放进一个程序实例时，直接做融合 Softmax。
