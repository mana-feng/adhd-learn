---
title: "02 · GPU 到底是什么"
url: "AI基础设施/02-GPU到底是什么.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 02 · GPU 到底是什么

## 核心问题：做推理、训练、排障或选卡时，GPU 知识到底用在哪？

## 一句话：不用写 CUDA，也能用 GPU 的分工和读写方式，判断该调批量、试精度，还是查慢算子和硬件。

## 先看生产用途 → 再用加法拆解 GPU 分工

## 读完会做什么：把手头的问题对应到四个子节，选出第一项该核对的证据。

## 先修：[01 · AI Infra 在解决什么问题](01-AI-Infra在解决什么问题.md)。

## 最容易卡在哪：规格表写得快、监控显示忙，都不代表你的任务一定跑得快。

## 1. 生产里，接下来四节都在哪用？ <!-- markmap: fold --> <!-- #s1 -->
- 结论：部署服务用它调请求批量，训练用它选计算精度，排障和选卡用它判断下一步该看什么。
- 📊 表：从手头的任务找对应小节
  - 列：去哪看 ｜ 在哪用 ｜ 怎么用 ｜ 常见角色
  - [02-1 延迟与吞吐](02-1.md) ｜ 在线推理、离线批处理 ｜ 调每批数量和凑批等待；量响应与吞吐 ｜ 部署 / 后端
  - [02-2 存储层次与 Tensor Core](02-2.md) ｜ 训练与推理选精度 ｜ 检查设备和算子支持，再测速度与输出质量 ｜ 训练 / 推理
  - [02-3 线程块、warp 与同步](02-3.md) ｜ 查慢算子、改 GPU 内核 ｜ 查尾组有无输入、同组是否分路、要等哪个值 ｜ 性能排查 / 算子开发
  - [02-4 访存、规格与监控](02-4.md) ｜ 选卡、读监控、改张量布局 ｜ 查显存容量、带宽和实际读写 ｜ 基础设施 / 性能排查
- ① 选卡 → 用 02-4 初筛：先估模型和目标负载要多少显存，再比较带宽；用多卡时也看互联。最后用目标负载实测。
- ② 调服务与训练配置 → 用 02-1 调动态凑批：把到达时间接近的请求合在一起，但要限制为凑批额外等多久。用 02-2 试 BF16 等精度：先确认算子支持，再比较用时和质量。
- ③ 查为什么慢 → 用 02-3、02-4 读 GPU 时间线。若监控显示有内核在跑，吞吐却低，先找最耗时的算子，再查形状、分支或数据读写；不要只盯着 `GPU-Util`。
- ④ 决定要不要改内核 → 先比较现成的框架或库实现。只有实测瓶颈值得深入时，才考虑用 CUDA 等工具改线程分工、同步或访存。
- 💡 要点：第一遍不用学写内核。先能分清「是请求在等、算子在慢，还是硬件资源不够」，再决定读哪一节。
- 依据：[NVIDIA Triton · 动态凑批](<https://docs.nvidia.com/deeplearning/triton-inference-server/user-guide/docs/user_guide/batcher.html>)、[PyTorch · 自动混合精度](<https://docs.pytorch.org/docs/stable/amp.html>)、[PyTorch · 性能分析](<https://docs.pytorch.org/docs/stable/profiler.html>)、[NVIDIA · GPU 利用率口径](<https://docs.nvidia.com/deploy/nvidia-smi/index.html#utilization>)。

## 2. 为什么接下来先看 100 个数加 1？ <!-- markmap: fold --> <!-- #s2 -->
- 结论：这 100 次加法互不依赖。用它把「怎么提交、怎么分工、谁在执行、去哪里读」拆开，不必一开始就追完整模型。
- 真实模型并不是逐项加 1。例如用默认的 ResNet-50 给 32 张图分类：一张图输出 1,000 个类别分数，所以最终是 32 行、每行 1,000 个分数。批量 32 是演示设定。最后的线性层做矩阵乘加，怎么切块、是否使用 Tensor Core，取决于精度和实现。依据：[ResNet-50 源码](<https://github.com/pytorch/vision/blob/v0.24.1/torchvision/models/resnet.py>)、[PyTorch Linear](<https://pytorch.org/docs/stable/generated/torch.nn.Linear.html>)、[NVIDIA 矩阵乘法指南](<https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html>)。
- 🖼 图：从整批缩到一个线程组。箭头是阅读顺序，不是读写的发生顺序。依据：[CUDA 编程模型](<https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html>)、[全局内存访问](<https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#coalesced-access-to-global-memory>)。 <!-- fig: 02-case-route --> <!-- markmap: fold -->

## [02-1 · CPU 和 GPU 各侧重什么？延迟与吞吐](02-1.md) <!-- embed --> <!-- markmap: fold -->

## [02-2 · GPU 的层次结构：谁在算、数据放哪；Tensor Core](02-2.md) <!-- embed --> <!-- markmap: fold -->

## [02-3 · 执行模型：线程块、warp 与分支发散](02-3.md) <!-- embed --> <!-- markmap: fold -->

## [02-4 · 非合并访存、主流卡的关键数字与软件抽象层](02-4.md) <!-- embed --> <!-- markmap: fold -->
