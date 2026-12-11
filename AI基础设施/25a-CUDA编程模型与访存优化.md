---
title: "25a · CUDA 编程模型与访存优化（选修）"
url: "AI基础设施/25a-CUDA编程模型与访存优化.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 25a · CUDA 编程模型与访存优化（选修）

## 核心问题：写完一个 CUDA 内核，怎样分清索引、访存和驻留限制？

## 🖼 图：先看谁提交，再看地址与资源；箭头不是性能排序。依据：[CUDA 编程指南](<https://docs.nvidia.com/cuda/cuda-programming-guide/>)。 <!-- fig: 25a-CUDA编程模型与访存优化-overview -->

## 一句话：先验线程是否访问正确，再分别数全局内存扇区、共享内存 bank 和能驻留的 warp；三种账不能互换。

## 读完会做什么：能给一次内核启动排步骤、算一列访问落到几个 bank、找出限制驻留的资源。

## 先修：[02-3 · 块与尾组](02-3.md#s1)；[02-4 · 合并访存](02-4.md#s1)。这条路线是选修，不是主线先修。

## 1. CPU 怎样让 GPU 给数组加 1？ <!-- #host-device -->
- 主机（host）准备并提交，设备（device）执行内核（kernel）；启动返回不代表结果已就绪。
- 最容易卡在哪：数组已经分配在 GPU，就把主机数组的地址传给内核。本例给两端各分配一份，用拷贝连接。
- 教学输入有 5 个整数。每块 4 个线程，要 2 块。全局下标是块号 × 块大小 + 块内线程号；块 1 的线程号 0 对应下标 4，线程号 1 对应 5，必须跳过。
- 主机流程：`cudaMalloc` 分配 → `cudaMemcpy` 上传 → `<<<块数, 每块线程数>>>` 启动 → 检查启动错误并同步 → 下载 → `cudaFree` 释放。
- `cudaDeviceSynchronize` 等待设备上此前提交的工作，本例用它显式检查执行错误；并不是每次启动后都应全设备同步。`__syncthreads()` 只协同同一个线程块，不等于主机等待或跨块屏障。
- 依据：[CUDA 编程指南](<https://docs.nvidia.com/cuda/cuda-programming-guide/>)、[CUDA Runtime 同步接口](<https://docs.nvidia.com/cuda/cuda-runtime-api/group__CUDART__DEVICE.html>)。

## 2. 共享内存里，给一行多留一格为什么有用？ <!-- #banks -->
- 同一 warp 读不同的 32 位地址时，步长 32 的一列全落同一 bank；步长 33 的一列则分布在 32 个 bank。
- 最容易卡在哪：把 bank 冲突当作全局内存不合并。前者是块内共享内存（shared memory）的并行访问问题，后者数全局地址覆盖的扇区。
- 按 32-bank 模型，相邻 32 位字映射到相邻的 bank（可并行服务的存储分组）。设数组首字在 bank 0、列号为 0，第 `r` 行读的字序号为 `r × stride`。`r` 是 0 到 31 的行号，`stride` 是相邻两行相隔的字数；除以 32 的余数就是 bank 编号。
- 步长 32：字序号 0、32、64、…，余数都是 0，只有 1 个 bank 要处理 32 个不同地址，产生冲突。
- 步长 33：字序号 0、33、66、…，余数依次为 0、1、2、…、31，占 32 个 bank。填充的一格不存有效数据，但要占共享内存。
- 如果是 32 个线程读取同一 32 位字，则可广播（broadcast）：一个读值送给多个线程，不是上述 32 个不同地址的冲突。
- 依据：[NVIDIA 共享内存与 bank](<https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#shared-memory-and-memory-banks>)。

## 3. 为什么不是块越大，占用率越高？ <!-- #occupancy -->
- 理论占用率（occupancy）是驻留 warp 数占硬件上限的比例；本例寄存器最先用满，只能驻留 4 块，占用率 50%。
- 最容易卡在哪：把 50% 当成算力只用了 50%。驻留的 warp 中可能有的正等待，更多驻留未必提高速度。
- 演示用一个流式多处理器（SM）：最多 64 个 warp、2,048 个线程、65,536 个寄存器、164 KiB 共享内存。每块 256 个线程，每线程 64 个寄存器，每块 32 KiB 共享内存。KiB 是 1,024 字节。
- 先把资源按块换算，再分别用预算除以每块用量，只保留完整块：
- 📊 表：哪些资源能放下完整块 ｜ 除法 ｜ 最多块数
  - 线程 ｜ 2,048 ÷ 256 ｜ 8
  - 寄存器 ｜ 65,536 ÷ (256 × 64) ｜ 4
  - 共享内存 ｜ 164 ÷ 32，余 4 KiB ｜ 5
- 三个条件同时成立只能取最小值 4。每块有 256 ÷ 32 = 8 个 warp，可驻留 4 × 8 = 32 个 warp；32 ÷ 64 = 50%。
- 这是手算模型：假设有足够多的块，忽略寄存器与共享内存的分配粒度、每 SM 最大块数及其他限制。实际使用编译器报告与占用率工具，再核对耗时。依据：[NVIDIA 占用率说明](<https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#occupancy>)。

## 4. 怎样把程序正确和硬件实测分开？ <!-- #verify -->
- 先在 CUDA 设备上检查加 1 的输出，再用独立的 CPU 程序复算地址与资源账；CPU 不验证设备内核或速度。
- ▸ GPU 练习：编译与启动（本次未执行）
  - 本次环境没有 `nvcc`，未编译或运行下面的设备程序（`NOT_EXECUTED`）。
  - 把下面保存为 `add_one.cu`，在支持该 GPU 的 NVIDIA CUDA Toolkit 和 C++ 编译环境中运行 `nvcc add_one.cu -o add_one`，再运行生成的 `add_one`（Windows 为 `add_one.exe`）。输入 1 到 5，预期输出 2 到 6。
  - `guard` 不通过就报错退出。设备函数只写有效下标；主机同步并取回结果后才释放缓冲区。
  - 💻 代码（cpp，31 行）
    - ```cpp
      #include <cuda_runtime.h>
      #include <cstdio>
      #include <cstdlib>

      void guard(cudaError_t code) {
          if (code == cudaSuccess) return;
          std::fprintf(stderr, "%s\n", cudaGetErrorString(code));
          std::exit(EXIT_FAILURE);
      }

      __global__ void add_one(int* data, int n) {
          int i = blockIdx.x * blockDim.x + threadIdx.x;
          if (i < n) data[i] += 1;
      }

      int main() {
          constexpr int n = 5, threads = 4;
          int host[n] = {1, 2, 3, 4, 5};
          int* device = nullptr;
          guard(cudaMalloc(&device, sizeof(host)));
          guard(cudaMemcpy(device, host, sizeof(host), cudaMemcpyHostToDevice));
          add_one<<<(n + threads - 1) / threads, threads>>>(device, n);
          guard(cudaGetLastError());
          guard(cudaDeviceSynchronize());
          guard(cudaMemcpy(host, device, sizeof(host), cudaMemcpyDeviceToHost));
          guard(cudaFree(device));
          for (int i = 0; i < n; ++i) {
              if (host[i] != i + 2) return EXIT_FAILURE;
              std::printf("%d%c", host[i], i == n - 1 ? '\n' : ' ');
          }
      }
      ```
- CPU 小账本：集合只数不同 bank；整数除法取完整块；再把块数换成 warp 数。
- 💻 代码（python，8 行）
  - ```python
    banks = [len({row * stride % 32 for row in range(32)}) for stride in (32, 33)]
    limits = [2048 // 256, 65536 // (256 * 64), 164 // 32]
    blocks = min(limits)
    warps = blocks * (256 // 32)
    assert banks == [1, 32] and limits == [8, 4, 5]
    print('banks:', *banks)
    print('block limits:', *limits)
    print(f'{blocks} blocks, {warps} warps, occupancy {warps / 64:.0%}')
    ```
  - 运行结果（Python 实跑）
    - ```text
      banks: 1 32
      block limits: 8 4 5
      4 blocks, 32 warps, occupancy 50%
      ```

## ✅ 检查点 <!-- #checkpoint -->
- 1\. 若每行 34 个字，warp 仍从第 0 列读 32 个不同字，会占几个 bank？
- 2\. 只把每线程寄存器从 64 改成 32，按本页模型算理论占用率。哪个资源先卡住？
- 3\. 间隔复习：32 个线程从 32 字节对齐处连续各读 4 字节，覆盖几个扇区？回看 [02-4](02-4.md#s1)。
- 4\. 用一两句话总结：发现换布局后更快，为什么不能只用占用率解释？
- ▸ 答案与解析
  - 1\. `r × 34` 除以 32 的余数等于 `r × 2` 的余数。余数是 0、2、…、30，下一半重复，所以是 16 个 bank，各落 2 个不同地址。
  - 2\. 每块需 256 × 32 = 8,192 个寄存器，65,536 ÷ 8,192 = 8 块。线程上限仍是 8 块，共享内存仍是 5 块，故驻留 5 × 8 = 40 个 warp，占 40 ÷ 64 = 62.5%。
  - 3\. 每扇区可装 32 ÷ 4 = 8 个数，32 ÷ 8 = 4 个扇区。这不等于测出的 HBM 流量。
  - 4\. 必含：地址变化会改变全局扇区或共享内存冲突；占用率只数驻留 warp，需要结合实际时间和访存计数判断。

## 回顾与衔接 <!-- #summary -->
- 先查访问是否正确，再按内存层级与资源分开数。[选修 25b](25b-CUDA经典算子Reduce-GEMM-Softmax.md#reduce)用求和、矩阵乘和 Softmax 看线程怎样合作。
