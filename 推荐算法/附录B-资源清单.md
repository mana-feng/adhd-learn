---
title: "附录 B · 资源清单"
url: "推荐算法/附录B-资源清单.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 附录 B · 资源清单

## 推荐算法 / 附录B

## 当前要补概念、找数据，还是查实现？

## 只给原清单增加用途入口，原链接和书课库名完整保留；本轮未核实外部资源现状。

## 能按用途找到原书课、代码、数据与论文栏目。

## ADHD 警告：这一页最危险。收藏 20 个资源 = 一个都不看。规则：从每一类里只挑 1 个，看完了再回来挑第二个。

## 如果只能选三样 <!-- markmap: fold --> <!-- #_1 -->
- 📊 表：类型 ｜ 选这个 ｜ 为什么 <!-- markmap: fold -->
  - 中文书｜选这个：《深度学习推荐系统》王喆；为什么：中文圈最好的入门书，架构讲得清楚
  - 视频课｜选这个：王树森《推荐系统》；为什么：基于小红书真实业务，短视频形式，ADHD 友好
  - 代码｜选这个：RecBole；为什么：100+ 算法统一实现，做对比实验必备
- 其他的先别碰。真的。

## 书（挑一本，别买三本） <!-- markmap: fold --> <!-- #_2 -->
- 📊 表：书 ｜ 适合 ｜ 备注 <!-- markmap: fold -->
  - 《深度学习推荐系统》王喆 ｜适合：中文入门首选；备注：从架构到模型到工程，覆盖面最好。有第二版
  - 《推荐系统实践》项亮｜适合：更早的经典；备注：协同过滤讲得透，但深度学习部分已过时。当作 CF 补充读物
  - 《Recommender Systems: The Textbook》Aggarwal｜适合：学术完整性；备注：英文，最全的教科书，当字典查
  - 《Practical Recommender Systems》Falk｜适合：工程视角；备注：Manning 出版，偏实践
  - 《Trustworthy Online Controlled Experiments》｜适合：A/B 实验；备注：微软的 A/B 实验圣经，做实验的人必读

## 视频课（挑一个） <!-- markmap: fold --> <!-- #_3 -->
- 📊 表：课 ｜ 时长 ｜ 备注 <!-- markmap: fold -->
  - 王树森《推荐系统》 ｜时长：\~10 小时，切成小段；备注：基于小红书真实场景，短视频形式最适合 ADHD。
  - 李宏毅《机器学习》｜时长：长；备注：不是推荐专项，但基础打得好，讲得极其清楚
  - Google MLCC Recommendation Systems｜时长：2 小时；备注：免费，官方，快速过一遍概念
  - Stanford CS246 / CS224W｜时长：长；备注：学术向，图神经网络推荐

## 开源库（按用途挑） <!-- markmap: fold --> <!-- #_4 -->
- 快速上手 <!-- markmap: fold --> <!-- #_5 -->
  - 💻 代码（3 行） <!-- markmap: fold -->
    - ```text
      pip install implicit          # ALS/BPR，工业级，快
      pip install lightfm           # 先核对 Python 3.12+ 和依赖的构建兼容性
      pip install scikit-surprise          # 经典 CF 算法（教学用，别上生产）
      ```
- 做实验 <!-- markmap: fold --> <!-- #_6 -->
  - 💻 代码（3 行） <!-- markmap: fold -->
    - ```text
      pip install recbole           # ⭐ 100+ 算法统一框架，跑对比实验神器
      pip install torch-rechub      # 中文社区，深度推荐模型
      pip install deepctr-torch     # CTR 模型合集
      ```
- 向量检索 <!-- markmap: fold --> <!-- #_7 -->
  - 💻 代码（3 行） <!-- markmap: fold -->
    - ```text
      pip install faiss-cpu         # ⭐ Meta 出品，工业标准
      pip install hnswlib           # 更轻量，支持增量插入
      # 向量数据库: Milvus / Qdrant / pgvector
      ```
- 大规模 <!-- markmap: fold --> <!-- #_8 -->
  - NVIDIA Merlin —— 端到端 GPU 推荐流水线
  - TorchRec —— PyTorch 官方的大规模推荐库（分布式 Embedding）
  - meta-recsys/generative-recommenders —— HSTU 官方实现
  - OpenOneRec —— 快手开源的生成式推荐基础模型

## 数据集 <!-- markmap: fold --> <!-- #_9 -->
- 📊 表：数据集 ｜ 规模 ｜ 用途 ｜ 链接 <!-- markmap: fold -->
  - MovieLens 100K/1M｜规模：小；用途：入门首选，秒级迭代；链接：grouplens.org
  - MovieLens 32M｜规模：3200 万评分，20 万用户；用途：练性能；链接：ml-32m
  - MIND｜规模：提供不同规模版本；用途：新闻曝光级评估；链接：[官方数据集](<https://msnews.github.io/>)
  - Amazon Reviews 2023｜规模：5.7 亿评论，33 类目；用途：有丰富文本/图片元数据，适合练冷启动；链接：HuggingFace
  - Criteo｜规模：4500 万；用途：CTR 预估、特征工程；链接：Kaggle
  - Avazu｜规模：4000 万；用途：CTR 预估；链接：Kaggle
  - Taobao UserBehavior｜规模：1 亿；用途：序列推荐；链接：阿里天池
  - RetailRocket / Diginetica / Yoochoose｜规模：中；用途：会话推荐；链接：Kaggle
  - Steam / Yelp / Last.fm｜规模：中；用途：多样场景；链接：各官网
- 数据集大全：RUCAIBox/RecSysDatasets

## 必读论文（8 篇，按顺序） <!-- markmap: fold --> <!-- #8 -->
- 📊 表：# ｜ 论文 ｜ 年份 ｜ 一句话 <!-- markmap: fold -->
  - 1｜论文：Item-to-Item Collaborative Filtering (Amazon)；年份：2003；一句话：ItemCF 的工业实践
  - 2｜论文：Matrix Factorization Techniques (Koren)；年份：2009；一句话：MF 的集大成综述
  - 3｜论文：BPR: Bayesian Personalized Ranking；年份：2009；一句话：pairwise 排序思想
  - 4｜论文：Wide & Deep Learning (Google)；年份：2016；一句话：记忆 vs 泛化
  - 5｜论文：Deep Neural Networks for YouTube Recommendations ；年份：2016；一句话：工业落地范式，工程细节最多
  - 6｜论文：Deep Interest Network (DIN) (Alibaba) ；年份：2018；一句话：注意力，概念最重要
  - 7｜论文：Self-Attentive Sequential Recommendation (SASRec)；年份：2018；一句话：序列推荐标杆
  - 8｜论文：Actions Speak Louder than Words (HSTU) (Meta) ；年份：2024；一句话：生成式推荐 + Scaling Law · arXiv:2402.17152
- 读法：Abstract + Intro + 图 → 搞清楚「解决什么问题」→ 决定要不要读细节。80% 的论文读到这就够了。
- 进阶（想做研究再看）：- DeepFM (2017)、DCN-V2 (2020) —— 特征交叉 - MMoE (2018)、PLE (2020)、ESMM (2018) —— 多目标 - TIGER (2023) —— Semantic ID 生成式检索 - OneRec Technical Report (2025) —— 端到端生成式推荐的工业落地

## 持续跟踪（前沿变化快） <!-- markmap: fold --> <!-- #_10 -->
- 📊 表：渠道 ｜ 内容 <!-- markmap: fold -->
  - RecSys 会议｜内容：推荐系统顶会，每年 9 月
  - KDD / SIGIR / WWW / CIKM / WSDM｜内容：相关顶会
  - Doragd/Algorithm-Practice-in-Industry｜内容：中文工业界实践文章合集
  - awesome-generative-recsys｜内容：生成式推荐论文自动更新列表
  - Awesome-Item-ID-Gen-RecSys｜内容：Semantic ID / item tokenization 综述
  - 各厂技术博客｜内容：Netflix Tech Blog、Meta Engineering、美团技术团队

## 工程栈参考 <!-- markmap: fold --> <!-- #_11 -->
- 📊 表：环节 ｜ 选择 <!-- markmap: fold -->
  - 消息队列｜选择：Kafka / Pulsar
  - 流处理｜选择：Flink（主流）/ Spark Streaming
  - 批处理｜选择：Spark / Ray
  - 在线 KV｜选择：Redis Cluster / Aerospike
  - 向量检索｜选择：Faiss / hnswlib / Milvus / Qdrant / pgvector
  - 训练｜选择：PyTorch / TorchRec
  - 服务｜选择：Triton / Ray Serve / ONNX Runtime
  - 特征平台｜选择：Feast / Tecton
  - 实验平台｜选择：自研 / GrowthBook
  - 监控｜选择：Prometheus + Grafana
- 小团队最小方案：PostgreSQL(+pgvector) + Redis + Python + cron。别一上来就 Kafka + Flink + Feast。

## ADHD 专属：怎么用这一页 <!-- markmap: fold --> <!-- #adhd -->
- 💻 代码（7 行） <!-- markmap: fold -->
  - ```text
    ❌ 错误用法：
         打开这一页 → 收藏 15 个链接 → 关掉 → 再也不看

      ✅ 正确用法：
         1. 现在只做一件事：从「如果只能选三样」里挑 1 个
         2. 把它加进日程（不是收藏夹）
         3. 看完了、用了，再回到这一页挑下一个
    ```
- 收藏夹是 ADHD 的黑洞。加进日程才有用。
- [返回推荐算法目录](index.md)
