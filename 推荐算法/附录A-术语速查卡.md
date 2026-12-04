---
title: "附录 A · 术语速查卡"
url: "推荐算法/附录A-术语速查卡.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 附录 A · 术语速查卡

## 推荐算法 / 附录A

## 术语卡住时，先查架构、指标还是偏差？

## 沿原九类速查表查同一名词的英文和解释，再回正文核对条件。

## 能按问题定位术语类别，保留原完整术语表。

## 用法：看到不懂的词就 Ctrl+F 搜这一页。不要通读，那是浪费时间。

## 架构类 <!-- markmap: fold --> <!-- #_1 -->
- 📊 表：术语 ｜ 英文 ｜ 人话解释 <!-- markmap: fold -->
  - 召回｜英文：Retrieval / Matching；人话解释：从上亿物品里快速捞出几千个候选。求全不求准
  - 粗排｜英文：Pre-Ranking；人话解释：用小模型把几千个砍到几百个，给精排减负
  - 精排｜英文：Ranking；人话解释：用大模型精确打分，全系统最核心的环节
  - 重排｜英文：Re-Ranking；人话解释：调整最终列表：打散、多样性、去重、塞广告
  - 多路召回｜英文：Multi-channel Retrieval；人话解释：同时跑几十路不同逻辑的召回，各管一个角度
  - 兜底｜英文：Fallback；人话解释：出错时返回的保底结果（通常是热门榜）
  - 降级｜英文：Degradation；人话解释：系统压力大时主动简化流程（如跳过精排）
  - 链路一致性｜英文：Consistency；人话解释：各层优化目标是否对齐，不一致会导致好物品被误杀

## 数据类 <!-- markmap: fold --> <!-- #_2 -->
- 📊 表：术语 ｜ 英文 ｜ 人话解释 <!-- markmap: fold -->
  - 显式反馈｜英文：Explicit Feedback；人话解释：用户明说的偏好：评分、点赞、点踩
  - 隐式反馈｜英文：Implicit Feedback；人话解释：从行为推断的偏好：点击、播放、购买
  - 交互矩阵｜英文：Interaction Matrix；人话解释：用户 × 物品的大表，99.99% 是空的
  - 稀疏性｜英文：Sparsity；人话解释：矩阵里有值的格子占比极低
  - 长尾｜英文：Long Tail；人话解释：少数物品占大部分流量，大量物品几乎无人问津
  - 冷启动｜英文：Cold Start；人话解释：新用户/新物品没有数据，推不了
  - 数据泄漏｜英文：Data Leakage；人话解释：用未来信息训练，离线好看上线暴死
  - 特征穿越｜英文：Feature Leakage；人话解释：用了预测时刻拿不到的特征，同上
  - 样本拼接｜英文：Sample Joining；人话解释：把曝光日志和后续的点击/转化关联起来
  - 特征快照｜英文：Feature Snapshot；人话解释：把在线推理时实际用的特征值原样存下来

## 算法类 <!-- markmap: fold --> <!-- #_3 -->
- 📊 表：术语 ｜ 英文 ｜ 人话解释 <!-- markmap: fold -->
  - 协同过滤｜英文：Collaborative Filtering (CF)；人话解释：靠「大家的行为」推荐，不看物品内容
  - UserCF｜英文：User-based CF；人话解释：和你像的人喜欢啥就推啥
  - ItemCF｜英文：Item-based CF；人话解释：你喜欢的东西像啥就推啥
  - 矩阵分解｜英文：Matrix Factorization (MF)；人话解释：把大矩阵拆成用户向量 × 物品向量
  - Embedding｜英文：嵌入 / 向量表示；人话解释：用一串数字代表一个东西，相似的东西数字也相近
  - 隐向量 / 隐因子｜英文：Latent Factor；人话解释：同上，MF 语境下的叫法
  - BPR｜英文：Bayesian Personalized Ranking；人话解释：不预测分数，只学「正样本分 \> 负样本分」
  - ALS｜英文：Alternating Least Squares；人话解释：交替固定一边求另一边，MF 的一种解法
  - FM｜英文：Factorization Machine；人话解释：用隐向量点积表示任意两特征的交叉权重
  - 双塔｜英文：Two-Tower / DSSM；人话解释：用户塔和物品塔分开算，最后点积。召回标配
  - DIN｜英文：Deep Interest Network；人话解释：用注意力让用户表示随候选物品而变
  - MMoE｜英文：Multi-gate Mixture-of-Experts；人话解释：多专家+门控，解决多目标任务冲突
  - SASRec｜英文：Self-Attentive Seq Rec；人话解释：用因果注意力做下一项预测的序列推荐基线；效果依赖数据与协议
  - Semantic ID｜英文：语义 ID；人话解释：把物品 ID 换成有层次含义的码字序列
  - HSTU｜英文：Hierarchical Seq Transduction Unit；人话解释：Meta 的生成式推荐架构，首次展示 Scaling Law

## 训练类 <!-- markmap: fold --> <!-- #_4 -->
- 📊 表：术语 ｜ 英文 ｜ 人话解释 <!-- markmap: fold -->
  - Pointwise｜英文：—；人话解释：逐个样本预测分数（用 MSE/LogLoss）
  - Pairwise｜英文：—；人话解释：学两个样本谁更好（用 BPR）
  - Listwise｜英文：—；人话解释：优化整个列表的排序
  - 负采样｜英文：Negative Sampling；人话解释：从没交互的物品里采一些当负样本
  - In-batch 负采样｜英文：—；人话解释：同批次里其他人的正样本当我的负样本
  - LogQ 校正｜英文：LogQ Correction；人话解释：修正 in-batch 负采样中热门物品被过度惩罚
  - 困难负样本｜英文：Hard Negative；人话解释：长得像正样本但其实是负的，训练价值高
  - 蒸馏｜英文：Distillation；人话解释：大模型当老师教小模型，用于粗排/推理加速
  - 多目标｜英文：Multi-task；人话解释：同时预估点击、时长、点赞等多个目标
  - 正则化｜英文：Regularization；人话解释：限制模型复杂度，防止死记硬背（过拟合）
  - 过拟合｜英文：Overfitting；人话解释：训练集完美、测试集拉胯
  - 增量训练｜英文：Incremental Training；人话解释：在昨天的模型上用新数据继续训

## 指标类 <!-- markmap: fold --> <!-- #_5 -->
- 📊 表：术语 ｜ 全称 ｜ 人话解释 <!-- markmap: fold -->
  - CTR｜全称：Click-Through Rate；人话解释：点击率 = 点击数 / 曝光数
  - CVR｜全称：Conversion Rate；人话解释：转化率 = 转化数 / 点击数
  - AUC｜全称：Area Under ROC Curve；人话解释：随机取一正一负，正样本分更高的概率
  - GAUC｜全称：Group AUC；人话解释：按用户分组算 AUC 再加权平均 推荐更该看这个
  - LogLoss｜全称：对数损失；人话解释：概率预测的准确度，需要校准时看它
  - Recall@K｜全称：召回率；人话解释：相关物品有多少被召回进前 K 个
  - Precision@K｜全称：准确率；人话解释：前 K 个里有多少是相关的
  - NDCG@K｜全称：Normalized DCG；人话解释：考虑位置折损的排序质量，0\~1
  - HitRate@K｜全称：命中率；人话解释：前 K 个里有没有命中（0 或 1）
  - MRR｜全称：Mean Reciprocal Rank；人话解释：第一个正确答案位置的倒数的平均
  - Coverage｜全称：覆盖率；人话解释：推荐结果覆盖了多少比例的物品库
  - ILD｜全称：Intra-List Diversity；人话解释：列表内两两不相似度的平均
  - Novelty｜全称：新颖度；人话解释：可用列表中物品的平均自信息 −log₂ p(i)，越高越新颖；p(i) 的参考分布需说明
  - Serendipity｜全称：惊喜度；人话解释：「意外但相关」的程度
  - PSI｜全称：Population Stability Index；人话解释：特征分布漂移的度量

## 实验类 <!-- markmap: fold --> <!-- #_6 -->
- 📊 表：术语 ｜ 英文 ｜ 人话解释 <!-- markmap: fold -->
  - A/B 实验｜英文：A/B Test；人话解释：随机分两组跑不同策略，比较指标
  - AA 测试｜英文：A/A Test；人话解释：两组跑一样的策略，验证分流系统没 bug
  - 分层实验｜英文：Layered / Overlapping Experiments；人话解释：不同层的实验共用流量，层间正交
  - 护栏指标｜英文：Guardrail Metric；人话解释：不能跌的底线指标（延迟、举报率、多样性）
  - 核心指标｜英文：North Star Metric；人话解释：决定上不上线的指标（留存、时长）
  - 反转实验｜英文：Holdback / Reverse Test；人话解释：全量后留 1-5% 跑老策略，观察长期效应
  - 偷看结果｜英文：Peeking；人话解释：每天看一眼一显著就停，会让假阳性率飙升 ❌
  - MDE｜英文：Minimum Detectable Effect；人话解释：最小可检测提升，用来算需要多少样本
  - 统计功效｜英文：Statistical Power；人话解释：真有效果时能检测出来的概率（通常取 0.8）
  - 新奇效应｜英文：Novelty Effect；人话解释：新东西前几天天然指标好，之后回落

## 偏差类（面试爱问） <!-- markmap: fold --> <!-- #_7 -->
- 📊 表：术语 ｜ 英文 ｜ 人话解释 <!-- markmap: fold -->
  - 热门偏置｜英文：Popularity Bias；人话解释：越热门越被推，越被推越热门
  - 位置偏差｜英文：Position Bias；人话解释：排第 1 位天然点击率高，和内容无关
  - 曝光偏差｜英文：Exposure Bias；人话解释：数据里只有系统推过的东西，没推过的没标签
  - 选择偏差｜英文：Selection Bias；人话解释：训练样本不能代表真实分布
  - 反馈循环｜英文：Feedback Loop；人话解释：推荐→点击→训练→推得更窄，自我强化
  - 信息茧房｜英文：Filter Bubble；人话解释：只看到自己喜欢的，信息世界越来越窄
  - 回音室｜英文：Echo Chamber；人话解释：只看到同类观点，观点极化
  - 幸存者偏差｜英文：Survivorship Bias；人话解释：只统计留下的用户，流失的没算进来
  - 延迟反馈｜英文：Delayed Feedback；人话解释：转化可能几天后才发生，当时只能先标负样本

## 工程类 <!-- markmap: fold --> <!-- #_8 -->
- 📊 表：术语 ｜ 英文 ｜ 人话解释 <!-- markmap: fold -->
  - ANN｜英文：Approximate Nearest Neighbor；人话解释：近似最近邻检索，牺牲一点精度换大量速度
  - HNSW｜英文：Hierarchical Navigable Small World；人话解释：多层图索引，目前 ANN 的主流方案
  - IVF｜英文：Inverted File Index；人话解释：先聚类再只搜相关的簇
  - PQ｜英文：Product Quantization；人话解释：把向量压缩成几个字节，省内存
  - Faiss｜英文：—；人话解释：Meta 的向量检索库，工业标准
  - 特征平台｜英文：Feature Store；人话解释：保证离线训练和在线服务用同一份特征
  - Training-Serving Skew｜英文：训练服务偏差；人话解释：离线和在线特征计算不一致导致效果差
  - 参数服务器｜英文：Parameter Server；人话解释：把巨大的 Embedding 表分片存到多台机器
  - QPS｜英文：Queries Per Second；人话解释：每秒请求数
  - P99 延迟｜英文：—；人话解释：99% 的请求在这个时间内完成（比平均值有用得多）
  - 影子流量｜英文：Shadow Traffic；人话解释：新模型跑真实流量但结果不展示，只观察
  - 灰度｜英文：Canary Release；人话解释：先给小比例用户上线，观察后再全量
  - 一致性校验｜英文：Consistency Check；人话解释：用线上真实请求跑离线模型，对比打分是否一致

## 探索类 <!-- markmap: fold --> <!-- #_9 -->
- 📊 表：术语 ｜ 英文 ｜ 人话解释 <!-- markmap: fold -->
  - E&E｜英文：Explore & Exploit；人话解释：探索与利用的权衡
  - 利用｜英文：Exploit；人话解释：推模型认为最好的，短期收益高
  - 探索｜英文：Explore；人话解释：推不确定的，短期可能亏但换来信息
  - 多臂老虎机｜英文：Multi-Armed Bandit；人话解释：E&E 问题的经典建模
  - ε-greedy｜英文：—；人话解释：以 ε 的概率随机探索，其余选最优
  - UCB｜英文：Upper Confidence Bound；人话解释：给试得少的物品加不确定性奖励
  - Thompson Sampling｜英文：汤普森采样；人话解释：从收益分布里采样再排序，探索自适应
  - Contextual Bandit｜英文：上下文老虎机；人话解释：考虑用户特征的 bandit
  - IPS｜英文：Inverse Propensity Scoring；人话解释：在正支持等条件下，用观测倾向得分的倒数 1/p 加权
  - OPE｜英文：Off-Policy Evaluation；人话解释：用旧策略的数据评估新策略
- [返回推荐算法目录](index.md)
