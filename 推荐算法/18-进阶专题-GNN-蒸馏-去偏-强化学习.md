---
title: "18 · 进阶专题：GNN、蒸馏、去偏与强化学习"
url: "推荐算法/18-进阶专题-GNN-蒸馏-去偏-强化学习.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 18 · 进阶专题：GNN、蒸馏、去偏与强化学习

## 推荐算法 / 18

## 换图、蒸馏、去偏，分别在改哪一层问题？

## 按数据关系、部署成本、日志偏差和长期目标查专题，保留原图与代码。

## 能把当前问题接到相应专题，不把方法名单当必需组合。

## 进阶选修 ｜ 建议至少学完第 8、12 节再来

## 这一节是六个独立的小专题，可以只挑感兴趣的看，互相不依赖。

## 一句话 <!-- markmap: fold --> <!-- #_1 -->
- 这六个专题是「从会用到精通」的分水岭：图神经网络、Swing 共现、知识蒸馏（让大模型的能力装进小模型）、因果去偏（对抗数据里的谎言）、强化学习（优化长期而非单次）、LLM 特征工厂（用离线文本特征补充物品表示）。

## 专题一：图神经网络召回（LightGCN） <!-- markmap: fold --> <!-- #lightgcn -->
- 换个视角：交互矩阵其实是一张图 <!-- markmap: fold --> <!-- #_2 -->
  - 🖼 图：看橙色虚线：GNN 能把“我没直接点过 i3”之外的两跳、三跳协同信号也纳入表示学习；这正是它比只看直接交互更丰富的地方。 <!-- markmap: fold --> <!-- fig: 18-进阶专题-GNN-蒸馏-去偏-强化学习-01 -->
    - 说明：用户和物品组成的二部图，以及两跳间接兴趣
  - 协同过滤只用了 1 跳信息（直接交互）。GNN 把 2 跳、3 跳的「间接协同信号」也显式地用上了。
- LightGCN：把 GCN 里没用的东西全砍掉 <!-- markmap: fold --> <!-- #lightgcn-gcn -->
  - 何向南团队 2020 年的经典工作。做了一个大胆的实验：把标准 GCN 的特征变换矩阵 W 和非线性激活都删掉，效果反而更好。
  - 为什么？推荐场景的输入只有 ID Embedding（没有丰富的节点特征），复杂的变换只会过拟合。
  - 剩下的唯一操作：邻居平均（消息传递）
  - $$e_u^{(k+1)} = \sum_{i \in N(u)} \frac{1}{\sqrt{|N(u)|}\sqrt{|N(i)|}} e_i^{(k)}$$
  - 人话翻译：
  - 第 k+1 层的用户向量 = 他交互过的所有物品的第 k 层向量的加权平均。物品同理。做 K 层，就吸收了 K 跳以内的邻居信息。最终表示 = 各层的平均（既有自己，也有 1 跳、2 跳邻居的信息）。
  - 💻 代码（20 行） <!-- markmap: fold -->
    - ```text
      import torch, torch.nn as nn

      class LightGCN(nn.Module):
          def __init__(self, n_users, n_items, k=64, n_layers=3):
              super().__init__()
              self.n_users, self.n_items, self.n_layers = n_users, n_items, n_layers
              self.emb = nn.Embedding(n_users + n_items, k)
              nn.init.normal_(self.emb.weight, std=0.1)

          def propagate(self, norm_adj):
              """norm_adj: 归一化的邻接稀疏矩阵 (U+I, U+I)"""
              x = self.emb.weight
              outs = [x]
              for _ in range(self.n_layers):
                  x = torch.sparse.mm(norm_adj, x)   # 一层 = 一次邻居平均
                  outs.append(x)
              final = torch.stack(outs, dim=0).mean(0)     # 各层取平均
              return final[:self.n_users], final[self.n_users:]

          # 训练：用第 5 节的 BPR loss，users/items 向量点积打分
      ```
- 什么时候值得用 GNN <!-- markmap: fold --> <!-- #gnn -->
  - 📊 表：情况 ｜ 建议 <!-- markmap: fold -->
    - 数据极稀疏（每用户交互 \< 10 次）｜建议：✅ 多跳信息收益大
    - 有社交关系（好友、关注）｜建议：✅ 图天然表达这种结构
    - 数据充足、行为丰富｜建议：收益不明显，SASRec/双塔通常更划算
    - 物品每天大量更新｜建议：❌ 图要频繁重建，工程代价大
  - 现实定位：LightGCN 是常用的图协同过滤 baseline 之一；工业界通常把它当召回的其中一路，而不是主力。

## 专题二：Swing —— 一种基于共现结构的 i2i 方法 <!-- markmap: fold --> <!-- #swing-i2i -->
- 第 4 节的 ItemCF 有个弱点：共现统计容易被「巧合」污染。两个物品被同一批人点过，可能只是因为它们都在同一个活动页上。
- 阿里 Swing 的洞察：如果多对用户都同时点了物品 i 和 j，且这些用户之间的重合度低（来自不同圈子），那 i 和 j 才是真的相关。
- 本节采用与下方代码一致的简化约定：不同用户的无序对，每对只计一次。$U_i$ 是点过物品 $i$ 的用户集合，$I_u$ 是用户 $u$ 点过的物品集合：
- $$\text{sim}(i,j) = \sum_{\substack{\{u,v\}\subseteq U_i\cap U_j\\|\{u,v\}|=2}} \frac{1}{\alpha + |I_u \cap I_v|}$$
- 人话翻译：
- 对每一对不同且同时点过 i、j 的用户 {u, v}（不计自身配对，也不把 {v, u} 再算一次）：如果 u 和 v 的整体行为很像（$|I_u \cap I_v|$ 大）→ 他们可能只是同一个小圈子，证据打折；如果 u 和 v 八竿子打不着却都点了 i 和 j → 强证据，i 和 j 是真相关。
- 名字的由来：u、i、v、j 四个节点构成一个「秋千（Swing）」形状的结构。
- 取 $\alpha=1$：只有一个共同用户、且 $I_u=\{i,j\}$ 时，凑不出两个不同用户，得分为 0；有两个共同用户且 $I_u=I_v=\{i,j\}$ 时，只有一对，得分为 $1/(1+2)=1/3$。这对应代码的 len(common) \< 2 和 combinations(common, 2)。若改为枚举不同用户的有序对，第二例会计两次、得到 $2/3$，不能直接当作本节的同一计分约定。
- 本例省略了活跃用户权重、方向性的物品归一化和采样等实现变体；这些会改变权重、对称性或参与计数的集合，不能把这段简化代码视为完整的工业实现。
- 💻 代码（23 行） <!-- markmap: fold -->
  - ```text
    from itertools import combinations
    from collections import defaultdict

    def swing(user_items, alpha=1.0, top_k=20):
        # 反向索引：物品 → 点过它的用户集合
        item_users = defaultdict(set)
        for u, items in user_items.items():
            for i in items:
                item_users[i].add(u)
        user_set = {u: set(items) for u, items in user_items.items()}

        sim = defaultdict(lambda: defaultdict(float))
        for i, j in combinations(item_users, 2):
            common = item_users[i] & item_users[j]
            if len(common) < 2:
                continue
            for u, v in combinations(common, 2):
                overlap = len(user_set[u] & user_set[v])
                w = 1.0 / (alpha + overlap)
                sim[i][j] += w
                sim[j][i] += w
        return {i: dict(sorted(s.items(), key=lambda x: -x[1])[:top_k])
                for i, s in sim.items()}
    ```
- 注意：复杂度是 O(物品对 × 用户对)，全量算不动。工业实现要做用户采样（每个物品对最多采 N 对用户）+ 分布式计算。
- Swing 在阿里系产品长期是「买了又买」「看了又看」的主力算法，鲁棒性显著好于朴素 ItemCF。

## 专题三：知识蒸馏 —— 大模型的能力装进小模型 <!-- markmap: fold --> <!-- #_3 -->
- 为什么推荐系统特别需要蒸馏 <!-- markmap: fold --> <!-- #_4 -->
  - 第 6 节说过：粗排必须比精排快 10 倍，但要「尽可能像精排」。第 15 节说过：推理延迟是生命线。
  - 蒸馏就是同时满足这两者的标准答案。
  - 🖼 图：蒸馏的全部形状就是这一根箭头：大模型把自己的打分往下传给小模型。该看的是这根箭头只存在于离线 —— 线上真正被调用的只有底下那个学生模型，教师再大也不占线上的延迟预算。这正是「粗排既要比精排快 10 倍、又要尽可能像精排」这个矛盾要求的标准解法。 <!-- markmap: fold --> <!-- fig: 18-进阶专题-GNN-蒸馏-去偏-强化学习-02 -->
    - 说明：知识蒸馏的师生结构：离线的精排大模型当教师，把打分当作学习目标传给线上的粗排小模型学生
- 为什么学「教师的分数」比学「真实标签」好？ <!-- markmap: fold --> <!-- #_5 -->
  - 真实标签只有 0 和 1，信息量很少。教师的打分是连续的、带排序信息的：
  - 💻 代码（4 行） <!-- markmap: fold -->
    - ```text
      真实标签：   A=1   B=0   C=0     ← B 和 C 看起来一样差
         教师打分：   A=0.9 B=0.4 C=0.05  ← 其实 B 远比 C 好！

         学生从教师那里学到了"B 和 C 的差别"——这是标签里没有的暗知识 (Dark Knowledge)
      ```
- 推荐系统蒸馏的三种姿势 <!-- markmap: fold --> <!-- #_6 -->
  - 📊 表：姿势 ｜ 做法 ｜ 用在哪 <!-- markmap: fold -->
    - 分数蒸馏 (pointwise)｜做法：学生拟合教师的 logit（MSE）；用在哪：最简单，粗排蒸馏的起点
    - 排序蒸馏 (listwise) ｜做法：学生学教师对候选列表的排序，而不是绝对分；用在哪：更符合粗排职责（一致性）
    - 特征/表示蒸馏｜做法：学生的中间层学习教师的中间层；用在哪：Embedding 压缩
  - 💻 代码（15 行） <!-- markmap: fold -->
    - ```text
      import torch
      import torch.nn.functional as F

      def ranking_distill_loss(student_logits, teacher_logits, temperature=2.0):
          """
          Listwise 蒸馏：把两边的打分都 softmax 成"列表上的分布"，
          然后让学生的分布逼近教师的分布（KL 散度）
          student_logits/teacher_logits: (B, N) 同一批候选在两个模型下的分
          """
          t = F.softmax(teacher_logits / temperature, dim=-1)
          s = F.log_softmax(student_logits / temperature, dim=-1)
          return F.kl_div(s, t, reduction="batchmean") * temperature ** 2

      # 总损失 = 真实标签损失 + λ × 蒸馏损失
      # loss = F.binary_cross_entropy_with_logits(student_logits, labels) + 0.5 * ranking_distill_loss(student_logits, teacher_logits)
      ```
  - 2026 视角：蒸馏正在变得更重要——生成式大模型（第 14 节）效果好但太贵，「大模型离线打分 → 蒸馏成轻量模型上线」是当前最现实的落地路径之一（如 MLP 蒸馏生成式推荐的研究方向）。

## 专题四：因果与去偏 —— 对抗数据里的谎言 <!-- markmap: fold --> <!-- #_7 -->
- 第 12 节讲了曝光偏差的存在，这里讲怎么定量地纠正它。
- 核心工具：IPS（逆倾向得分加权） <!-- markmap: fold --> <!-- #ips -->
  - 问题：热门物品被曝光的机会大 → 训练数据里它们的样本多 → 模型进一步偏向它们。
  - N 是目标用户—物品对总数，D 是已观测对子集，ℓ 是损失，p 是对应的日志观测概率。观测指示量除以概率的期望为 1；IPS 用它估计目标总体的平均损失。
  - $$\widehat L_{IPS}=\frac1N\sum_{(u,i)\in D}\frac{\ell_{ui}}{p_{ui}},\qquad\widehat L_{SNIPS}=\frac{\sum_{(u,i)\in D}\ell_{ui}/p_{ui}}{\sum_{(u,i)\in D}1/p_{ui}}$$
  - 例如 N=10，只看到两对，损失为 1、0，概率为 0.2、0.5。直接平均是 0.5；IPS 是 5/10=0.5，SNIPS 是 5/(5+2)≈0.714。SNIPS 用权重和归一化，有限样本下不保证无偏。
  - 💻 代码（python，8 行）
    - ```python
      import numpy as np
      logged_propensity = np.array([0.2, 0.5])
      loss = np.array([1.0, 0.0])
      if not np.all(np.isfinite(logged_propensity) & (logged_propensity > 0) & (logged_propensity <= 1)):
          raise ValueError("需要正且有限的日志概率")
      w = 1.0 / logged_propensity
      print(float((w * loss).sum() / 10))
      print(float((w * loss).sum() / w.sum()))
      ```
  - 小概率带来大权重。截断只会用偏差换方差，不能恢复零支持的项；全库曝光份额不是给定上下文的观测概率。
  - 双重稳健（DR）先对全部目标对预测损失 m，再用观测行按概率修正预测残差：
  - $$\widehat L_{DR}=\frac1N\left(\sum_{(u,i)\in\mathcal U}m_{ui}+\sum_{(u,i)\in D}\frac{\ell_{ui}-m_{ui}}{p_{ui}}\right)$$
  - 𝒰 为目标对集合。若上例预测都是 0.5，预测和为 5，修正量为 0.5/0.2−0.5/0.5=1.5，结果为 0.65。正支持与条件可识别性仍然必要。[依据：Schnabel 等](<https://proceedings.mlr.press/v48/schnabel16.html>) · [Dudík 等](<https://arxiv.org/abs/1103.4601>)
- 无偏数据：最贵但最干净的解法 <!-- markmap: fold --> <!-- #_8 -->
  - [第 13 章](13-4.md)介绍带概率的随机日志。采集比例取决于风险和精度，没有通用配额。
  - 🖼 图：历史日志可用于学表示，随机日志可用于检查有覆盖的候选。图中流量配比仅为示意。 <!-- markmap: fold --> <!-- fig: 18-进阶专题-GNN-蒸馏-去偏-强化学习-03 -->
    - 说明：有偏大数据与无偏小数据联合训练：大数据学表示，小数据校准偏差
  - 实用主义总结：中小团队优先做「位置偏差建模」（第 12 节，收益大成本低），IPS 类方法在评估（Off-Policy Evaluation）里比在训练里更常用。

## 专题五：强化学习 —— 优化长期价值 <!-- markmap: fold --> <!-- #_9 -->
- 为什么点击率模型天然短视 <!-- markmap: fold --> <!-- #_10 -->
  - 💻 代码（6 行） <!-- markmap: fold -->
    - ```text
      精排优化的是：这一次曝光的点击概率
         产品要的是：  用户三个月后还在不在

         两者可能冲突：
           标题党 → 这次点击率高 ✅ → 用户长期反感流失 ❌
           深度长文 → 这次点击率低 ❌ → 用户长期信任留存 ✅
      ```
  - 强化学习的视角：推荐是序列决策——每次推荐是一个动作，用户的长期活跃是累计奖励。
  - 💻 代码（4 行） <!-- markmap: fold -->
    - ```text
      状态 s   = 用户当前的兴趣状态（历史行为、疲劳度、会话上下文）
         动作 a   = 推荐哪批内容
         奖励 rₜ  = 第 t 步的即时反馈（如点击或时长）
         回报 Gₜ  = rₜ + γ·rₜ₊₁ + γ²·rₜ₊₂ + …
         目标     = max E[ Σ γᵗ·rₜ ]   ← 不是 max 单次 r！
      ```
- 现实中的三大拦路虎 <!-- markmap: fold --> <!-- #_11 -->
  - 📊 表：难题 ｜ 说明 <!-- markmap: fold -->
    - 不能在线试错｜说明：游戏可以死一万次重来，推荐每次坏动作都伤害真实用户 → 只能离线 RL（Off-Policy），从历史日志学
    - 动作空间巨大｜说明：从 1 亿物品里选 10 个 = 天文数字的组合动作
    - 奖励稀疏且延迟｜说明：「三个月后还留存」这个奖励信号要等三个月
- 工业界实际在用的形态（务实版） <!-- markmap: fold --> <!-- #_12 -->
  - 1\. YouTube 的 Top-K REINFORCE（2019）：策略梯度 + 重要性采样纠偏，用于召回。是最著名的成功案例
  - 2\. 奖励塑形：不等三个月，用「会话深度」「次日回访」这类中期代理指标当奖励
  - 3\. 保守离线 RL：限制新策略不能离旧策略（日志策略）太远（类似 PPO 的约束思想）
  - 4\. RLHF/DPO 进推荐（2025+）：生成式推荐（第 14 节的 OneRec）直接借用 LLM 的偏好对齐技术——把「用户真实选了 A 没选 B」当偏好对，做 DPO
  - 给初学者的定位：RL 推荐是「效果上限最高、落地难度也最高」的方向。面试中能讲清「为什么点击率模型短视 + 离线 RL 为什么难」就已经超过大多数人。

## 专题六（彩蛋）：LLM 特征工厂 —— 用离线文本特征补充物品表示 <!-- markmap: fold --> <!-- #llm-2026 -->
- 第 14 节提过「LLM 四种用法里最实用的是当特征工厂」。这里给出能直接抄的操作流程：
- 🖼 图：重点在那个「离线」二字：LLM 只在物品入库时跑一次，线上全程不调用大模型，所以成本和延迟都可控，一次产出还能同时喂给召回、精排和语义 ID。 <!-- markmap: fold --> <!-- fig: 18-进阶专题-GNN-蒸馏-去偏-强化学习-04 -->
  - 说明：LLM 特征工厂流水线：离线批量打标签，产出特征供三处使用
- 为什么它性价比高：- 离线计算，不影响线上延迟；每个物品只算一次 - 直接命中推荐系统最大的痛点之一：物品冷启动（第 13 节） - 不用改任何架构，标签当普通类别特征喂进现有模型 - 比人工运营打标签便宜几个数量级，且覆盖率 100%
- 三个实操注意：1. 让 LLM 输出受控词表（在 prompt 里给出候选标签列表让它选），否则标签会发散到无法当特征用 2. 抽样人工审核（1%），LLM 会有系统性的偏差（如把所有东西都标「高性价比」） 3. 用 Embedding 时注意降维（768 维太大，PCA/SVD 到 64 维再入模型）

## 这一章连到哪里 <!-- markmap: fold --> <!-- #xref -->
- ▸ 展开查看站内去向 <!-- markmap: fold -->
  - 📊 表：去哪 ｜ 为什么 <!-- markmap: fold -->
    - 强化学习 14｜为什么：专题五的展开版：离线 RL 为什么难、动作空间怎么压、什么时候真的该上 RL
    - 上线之后 13｜为什么：专题四的完整版：倾向得分怎么估、SNIPS / Doubly Robust 为什么能压住方差
    - 上线之后 18｜为什么：专题三的落地账：蒸馏在降本清单里排最后一位——先 profile、缓存、请求分级，那三步就能拿 70% 收益

## ✅ 检查点 <!-- markmap: fold --> <!-- #_13 -->
- 1\. LightGCN 相比标准 GCN 删掉了什么？为什么删掉反而更好？
- 2\. Swing 比 ItemCF 强在哪？「秋千结构」指什么？
- 3\. 为什么蒸馏时学「教师的分数」比学「真实标签」信息量大？
- 4\. IPS 的直觉是什么？它的致命弱点和缓解方法？
- 5\. 为什么推荐里的强化学习只能用离线 RL？
- 6\. LLM 特征工厂为什么是「性价比之王」？（说出三个理由）
- ▸ 答案与解析 <!-- markmap: fold -->
  - 1\. 删掉了特征变换矩阵 W 和非线性激活，只留邻居平均。因为推荐输入只有 ID Embedding，没有丰富节点特征，复杂变换只会过拟合。2. Swing 检查「同时点过 i、j 的用户对」之间的重合度：来自不同圈子的用户对是强证据，同一小圈子的证据打折。u-i-v-j 四节点构成秋千形状。它对「碰巧被同一批人点过」的噪声更鲁棒。3. 真实标签只有 0/1；教师的连续打分包含「负样本之间谁更好」的排序信息（暗知识）。4. 每条样本按「被观测到的概率」的倒数加权，让冷门样本代表它背后没被观测的同类。弱点是倾向得分接近 0 时权重爆炸（方差大）；缓解：截断、自归一化 SNIPS、Doubly Robust。5. 在线试错会伤害真实用户，不能像游戏一样死一万次重来，只能从历史日志（旧策略产生的数据）学习。6. 离线计算不碰线上延迟、直接解决物品冷启动、不改架构即可接入现有系统（外加：比人工标注便宜且全覆盖）。

## 本节回顾 <!-- markmap: fold --> <!-- #_14 -->
- 走神救援
- 先记住这几件事
- 图方法、蒸馏、去偏和强化学习各自修复不同问题，不是一条必须叠加的升级链。
- 先用已有基线找出瓶颈，再选择对应专题做独立实验。
- 复杂方法仍受数据偏差、计算成本与反馈质量限制，不能跳过评测。
- 使用模型生成特征时限定输出范围，并抽查错误和系统性偏差。
- 下一步：[16 · 实战项目](16-实战项目.md)，或选做[新闻推荐挑战](19-挑战项目A-新闻推荐-时效性生死时速.md)。
- 如想继续看工业专题，可选读[超长行为序列](18b-超长行为序列.md)、[多场景与跨域推荐](18c-多场景与跨域推荐.md)或[稀疏 Embedding 工程](18d-稀疏Embedding工程.md)。
