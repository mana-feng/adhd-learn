---
title: "PyTorch 这个框架本身"
url: "PyTorch这个框架本身/index.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# PyTorch 这个框架本身

## 📄 目录页 <!-- markmap: fold -->
- 分篇目录 <!-- markmap: fold -->
  - 张量与求导 <!-- markmap: fold -->
    - 01-张量到底是什么｜张量和计算图｜怎样从一个输出追踪到参与求导的张量？
    - 03-三种就地操作报错｜就地操作与梯度边界｜怎样定位梯度在哪一步断开？
  - 模型与数据 <!-- markmap: fold -->
    - 05-nnModule内部｜模块状态与运行模式｜加载权重后还需要核对哪些运行状态？
    - 08-DataLoader与多进程｜数据、算子与交付｜导出前怎样核对输入和输出？
  - 训练执行 <!-- markmap: fold -->
    - 11-优化器与梯度工程｜参数更新与显存｜怎样定位一次更新中显存的峰值？
    - 14-Hooks与函数式变换｜观察与编译｜如何检查编译前后的结果是否一致？
- 首页卡片：🔥 ｜ 理解张量、autograd、nn.Module 与模型保存的工作方式。
- 栏目：PYTORCH / 从参数消失的症状选路
- 问题：参数有梯度，为什么优化器仍没更新它？
- 读完会做什么：先区分张量、计算图和 Module 注册，再回原章节核代码；原按问题入口与阶段卡都在下面。
- 简介：**不是「怎么用 PyTorch 训模型」，是「这个框架自己是怎么运转的」。**
- 简介：图是什么时候建的、又是什么时候没的；`detach` 和 `no_grad` 断的 **不是同一个东西**；普通属性为什么不进 `state_dict`； `num_workers` 一开就卡住是因为 worker 在**另一个进程**里。 **换个框架就不成立的知识，都在这里。**
- 按钮：[🧊 从「张量到底是什么」开始](01-张量到底是什么.md)
- 卡片 <!-- markmap: fold -->
  - 00-怎么用这份教程 ｜ 🧭 ｜ ⏱32 分钟
  - 01-张量到底是什么 ｜ 🧊 ｜ ⏱74 分钟
  - 02-autograd怎么建图 ｜ 🕸️ ｜ ⏱80 分钟
  - 03-三种就地操作报错 ｜ 💥 ｜ ⏱106 分钟
  - 04-detach与no_grad ｜ ✂️ ｜ ⏱94 分钟
  - 05-nnModule内部 ｜ 🧩 ｜ ⏱120 分钟
  - 06-state_dict与存取 ｜ 💾 ｜ ⏱68 分钟
  - 07-train和eval改了什么 ｜ 🔀 ｜ ⏱68 分钟
  - 08-DataLoader与多进程 ｜ 🚚 ｜ ⏱72 分钟
  - 09-自定义算子 ｜ 🛠️ ｜ ⏱114 分钟
  - 10-把模型交出去 ｜ 📤 ｜ ⏱132 分钟
  - 11-优化器与梯度工程 ｜ ⚙️
  - 12-CUDA异步与显存分配器 ｜ 🧮
  - 13-混合精度与GradScaler ｜ 📐
  - 14-Hooks与函数式变换 ｜ 🔍
  - 15-compile编译器栈与DDP机制 ｜ 🔗
  - 附录A-速查 ｜ 📖 ｜ ⏱62 分钟

## 阶段 0 · 准备 <!-- markmap: fold -->
- [00 · 怎么用这份教程](00-怎么用这份教程.md) <!-- embed --> <!-- markmap: fold -->

## 阶段 1 · 两块地基 <!-- markmap: fold -->
- [01 · 张量：一块内存 + 一份说明书](01-张量到底是什么.md) <!-- embed --> <!-- markmap: fold -->
- [02 · autograd：图是什么时候建的，又是什么时候没的](02-autograd怎么建图.md) <!-- embed --> <!-- markmap: fold -->

## 阶段 2 · 三种断法 <!-- markmap: fold -->
- [03 · 就地操作：三种报错，三个不同的原因](03-三种就地操作报错.md) <!-- embed --> <!-- markmap: fold -->
- [04 · detach / no_grad / requires_grad：三个都在断，断的不是一个东西](04-detach与no_grad.md) <!-- embed --> <!-- markmap: fold -->

## 阶段 3 · Module 这一层 <!-- markmap: fold -->
- [05 · nn.Module 内部：它是怎么找到你的参数的](05-nnModule内部.md) <!-- embed --> <!-- markmap: fold -->
- [06 · state_dict 到底装了什么，以及加载为什么老是报错](06-state_dict与存取.md) <!-- embed --> <!-- markmap: fold -->
- [07 · train() / eval() 到底改了什么](07-train和eval改了什么.md) <!-- embed --> <!-- markmap: fold -->

## 阶段 4 · 往外扩 <!-- markmap: fold -->
- [08 · DataLoader：worker 手里的不是你那个 Dataset](08-DataLoader与多进程.md) <!-- embed --> <!-- markmap: fold -->
- [09 · 自己写一个 autograd 算子](09-自定义算子.md) <!-- embed --> <!-- markmap: fold -->

## 阶段 5 · 交出去 <!-- markmap: fold -->
- [10 · 把模型交出去：保存、TorchScript、ONNX、torch.export、compile](10-把模型交出去.md) <!-- embed --> <!-- markmap: fold -->

## 阶段 6 · 追踪一次训练更新 <!-- markmap: fold -->
- [11 · 优化器与梯度工程](11-优化器与梯度工程.md) <!-- embed --> <!-- markmap: fold -->
- [12 · CUDA 异步与显存分配器](12-CUDA异步与显存分配器.md) <!-- embed --> <!-- markmap: fold -->
- [13 · 混合精度与 GradScaler](13-混合精度与GradScaler.md) <!-- embed --> <!-- markmap: fold -->
- [14 · Hooks 与函数式变换](14-Hooks与函数式变换.md) <!-- embed --> <!-- markmap: fold -->
- [15 · compile 编译器栈与 DDP 机制](15-compile编译器栈与DDP机制.md) <!-- embed --> <!-- markmap: fold -->

## 随时查 <!-- markmap: fold -->
- [附录A · 速查](附录A-速查.md) <!-- embed --> <!-- markmap: fold -->
