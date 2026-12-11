---
title: "25c · Triton 算子实战与正确性验证（选修）"
url: "AI基础设施/25c-Triton算子实战与正确性验证.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 25c · Triton 算子实战与正确性验证（选修）

## 核心问题：手写的融合 Softmax 怎样验证尾部、结果和速度？

## 🖼 图：从尾部掩码走到数值对照，最后才计时。依据：[Triton 融合 Softmax](<https://triton-lang.org/main/getting-started/tutorials/02-fused-softmax.html>)。 <!-- fig: 25c-Triton算子实战与正确性验证-overview -->

## 一句话：整行能由一个程序实例处理时，可以融合 Softmax；尾部用读写掩码保护，先和 PyTorch 对照再同步计时。

## 读完会做什么：解释尾部为何填负无穷，并在支持的 GPU 上对照不整倍数形状和预热后的耗时。

## 先修：[07 · Triton 片段](07-算子融合与编译.md#triton)；[25b · 稳定 Softmax](25b-CUDA经典算子Reduce-GEMM-Softmax.md#softmax)。

## 1. 数组只有三列，第四个位置该怎么处理？ <!-- #mask -->
- 一个 Triton 程序实例处理一行；输入列数不是 2 的幂时，向上取整程序处理宽度，但不改真实输入和输出形状。
- 最容易卡在哪：尾部只屏蔽写入，或把尾部填 0。前者仍可能越界读；后者会污染分母。
- 演示：`[1, 2, 1]` 有 3 列。程序处理宽度取 4，`列号 < 3` 只对前三个位置为真。读入尾部时不读实际地址，用负无穷代替；写回时只写有效列。
- 全行最大值是 2，平移后为 `[-1, 0, -1, −∞]`。四项指数是 `exp(−1)`、1、`exp(−1)`、0，分母是 `1 + 2 × exp(−1)`。前三项各除以分母，得到约 `[0.211942, 0.576117, 0.211942]`。
- 如果尾部填 0，最大值虽然仍是 2，却多加了 `exp(−2)`。只屏蔽写回仍删不掉这项；遇到全负数的行，填 0 还会改变用于平移的最大值。
- 本例先减最大值再求和，不是 25b 的逐项在线更新。所有步骤在一个内核内完成，不把平移后的数组、指数数组和分母存成其他全局张量。空行、NaN、无穷输入、反向传播不在这个实现的范围内。
- 依据：[Triton 融合教程的行内归约与掩码](<https://triton-lang.org/main/getting-started/tutorials/02-fused-softmax.html>)。

## 2. 怎样知道融合版没有悄悄算错？ <!-- #validation -->
- 先对齐形状、数据类型和输入，再逐元素对照 `torch.softmax`；只查每行和是否为 1 不够。
- 用有限的 FP32 连续二维输入：手算例一组，再用固定随机种子生成 17 行、130 列的输入，使实例宽度从 130 取到 256。每一行各有一个程序实例，不是一个 CUDA 线程。
- `program_id` 选行，`arange` 生成列，`tl.max`、`tl.sum` 在该行归约。`tl.exp` 使用近似指数，浮点舍入也会不同。参考用同一 GPU 上的 PyTorch，容许差异；代码明确传绝对容差 `1e-6`、相对容差 `1e-5`，是本示例阈值，不是通用标准。
- 依据：[Triton 指数说明](<https://triton-lang.org/main/getting-started/tutorials/02-fused-softmax.html>)、[PyTorch 逐元素容差检查](<https://docs.pytorch.org/docs/stable/testing.html#torch.testing.assert_close>)。

## 3. 为什么不能只用计时器包住一次启动？ <!-- #timing -->
- GPU 是异步执行的，而且 Triton 首次运行可能编译；稳态对比必须先预热，再对已完成的一批调用计时。
- 两版都使用同一张量和同一 FP32 输出，每版先调用 10 次预热，再各量 5 批；每批 100 次，边界同步。批耗时除以调用数，报告中位数和最小、最大值。这是包含主机调用、输出分配和设备工作的批次平均耗时，不是纯内核耗时。
- 一行太宽时，单个实例可能不能高效容纳；不能用一个形状的结果断言总会提速。需要计设备内核时，可用同一流的 CUDA 事件并确保结束事件完成。依据：[PyTorch CUDA 异步执行](<https://docs.pytorch.org/docs/stable/notes/cuda.html#asynchronous-execution>)。

## 4. 本机能核对哪一部分？ <!-- #verify -->
- CPU 实算掩码语义；GPU 脚本才会验证实际读写、GPU 数值和稳定计时。本次没有执行 GPU 脚本（`NOT_EXECUTED`）。
- CPU 用标准库：先在补到 4 项的列表中算，再与只算 3 项的参考比较。将尾部换为 0，确认即使只留下前三项，和也不足 1。
- 💻 代码（python，13 行）
  - ```python
    from math import exp, isclose

    x = [1, 2, 1]
    padded = x + [float('-inf')]
    numer = [exp(v - max(padded)) for v in padded]
    out = [n / sum(numer) for n in numer[:len(x)]]
    ref = [exp(v) / sum(map(exp, x)) for v in x]
    bad_valid_sum = sum(numer) / (sum(numer) + exp(0 - max(x)))
    assert numer[-1] == 0 and all(isclose(a, b) for a, b in zip(out, ref))
    assert bad_valid_sum < 1
    print('mask:', [i < len(x) for i in range(len(padded))])
    print('output:', [round(v, 6) for v in out])
    print(f'zero pad, valid sum: {bad_valid_sum:.6f}')
    ```
  - 运行结果（Python 实跑）
    - ```text
      mask: [True, True, True, False]
      output: [0.211942, 0.576117, 0.211942]
      zero pad, valid sum: 0.927671
      ```
- ▸ GPU 练习：完整脚本（本次未执行）
  - 在 [Triton 支持的 Linux/NVIDIA 环境](<https://github.com/triton-lang/triton#compatibility>)安装相容的 CUDA 版 PyTorch 和 Triton，将代码存为 `row_softmax.py`，运行 `python row_softmax.py`。无支持的 GPU 或依赖时只运行上面的 CPU 小例。
  - `fused` 按行启动并分配同形状输出；`check` 验形状、精度和每个值；`timing` 先给两版预热，再按相同范围计时。脚本打印版本、设备和测量范围供复现，不提供未经测量的数字。仅做前向计算。
  - 💻 代码（python，63 行）
    - ```python
      from statistics import median
      from time import perf_counter

      import torch
      import triton
      import triton.language as tl

      @triton.jit
      def row_softmax(x, y, ncols: tl.constexpr, width: tl.constexpr):
          row = tl.program_id(0)
          col = tl.arange(0, width)
          valid = col < ncols
          start = row * ncols
          a = tl.load(x + start + col, mask=valid, other=-float('inf'))
          a = a.to(tl.float32)
          numer = tl.exp(a - tl.max(a, axis=0))
          out = numer / tl.sum(numer, axis=0)
          tl.store(y + start + col, out, mask=valid)

      def fused(x):
          rows, cols = x.shape
          y = torch.empty_like(x)
          row_softmax[(rows,)](x, y, cols, triton.next_power_of_2(cols))
          return y

      def reference(x):
          return torch.softmax(x, dim=-1)

      def check(x):
          y, ref = fused(x), reference(x)
          assert y.shape == x.shape and y.dtype == torch.float32
          torch.testing.assert_close(y, ref, rtol=1e-5, atol=1e-6)
          print('checked:', tuple(x.shape), 'max error:', (y-ref).abs().max().item())

      def timing(x):
          cases = [('Triton', fused), ('PyTorch', reference)]
          for _, fn in cases:
              for _ in range(10):
                  fn(x)
          batches = {name: [] for name, _ in cases}
          for trial in range(5):
              order = cases if trial % 2 == 0 else reversed(cases)
              for name, fn in order:
                  torch.cuda.synchronize(x.device)
                  start = perf_counter()
                  for _ in range(100):
                      fn(x)
                  torch.cuda.synchronize(x.device)
                  batches[name].append((perf_counter() - start) * 1000 / 100)
          for name, times in batches.items():
              print(f'{name}: {median(times):.4f} ms/call '
                    f'[{min(times):.4f}, {max(times):.4f}]')

      if __name__ == '__main__':
          if not torch.cuda.is_available():
              raise SystemExit('A supported CUDA device is required.')
          print(torch.__version__, triton.__version__, torch.cuda.get_device_name())
          torch.manual_seed(0)
          small = torch.tensor([[1, 2, 1], [-2, -1, -2]], device='cuda', dtype=torch.float32)
          data = torch.randn(17, 130, device='cuda', dtype=torch.float32)
          check(small)
          check(data)
          timing(data)
      ```

## ✅ 检查点 <!-- #checkpoint -->
- 1\. 输入改成 `[-2, -1, -2]`。补到几项？用正确填充值算最大值、分母和三个输出。
- 2\. 间隔复习：捕获并重放两个内核，就会省掉中间张量的读写吗？回看 [07](07-算子融合与编译.md#cuda-graph)。
- 3\. 用一两句话总结：为什么先逐元素比较，再预热和同步计时？
- ▸ 答案与解析
  - 1\. 补到 4 项，末项是负无穷，最大值 −1；平移后前三项为 −1、0、−1。分母 `1 + 2 × exp(−1)`，前三个权重约 0.211942、0.576117、0.211942。
  - 2\. 不会。图回放减少重复提交；是否省中间读写取决于录下的实现是否已融合。
  - 3\. 必含：逐元素对照拦截尾部或数值错误；预热避免把首次编译算进稳态，同步避免把入队错当执行完成。

## 回顾与衔接 <!-- #summary -->
- 手写算子先定合同，再查结果，最后测提速来自哪里。回到 [07 · 算子融合](07-算子融合与编译.md#triton)继续主线，或在 [23 · 性能分析](23-可观测性与成本.md#profiling)观察真实热点。
