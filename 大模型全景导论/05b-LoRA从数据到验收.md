---
title: "05b · LoRA：从数据到验收"
url: "大模型全景导论/05b-LoRA从数据到验收.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 05b · LoRA：从数据到验收

## 大模型全景导论 / 05b

## 正确率达到 75%，就能交付适配器吗？

## 读完会做什么：判读模拟验收记录，区分通过、失败与待核。

## 先修：能[区分格式合格和分类正确](05-微调与LoRA.md#second-batch-lora)。

## 一句话：数据与重载都合格后，仍要在同一批留出题上超过基线。打平强提示，按本例规则不能交付。

## 读图路线：1 · 查数据 → 2 · 看重载 → 3 · 比任务

## 🖼 图：按编号看每关要核对什么；箭头只表示顺序，不表示已通过。依据：[聊天模板](https://huggingface.co/docs/transformers/v4.46.3/en/chat_templating#can-i-use-chat-templates-in-training)、[标签掩码](https://huggingface.co/docs/transformers/v4.46.3/en/model_doc/llama#transformers.LlamaForCausalLM.forward)、[PEFT 检查点](https://github.com/huggingface/peft/blob/v0.13.2/docs/source/developer_guides/checkpoint.md#peft-files)、[留出评测](https://scikit-learn.org/1.6/common_pitfalls.html#data-leakage)。 <!-- fig: 05b-LoRA从数据到验收-01 -->

## 1. 学生到底在学哪些词元？ <!-- #token -->
- 先查来源隔离，再查助手回答的计分范围。本页只练习判读虚构记录。能直接运行的是第 3 节的评分回放，训练与重载需要另备工程。
- 最容易卡在哪：训练损失下降，可能只说明模型更会拟合训练题。
- 自编 14 条英文设备分类题。训练来源簇 T1 到 T8，开发 D1、D2，验收 E1 到 E4，各一条。簇代表原始案例，改写与原件同组。先按组分，再查跨组近重复。本例假设人工复核无交叉。依据：[分组划分](https://scikit-learn.org/stable/modules/cross_validation.html)。
- 教学映射规定 power 和 display 都选 `check_power`（P），noise 选 `inspect_mount`（M），network 选 `check_cable`（C）。每题只返回一个动作。真实判断需另定规则。
- 取训练题 T1，问题是 power。下表用演示编号代替真实分词，P 在这里恰好占一个词元。
- 📊 表：位置 ｜ 输入 ｜ 训练标签
  - 1 ｜ 用户标记 10 ｜ −100
  - 2 ｜ power 11 ｜ −100
  - 3 ｜ 助手标记 12 ｜ −100
  - 4 ｜ P 13 ｜ 13
- 此处约定模型内部移动标签，第 3 位输出预测第 4 位的 13。−100 使相应目标不计损失，前缀仍可见。按真实聊天模板编码全文，核对回答边界与实际计分文本，避免截掉答案。依据：[Llama 标签](https://huggingface.co/docs/transformers/v4.46.3/en/model_doc/llama)。

## 2. 怎样证明换进程还能得到同一输出？ <!-- #_1 -->
- 先核对版本，再用固定输入复测。普通 [PEFT 检查点](https://huggingface.co/docs/peft/developer_guides/checkpoint) 保存适配器参数和配置，恢复时还需要匹配的基座。
- 示例清单锁定基座 v1、分词器 v1、模板 v1、适配器 v2。训练时核对目标层及可训练参数，留存数据和配置摘要、更新日志、耗时及峰值内存。
- 保存前输入探针 [10,11,12]，贪心解码一个词元，输出 [13]。新进程核对版本和文件摘要后，按相同精度与解码再次得到 [13]。本例要求逐项相同，故这条探针通过。缺记录则待核，结果不同则停下排查。一个探针不能覆盖所有输入。
- ▸ 工程选读：训练与重载需要哪些文件？
  - 下列命令仅展示依赖顺序。本页不提供三个脚本、数据文件、配置与模型产物，无法据此独立训练或重载。数据阶段拒绝超出 256 词元的样本并检查监督边界。训练前另核对版本、内存和目标模块。保存后另起进程评测。权重下载大小不能代替训练峰值。
  - 原方案选用 `HuggingFaceTB/SmolLM2-135M-Instruct` 的 `12fd25f77366fa6b3b4b768ec3050bf629380bac` 版本。候选环境为 PyTorch 2.5.1、Transformers 4.46.3、PEFT 0.13.2、Accelerate 1.1.1，未实测兼容性。
  - CPU 练习暂定可用内存至少 4 GiB 才启动，不保证峰值够用。核对来源簇和全部数据，标准化相似度达到 0.9 的样本暂停复查。低于阈值也要人工查同源改写。
  - 目标层有一个未命中或可训练元素为零就停止。每次读一条，累计四条更新一次，尾批按实际条数归一化。留存反向传播、更新与保存日志。量化训练需另立方案。
  - 💻 代码（1 行） <!-- markmap: fold -->
    - ```text
      python data.py --data dataset/train.jsonl dataset/dev.jsonl dataset/test.jsonl --tokenizer .runtime/tokenizer --report .runtime/data-report.json
      ```
  - 💻 代码（1 行） <!-- markmap: fold -->
    - ```text
      python train.py --config config.json --data dataset/train.jsonl --output .runtime/adapter
      ```
  - 💻 代码（1 行） <!-- markmap: fold -->
    - ```text
      python evaluate.py --config config.json --adapter .runtime/adapter --output .runtime/comparison.json
      ```

## 3. 同样四题，只换一个条件会怎样？ <!-- #_2 -->
- 用开发集选定提示和适配器。打开留出题前约定，四题严格正确率至少 75%，严格超过两条基线，另测的两道通用题不能退步。
- 固定基座、模板、验收题、评分和贪心解码。原方案只列允许动作。强提示仅补充类型与动作的映射。LoRA 沿用原提示，仅加载适配器。相对原方案各改一项。直接比较后两列可选路线，不能单独归因。
- 📊 表：验收题 ｜ 正解 ｜ 原方案 ｜ 强提示 ｜ LoRA
  - E1 power ｜ P ｜ P ｜ P ｜ P
  - E2 display ｜ P ｜ C ｜ P ｜ C
  - E3 noise ｜ M ｜ M ｜ M ｜ M
  - E4 network ｜ C ｜ P ｜ P ｜ C
- 设输出格式都合格，按动作完全匹配计分。原方案对 E1、E3，得 2/4 = 50%。强提示修好 E2，LoRA 修好 E4，各得 3/4 = 75%。通用题三路均为 2/2。LoRA 仍错 E2，未超过强提示，任务门未过。
- 三路共答 3 × (4 + 2) = 18 次。提示加长要算输入开销，适配器另有训练与存储成本。实际词元数、时间、峰值和其他任务表现未知。
- Python 3 按表中列顺序拼接四个动作。逐题相等计 1 分，先数答对数，再比较门槛。只重放虚构答案，不加载模型。
- 💻 代码（python，10 行）
  - ```python
    gold = "PPMC"
    runs = ["PCMP", "PPMP", "PCMC"]
    assert all(len(row) == len(gold) for row in runs)
    scores = [sum(a == b for a, b in zip(row, gold)) for row in runs]
    base, prompt, lora = scores
    general = [2, 2, 2]
    enough = lora / len(gold) >= 0.75
    better = lora > max(base, prompt)
    stable = general[2] >= max(general[:2])
    print(scores, enough, better, stable, enough and better and stable)
    ```
  - 运行结果
    - ```text
      [2, 3, 3] True False True False
      ```
- 四个判断依次是达到比例、超过基线、通用题未退、任务整体通过。脚本只核对任务记录。要判定交付，还需数据与重载证据。

## ✅ 检查点 <!-- #checkpoint -->
- 1\. 若三路依次答对 1、2、3 道，通用题不变，重载记录缺失，能交付吗？若补回记录，保存前输出 13，新进程却得到 14，又如何判？
- 2\. 若在同一组留出题上反复修改提示再选最高分，还能直接报告最终成绩吗？
- 3\. 复习：标签字段存在，但动作错误，能算严格正确吗？回看[05 的验收条件](05-微调与LoRA.md#second-batch-lora)。
- 4\. 用一两句话总结本页三道门。
- ▸ 答案与解析
  - 1\. 3/4 = 75%，且 3 大于 1 和 2，通用题不退，任务门通过。重载证据不足，整体验收待核。补回后 13 与 14 不同，重载失败，即使任务过关也不能交付。
  - 2\. 这些题已参与选择，应另用独立题评估。
  - 3\. 不能。格式合格仍可能选错动作。
  - 4\. 参考：先核对来源与标签，再验版本和重载，最后同题比较新旧方案与通用能力。必含数据、重载、基线与回归。

## 复核与下一步 <!-- #_3 -->
- 保留逐题失败与未知项。顺读 [02c](02c-为什么都是Decoder-only.md) 时，再看为何训练可同时预测多个位置。要核查运行资源，可直达[06 的显存估算](06-推理优化.md#_4)。
