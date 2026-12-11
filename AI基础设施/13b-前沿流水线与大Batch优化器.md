---
title: "13b · 流水线拓展：拆开反向，再看大批量优化"
url: "AI基础设施/13b-前沿流水线与大Batch优化器.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 13b · 流水线拓展：拆开反向，再看大批量优化

## 核心问题：等上一段梯度时，能把哪些工作挪进空档？

## 一句话：流水线调度决定何时算梯度；优化器决定怎样用梯度更新参数。两个问题要分开验收。

## 读完会做什么：检查一张拆分反向的时间表，并算出一次分层更新的缩放比例。

## 先修：[13 · 流水线空档](13-流水线并行.md#_2)；[10 · 数据并行](10-数据并行与AllReduce.md#_2)。

## 🖼 图：先解开反向依赖，再看优化器缩放。依据：[Zero Bubble Pipeline Parallelism](<https://arxiv.org/abs/2401.10241>)与 [LAMB 原论文](<https://arxiv.org/abs/1904.00962>)。 <!-- fig: 13b-前沿流水线与大Batch优化器-overview -->

## 1. 为什么要把反向拆成两项？ <!-- #dependencies -->
- 输入梯度 `Bx` 要发给前一段；参数梯度 `Bw` 要在更新前算完，但不直接阻塞前一段的反向。
- 对同一微批，先有该段前向 `F` 保存的信息和后一段送来的输入梯度，才能进行本段反向。两项反向都有这些前提；下面的时间表额外要求本段 `Bx` 先于 `Bw`，是演示策略，不是一般数学依赖。
- 设 4 段、4 微批，每项工作占 1 格，每段每格最多做一项；忽略通信时间，但依赖方至少等到下一格。先做完所有前向，再倒序反向。
- 基线把每个微批的 `Bx/Bw` 当成连续两格的整块反向，整块完成后才把输入梯度交给前一段。例如第 3 段在第 7、8 格算微批 3 的 `Bx/Bw`，第 2 段第 9 格才开始算它的 `Bx`。对照方案让 `Bx` 算完就交接，且优先调度已就绪的 `Bx`，没有就绪 `Bx` 时再排 `Bw`。
- 📊 表：检验量 ｜ 相邻反向 ｜ 优先传输入梯度
  - 整步结束用时 ｜ 21 格 ｜ 18 格
  - 每段实际工作 ｜ 4×3=12 格 ｜ 4×3=12 格
  - 每段等待时间 ｜ 21−12=9 格 ｜ 18−12=6 格
- 第 0 段基线要到第 19 格（从 0 数）才开始微批 0 的 `Bx`，对照在第 13 格即可开始。早传 `Bx` 使下游的反向依赖更早解锁；这不是零空档，也没有减少算术量。保留中间数据可能增加峰值；设备实测还须计发送、等待、负载失衡和更新同步。
- DualPipe 让微批从流水线的两端进入，并在支持的调度与算子条件下重叠前向、反向的计算和通信。双向参数放置、缓冲及内存开销须一起核对。这里的单向时间表不是 DualPipe 实现，不用它预测加速比。依据：[DeepSeek-V3 技术报告 §3.2.1](<https://arxiv.org/abs/2412.19437>)与 [DualPipe 实现](<https://github.com/deepseek-ai/DualPipe>)。

## 2. 不改流水线，只改大批量更新会怎样？ <!-- #trust-ratio -->
- 大批量可能改变每步梯度的噪声和更新次数。给各层同一学习率，不表示它们的更新量相对各自权重一样大。
- 层级自适应率缩放（Layer-wise Adaptive Rate Scaling，LARS）看每层权重与梯度大小，结合动量；经典公式的分母还计权重衰减项。层级自适应矩估计（Layer-wise Adaptive Moments for Batching，LAMB）则先形成基于 Adam 矩估计及权重衰减的更新方向，再计算层级比例。依据：[LARS 原论文](<https://arxiv.org/abs/1708.03888>)、[LAMB 算法 2](<https://arxiv.org/abs/1904.00962>)。
- 用欧氏范数（各元素平方求和再开方）度量整层大小。下面把论文中的权重范数变换取为恒等函数，并假设权重、更新方向的范数均非零：
- $$\rho=\frac{\lVert w\rVert_2}{\lVert u\rVert_2},\qquad w_{\mathrm{new}}=w-\eta\rho u$$
- $w$ 是该层权重向量，$u$ 是同维度的更新方向，$\rho$ 是层级比例，$\eta$ 是此步学习率。把 $u$ 除以其长度再乘权重长度，使缩放后的更新方向和权重长度相同；再乘学习率决定实际步长。
- 单元素演示：$w=10,u=0.5$ 时比例为 10÷0.5=20；$w=1,u=2$ 时比例为 1÷2=0.5。取教学学习率 0.1，分别得到 10−0.1×20×0.5=9、1−0.1×0.5×2=0.9。
- 最容易卡在哪：把 $u$ 当成原始梯度，或默认零范数时仍可相除。实际代码的零范数回退、范数裁剪与权重衰减细节要看实现；此处不对收敛或可用批量作保证。

## 3. 用什么检查时间表？ <!-- #verify -->
- 把每项工作记为 `(类型, 段, 微批)`；代码分别检查任务齐全、每段每格不冲突、全部依赖更早完成。只验证教学模型的离散时间表和比例，不运行训练。
- 💻 代码：标准库验证（python，34 行）
  - ```python
    P = M = 4
    operations = ('F', 'Bx', 'Bw')
    jobs = {(op, s, m) for op in operations for s in range(P) for m in range(M)}
    forward = {(op, s, m): s+m for op, s, m in jobs if op == 'F'}
    start = P + M - 1

    def deps(op, s, m):
        if op == 'F':
            return [('F', s-1, m)] if s else []
        if op == 'Bw':
            return [('Bx', s, m)]
        return [('F', s, m)] + ([('Bx', s+1, m)] if s+1 < P else [])

    baseline = {**forward, **{
        (op, s, m): start+2*(P-1-s+M-1-m)+(op == 'Bw')
        for op, s, m in jobs if op != 'F'}}
    priority = dict(forward)
    for t in range(start, max(baseline.values())+1):
        for s in range(P-1, -1, -1):
            ready = [(op, s, m) for op in ('Bx', 'Bw') for m in range(M-1, -1, -1)
                     if (op, s, m) not in priority
                     and all(priority.get(d, t) < t for d in deps(op, s, m))]
            if ready:
                priority[ready[0]] = t

    for name, schedule in [('相邻', baseline), ('优先 Bx', priority)]:
        assert set(schedule) == jobs
        assert len({(s, t) for (_, s, _), t in schedule.items()}) == len(jobs)
        assert all(schedule[d] < t for job, t in schedule.items() for d in deps(*job))
        makespan = max(schedule.values()) + 1
        print(name, makespan, makespan-3*M, schedule['Bx', 0, 0])
    for w, u in [(10, .5), (1, 2)]:
        ratio = abs(w)/abs(u)
        print(f'比例={ratio:g}，新权重={w-.1*ratio*u:g}')
    ```
  - 运行结果
    - ```text
      相邻 21 9 19
      优先 Bx 18 6 13
      比例=20，新权重=9
      比例=0.5，新权重=0.9
      ```

## ✅ 检查点 <!-- #checkpoint -->
- 1\. 假设仍是每段 12 格工作，新时间表持续 20 格。每段空几格？这能证明时间表合法吗？
- 2\. 换成单元素权重 6、更新方向 3、学习率 0.2，算比例和更新后的权重。
- 3\. 间隔复习：[13 · 微批与气泡](13-流水线并行.md#_2)中切开一个批次为什么不等于对每个微批都更新？
- 4\. 用一两句话说出：调度和优化器各改变什么？
- ▸ 答案与解析
  - 1\. 20−12=8 格。还要验证不重叠、任务齐全、依赖严格更早；单数空格不能证明这些。
  - 2\. 6÷3=2；步长 0.2×2×3=1.2；新权重为 6−1.2=4.8。
  - 3\. 同一批的微批梯度先累加，再按约定完成一次更新；分开更新会改变后续微批所见的权重。
  - 4\. 必含：流水线改变同一批工作的时间与等待；优化器用已有梯度和历史状态确定更新方向、大小。

## 回顾与衔接 <!-- #summary -->
- 先查哪个梯度阻塞了哪一段，再查更新公式是否变了。回到 [14 · 并行策略怎么组合](14-并行策略怎么组合.md)，把阶段通信和每卡状态一起计入。
