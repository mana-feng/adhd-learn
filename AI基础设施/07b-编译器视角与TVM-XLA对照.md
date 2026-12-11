---
title: "07b · 编译器视角：模型图经过了什么才成为 kernel？"
url: "AI基础设施/07b-编译器视角与TVM-XLA对照.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 07b · 编译器视角：模型图经过了什么才成为 kernel？

## 核心问题：加法接 ReLU，编译器凭什么有机会只发一个内核？

## 🖼 图：从算子间的数据依赖看到块内工作；箭头表示一种降低抽象层次的路线，不规定任何工具的步骤顺序。依据：[XLA 架构](<https://openxla.org/xla/architecture>)。 <!-- fig: 07b-编译器视角与TVM-XLA对照-overview -->

## 一句话：相邻算子能一起算时，编译器可省掉中间张量的读写；是否更快，要看实测与编译成本能否摊平。

## 读完会做什么：指出加法在哪一步和 ReLU 合并，并算出重复执行多少步后编译版才更快。

## 先修：[07 · Triton 片段](07-算子融合与编译.md#triton)；[PyTorch · 编译与复用](../PyTorch这个框架本身/15-compile编译器栈与DDP机制.md#compile)。

## 1. 从算子依赖到设备内核，要决定什么？ <!-- #pipeline -->
- 高层图确定算什么；融合决定哪些算子一起做；调度决定内核里的工作怎么分。
- 仍用 [07 的融合例子](07-算子融合与编译.md#kernel-hbm)：两个等长的有限数值向量 `a`、`b` 对应相加，修正线性单元（ReLU）把负数变为 0。`y = relu(a + b)` 中，`a = [-3, 2, 4]`、`b = [1, 3, -7]`，先得 `[-2, 5, -3]`，再得 `y = [0, 5, 0]`。
- **捕获或导入。** 单独执行两条操作时，后端不一定有机会一起安排。前端把操作及依赖交给编译器：高层中间表示（Intermediate Representation，IR）描述形状、类型和「加法结果供 ReLU 使用」，还没规定每块算哪些元素。
- **图优化。** 若加法结果只供 ReLU 使用，且目标后端允许融合，可以让每个元素相加后立刻取最大值，不必写出完整中间向量。这里合的是执行区域，不是删掉加法或 ReLU。
- **调度与代码生成。** 调度（scheduling）决定循环如何分块、工作如何分给硬件。演示每块处理 2 个位置：第 0 块做位置 0、1，第 1 块只做位置 2，位置 3 不存在，不能读取。代码生成（code generation）把这种安排变成目标设备代码；后端也可选择已有库例程。这里是可能的实现，不是任何后端的实际产物。
- 依据：[XLA GPU：融合与代码生成](<https://openxla.org/xla/gpu_architecture>)；[Triton 向量加法：分块与尾部](<https://triton-lang.org/main/getting-started/tutorials/01-vector-add.html>)。

## 2. TVM、XLA、PyTorch 编译和 Triton 各处在哪一层？ <!-- #compare -->
- 用同一张加法接 ReLU 图来看入口和后端。前三条是编译栈的路径；手写 Triton 从内核这一层开始。
- 布局（layout）是张量索引到内存位置的安排；本例沿用连续布局，不需要为了融合而重排。分块则决定一段工作覆盖哪些位置，两者不是同一件事。
- 📊 表：同一计算，不同入口与职责
  - 列：路径 ｜ 从哪里接入 ｜ 接下来做什么
  - XLA ｜ 框架交来 StableHLO，作为可移植算子表示 ｜ 转成内部 HLO，按目标做融合、布局和代码生成
  - Apache TVM ｜ 导入到 Relax，表达图级张量操作 ｜ 降到 TensorIR，用循环与块描述计算并调度、生成代码
  - `torch.compile`（默认后端） ｜ Dynamo 从 Python 捕获 PyTorch 操作，形成 FX 图 ｜ 涉及训练梯度时由 AOTAutograd 捕获前向和反向；Inductor 优化并生成代码
  - 手写 Triton ｜ 从内核领域专用语言（DSL）开始，直接描述一个块 ｜ 编译分块读写与运算；部分 GPU 内核也可由 Inductor 生成 Triton 代码
- 依据：[OpenXLA StableHLO](<https://openxla.org/stablehlo>) 与 [XLA 架构](<https://openxla.org/xla/architecture>)；[TVM 的 Relax 与 TensorIR](<https://tvm.apache.org/docs/get_started/tutorials/ir_module.html>)；[PyTorch 编译器文档](<https://docs.pytorch.org/docs/stable/torch.compiler.html>)；[Triton 向量加法](<https://triton-lang.org/main/getting-started/tutorials/01-vector-add.html>)。

## 3. 省了中间读写，多少步才回本？ <!-- #breakeven -->
- 省读写不是计时结果。只有累计节省的执行时间超过编译成本，总时间才更短。
- 先数读写：演示仍用同一张图，把每个向量放大到 `N = 10_000_000` 个 FP32 元素（每个 4 字节），每个完整向量是 10,000,000 × 4 = 40,000,000 字节，即 40 MB（1 MB = 1,000,000 字节）。
- 分开执行：读两个输入、写中间和、再读中间和、写输出，共 5 × 40 = 200 MB。融合执行：读两个输入、写输出，共 3 × 40 = 120 MB。这是在各向量按上述路径完整读写一次时的**逻辑请求量**，不是实测显存（HBM）流量，也不保证某次编译会采用该方案或提速。缓存、访问粒度和内核安排都可能影响实测。[依据：NVIDIA 带宽计数](<https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#bandwidth>)。
- 再算时间：设 `s` 是执行步数，`C` 是一次额外编译成本，`t_e` 是即时执行（eager）的每步时间，`t_c` 是稳定编译版每步时间。时间统一用毫秒。假设每步耗时不变且只编一次，总时间分别是 `s × t_e` 与 `C + s × t_c`。只有 `t_e > t_c` 时，每步能节省时间；令两边相等，得到 `s = C / (t_e − t_c)`。
- 演示参数不是测量：`C = 1200 ms`，`t_e = 10 ms`，`t_c = 6 ms`。每步省 4 ms，1200 ÷ 4 = 300 步。两边此时同为 3000 ms；只有超过 300 步才净省时间。
- 若每组 50 步都要新编一次，编译版每组用 1200 + 50 × 6 = 1500 ms，即时执行只用 50 × 10 = 500 ms，每组反而多 1000 ms。这是假设真的重复付出成本；输入形状变了，不等于一定重编译。依据：[PyTorch 图断裂、守卫与重编译排障](<https://docs.pytorch.org/docs/stable/torch.compiler_troubleshooting.html>)。

## 4. 怎样验证没算错、也没把首次等待藏掉？ <!-- #verify -->
- 先比输出，再把首次调用、重编译和稳定执行分开记。GPU 计时用同步边界或设备事件；内核数和显存流量要另看分析工具。依据：[PyTorch 编译计时示例](<https://docs.pytorch.org/tutorials/intermediate/torch_compile_tutorial.html>)。
- 下方在 CPU 上用 Python 整数模拟分开和分块融合两条路径：`tmp` 保存完整中间和，`fused` 不保存它。`size_mb` 查逻辑读写量，`totals` 分别算即时版、编译版的累计时间。没有运行 PyTorch、TVM、XLA 或 Triton，也没有做 GPU 计时。
- 💻 代码（python，23 行）
  - ```python
    a, b = [-3, 2, 4], [1, 3, -7]
    tmp = [x + z for x, z in zip(a, b)]
    separate = [max(0, value) for value in tmp]
    fused = []
    for start in range(0, len(a), 2):
        for i in range(start, min(start + 2, len(a))):
            fused.append(max(0, a[i] + b[i]))
    assert separate == fused == [0, 5, 0]
    print(f'output={fused}')

    size_mb = 10_000_000 * 4 // 1_000_000
    print(f'vector={size_mb} MB; logical={5*size_mb} -> {3*size_mb} MB')

    def totals(steps, cost, eager, compiled):
        return steps * eager, cost + steps * compiled

    cost, eager, compiled = 1200, 10, 6
    tie = cost // (eager - compiled)
    print(f'tie={tie} steps; eager/compiled={totals(tie, cost, eager, compiled)} ms')
    print(f'per 50 steps; eager/compiled={totals(50, cost, eager, compiled)} ms')
    assert totals(300, cost, eager, compiled) == (3000, 3000)
    assert totals(301, cost, eager, compiled) == (3010, 3006)
    assert totals(50, cost, eager, compiled) == (500, 1500)
    ```
  - 运行结果（Python 实跑；时间是演示算账结果）
    - ```text
      output=[0, 5, 0]
      vector=40 MB; logical=200 -> 120 MB
      tie=300 steps; eager/compiled=(3000, 3000) ms
      per 50 steps; eager/compiled=(500, 1500) ms
      ```

## ✅ 检查点 <!-- #checkpoint -->
- 1\. 仍是两个 FP32 输入，换成 200 万个元素。按本页口径，分开与融合各请求多少 MB？
- 2\. 编译一次花 800 ms，即时版每步 9 ms，编译版每步 5 ms。多少步持平？只跑 150 步时哪个更快？
- 3\. 间隔复习：尾部块里有不存在的元素，为什么不能只保护写回？回看 [07 · Triton 片段](07-算子融合与编译.md#triton)。
- 4\. 用一两句话总结：融合、调度分别改了什么？为什么还不能据此断言编译版更快？
- ▸ 答案与解析
  - 1\. 一个向量 2,000,000 × 4 = 8,000,000 字节，即 8 MB；分开 5 × 8 = 40 MB，融合 3 × 8 = 24 MB。
  - 2\. 每步省 9 − 5 = 4 ms，800 ÷ 4 = 200 步持平，两边都是 1800 ms。150 步时，即时版 150 × 9 = 1350 ms，编译版 800 + 150 × 5 = 1550 ms，即时版更快。
  - 3\. 无效位置在写回之前就可能越界读取；读入和写回都应保护。
  - 4\. 必含：融合改变算子的执行边界，调度改变如何分配内核内的工作。实际提速要实测，累计节省还要盖过编译成本。

## 回顾与衔接 <!-- #summary -->
- 读一个编译报告时，先找高层图上哪些操作被放在一起，再看内核产物与计时证据。[08 · FlashAttention](08-FlashAttention.md#attention)接着问：遇到相互依赖的注意力计算，怎样分块才能少写中间结果而不改目标？
