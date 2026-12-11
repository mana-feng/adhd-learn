---
title: "06g · 进阶采样、pass@k 与前缀复用"
url: "大模型全景导论/06g-进阶采样、pass@k与前缀复用.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 06g · 进阶采样、pass@k 与前缀复用

## 大模型全景导论 / 06g

## 进阶采样、多样本评测和前缀复用，各自改的是推理的哪一步？

## 读完会做什么：在同一分布上对比 top-p 与 min-p 候选集，手算无偏 pass@k，并判断前缀缓存是否命中。

## 先修：知道[温度与 top-p](06c-解码参数怎么调.md#top-p)怎样截断概率，以及[前缀缓存与 TTFT](06d-降延迟与三个指标.md#prefix-caching)的测量口径。

## 一句话：min-p 按最高概率动态设阈值，pass@k 用无放回组合估计至少答对一次的概率，前缀缓存只复用精确一致的前缀预填充。

## 读图路线：1 · 进阶采样怎么截断 → 2 · 无偏 pass@k 怎么算 → 3 · 前缀复用边界在哪 → 4 · 代码核验

## 🖼 图：三件事都在推理侧，但分别作用在单步选词、多样本评测和前缀预填充三段。依据：[Min-p](<https://arxiv.org/abs/2407.01082>)、[Codex](<https://arxiv.org/abs/2107.03374>)、[vLLM 前缀缓存](<https://docs.vllm.ai/en/latest/features/automatic_prefix_caching.html>)。 <!-- fig: 06g-进阶采样、pass@k与前缀复用-overview -->

## 1. 进阶采样：为什么高置信度时 top-p 会放进长尾词？ <!-- #sampling -->
- 核采样（Top-p Sampling）累加概率到固定门槛，可能纳入低概率词；最小相对概率采样（Min-p Sampling）让概率下限随当前最高概率变化。
- 回顾[温度与 top-p](06c-解码参数怎么调.md#top-p)：温度先改变分布，核采样再按概率从高到低取最短的达标集合。最高概率很高但仍低于门槛时，也得继续纳入后面的词。
- `min_p` 不是绝对门槛。把设定的比例乘以最高概率，再逐个筛选：
- $$p_{\text{thresh}} = p_{\min} \times \max_i p_i,\qquad \mathcal{V}_{\min} = \{i \mid p_i \ge p_{\text{thresh}}\}$$
- 参数说明
  - $p_i$：当前步 softmax 得到的第 $i$ 个候选概率，介于 0 和 1 之间，总和为 1。
  - $\max_i p_i$：这一步所有候选中的最高概率。
  - $p_{\min}$：设定的比例（$0 < p_{\min} \le 1$），乘上最高概率得到阈值 $p_{\text{thresh}}$。
  - $\mathcal{V}_{\min}$：达标候选的集合，截断后把集合内的概率重新归一化再抽样。依据：[Min-p 论文](<https://arxiv.org/abs/2407.01082>)。
- 教学分布（演示参数）：`A=0.85`、`B=C=D=0.04`、`E=0.03`，总和为 1。
  - `top_p=0.90`：同分按字母排序，累计 `0.85 → 0.89 → 0.93` 后达标，保留 `{A, B, C}`。
  - `min_p=0.10`：阈值为 `0.10 × 0.85 = 0.085`，只有 `A` 达标。若最高概率降至 0.40，同一比例给出的阈值降至 0.04。
- 🖼 图：左看同一分布的两种截断门槛，右看前缀从哪里开始重算。依据：[Min-p](<https://arxiv.org/abs/2407.01082>)、[vLLM 前缀缓存](<https://docs.vllm.ai/en/latest/features/automatic_prefix_caching.html>)。 <!-- fig: 06g-进阶采样、pass@k与前缀复用-01 -->
- ▸ 延伸：其他解码方法按什么选词？
  - 📊 表：方法 ｜ 判定依据
    - 核采样（Top-p Sampling） ｜ 累计概率达标的最短集合
    - 最小相对概率采样（Min-p Sampling） ｜ 单词概率不低于相对门槛
    - 局部典型采样（Typical Sampling） ｜ 单模型，偏好惊奇度（负对数概率）接近当前条件熵的词
    - 对比解码（Contrastive Decoding） ｜ 双模型，在专家模型的可行词中偏好专家与弱模型对数概率差大的词
  - 依据：[Locally Typical Sampling](<https://arxiv.org/abs/2202.00666>)、[Contrastive Decoding](<https://arxiv.org/abs/2210.15097>)。

## 2. 多样本评测：为什么 pass@k 要用无偏组合公式？ <!-- #pass-at-k -->
- 固定采样设置独立生成时，用无放回组合估计 `pass@k`，即试 $k$ 次至少一次通过测试的概率。
- 每题只抽一组 $k$ 个，结果只有成败；多抽到 $n$ 个可利用更多样本。但把通过率 $\hat{p}=c/n$ 直接代入 $1-(1-\hat{p})^k$，估计值平均会偏低（$k=1$ 或真实通过率为 0、1 时无偏）。
- 改从已生成的 $n$ 个样本中等可能、无放回地选 $k$ 个：全错组合数除以总组合数得全错概率，再用 1 减去它。
- $$\text{pass@}k = 1 - \frac{\binom{n-c}{k}}{\binom{n}{k}}$$
- 参数说明
  - $n$：同题、同一采样设置下独立生成的样本总数，整数且 $n \ge k$。
  - $c$：通过全部测试的样本数，整数且 $0 \le c \le n$。
  - $k$：尝试预算，整数且 $1 \le k \le n$。
  - $\binom{n}{k}$：任选 $k$ 个的组合数；$\binom{n-c}{k}$：全错组合数。若 $n-c<k$，全错组合为 0，估计值为 1。依据：[Codex 论文](<https://arxiv.org/abs/2107.03374>)。
- 教学算例：同一题抽 $n=10$ 次，$c=3$ 次通过，$n-c=7$ 次未通过。
  - 当 $k = 1$：$\binom{10}{1} = 10$，$\binom{7}{1} = 7$，所以 $\text{pass@}1 = 1 - \frac{7}{10} = \frac{3}{10} = 0.3000$。
  - 当 $k = 3$：$\binom{10}{3} = \frac{10 \times 9 \times 8}{3 \times 2 \times 1} = 120$，$\binom{7}{3} = \frac{7 \times 6 \times 5}{3 \times 2 \times 1} = 35$，所以 $\text{pass@}3 = 1 - \frac{35}{120} = \frac{85}{120} = \frac{17}{24} \approx 0.7083$。
  - 直接代入通过率：$1 - (1 - 0.3)^3 = 1 - 0.343 = 0.657$，比组合估计低约 `0.0513`。
- 最容易卡在哪：至少一个样本通过，不等于上线时能选中它。横向比较须对齐尝试预算、采样设置和验证口径，不能直接拿 `pass@k` 比 `pass@1`。

## 3. 前缀复用：命中缓存到底省了什么，边界在哪？ <!-- #prefix-caching -->
- 前缀缓存（Prefix Caching）复用已算好的键和值（KV 状态），跳过命中前缀的预填充，可缩短首字延迟（TTFT），不减少输出解码步数。
- 命中条件（承接[06d 的前缀缓存小节](06d-降延迟与三个指标.md#prefix-caching)）：
  - **精确 token 前缀**：从开头逐块匹配，不看语义。见[上图右边](06g-进阶采样、pass@k与前缀复用.md#sampling)：教学块大小为 4，前 4 个 token 相同就可复用；若在第二位插入 `ts`，仅匹配 1 个 token，凑不满块。依据：[vLLM 前缀缓存](<https://docs.vllm.ai/en/latest/features/automatic_prefix_caching.html>)。
  - **计算兼容**：模型权重、版本和影响 KV 的配置须一致，如 LoRA 适配器不同就不能复用。
  - **隔离范围**：只能在平台允许的范围共享；如 OpenAI 的缓存按组织隔离，`prompt_cache_key` 用于路由。依据：[OpenAI 提示词缓存指南](<https://platform.openai.com/docs/guides/prompt-caching>)。
- 📊 表：口径 ｜ 命中后仍要算什么
  - 预填充 ｜ 未命中的后缀仍需计算
  - 首字延迟 ｜ 仍含排队和未命中部分的计算
  - 逐字解码 ｜ 仍需逐步生成，不保证单步更快
  - 计费 ｜ 折扣取决于平台长度门槛和定价
- ▸ 延伸：怎样管理可复用前缀？
  - 看[连续批处理与 PagedAttention](../AI基础设施/17-连续批处理与PagedAttention.md)了解 KV 分页；看[上下文工程](../智能体工程教程/04-上下文工程.md#context-rot)区分稳定前缀与动态信息。

## 4. 代码核验：一次复算三组核心数字 <!-- #verify-code -->
- 用 Python 标准库复算候选集、`pass@k` 的精确分数和教学缓存块的命中数。
- 💻 代码（python，41 行）
  - ```python
    from fractions import Fraction
    from math import comb

    def top_p_keep(dist, p):
        acc, kept = 0.0, []
        for tok, prob in sorted(dist, key=lambda x: -x[1]):
            kept.append(tok)
            acc += prob
            if acc >= p - 1e-12:
                break
        return kept

    def min_p_keep(dist, min_p):
        thresh = min_p * max(prob for _, prob in dist)
        return thresh, [tok for tok, prob in dist if prob >= thresh - 1e-12]

    def pass_at_k(n, c, k):
        return Fraction(1) if n - c < k else 1 - Fraction(comb(n - c, k), comb(n, k))

    def prefix_match(a, b, block_size=4):
        matched = 0
        for x, y in zip(a, b):
            if x != y:
                break
            matched += 1
        return matched, (matched // block_size) * block_size

    d1 = [('A', 0.85), ('B', 0.04), ('C', 0.04), ('D', 0.04), ('E', 0.03)]
    d2 = [('A', 0.40), ('B', 0.25), ('C', 0.20), ('D', 0.10), ('E', 0.05)]
    print('主例 top-p=0.90:', top_p_keep(d1, 0.90))
    t1, k1 = min_p_keep(d1, 0.10)
    print(f'主例 min-p=0.10: 阈值={t1:.3f}, 保留={k1}')
    t2, k2 = min_p_keep(d2, 0.20)
    print(f'换数 min-p=0.20: 阈值={t2:.2f}, 保留={k2}, top-p=0.90={top_p_keep(d2, 0.90)}')
    for n, c, k in [(10, 3, 1), (10, 3, 3), (8, 2, 2)]:
        val = pass_at_k(n, c, k)
        print(f'pass@{k}(n={n}, c={c}) = {val} ≈ {float(val):.4f}')
    base = ['sys', 'rules', 'toolA', 'toolB', 'q1']
    hit = ['sys', 'rules', 'toolA', 'toolB', 'q2']
    miss = ['sys', 'ts_0901', 'rules', 'toolA', 'toolB', 'q2']
    print('前缀命中:', prefix_match(base, hit), '开头插入动态词:', prefix_match(base, miss))
    ```
  - 运行结果
    - ```text
      主例 top-p=0.90: ['A', 'B', 'C']
      主例 min-p=0.10: 阈值=0.085, 保留=['A']
      换数 min-p=0.20: 阈值=0.08, 保留=['A', 'B', 'C', 'D'], top-p=0.90=['A', 'B', 'C', 'D']
      pass@1(n=10, c=3) = 3/10 ≈ 0.3000
      pass@3(n=10, c=3) = 17/24 ≈ 0.7083
      pass@2(n=8, c=2) = 13/28 ≈ 0.4643
      前缀命中: (4, 4) 开头插入动态词: (1, 0)
      ```
- 代码只复算截断集合、精确组合数和前缀计数，不运行真实模型权重，也不代表具体引擎的块大小或计费阈值。

## ✅ 检查点 <!-- #checkpoint -->
- 1\. 换数字算截断：给定 5 词分布 `A=0.40, B=0.25, C=0.20, D=0.10, E=0.05`，设 `min_p = 0.20`，求动态阈值和保留集合；若改用 `top_p = 0.90`，保留集合是否相同？
- 2\. 换数字算无偏 `pass@k`：某题独立采样 `n = 8` 次，其中 `c = 2` 次通过测试。用无偏公式写出中间组合数步骤，求 `pass@2`；再说明为什么不能拿高预算 `pass@k` 直接和另一模型的 `pass@1` 比较。
- 3\. 前缀失效判断：基准前缀为 `['sys', 'rules', 'toolA', 'toolB', 'q1']`，新请求在第二位插入动态时间变成 `['sys', 'ts_0901', 'rules', 'toolA', 'toolB', 'q2']`。按 4-token 整块缓存算，精确匹配剩几个 token、可复用几个整块 token？命中前缀缓存会减少输出解码 token 数吗？
- 4\. 复习：回看[温度与概率比](06c-解码参数怎么调.md#temperature)，固定 logits 下调低正温度会改变候选 token 的排序吗？温度缩放和 `min_p` 截断分别作用在哪一步？
- 5\. 用一两句话总结：`min_p`、无偏 `pass@k` 和前缀缓存各自解决什么问题，分别有哪些不能越过的边界？
- ▸ 答案与解析
  - 1\. `min_p = 0.20` 时，最高概率是 0.40，动态阈值 = `0.20 × 0.40 = 0.08`。大于等于 0.08 的词是 `A(0.40)`、`B(0.25)`、`C(0.20)`、`D(0.10)`，保留 `{A, B, C, D}`。改用 `top_p = 0.90` 时累加 `0.40 → 0.65 → 0.85 → 0.95`，同样保留 `{A, B, C, D}`；本例碰巧相同，两种规则并不等价。
  - 2\. 错误样本 `n - c = 8 - 2 = 6`。总组合数 `C(8, 2) = 8 × 7 / 2 = 28`，全错组合数 `C(6, 2) = 6 × 5 / 2 = 15`，因此 `pass@2 = 1 - 15/28 = 13/28 ≈ 0.4643`。不能直接拿高预算 `pass@k` 比单次 `pass@1`，因为前者消耗多倍采样算力且依赖外部验证器筛选，两者成本与使用前提不同。
  - 3\. 仅第 1 个词 `'sys'` 精确匹配，匹配数为 1；不足 4-token 整块，故按整块计可复用 0 个 token，`'ts_0901'` 及之后全部重算。即使命中前缀缓存，也只省前缀预填充与 TTFT，不减少输出解码阶段的 token 数。
  - 4\. 固定 logits 和正温度下，温度不改变候选排序，只拉大或缩小概率比；温度先改变整条分布的尖锐程度，随后的 `min_p` 再按新分布的最高概率设阈值截断候选。
  - 5\. 参考：`min_p` 按最高概率动态过滤长尾词，无偏 `pass@k` 用无放回组合估计多样本至少对一次的概率，前缀缓存复用精确一致前缀的预填充 KV。必含要点：三者作用阶段不同；`pass@k` 不可跨预算直接比 `pass@1`；前缀复用要求精确前缀、同模型版本与租户隔离，且不省输出解码 token。

## 本节回顾与下一步 <!-- #summary -->
- 对齐三个问题：单步留哪些词？固定预算下有无通过样本？哪些输入不用重算？
- 回看[解码参数怎么调](06c-解码参数怎么调.md#top-p)与[降延迟与三个指标](06d-降延迟与三个指标.md#prefix-caching)；下一步可看[连续批处理与 PagedAttention](../AI基础设施/17-连续批处理与PagedAttention.md)的 KV 分页，或用[上下文工程](../智能体工程教程/04-上下文工程.md#context-rot)组织稳定前缀。
