---
title: "08b · 推理 Attention：切分计算，还是减少提交？"
url: "AI基础设施/08b-推理Attention后端与CUDA-Graph.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 08b · 推理 Attention：切分计算，还是减少提交？

## 核心问题：同一个注意力结果，怎样减少 GPU 等待？

## 一句话：分块和异步改变 GPU 内部的工作安排，CUDA Graph 改变主机提交方式；先确认缺的是哪一种并行。

## 读完会做什么：合并两段注意力结果，并从时间线选一个待验证的优化方向。

## 先修：[08 · 在线归一化](08-FlashAttention.md#softmax)；[07 · CUDA Graph](07-算子融合与编译.md#cuda-graph)。

## 🖼 图：区分算子内、缓存布局和主机提交。依据：[FlashAttention-3](<https://arxiv.org/abs/2407.08691>)。 <!-- fig: 08b-推理Attention后端与CUDA-Graph-overview -->

## 1. 大矩阵为什么也会等？ <!-- #overlap -->
- 搬运、矩阵乘和归一化可有不同的执行资源；能重叠的只是不互相依赖的工作。
- 最容易卡在哪：把异步理解为可以不等数据，就读取还没写好的缓冲。
- FlashAttention-3 在 Hopper 用张量内存加速器（TMA）搬块，用 warp-group 矩阵乘加（WGMMA）提交异步乘加。
- 发起搬运的线程组准备下一块，计算组消费已就绪的块；实现还可把矩阵乘与其他块的归一化重叠。缓冲要在读完才能覆盖。
- 它不是稀疏注意力：同样的完整连接依旧要算。论文另有低精度路径；浮点误差与收益须按具体格式复验。

## 2. 一个查询怎样把工作分给更多线程块？ <!-- #split -->
- 少量查询、长 KV 使按请求和注意力头派工的实现可能发不满；沿 KV 长度分段可增加并行，但多一次合并。
- 最容易卡在哪：直接平均每段的归一化输出；不同段在整行中占的权重不一样。
- 每段先像 [08](08-FlashAttention.md#softmax) 那样减本段最大分数，再算指数和与加权和。合并时改用共同最大值，修正因子同时乘分子、分母：
- $$m=\max_k m_k,\qquad O=\frac{\sum_k e^{m_k-m}U_k}{\sum_k e^{m_k-m}\ell_k}$$
- $k$ 是段编号；$m_k$ 是该段最大有效分数；$\ell_k$ 是平移后的指数和；$U_k$ 是对应值的未归一化加权和；$m$ 是全局最大值。至少有一个可见位置；空段不参与两项和。
- 教学设定：第一段只有分数 0、值 2，第二段只有分数为自然对数 ln 2、值 8。每段指数和为 1、加权和分别是 2 和 8。全局最大值是 ln 2，第一段修正为 1/2，第二段不变。
- 合并分子是 2 × 0.5 + 8 = 9，分母是 1 × 0.5 + 1 = 1.5，输出是 6。整行直接算是 (1 × 2 + 2 × 8) ÷ (1 + 2) = 6。
- 依据：[Flash-Decoding](<https://crfm.stanford.edu/2023/10/12/flashdecoding.html>)。分段数过多也会增加临时结果和合并开销。

## 3. 分页和图回放各管哪一步？ <!-- #backend -->
- 页表描述数据位置，Attention 后端消费实际布局，图回放减少重复从主机提交工作。
- 最容易卡在哪：开图回放就以为 token 变少，或当成分页算法。
- 📊 表：层次 ｜ 改变 ｜ 先查
  - 分页 KV ｜ 逻辑块映射物理块 ｜ 布局、块表与尾块
  - FlashInfer ｜ 面向服务的可组合布局和负载调度 ｜ 后端支持的形状
  - 整图回放 ｜ 复用较大执行范围 ｜ 后端是否允许捕获
  - 分段回放 ｜ 只捕获可回放片段 ｜ eager 间隙和图数量
- 例：按 4 的倍数为执行计划分桶，实际 5 个位置补到 8 个，增加 3 个槽；槽数不是耗时。分别量首捕、稳态和显存。vLLM 的模式与回退依后端、版本和形状。
- 依据：[FlashInfer](<https://arxiv.org/abs/2501.01005>)、[vLLM CUDA Graph 设计](<https://docs.vllm.ai/en/latest/design/cuda_graphs/>)。

## 4. 哪些结论可以在 CPU 上核对？ <!-- #verify -->
- 下面核对两段归并结果与整行相同；另用假设时间示意提交占比，不测 GPU。
- 最容易卡在哪：将 20% 的串行提交时间当成必然能省 20% 的线上延迟。异步执行时，它未必在关键路径。
- 💻 代码（python，13 行）
  - ```python
    from math import exp, isclose, log

    parts = [[(0, 2)], [(log(2), 8)]]
    ref_weights = [exp(score) for part in parts for score, _ in part]
    values = [value for part in parts for _, value in part]
    ref = sum(w * v for w, v in zip(ref_weights, values)) / sum(ref_weights)
    maxima = [max(score for score, _ in part) for part in parts]
    peak = max(maxima)
    weights = [exp(m - peak) for m in maxima]
    merged = sum(w * v for w, v in zip(weights, values)) / sum(weights)
    assert isclose(ref, merged)
    print(f'两段合并 {merged:.1f}；整行 {ref:.1f}')
    print(f'串行教学占比：{2 / (2 + 8):.0%}')
    ```
  - 运行结果
    - ```text
      两段合并 6.0；整行 6.0
      串行教学占比：20%
      ```

## ✅ 检查点 <!-- #checkpoint -->
- 1\. 把两段改成分数 0 和 ln 4，值分别为 5 和 10。按公共最大值合并输出。
- 2\. 间隔复习：[08 · 收益](08-FlashAttention.md#_3)的 HBM 渐近式在数访问元素还是峰值容量？
- 3\. 用一两句话总结：什么时候该先查 Split-KV，什么时候先查图回放？
- ▸ 答案与解析
  - 1\. 公共最大值是 ln 4，两个修正因子是 1/4 和 1。分子是 5 ÷ 4 + 10 = 11.25，分母 1.25，输出 9。
  - 2\. 数两级存储之间的元素访问量；不是实测字节，也不是峰值占用。
  - 3\. 必含：少量查询和长 KV 的派工不足可试分段；若是重复提交留下空档，则检查捕获、分桶和回退。

## 回顾与衔接 <!-- #summary -->
- 先区分算子工作分配、KV 布局和 CPU 提交，再用 [23 的工具链](23-可观测性与成本.md#profiling)定位等待。
