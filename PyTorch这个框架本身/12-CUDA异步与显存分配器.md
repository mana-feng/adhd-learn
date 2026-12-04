---
title: "12 · CUDA 异步与显存分配器"
url: "PyTorch这个框架本身/12-CUDA异步与显存分配器.html"
---
# 12 · CUDA 异步与显存分配器

## 为什么 Python 已经拿到结果张量，GPU 还在算，显存也没还给系统？

## 🖼 图：在两条时间线上区分主机入队和 GPU 执行，再去显存账上区分活跃张量与分配器保留量。依据：[PyTorch CUDA 语义](<https://docs.pytorch.org/docs/stable/notes/cuda.html>)。 <!-- fig: 12-CUDA异步与显存分配器-01 -->

## 一句话：CUDA 流决定何时可以执行，分配器决定何时可以重用显存，这两个时刻不能混为一谈。

## 读完会做什么：安排跨流依赖与张量寿命，解释两个显存计数为何不同。

## 先修：知道[张量有底层存储](01-张量到底是什么.md)，CPU 与 GPU 可以是不同设备。

## 1. 为什么计时必须等 GPU？ <!-- #streams -->
- CUDA 运算通常异步入队；测指定流上一段运算，要让设备事件记录两端，读数前等待结束事件完成。
- 最容易卡在哪：Python 返回表示任务已提交，不表示设备执行完毕。
- CUDA 流（stream）是设备上的有序任务序列。同一流按入队先后执行；不同流可能并发，不能假定有先后。主机是发起调用的 CPU，kernel 是排到设备上执行的计算。
- 演示时间线：从主机时钟 `0 ms` 开始，提交在 `1 ms` 返回；假设设备计算恰在 `1 ms` 开始、`7 ms` 结束。主机调用耗时 `1−0=1 ms`，这段设备计算耗时 `7−1=6 ms`。实际设备可能还有排队，这不是实测。
- CUDA 事件（event）是插入流的标记。把计时事件放在待测运算前后；结束事件完成后，才能用 `start.elapsed_time(end)` 读毫秒。事件测的是两个设备标记之间的间隔，不保证只含某个 kernel 的计算时间。
- 跨流还有两个独立问题。假设流 A 生产张量，流 B 读取它：
- 📊 表：担心什么 ｜ 用什么 ｜ 保证什么
  - B 过早读 ｜ B 调用 `wait_stream(A)` ｜ B 此后排的工作等待 A 当时已提交的工作
  - B 读取时显存被复用 ｜ `tensor.record_stream(B)` ｜ 分配器在释放这块张量存储后，推迟过早复用
- 只登记寿命不会让 B 等 A；只让 B 等 A，也不表示 B 用完之前这块内存不会被交回分配器。也可以自行安排同步并保证寿命，但要负责每条用过这块存储的流。依据：[CUDA semantics: CUDA streams](<https://docs.pytorch.org/docs/stable/notes/cuda.html#cuda-streams>)、[`Tensor.record_stream`](<https://docs.pytorch.org/docs/stable/generated/torch.Tensor.record_stream.html>)。

## 2. 为什么释放张量后保留量不降？ <!-- #memory -->
- `memory_allocated()` 数活跃张量占用；`memory_reserved()` 数缓存分配器管理的总量，不等于全设备总用量。
- 最容易卡在哪：保留量减去分配量，并不等于现在可以全部还给系统的显存。
- 缓存分配器（caching allocator）留住部分已取得的显存，以便下次请求复用，而不必次次向 CUDA 重新申请。`empty_cache()` 可释放缓存中未占用且可释放的块，不会释放仍被张量占用的显存。
- 演示账：保留 `48 MiB`，活跃 `16 MiB`，差额是 `48−16=32 MiB`。例如在原生分配器中，若一个大内存段被切块而仍有活跃块，同段的空闲块未必能单独释放出去。
- 🖼 图：看差额应填在哪一栏，别把差额当作可立即释放量。依据：[PyTorch CUDA 内存管理](<https://docs.pytorch.org/docs/stable/notes/cuda.html#memory-management>)。 <!-- fig: 12-CUDA异步与显存分配器-02 -->
- `nvidia-smi` 从驱动看，还可能计入 CUDA 上下文或库的显存，不能用它替代这两个 PyTorch 计数。遇到内存不足（OOM），先检查是否还持有旧张量，再看分配器的统计；缓存不是唯一解释。

## 3. 把计时边界写进代码 <!-- #code -->
- 完成标记要放在同一流，先同步结束标记再取设备时间；这个小例不用于比较性能。
- 💻 代码（python，13 行）
  - ```python
    import torch

    if not torch.cuda.is_available():
        raise RuntimeError("This example requires CUDA")

    x = torch.ones((256, 256), device="cuda")
    start = torch.cuda.Event(enable_timing=True)
    end = torch.cuda.Event(enable_timing=True)
    start.record()
    y = x @ x
    end.record()
    end.synchronize()
    print(start.elapsed_time(end), torch.cuda.memory_allocated(), torch.cuda.memory_reserved())
    ```
- 输出字段依次是毫秒、已分配字节、已保留字节；`y` 保持活跃。依赖 CUDA 版 PyTorch 和可用 GPU，仅做语法核验，未实跑，不给参考耗时。

## ✅ 检查点 <!-- #check -->
- ❓ （计算）主机从 `0 ms` 发起调用，`2 ms` 返回；设备在 `5 ms` 开始、`9 ms` 结束。主机调用和设备计算各用了多久？
  - ▸ 答案与解析
    - `2−0=2 ms` 与 `9−5=4 ms`。主机返回到设备开工之间还有等待，不能把 `2 ms` 当作 GPU 计算时间。
- ❓ （计算）保留 `80 MiB`、分配 `24 MiB`，差额多少？可以断定清缓存能立刻还多少吗？
  - ▸ 答案与解析
    - `80−24=56 MiB`。不知道可释放内存段有多少，不能直接作此断定；仍活跃的 `24 MiB` 不由清缓存释放。
- ❓ （复习）保存一条计算的 loss 张量，而不是把它变成普通标量，为什么可能延长某些张量的寿命？
  - ▸ 答案与解析
    - 在梯度记录开启时，loss 张量可能连接着计算图；持有它可能保留这条引用链，特别是还未做反向时。回看 [02 · 图的内存](02-autograd怎么建图.md#_6)。
- ❓ （总结）一两句话区分等待生产流和登记张量被另一个流使用。
  - ▸ 答案与解析
    - 参考：`wait_stream` 解决跨流先后，`record_stream` 解决分配器何时可以重用张量内存。要点：执行顺序不是存储寿命。

## 本节回顾 <!-- #review -->
- 遇到一个异常读数，先问它是主机时间、设备时间，还是分配器计数，再选诊断工具。
- 下一章追踪运算精度与更新安全性：[13 · 混合精度与 GradScaler](13-混合精度与GradScaler.md)。
