---
title: "13 · 混合精度与 GradScaler"
url: "PyTorch这个框架本身/13-混合精度与GradScaler.html"
---
# 13 · 混合精度与 GradScaler

## 让部分运算用低精度时，怎样避免很小的梯度丢失？

## 🖼 图：先看自动选精度，再看 FP16 靠近零的可表示值，最后跟踪梯度缩放的位置。依据：[PyTorch AMP](<https://docs.pytorch.org/docs/stable/amp.html>)。 <!-- fig: 13-混合精度与GradScaler-01 -->

## 一句话：`autocast` 按设备与算子选精度；遇到 FP16 小梯度，可先缩放损失，更新前再除回并检查。

## 读完会做什么：判断一个小量是否舍入到零，排对反缩放、裁剪和更新的顺序。

## 先修：知道 loss 的反向会产生梯度，[优化器用梯度更新参数](11-优化器与梯度工程.md#accumulate)。

## 1. FP16 在零附近能存下什么？ <!-- #precision -->
- 二进制 FP16 按最近值舍入时，`10⁻⁸` 小于最小正数的一半，会变成零。
- 最容易卡在哪：小于最小正规数，不一定立刻变成零。
- 自动混合精度（automatic mixed precision，AMP）让有些运算用低精度，有些保留较高精度。PyTorch 的 `autocast` 按设备、算子和输入应用规则：例如 CUDA 上符合条件的矩阵乘法可走 FP16，`softmax` 在被自动转换的算子中通常使用 FP32；并不是把整个模型调用 `.half()`。前向和损失可以包在 `autocast` 中，通常不在它里面跑反向。
- FP16 的 binary16 格式有 5 位指数、10 位小数，最小正规指数是 `−14`。正规数有隐含的前导 `1`，所以最小正规数是 `2⁻¹⁴ ≈ 6.10×10⁻⁵`。在指数更小的区域，次正规数把前导 `1` 改成 `0`，但仍按 `2⁻¹⁴` 缩放小数部分；最小正间距因此为 `2⁻¹⁴ × 2⁻¹⁰ = 2⁻²⁴ ≈ 5.96×10⁻⁸`。
- `10⁻⁸ < 2⁻²⁵ ≈ 2.98×10⁻⁸`，离零更近；`10⁻⁶` 则可舍入到约 `1.01328×10⁻⁶` 的次正规数，不是零。
- 这里讲的是存入 binary16 时的数学舍入模型，不承诺所有 GPU kernel 都保留次正规数。依据：[PyTorch AMP 算子规则](<https://docs.pytorch.org/docs/stable/amp.html#autocast-op-reference>)、[Python `struct` 的 binary16 格式](<https://docs.python.org/3/library/struct.html#format-characters>)。

## 2. 放大后为什么还能除回来？ <!-- #scaler -->
- 损失乘上常数，梯度也乘同一常数；要在梯度已经舍入成零之前放大，最后再把梯度除回。
- 最容易卡在哪：不能对已按低精度舍入成零的梯度补乘；也不能直接裁剪还放大着的梯度。
- 梯度缩放器（gradient scaler，`GradScaler`）令当前更新的损失 `L` 乘正倍数 `S`。对参数 `w` 求导时，`S` 不随 `w` 变，好比平方损失前的常数可以提到求导外；设原梯度为 `g`，在精确算术下：
- $$g_{\mathrm{scaled}}=\frac{\partial(SL)}{\partial w}=Sg,\qquad g=\frac{g_{\mathrm{scaled}}}{S}$$
- 演示：取 `S=65 536`、`g=10⁻⁸`。先乘得 `0.00065536`，假定中间存为 binary16，按最近值舍入到约 `0.0006551743`；再用较高精度除以 `65 536` 得约 `9.99717×10⁻⁹`。保住了非零信号，但不等于消掉所有舍入误差。
- 🖼 图：先沿正常路径找反缩放，再看出现非有限梯度时走哪条路径。依据：[PyTorch AMP 示例](<https://docs.pytorch.org/docs/stable/notes/amp_examples.html>)。 <!-- fig: 13-混合精度与GradScaler-02 -->
- 因放大过头也可能溢出，`scaler.step(optimizer)` 在发现无穷或 NaN 梯度时跳过本次参数更新。`scaler.update()` 随后调整倍数：例如退避乘数设为 `0.5`，`65 536 × 0.5 = 32 768`。
- 📊 表：情况 ｜ 顺序变化
  - 不裁剪 ｜ `scaler.step` 会在必要时先反缩放
  - 需要裁剪 ｜ `unscale_` → 裁剪 → `step` → `update`
  - 累积小批 ｜ 同一更新窗口保持 `S` 不变；累积完成才反缩放、更新

## 3. 只看一次更新的 AMP 边界 <!-- #code -->
- 示例里前向用 `autocast`，反向在它之外；手动反缩放后，`scaler.step` 不会再次除一次。
- 💻 代码（python，16 行）
  - ```python
    import torch

    if not torch.cuda.is_available():
        raise RuntimeError("This example requires CUDA")
    model = torch.nn.Linear(2, 1, bias=False, device="cuda")
    opt = torch.optim.SGD(model.parameters(), lr=0.1)
    scaler = torch.amp.GradScaler("cuda")
    x = torch.ones((1, 2), device="cuda")
    opt.zero_grad(set_to_none=True)
    with torch.autocast("cuda", dtype=torch.float16):
        loss = model(x).float().square().mean()
    scaler.scale(loss).backward()
    scaler.unscale_(opt)
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    scaler.step(opt)
    scaler.update()
    ```
- `Linear` 仅用于产生一份合成输入上的梯度；不是训练效果实验。依赖 CUDA 版 PyTorch 和可用 GPU，仅做语法核验，未实跑。

## ✅ 检查点 <!-- #check -->
- ❓ （计算）按最近值舍入，`4×10⁻⁸` 更接近零还是 binary16 的最小正数？
  - ▸ 答案与解析
    - 到零的距离为 `4×10⁻⁸`，到最小正数的距离约为 `(5.96−4)×10⁻⁸=1.96×10⁻⁸`，所以舍入到最小正数。
- ❓ （计算）用 `S=1024` 放大 `g=2⁻¹⁶`。若计算无舍入误差，放大后、除回后各是多少？`S` 溢出退避乘 `0.5` 又是多少？
  - ▸ 答案与解析
    - `1024=2¹⁰`，乘得 `2⁻⁶=1/64`，除回得到 `2⁻¹⁶=1/65 536`。退避后 `1024×0.5=512`。
- ❓ （复习）先裁剪两个小批梯度，再求和，是否总等于先求和再裁剪？
  - ▸ 答案与解析
    - 不总等价。阈值 2 时，标量梯度分别为 4 和 −2，先裁剪再加约为 0；先加得到 2，再裁剪仍约为 2。回看 [11 · 累积和裁剪](11-优化器与梯度工程.md#accumulate)。
- ❓ （总结）用一两句话区分 autocast 和 GradScaler 各管什么。
  - ▸ 答案与解析
    - 参考：autocast 根据设备与算子选择运算精度；GradScaler 在反向前放大损失，更新前恢复梯度大小并在非有限梯度时跳步。要点：算子精度和更新安全是两条不同的控制线。

## 本节回顾 <!-- #review -->
- 出现小量下溢时，先找量在哪一步存成了什么精度；缩放不能修复前向已丢失的信息。
- 下一章直接观察反向发生了什么、怎样从整体梯度拆回样本：[14 · Hooks 与函数式变换](14-Hooks与函数式变换.md)。
