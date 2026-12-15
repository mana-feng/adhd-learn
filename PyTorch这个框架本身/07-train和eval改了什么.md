---
title: "07 · train() / eval() 到底改了什么"
url: "PyTorch这个框架本身/07-train和eval改了什么.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 07 · train() / eval() 到底改了什么

## 调用 eval 以后，为什么梯度仍在、模型统计量却变了？

## 区分 training 状态、BatchNorm 统计量与 grad mode，沿原验证事故核开关。

## 实测：BN 的 running_mean 在前向里就更新了 —— no_grad() 拦不住，requires_grad=False 也拦不住

## 一句话 <!-- markmap: fold --> <!-- #_1 -->
- model.train() 和 model.eval() 只做一件事：递归地把每个子模块的 self.training 设成 True 或 False。其余全是各层自己看着这个布尔量分叉。站内讲过 Dropout 在测试时会缩放（ml_md/10 和附录C 第 6 题），但没有一页说过 BatchNorm 的 running_mean 是什么时候被改的 —— 而那正是「模型加载回来指标不对」的最隐蔽的一个来源。

## 一、它真的只改了一个布尔 <!-- markmap: fold --> <!-- #_2 -->
- 💻 代码（python，11 行） <!-- markmap: fold -->
  - ```python
    import torch.nn as nn

    net = nn.Sequential(nn.Linear(4, 4), nn.BatchNorm1d(4), nn.Dropout(0.5))
    print("默认 training =", net.training, [m.training for m in net])
    net.eval()
    print("eval() 之后   =", net.training, [m.training for m in net])
    print("eval() 的返回值是它自己吗:", net.eval() is net)

    net.train()
    net[1].eval()                                   # ⭐ 可以只关一层
    print("只 net[1].eval():", [m.training for m in net])
    ```
  - 运行结果
    - ```text
      默认 training = True [True, True, True]
      eval() 之后   = False [False, False, False]
      eval() 的返回值是它自己吗: True
      只 net[1].eval(): [True, False, True]
      ```
- 模块默认是 train 模式（training=True）。你什么都不写就是在训练模式下推理。
- 递归生效：net.eval() 把整棵子模块树都翻过去了。
- 返回值是它自己，所以 model.eval()(x) 这种写法能跑通（但别这么写）。
- 粒度可以到单层：net\[1\].eval() 只关那一层，其余不动 —— 微调冻结主干时会用到（第七节）。
- 注意它没做的事：eval() 不碰梯度。
- 💻 代码（python，7 行） <!-- markmap: fold -->
  - ```python
    import torch
    import torch.nn as nn

    lin = nn.Linear(3, 2)
    lin.eval()
    y = lin(torch.randn(1, 3))
    print("eval() 之后 requires_grad =", y.requires_grad, " grad_fn =", type(y.grad_fn).__name__)
    ```
- 输出 eval() 之后 requires_grad = True grad_fn = AddmmBackward0 —— 图照建，显存照占。这就是附录 A 那条「验证时两个都要」的原因，第五节会把这两个开关摆成一张表。

## 二、Dropout：eval() 下它是恒等函数 <!-- markmap: fold --> <!-- #dropouteval -->
- 💻 代码（python，8 行） <!-- markmap: fold -->
  - ```python
    import torch
    import torch.nn as nn

    torch.manual_seed(0)
    d = nn.Dropout(p=0.5)
    inp = torch.ones(8)
    d.train(); print("Dropout train:", d(inp).tolist())
    d.eval();  print("Dropout eval :", d(inp).tolist())
    ```
  - 运行结果
    - ```text
      Dropout train: [0.0, 0.0, 2.0, 0.0, 0.0, 0.0, 2.0, 2.0]
      Dropout eval : [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]
      ```
- 输入全是 1.0，训练模式下活下来的变成了 2.0，不是 1.0。这就是 inverted dropout：训练时除以 $1-p$（这里 $p=0.5$，所以乘 2），推理时零成本原样通过。数学和 8 行手写实现在附录C 第 6 题，这里不重复。
- 框架侧要记的只有两条：
- p 是丢弃概率，nn.Dropout(0.5) 丢一半。
- eval() 下 nn.Dropout 返回输入本身，不做任何事 —— 所以它在推理时既不慢也不占显存。

## 三、BatchNorm：running_mean 是在前向里更新的 <!-- markmap: fold --> <!-- #batchnormrunning_mean -->
- 这是本章的正题，也是站内此前完全没有的一节。
- 💻 代码（python，24 行） <!-- markmap: fold -->
  - ```python
    import torch
    import torch.nn as nn

    bn = nn.BatchNorm1d(2)
    x = torch.tensor([[1.0, 2.0], [3.0, 4.0]])
    print("初始    running_mean =", bn.running_mean.tolist(), " num =", bn.num_batches_tracked.item())

    bn.train()
    bn(x)                       # ⭐ 只做前向，没有 backward，没有 optimizer.step()
    print("train 前向一次后     =", bn.running_mean.tolist(), " num =", bn.num_batches_tracked.item())

    with torch.no_grad():       # ⭐ no_grad 拦不住
        bn(x)
    print("no_grad 里再前向一次 =", bn.running_mean.tolist(), " num =", bn.num_batches_tracked.item())

    for p in bn.parameters():   # ⭐ 冻结参数也拦不住
        p.requires_grad_(False)
    bn(x)
    print("requires_grad=False  =", bn.running_mean.tolist(), " num =", bn.num_batches_tracked.item())

    bn.eval()
    bn(x)
    print("eval() 之后前向       =", bn.running_mean.tolist(), " num =", bn.num_batches_tracked.item(), "（不动了）")
    print("本批均值 =", x.mean(0).tolist(), " momentum =", bn.momentum)
    ```
  - 运行结果
    - ```text
      初始    running_mean = [0.0, 0.0]  num = 0
      train 前向一次后     = [0.20000000298023224, 0.30000001192092896]  num = 1
      no_grad 里再前向一次 = [0.3799999952316284, 0.5700000524520874]  num = 2
      requires_grad=False  = [0.5419999957084656, 0.8130000233650208]  num = 3
      eval() 之后前向       = [0.5419999957084656, 0.8130000233650208]  num = 3 （不动了）
      本批均值 = [2.0, 3.0]  momentum = 0.1
      ```
- 🖼 图：跟着原例的 running_mean 和已统计批数看，哪一次前向还会写 buffer。依据：[BatchNorm1d](<https://docs.pytorch.org/docs/stable/generated/torch.nn.BatchNorm1d.html>)。 <!-- fig: 07-train和eval改了什么-01 -->
- 四条，每一条都是反直觉的：
- 📊 表：观察 ｜ 结论 <!-- markmap: fold -->
  - 只调了 bn(x) 就变了｜结论：更新发生在 forward 里，不在 backward()，也不在 optimizer.step()
  - with torch.no_grad(): 里照样变｜结论：no_grad 管的是建不建图，不管 buffer 写不写
  - requires_grad\_(False) 之后照样变｜结论：running_mean 是 buffer 不是参数，它压根不走梯度那条路
  - eval() 之后不动了｜结论：唯一能停住它的开关就是 eval()
- 算一下就知道公式：初始 0.0，本批均值 \[2.0, 3.0\]，momentum=0.1：
- $$\text{running} \leftarrow (1-m)\cdot\text{running} + m\cdot\text{batch}$$
- 第一次 $0.9\times0 + 0.1\times2 = 0.2$ ✓；第二次 $0.9\times0.2+0.1\times2 = 0.38$ ✓。
- 注意：PyTorch 的 momentum 和别处的 momentum 是反的：这里 momentum=0.1 表示新 batch 占 10%，而优化器里的 momentum=0.9 表示历史占 90%。同一个词，两个方向 —— 抄参数的时候特别容易搞反。
- num_batches_tracked 是干什么的：它只在 momentum=None 时有用 —— 那时改用累积平均（所有见过的 batch 等权）。
- 💻 代码（python，14 行） <!-- markmap: fold -->
  - ```python
    import torch
    import torch.nn as nn

    bn = nn.BatchNorm1d(1, momentum=None)
    bn.train()
    for v in [0.0, 10.0, 20.0]:
        bn(torch.tensor([[v], [v]]))
        print(f"喂 {v:5} 后 running_mean = {bn.running_mean.item():.4f}  num = {bn.num_batches_tracked.item()}")

    bn2 = nn.BatchNorm1d(1)                     # 默认 momentum=0.1
    bn2.train()
    for v in [0.0, 10.0, 20.0]:
        bn2(torch.tensor([[v], [v]]))
    print("默认 momentum=0.1 喂同样三批:", round(bn2.running_mean.item(), 4))
    ```
  - 运行结果
    - ```text
      喂   0.0 后 running_mean = 0.0000  num = 1
      喂  10.0 后 running_mean = 5.0000  num = 2
      喂  20.0 后 running_mean = 10.0000  num = 3
      默认 momentum=0.1 喂同样三批: 2.9
      ```
- 📊 表：累计平均的三次更新 <!-- markmap: fold -->
  - 列：输入 ｜ running_mean ｜ num
  - 0.0｜running_mean：0.0000；num：1
  - 10.0｜running_mean：5.0000；num：2
  - 20.0｜running_mean：10.0000；num：3
- 默认 momentum=0.1 喂同样三批: 2.9
- 累积平均给的是 (0+10+20)/3 = 10.0，指数滑动只给到 2.9 —— 同样的数据，两种平均差了三倍多。momentum=None 在「统计量必须准、而 batch 又少」的场景（比如量化前的校准）才用。

- 工程补充：构造 `BatchNorm(..., track_running_stats=False)` 时，不维护 running mean/variance，训练和评估都用当前批的统计量；因此不能靠 `eval()` 消除输出对这一批其他样本的依赖。`SyncBatchNorm` 则在支持的分布式训练配置中跨指定进程组同步本批的统计量（官方当前限制为 DDP 每进程单 GPU）；评估时不做这项同步。依据：[BatchNorm1d](<https://docs.pytorch.org/docs/stable/generated/torch.nn.BatchNorm1d.html>)、[SyncBatchNorm](<https://docs.pytorch.org/docs/stable/generated/torch.nn.SyncBatchNorm.html>)。

## 四、事故：忘了 eval() 跑验证，统计量被永久污染 <!-- markmap: fold --> <!-- #eval -->
- 本节的污染实验固定了种子；具体浮点结果不保证跨版本相同。要核验的是：对默认追踪统计量的 BN，训练模式写 buffer，评估模式不写。
- 前三节合起来会产生一个非常难查的 bug：验证集的分布被写进了模型权重文件。
- 💻 代码（python，21 行） <!-- markmap: fold -->
  - ```python
    import torch
    import torch.nn as nn

    torch.manual_seed(0)
    bn = nn.BatchNorm1d(1)
    train_x = torch.randn(32, 1)                 # 训练数据 ~ N(0,1)
    bn.train()
    for _ in range(50):
        bn(train_x)
    bn.eval()
    probe = torch.tensor([[0.5]])
    print("训练完 running_mean =", round(bn.running_mean.item(), 4),
          " → eval(0.5) =", round(bn(probe).item(), 4))

    val_x = torch.randn(32, 1) + 10.0            # 验证数据分布偏移
    bn.train()                                   # ⚠️ 忘了切回 eval()
    with torch.no_grad():                        # ⚠️ 而且包在 no_grad 里，看起来很安全
        bn(val_x)
    bn.eval()
    print("忘 eval 跑一批验证后 running_mean =", round(bn.running_mean.item(), 4),
          " → eval(0.5) =", round(bn(probe).item(), 4))
    ```
  - 运行结果
    - ```text
      训练完 running_mean = 0.0066  → eval(0.5) = 0.4827
      忘 eval 跑一批验证后 running_mean = 1.0238  → eval(0.5) = -0.5091
      ```
- 同一个输入 0.5，输出从 0.4827 变成 -0.5091 —— 换了个号。 而全程：
- 没有任何报错、没有任何警告；
- 代码包在 no_grad() 里，看起来是标准的验证写法；
- 参数一个都没变，torch.save 存出来的权重是对的，只有 buffer 被污染了；
- 污染是持久的：running_mean 是 buffer，会跟着 state_dict 一起存盘（上一章第一节），所以这个错误会随着 checkpoint 一路传下去，在部署环境里重现。
- 注意：站内那条自检技巧对这个 bug 无效。ml_md/10 给过一句：「同样的输入跑两次，如果输出不同 → 你忘了 eval()」。它对 Dropout 有效，对 BN 完全无效：
- 💻 代码（python，11 行） <!-- markmap: fold -->
  - ```python
    import torch
    import torch.nn as nn

    x = torch.randn(8, 4)
    drop = nn.Dropout(0.5).train()
    print("Dropout  两次输出相同?", torch.allclose(drop(x), drop(x)))

    bn = nn.BatchNorm1d(4).train()
    o1 = bn(x); o2 = bn(x)
    print("BatchNorm 两次输出相同?", torch.allclose(o1, o2), "  ⚠️ 自检抓不到")
    print("          但 running_mean 已经动了:", [round(v, 4) for v in bn.running_mean.tolist()])
    ```
  - 运行结果
    - ```text
      Dropout  两次输出相同? False
      BatchNorm 两次输出相同? True   ⚠️ 自检抓不到
                但 running_mean 已经动了: [-0.1544, 0.0316, 0.0361, 0.0244]
      ```
- 第二段对照没固定输入随机种子；具体数字会变化，应核对的是 `running_mean` 是否在前向被更新。
- 原因：train 模式下 BN 用本 batch 的统计量做归一化 —— 同一个 batch 进去，输出当然一样。 变的是 buffer，不是输出。 所以：
- 更靠得住的自检：验证跑完之后断言 model.training is False，或者更狠一点，记下 bn.num_batches_tracked 在验证前后有没有变。这个数只增不减，它变了就说明有 batch 在训练模式下走过前向。

## 五、eval() 和 no_grad() 是两个正交的开关 <!-- markmap: fold --> <!-- #eval-no_grad -->
- 它们经常一起出现，于是被当成一回事。实测一下：
- 💻 代码（python，9 行） <!-- markmap: fold -->
  - ```python
    import torch
    import torch.nn as nn

    torch.manual_seed(0)
    d = nn.Dropout(0.5)
    x = torch.ones(8)
    d.train()
    with torch.no_grad():
        print("no_grad 里 Dropout 还丢吗:", d(x).tolist())
    ```
- 输出 no_grad 里 Dropout 还丢吗: \[0.0, 0.0, 2.0, 0.0, 0.0, 0.0, 2.0, 2.0\] —— 照丢不误。
- 📊 表：｜ training=True ｜ training=False（eval()） <!-- markmap: fold -->
  - 建图（默认）｜training=True：训练：正常反传；training=False（eval()）：图照建、显存照占，但 Dropout/BN 已切到推理行为
  - 不建图（no_grad()）｜training=True：Dropout 照丢、BN 统计照更新 —— 最危险的一格；training=False（eval()）：✅ 验证 / 推理应该待的那一格
- 一句话记法：eval() 管「层的行为」，no_grad() 管「要不要建图」。两件事，两个开关，验证时都要。（no_grad / detach / requires_grad 三者的区别是第 4 章的正题。）

## 六、到底哪些层在看 training <!-- markmap: fold --> <!-- #training -->
- 别猜，直接测：同一个输入在两种模式下各跑一次，看输出一不一样。
- 💻 代码（python，18 行） <!-- markmap: fold -->
  - ```python
    import torch
    import torch.nn as nn

    cases = {
        "Linear":      (nn.Linear(4, 4),      torch.randn(8, 4)),
        "ReLU":        (nn.ReLU(),            torch.randn(8, 4)),
        "Conv2d":      (nn.Conv2d(1, 1, 3),   torch.randn(2, 1, 5, 5)),
        "LayerNorm":   (nn.LayerNorm(4),      torch.randn(8, 4)),
        "GroupNorm":   (nn.GroupNorm(2, 4),   torch.randn(8, 4, 3, 3)),
        "Dropout":     (nn.Dropout(0.5),      torch.ones(8, 4)),
        "BatchNorm1d": (nn.BatchNorm1d(4),    torch.randn(8, 4)),
        "InstanceNorm1d": (nn.InstanceNorm1d(4), torch.randn(8, 4, 6)),
    }
    torch.manual_seed(0)
    for name, (mod, x) in cases.items():
        mod.train(); a = mod(x)
        mod.eval();  b = mod(x)
        print(f"{name:16} train/eval 输出相同? {torch.allclose(a, b)}")
    ```
  - 运行结果
    - ```text
      Linear           train/eval 输出相同? True
      ReLU             train/eval 输出相同? True
      Conv2d           train/eval 输出相同? True
      LayerNorm        train/eval 输出相同? True
      GroupNorm        train/eval 输出相同? True
      Dropout          train/eval 输出相同? False
      BatchNorm1d      train/eval 输出相同? False
      InstanceNorm1d   train/eval 输出相同? True
      ```
- 这个实验只比较表中列出的层；Dropout 和带运行统计量的归一化是本章的重点，不是所有会读取 `training` 的模块。
- LayerNorm / GroupNorm 完全不看 —— 它们只用当前样本的统计量，没有 buffer，没有 train/eval 之分。这就是 Transformer 用 LN 的一个额外好处：不存在「忘了 eval()」这个 bug。
- InstanceNorm1d 默认 track_running_stats=False，所以也不看；把它开成 True 就会和 BN 一样分叉（实测输出会变成 False）。
- 注意：反过来说，一个只有 Linear + ReLU 的模型，忘不忘 eval() 结果完全一样 —— 这也是很多人从没被这个 bug 咬过、直到第一次用 BN 的原因。
- 顺带一条只在 train 模式出现的报错：
- 💻 代码（python，6 行） <!-- markmap: fold -->
  - ```python
    import torch
    import torch.nn as nn

    bn = nn.BatchNorm1d(2)
    bn.train()
    bn(torch.tensor([[1.0, 2.0]]))          # batch = 1
    ```
- 💻 代码（1 行） <!-- markmap: fold -->
  - ```text
    ValueError: Expected more than 1 value per channel when training, got input size torch.Size([1, 2])
    ```
- 这里输入形状为 `(1, 2)`，每通道只有一个值，训练用的 BatchNorm 路径要求每通道多于一个值。空间维也参与计数，不能只凭 batch 大小判断。默认追踪统计量时，`eval()` 使用历史统计，才能处理本例这一条输入；若关闭追踪，`eval()` 仍使用本批统计。

## 七、三个最容易漏掉 eval() 的地方 <!-- markmap: fold --> <!-- #eval_1 -->
- 📊 表：场景 ｜ 漏了会怎样 ｜ 怎么写 <!-- markmap: fold -->
  - 冻结主干微调｜漏了会怎样：requires_grad\_(False) 只冻参数，冻不住 BN 统计量（第三节实测）→ 主干的 running stats 被新数据带跑，预训练的好处被吃掉一半；怎么写：参数冻结之后再补一句 backbone.eval()；且每个 epoch 开头写 model.train() 之后要重新关掉
  - 训练中途插一段验证｜漏了会怎样：BN 统计被验证集污染（第四节），Dropout 让验证指标偏低且每次不同；怎么写：用 try/finally 保证切回来，或者把验证包成一个函数、开头 model.eval()、结尾 model.train()
  - EMA / 目标网络这类「影子模型」｜漏了会怎样：影子模型也是 nn.Module，它也有自己的 training 标志；拿它做评估时同样要 eval()；怎么写：影子模型建好就 .eval()，反正它不参与训练
- EMA（指数移动平均）通常维护一份随训练更新的影子参数。BN buffer 是否纳入平均是独立决定：`AveragedModel(use_buffers=True)` 同时平均 buffer；也可按方案用 `update_bn` 对最终影子模型重新统计 BN，再切到 `eval()` 测评。重新统计用训练域或事先划定的校准数据，不拿验证/测试集更新。依据：[AveragedModel](<https://docs.pytorch.org/docs/stable/generated/torch.optim.swa_utils.AveragedModel.html>)。
- 注意：第一格那条最值钱，因为它同时踩了两个坑：以为冻结参数就冻住了整层，以及以为 model.train() 只影响需要梯度的层。附录C 第 5 题提过一句「微调冻结主干时记得 bn.eval()」—— 第三节那段实测就是它的证据。

## 这一章连到哪里 <!-- markmap: fold --> <!-- #_3 -->
- ▸ 展开查看站内去向 <!-- markmap: fold -->
  - 📊 表：相关的地方 ｜ 为什么 <!-- markmap: fold -->
    - 06 · state_dict 到底装了什么｜为什么：running_mean 是 buffer，会跟着 state_dict 存盘 —— 所以第四节那个污染是持久的、会被带进部署环境
    - 04 · detach / no_grad / requires_grad｜为什么：第五节那张四象限表里「不建图」那一列的机制，正题在那一章
    - 08 · DataLoader｜为什么：第六节末尾那条 Expected more than 1 value per channel 的诱因是 drop_last=False，DataLoader 那边还有一串同类的「最后一个 batch」问题
    - 《机器学习与深度学习基础》10 · 正则化全家桶｜为什么：那里讲 Dropout 和 BN 为什么有用、以及「同一输入跑两次」的自检技巧；本章第四节实测出了那条技巧的盲区（对 BN 无效）
    - 《机器学习与深度学习基础》附录C 第 5、6 题｜为什么：BatchNorm / Dropout 的手写实现和数学（inverted dropout 除 $1-p$、running_var 存无偏方差）；本章只讲框架什么时候替你调用它们
    - 《机器学习与深度学习基础》15 · PyTorch 实战手册｜为什么：训练模板里「训练用 train / 验证用 eval / 验证包 no_grad」三行的完整理由，在本章第五节那张表
    - 《AI基础设施》18 · 量化｜为什么：第三节的 momentum=None（累积平均）正是校准场景要的形态：batch 少、但统计量必须准

## ✅ 检查点 <!-- markmap: fold --> <!-- #_4 -->
- 1\. model.eval() 具体改了什么？它是递归的吗？返回值是什么？
- 2\. eval() 会不会让前向不建计算图？用什么一行代码能证明？
- 3\. nn.Dropout(p=0.5) 在 train 模式下，输入全 1.0 的 8 个数会变成什么？为什么活下来的是 2.0 不是 1.0？
- 4\. BN 的 running_mean 是在哪一步被更新的？torch.no_grad() 和 requires_grad\_(False) 能不能拦住它？
- 5\. PyTorch 的 BatchNorm(momentum=0.1) 里，0.1 是历史的权重还是新 batch 的权重？
- 6\. momentum=None 时 BN 用什么方式平均？同样喂 0 / 10 / 20 三批，它和默认值分别得到多少？
- 7\. 「同一个输入跑两次，输出不同就是忘了 eval()」这个自检，对 BN 有效吗？为什么？换成什么更可靠？
- 8\. 哪几类层完全不看 training？为什么 Transformer 用 LayerNorm 就不会踩这个坑？
- 9\. 冻结主干微调时，for p in backbone.parameters(): p.requires_grad\_(False) 够不够？
- 10\. Expected more than 1 value per channel when training 是什么触发的？
- ▸ 答案与解析 <!-- markmap: fold -->
  - 1\. 只把每个子模块的 self.training 布尔量设成 True/False，是递归的（nn.Sequential 三层实测一起翻），返回值是模块自己（net.eval() is net 为 True）。粒度可以到单层：net\[1\].eval() 只关那一层。
  - 2\. 不会。lin.eval() 之后 y.requires_grad = True、grad_fn = AddmmBackward0 —— 图照建、显存照占。
  - 3\. 实测 \[0.0, 0.0, 2.0, 0.0, 0.0, 0.0, 2.0, 2.0\]。活下来的是 2.0 是因为 inverted dropout 训练时就除以 $1-p$（$p=0.5$ 即乘 2），好让推理时零成本原样通过。
  - 4\. 在 forward 里更新，不在 backward() 也不在 optimizer.step()。两个都拦不住：实测 no_grad() 里前向一次 running_mean 从 \[0.2, 0.3\] 变到 \[0.38, 0.57\]，把参数 requires_grad\_(False) 之后再前向又变到 \[0.542, 0.813\]。唯一能停住它的是 eval()。
  - 5\. 新 batch 的权重（新的占 10%）。和优化器里的 momentum=0.9（历史占 90%）方向相反。
  - 6\. 用累积平均（所有见过的 batch 等权），靠 num_batches_tracked 计数。实测：momentum=None 得 10.0（即 (0+10+20)/3），默认 momentum=0.1 只得 2.9。
  - 7\. 对 BN 无效。实测 Dropout 两次输出不同（False），BN 两次输出相同（True）—— 因为 train 模式下 BN 用本 batch 的统计量归一化，同一个 batch 进去输出当然一样，变的是 buffer 不是输出。更可靠的做法：验证后断言 model.training is False，或检查 num_batches_tracked 在验证前后有没有变（这个数只增不减）。
  - 8\. 本实验的 Linear、ReLU、Conv2d、LayerNorm 和 GroupNorm 在两种模式下输出相同。LayerNorm 不依赖历史 buffer，但包含 Dropout 或其他读取 `training` 的模块的整个模型，仍需正确切换模式。
  - 9\. 不够。requires_grad\_(False) 只冻参数，冻不住 BN 的 running stats（它是 buffer，不走梯度那条路）。必须再补一句 backbone.eval()，而且每个 epoch 开头 model.train() 之后要重新关掉。
  - 10\. 本例 `(1, 2)` 的输入每通道只有一个值，触发该错误。判断时把空间维也算进去。若确实是最后一批只有一条且没有额外空间位置，训练可考虑 `drop_last=True`；评估用已有的 running stats 时不受本批统计的这个限制。

## 本节回顾 <!-- markmap: fold --> <!-- #_5 -->
- 走神救援
- train() / eval() 只做一件事：递归地把每个子模块的一个布尔标志翻过来，粒度可以到单层。它完全不管梯度——图照建、显存照占。
- 本章正题是归一化层的滑动统计量什么时候更新：实测 只做一次前向它就变了——不在反向、也不在参数更新那一步。包在无梯度上下文里照变（那管建图、不管写 buffer），把参数设成不要梯度也照变（buffer 压根不走梯度那条路）。只有切换到评估模式能停住它。
- 注意：一个方向相反的命名坑：这里的动量参数指的是新 batch 占多少，和优化器里那个动量正好反着。
- 事故：忘了切换就跑了一批验证，滑动统计被推走，同一个输入的输出从正数变成负数——全程零报错，代码还好好地包在无梯度上下文里。而且污染是持久的：buffer 会跟着权重字典存盘，一路带进部署环境。
- 注意：站内那条「同一输入跑两次输出不同就是忘了切模式」的自检，对归一化层无效：随机丢弃那类两次不同，而归一化层两次完全相同——变的是 buffer，不是输出。靠得住的自检是直接断言那个标志，或者看已统计的 batch 数有没有变。
- 至少要分别检查模型的 `training` 和评估是否需要建图：在本例中，训练模式加无梯度上下文仍会丢弃激活、更新已启用的滑动统计。
- 下一节 08-DataLoader与多进程.md
