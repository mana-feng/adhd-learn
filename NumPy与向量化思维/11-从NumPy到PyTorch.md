---
title: "11 · 从 NumPy 到 PyTorch：四个语义陷阱"
url: "NumPy与向量化思维/11-从NumPy到PyTorch.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 11 · 从 NumPy 到 PyTorch：四个语义陷阱

## NUMPY / 11 · 11 · 从 NumPy 到 PyTorch：四个语义陷阱

## 同名函数，真的做了同一件事？

## 名字和外形相近，不代表返回值、原地修改与共享存储也一样。跨库时先核对语义合同。

## 你能在搬代码前检查归约返回值、dtype、共享缓冲区与两套随机状态。

## 🖼 图：按轴归约的例子：np.max(a,axis=1) 给最大值；torch.max(t,dim=1) 给 values 与 indices。此图是文档语义对照，不是本轮 torch 实测。 <!-- fig: 11-从NumPy到PyTorch-01 -->

## 同名函数，真的做了同一件事？ <!-- markmap: fold -->
- 阅读范围、用时与原有实验记录 <!-- markmap: fold -->
  - np.split(a, 3) 切成三份、torch.split(t, 3) 切成每份三个 —— 两边都不报错
- 先逐一核对同名函数。 <!-- markmap: fold -->
  - 一句话 <!-- markmap: fold --> <!-- #_1 -->
    - 从 NumPy 转 PyTorch，真正会咬你的不是那些改了名字的函数 —— 那些写错了会报错。会咬你的是名字一模一样、行为却不一样的那几个：repeat、split、transpose、size。它们照常运行，只是算的不是你想算的东西。
  - 一、先划清这一章的边界 <!-- markmap: fold --> <!-- #_2 -->
    - 这一章不教 PyTorch。它只回答一个很窄的问题：你带着 NumPy 的肌肉记忆去写 torch，会写出什么东西来。
    - 📊 表：想知道 ｜ 去哪 <!-- markmap: fold -->
      - 张量自己是什么（storage + shape/stride/offset 那份说明书）｜去哪：PyTorch 这个框架本身 · 01 · 张量到底是什么
      - 就地操作为什么会和 autograd 打架、RuntimeError: a leaf Variable that requires grad...｜去哪：PyTorch · 03 · 三种就地操作报错
      - detach / no_grad / requires_grad 三个断的不是一个东西｜去哪：PyTorch · 04
      - stride 到底怎么算出来的、C 序 F 序｜去哪：本板块 05 · 内存布局与 stride —— 本章一句都不重讲
      - 「视图还是拷贝」的完整判据表｜去哪：本板块 04 · 视图还是拷贝，torch 的规则和那边一致
      - numpy ↔ torch 的完整术语对照｜去哪：本章第七节。站内只有这一份，PyTorch 板块的张量章是链过来的
    - 本章的判据：只收「你会照 NumPy 的样子写出来，而且它不报错」的东西。写错就报错的（torch.dot 只吃一维、view 撞 stride）不进这一章 —— 报错本身会告诉你。
    - 注意：下面所有输出都是在 PyTorch 2.13.0+cpu / NumPy 2.4 / Python 3.13 / Windows 上实跑的。
  - 二、陷阱一：四个同名不同物 <!-- markmap: fold --> <!-- #_3 -->
    - 这一节是本章唯一必读的。四个函数在两边都存在、都能跑、都不报错，语义却是错开的。
    - 💻 代码（python，23 行） <!-- markmap: fold -->
      - ```python
        import numpy as np
        import torch

        a = np.array([1, 2, 3]);  t = torch.tensor([1, 2, 3])
        print("np.repeat(a, 3)        ->", np.repeat(a, 3))
        print("t.repeat(3)            ->", t.repeat(3).tolist())
        print("t.repeat_interleave(3) ->", t.repeat_interleave(3).tolist())
        print("np.tile(a, 3)          ->", np.tile(a, 3))

        b = np.arange(6);  s = torch.arange(6)
        print("np.split(b, 3)         ->", [x.tolist() for x in np.split(b, 3)])
        print("torch.split(s, 3)      ->", [x.tolist() for x in torch.split(s, 3)])
        print("torch.chunk(s, 3)      ->", [x.tolist() for x in torch.chunk(s, 3)])

        m = np.arange(24).reshape(2, 3, 4);  u = torch.arange(24).reshape(2, 3, 4)
        print("np.transpose(m,(2,0,1))->", np.transpose(m, (2, 0, 1)).shape)
        print("torch.transpose(u,0,1) ->", tuple(torch.transpose(u, 0, 1).shape))
        print("u.permute(2,0,1)       ->", tuple(u.permute(2, 0, 1).shape))

        print("np    np.zeros((2,3)).size   ->", np.zeros((2, 3)).size)
        print("torch torch.zeros(2,3).size()->", tuple(torch.zeros(2, 3).size()))
        print("torch torch.zeros(2,3).numel()->", torch.zeros(2, 3).numel())
        print("torch .size 忘了加括号       ->", f"{torch.zeros(2, 3).size}"[:44])
        ```
    - 关键信息
    - np.repeat(a, 3) -\> \[1 1 1 2 2 2 3 3 3\]
    - t.repeat(3) -\> \[1, 2, 3, 1, 2, 3, 1, 2, 3\]
    - t.repeat_interleave(3) -\> \[1, 1, 1, 2, 2, 2, 3, 3, 3\]
    - np.tile(a, 3) -\> \[1 2 3 1 2 3 1 2 3\]
    - np.split(b, 3) -\> \[\[0, 1\], \[2, 3\], \[4, 5\]\]
    - torch.split(s, 3) -\> \[\[0, 1, 2\], \[3, 4, 5\]\]
    - torch.chunk(s, 3) -\> \[\[0, 1\], \[2, 3\], \[4, 5\]\]
    - np.transpose(m,(2,0,1))-\> (4, 2, 3)
    - torch.transpose(u,0,1) -\> (3, 2, 4)
    - u.permute(2,0,1) -\> (4, 2, 3)
    - np np.zeros((2,3)).size -\> 6
    - torch torch.zeros(2,3).size()-\> (2, 3)
    - torch torch.zeros(2,3).numel()-\> 6
    - torch .size 忘了加括号 -\> \<built-in method size of Tensor object at 0x
    - 注意：最后那行的地址每次跑都不一样，看的是它根本没报错这件事。
    - 📊 表：写法 ｜ NumPy 的意思 ｜ torch 的意思 ｜ 对应关系 <!-- markmap: fold -->
      - repeat｜NumPy 的意思：逐元素重复：\[1 1 1 2 2 2 3 3 3\]；torch 的意思：整体平铺：\[1 2 3 1 2 3 1 2 3\]；对应关系：正好错开：np.repeat ↔ t.repeat_interleave，np.tile ↔ t.repeat
      - split(x, 3)｜NumPy 的意思：切成 3 份（每份 2 个）；torch 的意思：每份 3 个（切出 2 份）；对应关系：「切成 n 份」在 torch 是 chunk
      - transpose｜NumPy 的意思：收一个完整排列：(2,0,1) → (4,2,3)；torch 的意思：只交换两根轴：(0,1) → (3,2,4)；对应关系：「完整排列」在 torch 是 permute
      - size｜NumPy 的意思：属性，元素总个数 = 6；torch 的意思：方法，返回形状 (2, 3)；对应关系：「元素总个数」在 torch 是 numel()
    - repeat 那一条最贵：把 \[1,2,3\] 复制 3 遍这件事，两边都做了，只是一个交错、一个连排。你拿它去构造「每个样本重复 K 次」的批次，batch 的形状完全正确、总数完全正确、内容全是错的。下游算 loss 照样收敛，只是收敛到别的东西上。
    - size 那一条以最蠢的方式咬人：print(f"batch 大小 {t.size}") 不报错，只是日志里出现一串 \<built-in method size of Tensor object at 0x...\>。更糟的是 if t.size \> 100: —— 方法对象和整数比较才会报错，但如果你写的是 if t.size:，它永远为真。
    - 记法：repeat / split / transpose / size 这四个词，在 torch 里一律先停一秒。其余绝大多数同名函数（sum、mean、where、stack、argsort、einsum、maximum）语义是一致的。
    - 02 / 完整解释
- 共享缓冲区，也共享修改风险。 <!-- markmap: fold -->
  - 三、陷阱二：下划线才是原地，不加下划线等于没写 <!-- markmap: fold --> <!-- #_4 -->
    - NumPy 可用 += 或函数的 out= 表达原地写入。PyTorch 常用方法名末尾的下划线标记原地方法，例如 t.add\_(1)；它也支持 t += 1，部分函数如 torch.add 支持 out=。这些语法是否可用于某个张量，还要单独看 autograd 对叶张量、视图及反向所需数据的限制，不能把“有原地写法”当成“求梯度时总能原地改”。
    - 💻 代码（python，21 行） <!-- markmap: fold -->
      - ```python
        import numpy as np
        import torch

        a = np.array([1., 2., 3.])
        a.clip(0, 2)                       # 返回新的，结果被丢掉，a 不变
        print("numpy  a.clip(0, 2) 之后 a ->", a)
        np.clip(a, 0, 2, out=a)            # numpy 的原地写法：out=
        print("numpy  np.clip(out=a) 之后 ->", a)
        b = np.array([1., 2., 3.])
        b += 1                             # numpy 的另一种原地：+=
        print("numpy  b += 1        ->", b)

        t = torch.tensor([1., 2., 3.])
        t.clamp(0, 2)                      # 结果被丢掉了，t 一点没变
        print("torch  t.clamp(0, 2) ->", t.tolist())
        t.clamp_(0, 2)                     # 下划线才是原地
        print("torch  t.clamp_(0,2) ->", t.tolist())

        x = torch.tensor([1., 2., 3.])
        print("x.add(1)  是同一块内存吗:", x.add(1).data_ptr() == x.data_ptr())
        print("x.add_(1) 是同一块内存吗:", x.add_(1).data_ptr() == x.data_ptr(), "| x =", x.tolist())
        ```
    - 关键信息
    - numpy a.clip(0, 2) 之后 a -\> \[1. 2. 3.\]
    - numpy np.clip(out=a) 之后 -\> \[1. 2. 2.\]
    - numpy b += 1 -\> \[2. 3. 4.\]
    - torch t.clamp(0, 2) -\> \[1.0, 2.0, 3.0\]
    - torch t.clamp\_(0,2) -\> \[1.0, 2.0, 2.0\]
    - x.add(1) 是同一块内存吗: False
    - x.add\_(1) 是同一块内存吗: True \| x = \[2.0, 3.0, 4.0\]
    - data_ptr() 就是判据：x.add(1) 给了一块新内存（False），x.add\_(1) 还在原来那块（True）。
    - 注意：这个坑在两边是对称的，NumPy 用户经常忘的是自己那一半：a.clip(0, 2) 同样返回新数组、同样把结果丢掉，a 还是 \[1. 2. 3.\]。两边的规矩其实是同一条：不接返回值 = 白写。区别只在「怎么表达原地」：
    - 📊 表：要原地 ｜ NumPy ｜ torch <!-- markmap: fold -->
      - 加法｜NumPy：a += 1；torch：t.add\_(1)（t += 1 也可以）
      - 裁剪｜NumPy：np.clip(a, 0, 2, out=a)；torch：t.clamp\_(0, 2)
      - 一般函数｜NumPy：np.f(a, out=a)，只有部分函数支持 out=；torch：规律得多：几乎每个都有下划线版
      - 填值｜NumPy：a\[:\] = 0；torch：t.zero\_() 或 t.fill\_(0)
    - 注意：别把「torch 的下划线更好用」理解成「多用下划线」。在 torch 里原地操作会和自动求导打架：RuntimeError: one of the variables needed for gradient computation has been modified by an inplace operation。那是 PyTorch · 03 · 三种就地操作报错 的正题，那一章还讲了最贵的那种根本不报错。本章只负责告诉你「下划线是什么意思」。
  - 四、陷阱三：from_numpy 借的是同一块内存 <!-- markmap: fold --> <!-- #from_numpy -->
    - 💻 代码（python，32 行） <!-- markmap: fold -->
      - ```python
        import numpy as np
        import torch

        arr = np.array([1, 2, 3])
        t = torch.from_numpy(arr)
        t[0] = 99
        print("from_numpy 之后改 tensor，arr    ->", arr)

        arr2 = np.array([1, 2, 3])
        t2 = torch.tensor(arr2)
        t2[0] = 99
        print("torch.tensor 之后改 tensor，arr2 ->", arr2)

        t3 = torch.tensor([1., 1., 1.])
        d = t3.numpy()
        t3[0] = 42
        print("改完 tensor，之前 .numpy() 拿到的 ->", d)

        arr3 = np.array([1., 2., 3.])
        t4 = torch.from_numpy(arr3)
        arr3 *= 10                          # 原地，tensor 跟着变
        print("arr3 *= 10     之后 tensor ->", t4.tolist())
        arr4 = np.array([1., 2., 3.])
        t5 = torch.from_numpy(arr4)
        arr4 = arr4 * 10                    # 重新绑定，不是原地
        print("arr4 = arr4*10 之后 tensor ->", t5.tolist())

        g = torch.tensor([1., 2.], requires_grad=True)
        try:
            g.numpy()
        except RuntimeError as e:
            print("requires_grad 的 .numpy() ->", e)
        ```
    - 关键信息
    - from_numpy 之后改 tensor，arr -\> \[99 2 3\]
    - torch.tensor 之后改 tensor，arr2 -\> \[1 2 3\]
    - 改完 tensor，之前 .numpy() 拿到的 -\> \[42. 1. 1.\]
    - arr3 \*= 10 之后 tensor -\> \[10.0, 20.0, 30.0\]
    - arr4 = arr4\*10 之后 tensor -\> \[1.0, 2.0, 3.0\]
    - requires_grad 的 .numpy() -\> Can't call numpy() on Tensor that requires grad. Use tensor.detach().numpy() instead.
    - 📊 表：写法 ｜ 内存 ｜ 什么时候用 <!-- markmap: fold -->
      - torch.from_numpy(arr)｜内存：⭐ 共享；什么时候用：数组很大、不想多占一份
      - torch.tensor(arr)｜内存：拷贝；什么时候用：⭐ 默认就用这个，除非你确实想省那份内存
      - t.numpy()｜内存：共享；什么时候用：拿去画图 / 算指标；别在这个数组上就地改
    - 两边都可写且访问同一字节时，修改会互相看到；重新绑定变量名不是修改字节。
    - `arr3 *= 10` 写旧缓冲区；`arr4 = arr4 * 10` 给名字换了一个数组，张量仍读旧缓冲区。
    - 🖼 图：先查能否共享原缓冲区，再选复制或跨库协议；能共享不等于允许写。依据：[PyTorch `from_numpy`](<https://docs.pytorch.org/docs/stable/generated/torch.from_numpy.html>)。 <!-- fig: 11-从NumPy到PyTorch-02 -->
    - 对 `x = np.array([1,2,3], dtype=np.int64)`，`x[::-1]` 是读到 `3、2、1` 的视图，字节步长 `−8`。PyTorch 的 `torch.from_numpy` 不接受负步长；`torch.from_numpy(x[::-1].copy())` 可接收常规连续副本，但共享的是新缓冲区。不要用张量写入 NumPy 的只读缓冲区。依据：[PyTorch 维护者论坛的负步长示例](<https://discuss.pytorch.org/t/negative-strides-in-tensor-error/134287>)。
    - DLPack 是数组存储交换协议。`torch.from_dlpack(x)` 或 `np.from_dlpack(t)` 能否共享，需核对导出支持、dtype、布局和设备；请求不同设备可能需要复制，不支持则失败。NumPy 收到的是通常只读的视图，需独立可写可显式 `.copy()`；不要把共享理解成两端都可写。依据：[NumPy `from_dlpack`](<https://numpy.org/doc/stable/reference/generated/numpy.from_dlpack.html>)、[PyTorch `from_dlpack`](<https://docs.pytorch.org/docs/stable/generated/torch.from_dlpack.html>)。此处是文档合同，本轮未执行跨库样例。
    - 普通 `t.numpy()` 还要求 CPU 上兼容的 dtype、布局、无待解析共轭位，并且张量不跟踪梯度。用 `t.detach()` 解除梯度跟踪；对 GPU 张量用 `t.detach().cpu().numpy()`，`.cpu()` 需要跨设备复制。依据：[PyTorch `Tensor.numpy`](<https://docs.pytorch.org/docs/stable/generated/torch.Tensor.numpy.html>)；此处 GPU 路径未实跑。
  - 五、陷阱四：dtype 默认值，两边不一样 <!-- markmap: fold --> <!-- #dtype -->
    - 💻 代码（python，21 行） <!-- markmap: fold -->
      - ```python
        import numpy as np
        import torch

        print("np.array([1.0, 2.0])        ", np.array([1.0, 2.0]).dtype)
        print("torch.tensor([1.0, 2.0])    ", torch.tensor([1.0, 2.0]).dtype)
        print("torch.from_numpy(np 的 f64) ", torch.from_numpy(np.array([1.0, 2.0])).dtype)
        print("torch.tensor(np 的 f64)     ", torch.tensor(np.array([1.0, 2.0])).dtype)
        print("np.zeros(3)    占字节       ", np.zeros(3).nbytes)
        print("torch.zeros(3) 占字节       ", torch.zeros(3).element_size() * torch.zeros(3).numel())

        x = np.random.default_rng(0).random(10 ** 7)
        print("float64 求和 %.6f" % float(torch.from_numpy(x).sum()))
        print("float32 求和 %.6f" % float(torch.from_numpy(x).float().sum()))

        print("np    整数数组 .mean() ->", np.array([1, 2, 3]).mean())
        try:
            torch.tensor([1, 2, 3]).mean()
        except RuntimeError as e:
            print("torch 整数张量 .mean() ->", str(e)[:66])
        print("np    int/int 的 dtype ->", (np.array([1, 2]) / np.array([2, 4])).dtype)
        print("torch int/int 的 dtype ->", (torch.tensor([1, 2]) / torch.tensor([2, 4])).dtype)
        ```
    - 关键信息
    - np.array(\[1.0, 2.0\]) float64
    - torch.tensor(\[1.0, 2.0\]) torch.float32
    - torch.from_numpy(np 的 f64) torch.float64
    - torch.tensor(np 的 f64) torch.float64
    - np.zeros(3) 占字节 24
    - torch.zeros(3) 占字节 12
    - float64 求和 4999281.562134
    - float32 求和 4999281.500000
    - np 整数数组 .mean() -\> 2.0
    - torch 整数张量 .mean() -\> mean(): could not infer output dtype. Input dtype must be either a
    - np int/int 的 dtype -\> float64
    - torch int/int 的 dtype -\> torch.float32
    - 一句话记住：NumPy 的浮点默认 float64，torch 的默认 float32。同样三个 0，NumPy 占 24 字节，torch 占 12 字节。
    - 注意：但是「转过来」的时候默认值不生效：torch.from_numpy 和 torch.tensor(np_array) 都原样带着 float64 过来。只有从 Python 列表建的才是 float32。
    - 于是最经典的那个报错就来了：数据从 NumPy 来（float64），模型权重是 float32，矩阵乘法当场 mat1 and mat2 must have the same dtype, but got Double and Float。
    - 修法是把数据 .float()，不要把模型 .double() —— 那一整套在 PyTorch · 01 · 张量到底是什么 讲透了，本章不重复。
    - 反过来那一半才是静默的：.float() 之后精度真的掉了。实测 1000 万个 \[0,1) 随机数求和，float64 给 4999281.562134，float32 给 4999281.500000，差 0.062134。这不是 bug，是 float32 的有效位数只有约 7 位十进制 —— 结果都到七位数了，小数点后自然存不住。它不报警、不报错，你只会看到「同一份数据，NumPy 里算出来的指标和 torch 里算出来的对不上第三位小数」。
    - 两条附带的差别：
    - 📊 表：｜ NumPy ｜ torch <!-- markmap: fold -->
      - 整数数组求均值｜NumPy：2.0，自动升成浮点；torch：直接报错：mean(): could not infer output dtype
      - 整数 ÷ 整数｜NumPy：float64；torch：float32
    - 整数求均值那一条是好事：torch 宁可报错也不猜。真要算就自己写 t.float().mean()，把「我接受精度变化」这件事写出来。
    - 浮点低精度（float16 / bfloat16 / 混合精度训练）整块归 AI 基础设施 · 06 · 混合精度，本章只到「默认值不一样」为止。整数那一侧的回绕与截断在 本板块 08 章。
    - 03 / 完整解释
- 两套库的状态和别名有边界。 <!-- markmap: fold -->
  - 六、第五个隐性差别：两套随机数状态 <!-- markmap: fold --> <!-- #_5 -->
    - 第 10 章结尾预告过这一条，现在兑现。
    - 💻 代码（python，15 行） <!-- markmap: fold -->
      - ```python
        import numpy as np
        import torch

        torch.manual_seed(42); n1 = np.random.rand(3)
        torch.manual_seed(42); n2 = np.random.rand(3)
        print("两次 manual_seed(42) 之间，np.random.rand 一致吗:", np.array_equal(n1, n2))

        np.random.seed(7); t1 = torch.rand(3)
        np.random.seed(7); t2 = torch.rand(3)
        print("两次 np.random.seed(7) 之间，torch.rand   一致吗:", torch.equal(t1, t2))

        torch.manual_seed(42); a1 = torch.rand(3)
        torch.manual_seed(42); a2 = torch.rand(3)
        print("两次 manual_seed(42) 之间，torch.rand     一致吗:", torch.equal(a1, a2),
              np.round(a1.numpy(), 4))
        ```
    - 对照
    - 两次 manual_seed(42) 之间，np.random.rand 一致吗: False
    - 两次 np.random.seed(7) 之间，torch.rand 一致吗: False
    - 两次 manual_seed(42) 之间，torch.rand 一致吗: True \[0.8823 0.915 0.3829\]
    - 三行输出说的是同一件事：torch.manual_seed 只管 torch 的流，np.random.seed 只管 NumPy 的流，互相完全不认。只有第三行（自己播自己）才是 True。
    - 它为什么难查：你的数据增强用 NumPy 写、模型初始化用 torch —— 只播一个，另一半永远在漂。而且它不报错，两次跑出来的 loss 曲线只是「差不多」，你会以为那是正常的训练波动。
    - 所以站内那份 set_seed() 清单要一次播三个（random / numpy / torch，用 GPU 的还要 torch.cuda），完整写法在 ML 基础 · 11 · 训练调试手册。本章只解释它为什么要写这么多行：因为那是三套互不相通的状态。
    - 注意：多进程那一层还有第三套规矩：NumPy 这边是 SeedSequence(seed).spawn(n)（10-2 第 2 节），torch 的 DataLoader 有它自己的 worker 种子机制 —— 那是 PyTorch · 08 · DataLoader 与多进程 的题。两套解决的是同一个问题：四个 worker 别抽出一样的「随机」数。
  - 七、axis 还是 dim：别名是单向的 <!-- markmap: fold --> <!-- #axis-dim -->
    - 这一条写错就报错，所以它不算陷阱 —— 但它是全站被问得最多的一句，放这儿一次说清。
    - 💻 代码（python，26 行） <!-- markmap: fold -->
      - ```python
        import numpy as np
        import torch

        t = torch.arange(6.).reshape(2, 3)
        print("t.sum(dim=0)                 ->", t.sum(dim=0).tolist())
        print("t.sum(axis=0)    torch 也收   ->", t.sum(axis=0).tolist())
        print("t.sum(axis=0, keepdims=True) ->", tuple(t.sum(axis=0, keepdims=True).shape))

        for name, fn in [("torch.split(t, 1, axis=0)", lambda: torch.split(t, 1, axis=0)),
                         ("torch.roll(t, 1, axis=0)",  lambda: torch.roll(t, 1, axis=0)),
                         ("torch.flip(t, axis=[0])",   lambda: torch.flip(t, axis=[0])),
                         ("torch.nn.Softmax(axis=1)",  lambda: torch.nn.Softmax(axis=1))]:
            try:
                fn(); print(f"{name:26s} -> OK")
            except TypeError as e:
                print(f"{name:26s} -> TypeError: {str(e)[:44]}")

        a = np.arange(6.).reshape(2, 3)
        try:
            a.sum(dim=0)
        except TypeError as e:
            print("numpy  a.sum(dim=0)        -> TypeError:", e)
        try:
            a.sum(axis=0, keepdim=True)
        except TypeError as e:
            print("numpy  a.sum(keepdim=True) -> TypeError:", e)
        ```
    - 算一算
    - t.sum(dim=0) -\> \[3.0, 5.0, 7.0\]
    - t.sum(axis=0) torch 也收 -\> \[3.0, 5.0, 7.0\]
    - t.sum(axis=0, keepdims=True) -\> (1, 3)
    - torch.split(t, 1, axis=0) -\> TypeError: split() got an unexpected keyword argument '
    - torch.roll(t, 1, axis=0) -\> TypeError: roll() got an unexpected keyword argument 'a
    - torch.flip(t, axis=\[0\]) -\> TypeError: flip() missing 1 required positional argumen
    - torch.nn.Softmax(axis=1) -\> TypeError: Softmax.\_\_init\_\_() got an unexpected keyword
    - numpy a.sum(keepdim=True) -\> TypeError: \_sum() got an unexpected keyword argument 'keepdim'. Did you mean 'keepdims'?
    - 结论只有一句：别名是单向的。
    - torch 收 axis 和 keepdims —— 但只收一部分。sum / max / argsort / cumsum / cat / stack / chunk / unsqueeze 都收，而 split / roll / flip / nn.Softmax 不收，实测四个全是 TypeError。哪些收哪些不收没有规律，别去记。
    - NumPy 一个都不收：a.sum(dim=0) 是 TypeError。（keepdim 那条 NumPy 还好心提示了 Did you mean 'keepdims'?。）
    - 所以规矩是：在 torch 里一律写 dim / keepdim。写 axis 大多数时候能过，然后在某个你没想到的函数上突然炸 —— 这种「大部分时候管用」的写法比彻底不管用更难排查。
  - 完整对照表（站内只有这一份） <!-- markmap: fold --> <!-- #_6 -->
    - 形状与轴（axis 怎么数、keepdims 为什么存在，在第 02 章）：
    - 📊 表：NumPy ｜ torch ｜ 备注 <!-- markmap: fold -->
      - a.shape｜torch：t.shape / t.size()；备注：t.size 是方法，别忘括号
      - a.size（元素个数）｜torch：t.numel()；备注：同名不同物，见第二节
      - a.ndim｜torch：t.dim() / t.ndim；备注：两个都能用
      - axis= / keepdims=｜torch：dim= / keepdim=；备注：少一个 s，一律写 torch 那套
      - a.reshape(2,3)｜torch：t.reshape(2,3) / t.view(2,3)；备注：view 有 stride 限制，见第 05 章
      - a.ravel() / a.flatten()｜torch：t.flatten() / t.reshape(-1)；备注：——
      - np.expand_dims(a, 0) / a\[None\]｜torch：t.unsqueeze(0) / t\[None\]；⚠️ 备注：⭐ None 两边都认
      - a.squeeze()｜torch：t.squeeze()；备注：——
      - np.transpose(a, (2,0,1))｜torch：t.permute(2,0,1)；⚠️ 备注：💀 同名不同物，见第二节
      - np.swapaxes(a, 0, 1)｜torch：torch.transpose(t, 0, 1)；⚠️ 备注：⭐ 这两个才是一对
      - np.broadcast_to(a, s)｜torch：t.expand(s)；⚠️ 备注：⚠️ numpy 侧只读会报错；torch 侧能写且不报错，写一格整列跟着变 —— 要写先 .clone()
    - 拼接与切分：
    - 📊 表：NumPy ｜ torch ｜ 备注 <!-- markmap: fold -->
      - np.concatenate(\[a,b\], axis=0)｜torch：torch.cat(\[a,b\], dim=0)；⚠️ 备注：⭐ 名字变了，写错会报错
      - np.stack(\[a,b\])｜torch：torch.stack(\[a,b\])；⚠️ 备注：同名同义
      - np.split(a, 3)（切成 3 份）｜torch：torch.chunk(t, 3)；⚠️ 备注：💀 同名不同物，见第二节
      - np.array_split(a, 3)｜torch：torch.chunk(t, 3)；⚠️ 备注：⚠️ 不能整除时分法不同：7 个元素前者 \[3,2,2\]、后者 \[3,3,1\]
      - np.repeat(a, 3)｜torch：t.repeat_interleave(3)；⚠️ 备注：💀 同名不同物，见第二节
      - np.tile(a, 3)｜torch：t.repeat(3)；⚠️ 备注：💀 正好和上一行错开
    - 数值与运算：
    - 📊 表：NumPy ｜ torch ｜ 备注 <!-- markmap: fold -->
      - a @ b｜torch：t @ u；备注：同
      - np.einsum("ij,j-\>i", ...)｜torch：torch.einsum("ij,j-\>i", ...)；⚠️ 备注：同名同义，实测一致
      - np.clip(a, 0, 2)｜torch：torch.clamp(t, 0, 2)；⚠️ 备注：⭐ 名字变了
      - np.where(c, a, b)｜torch：torch.where(c, t, u)；⚠️ 备注：同
      - np.maximum(a, b)｜torch：torch.maximum(t, u)；⚠️ 备注：同
      - np.take_along_axis(a, i, axis=1)｜torch：torch.gather(t, 1, i)；⚠️ 备注：⭐ 实测两边给同样的结果
      - np.argsort / np.argmax｜torch：torch.argsort / torch.argmax；⚠️ 备注：同
      - np.argpartition(a, -k)｜torch：torch.topk(t, k)；⚠️ 备注：⚠️ 语义不同：topk 是排好序的
      - a.mean()（整数也行）｜torch：t.mean() 整数报错；备注：先 t.float()
      - np.linalg.norm｜torch：torch.linalg.norm；⚠️ 备注：同
    - 类型、拷贝与设备：
    - 📊 表：NumPy ｜ torch ｜ 备注 <!-- markmap: fold -->
      - 浮点默认 float64｜torch：浮点默认 float32；备注：见第五节
      - a.astype(np.float32)｜torch：t.to(torch.float32) / t.float()；备注：——
      - a.copy()｜torch：t.clone()；备注：torch 还多一个 .detach()，见 PyTorch · 04
      - np.zeros_like(a)｜torch：torch.zeros_like(t)；⚠️ 备注：同
      - a += 1 / np.f(a, out=a)｜torch：t.add\_(1)，下划线；备注：见第三节
      - float(a\[0\])｜torch：t\[0\].item()；备注：两边 .item() 都能用
      - ——｜torch：t.to("cuda") / t.cpu()；备注：NumPy 没有这一格
      - np.random.default_rng(0)｜torch：torch.manual_seed(0)；⚠️ 备注：💀 两套独立状态，见第六节
    - 04 / 完整解释
- 带着合同再迁移代码。 <!-- markmap: fold -->
  - 这一章连到哪里 <!-- markmap: fold --> <!-- #_7 -->
    - 📊 表：相关的地方 ｜ 为什么 <!-- markmap: fold -->
      - PyTorch 这个框架本身 · 01 · 张量到底是什么｜为什么：张量的自足解释：一块 storage + shape/stride/offset/dtype/device/requires_grad 那份说明书。本章是「从 NumPy 走过去」，那一章是「站在 torch 里往下看」 —— 先看哪个都行
      - PyTorch · 03 · 三种就地操作报错｜为什么：第三节只讲了下划线是什么意思。用了之后会撞上什么（包括最贵的那种根本不报错）在那一章
      - PyTorch · 04 · detach / no_grad / requires_grad｜为什么：第四节那句 Use tensor.detach().numpy() instead 里的 detach 到底断了什么
      - PyTorch · 08 · DataLoader 与多进程｜为什么：第六节末尾那半句：torch 侧的 worker 种子机制。它和 NumPy 的 SeedSequence.spawn 解决的是同一个问题
      - 04 · 视图还是拷贝｜为什么：第四节的 from_numpy 共享内存，就是那一章「视图还是拷贝」判据的跨库版本 —— 判据完全一样，只是「另一边」换成了另一个库
      - 05 · 内存布局与 stride｜为什么：view 为什么有时候报 view size is not compatible ...。机制在那一章，本章一句都不重讲
      - 02 · shape 和 axis 到底怎么数｜为什么：第七节把 axis 换成了 dim，但怎么数轴这件事没变。不会数轴的话，改名字也救不了
      - 10 · 随机数、种子与可复现｜为什么：第六节兑现的正是那一章结尾的预告。那边讲的「一个项目只用一套 API」，在这里升级成「记得你现在有两套库、三套状态」
      - 08 · 整数 dtype 的真相｜为什么：第五节只说了「整数除法两边给的浮点位宽不同」。整数自己会怎么回绕、astype 为什么是截断，在那一章
      - AI 基础设施 · 06 · 混合精度｜为什么：第五节到「float32 求和差 0.062134」为止。float16 / bfloat16 / GradScaler 那一整套是那一章的正题
      - ML 基础 · 11 · 训练调试手册｜为什么：那份 set_seed() 要一次播 random / numpy / torch / torch.cuda。第六节解释的正是它为什么要写这么多行
      - ML 基础 · 15 · PyTorch 实战手册｜为什么：「十分钟跑通一个训练循环」和六个高频 Bug 在那里。那是「怎么用」，本章是「为什么你写出来的和你想的不一样」
  - ✅ 检查点 <!-- markmap: fold --> <!-- #_8 -->
    - 1\. np.repeat(a, 3) 和 t.repeat(3) 各给出什么？NumPy 的 repeat 在 torch 里对应哪个函数？
    - 2\. np.split(b, 3) 和 torch.split(s, 3)（b、s 都是 6 个元素）各切出几份、每份几个？「切成 3 份」在 torch 里该写什么？
    - 3\. np.transpose(m, (2,0,1)) 在 torch 里对应哪个函数？torch.transpose 干的是什么？
    - 4\. a.size 和 t.size 分别是什么？写 f"{t.size}" 会发生什么？
    - 5\. t.clamp(0, 2) 和 t.clamp\_(0, 2) 有什么区别？怎么用一行代码验证？
    - 6\. torch.from_numpy(arr) 和 torch.tensor(arr) 的区别是什么？实测里改完 tensor，两个 arr 分别变成了什么？
    - 7\. arr \*= 10 和 arr = arr \* 10 对由它 from_numpy 出来的 tensor 有什么不同影响？
    - 8\. NumPy 和 torch 的浮点默认 dtype 各是什么？torch.from_numpy(np.array(\[1.0, 2.0\])) 的 dtype 是哪个，为什么？
    - 9\. np.array(\[1,2,3\]).mean() 和 torch.tensor(\[1,2,3\]).mean() 各是什么结果？
    - 10\. torch.manual_seed(42) 之后再抽 np.random.rand(3)，两次会一样吗？为什么？
    - 11\. torch 到底收不收 axis=？该怎么写？
    - ▸ 答案与解析 <!-- markmap: fold -->
      - 1\. np.repeat(a, 3) → \[1 1 1 2 2 2 3 3 3\]（逐元素重复）；t.repeat(3) → \[1, 2, 3, 1, 2, 3, 1, 2, 3\]（整体平铺）。两边正好错开：np.repeat ↔ t.repeat_interleave（实测 \[1,1,1,2,2,2,3,3,3\]），np.tile ↔ t.repeat。
      - 2\. np.split(b, 3) → 3 份，每份 2 个（\[\[0,1\],\[2,3\],\[4,5\]\]）；torch.split(s, 3) → 每份 3 个，切出 2 份（\[\[0,1,2\],\[3,4,5\]\]）。「切成 3 份」在 torch 是 torch.chunk(s, 3)，实测给 \[\[0,1\],\[2,3\],\[4,5\]\]。
      - 3\. 对应 t.permute(2,0,1)（实测形状都是 (4,2,3)）。torch.transpose(u, 0, 1) 只交换两根轴，给的是 (3,2,4)。「交换两根轴」在 NumPy 那侧叫 np.swapaxes。
      - 4\. a.size 是属性，元素总个数 = 6；t.size 是方法，t.size() 返回形状 (2, 3)，元素个数要写 t.numel()。f"{t.size}" 不报错，打出一串 \<built-in method size of Tensor object at 0x...\>；if t.size: 更糟，永远为真。
      - 5\. t.clamp(0, 2) 返回新的、t 一点没变（实测还是 \[1.0, 2.0, 3.0\]）；t.clamp\_(0, 2) 是原地（\[1.0, 2.0, 2.0\]）。验证用 data_ptr()：x.add(1).data_ptr() == x.data_ptr() 是 False，x.add\_(1) 那句是 True。
      - 6\. from_numpy 借同一块内存，torch.tensor 拷贝。实测：from_numpy 那条 arr 变成 \[99 2 3\]，torch.tensor 那条 arr2 还是 \[1 2 3\]。反方向的 .numpy() 也是借（实测 \[42. 1. 1.\]）。
      - 7\. arr3 \*= 10 是原地写，tensor 跟着变成 \[10.0, 20.0, 30.0\]；arr4 = arr4 \* 10 是新建数组再挪名字，原内存没动，tensor 还是 \[1.0, 2.0, 3.0\]。两行只差一个空格，都不报错。
      - 8\. NumPy 默认 float64，torch 默认 float32（np.zeros(3) 占 24 字节、torch.zeros(3) 占 12 字节）。但 torch.from_numpy 和 torch.tensor(np_array) 都原样带着 float64 过来 —— 默认值只对从 Python 列表建的生效。这就是 mat1 and mat2 must have the same dtype, but got Double and Float 的来源，修法是把数据 .float()，别把模型 .double()。
      - 9\. NumPy 给 2.0（自动升成浮点）；torch 直接报错 mean(): could not infer output dtype. Input dtype must be either a floating point or complex dtype.。要算就写 t.float().mean()。
      - 10\. 不一样（实测 一致吗: False）。torch.manual_seed 只管 torch 的流，完全没碰 NumPy 的全局状态；反过来 np.random.seed(7) 也不影响 torch.rand（同样 False）。只有自己播自己才是 True（实测 torch.manual_seed(42) 两次都给 \[0.8823 0.915 0.3829\]）。这就是 set_seed() 要一次播三个的原因。
      - 11\. 收一部分：sum / max / argsort / cumsum / cat / stack / chunk / unsqueeze 收 axis 和 keepdims，而 split / roll / flip / nn.Softmax 不收（实测四个全是 TypeError），哪些收没有规律。规矩：在 torch 里一律写 dim / keepdim —— 「大部分时候管用」的写法比彻底不管用更难排查。反方向 NumPy 一个都不收。
  - 本节回顾 <!-- markmap: fold --> <!-- #_9 -->
    - 走神救援
    - 本章判据：只收「你照 NumPy 的样子写出来、而且它不报错」的东西。写错就报错的不进来——报错自己会说。
    - 陷阱一：四个同名不同物，全都不报错。
    - repeat 正好错开：NumPy 的是逐元素重复，torch 的是整体平铺。对应关系是 np.repeat ↔ repeat_interleave、np.tile ↔ t.repeat。你拿它构造「每个样本重复 K 次」的批次，形状和总数全对、内容全错，loss 照样收敛。
    - split：NumPy 的参数是「切成几份」，torch 的是「每份几个」——「切成 n 份」在 torch 是 chunk。
    - transpose：NumPy 收完整排列，torch 只换两根轴；完整排列是 permute。
    - size：NumPy 是属性（元素个数），torch 是方法（返回形状）——f"{t.size}" 不报错，打出一个 \<built-in method ...\>。
    - 陷阱二：下划线才是原地。不带下划线的版本结果被丢掉、原张量一点没变。判据用 data_ptr()。NumPy 那半是对称的（a.clip(...) 同样白写），只是原地写法不同。
    - 陷阱三：from_numpy 借的是同一块内存，改一边另一边跟着变；torch.tensor(arr) 才是拷贝。这就是第 04 章「视图还是拷贝」的跨库版本，判据一模一样。最阴的一组：arr \*= 10 是原地写、tensor 跟着变；arr = arr \* 10 是新建再挪名字、tensor 不变——两行只差一个空格，都不报错。
    - 陷阱四：dtype 默认值不同——NumPy 浮点默认双精度，torch 默认单精度。
    - 下一节 附录A-速查.md
    - 忘了某个写法时，不必重读整章：回到速查，用屏幕上的短报错定位。

## 01 / 完整解释
