---
title: "实战Pipeline模板"
url: "Kaggle竞赛方法论/25_实战Pipeline模板.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 实战Pipeline模板

## Kaggle竞赛方法论 / 25

## 先搭哪条完整链路，才能比较下一次改动？

## 按原六类 pipeline 骨架选择任务，再定位通用实验管理模板；本轮未安装或运行。

## 能找到对应代码骨架、记录位置与原前提，不把模板保留当提交已成功。

## 这些是流程骨架，不是已经完成训练或可直接上线的系统。先补齐数据路径、依赖版本、切分与评分器；预处理/目标编码只在折内拟合，融合权重在训练/验证层选择，最终评估集保留到方案固定。

## 可直接抄的骨架

## 一句话 <!-- markmap: fold --> <!-- #tldr -->
- 这一章是六条可以直接抄走的 Pipeline 骨架（NLP 分类 / CV 分类 / 检测 / 分割 / 时序 / 推荐）加一个实验管理模板。它们的价值不在于代码有多好，而在于让你「30 分钟内有一个能提交的东西」——有了完整链路，之后每一步改进才有基准。

## 一、NLP分类Pipeline <!-- markmap: fold --> <!-- #nlppipeline -->
- 1.1 项目结构 <!-- markmap: fold --> <!-- #11 -->
  - 项目文件分工
  - 先从入口文件开始；每个文件只承担一类职责，改动时不必在整份脚本里找。
  - config.py：超参数配置
  - dataset.py：数据加载与预处理
  - model.py：模型定义
  - trainer.py：训练逻辑
  - inference.py：推理与提交
  - utils.py：工具函数
  - main.py：入口
- 1.2 核心Pipeline <!-- markmap: fold --> <!-- #12-pipeline -->
  - 💻 代码（26 行） <!-- markmap: fold -->
    - ```text
      Step 1: 数据预处理
        - 文本清洗(HTML/特殊字符/编码)
        - 对抗验证(训练/测试分布检测)
        - K-Fold划分(5折stratified)

      Step 2: 模型训练(每折)
        - 预训练模型加载(DeBERTa-v3-large)
        - 对抗训练(FGM, epsilon=1.0)
        - 学习率调度(CosineWarmup)
        - 早停(patience=3)
        - 保存最佳模型和OO F预测

      Step 3: 伪标签(可选)
        - 用5折模型给测试集打伪标签
        - 筛选置信度>0.9的样本
        - 加入训练集重新训练

      Step 4: 融合
        - 多模型OOF预测加权平均
        - 多模型测试预测加权平均
        - 权重通过OOF分数优化

      Step 5: 后处理
        - 阈值搜索(网格搜索最优阈值)
        - 规则修正(业务规则)
        - 生成提交文件
      ```
- 1.3 关键超参数 <!-- markmap: fold --> <!-- #13 -->
  - 📊 表：参数 ｜ 推荐值 ｜ 说明 <!-- markmap: fold -->
    - max_length｜推荐值：256/512；说明：根据文本长度分布选择
    - batch_size｜推荐值：16/32；说明：根据GPU显存调整
    - learning_rate｜推荐值：2e-5；说明：分类头学习率
    - layer_lr_decay｜推荐值：0.9；说明：底层学习率衰减
    - weight_decay｜推荐值：0.01；说明：L2正则
    - warmup_ratio｜推荐值：0.1；说明：预热步数占比
    - epochs｜推荐值：5\~10；说明：配合早停
    - fgm_epsilon｜推荐值：1.0；说明：对抗训练扰动幅度
    - rdrop_alpha｜推荐值：5.0；说明：R-Drop KL散度权重

## 二、CV分类Pipeline <!-- markmap: fold --> <!-- #cvpipeline -->
- 2.1 项目结构 <!-- markmap: fold --> <!-- #21 -->
  - 项目文件分工
  - 先从入口文件开始；每个文件只承担一类职责，改动时不必在整份脚本里找。
  - config.py：超参数配置
  - dataset.py：数据加载与增强
  - model.py：模型定义
  - train.py：训练逻辑
  - inference.py：TTA推理
  - ensemble.py：模型融合
  - main.py：入口
- 2.2 核心Pipeline <!-- markmap: fold --> <!-- #22-pipeline -->
  - 💻 代码（32 行） <!-- markmap: fold -->
    - ```text
      Step 1: 数据准备
        - 图像EDA(尺寸/通道/类别分布)
        - 对抗验证
        - K-Fold划分(5折stratified)

      Step 2: 数据增强
        - 训练: RandAugment + CutMix + Mixup
        - 验证: CenterCrop + Normalize
        - 推理: MultiCropTTA

      Step 3: 模型训练(每折)
        - Backbone: EfficientNetV2-M/L 或 ConvNeXt-S/B
        - 损失: CE + LabelSmoothing(0.1) 或 ArcFace
        - 优化器: AdamW + CosineWarmup
        - 混合精度训练(FP16)
        - EMA(decay=0.999)
        - 保存最佳模型和OOF预测

      Step 4: TTA推理
        - 原图 + 水平翻转 + 垂直翻转
        - 多尺度(0.75x/1.0x/1.25x)
        - 多裁剪(5-crop/10-crop)
        - 取softmax平均

      Step 5: 融合
        - 多模型softmax概率加权平均
        - 权重通过OOF分数优化

      Step 6: 后处理
        - 阈值搜索
        - 规则修正
        - 生成提交文件
      ```
- 2.3 关键超参数 <!-- markmap: fold --> <!-- #23 -->
  - 📊 表：参数 ｜ 推荐值 ｜ 说明 <!-- markmap: fold -->
    - image_size｜推荐值：384/512/640；说明：越大越准但越慢
    - batch_size｜推荐值：16/32；说明：FP16下可增大
    - learning_rate｜推荐值：1e-4 \~ 3e-4；说明：比NLP大
    - warmup_epochs｜推荐值：5；说明：预热epoch数
    - epochs｜推荐值：30\~50；说明：配合早停
    - label_smoothing｜推荐值：0.1；说明：标签平滑
    - mixup_alpha｜推荐值：0.2；说明：Mixup参数
    - cutmix_alpha｜推荐值：1.0；说明：CutMix参数
    - ema_decay｜推荐值：0.999；说明：EMA衰减

## 三、CV检测Pipeline <!-- markmap: fold --> <!-- #cvpipeline_1 -->
- 3.1 核心Pipeline <!-- markmap: fold --> <!-- #31-pipeline -->
  - 💻 代码（33 行） <!-- markmap: fold -->
    - ```text
      Step 1: 数据分析
        - 目标尺寸分布(决定Anchor/输入尺寸)
        - 类别分布(是否不均衡)
        - 图像尺寸分布(是否需要SAHI)

      Step 2: Anchor定制
        - K-means聚类目标框尺寸
        - 计算IoU评估Anchor质量
        - 替换默认Anchor

      Step 3: 模型训练
        - YOLOv5/X 或 EfficientDet 或 DINO
        - 多尺度训练(img_size=640~1280)
        - Mosaic + Mixup增强
        - 类别权重(不均衡时)

      Step 4: SAHI推理(小目标)
        - 切片大小: 1024x1024
        - 重叠率: 0.25
        - 合并方式: WBF

      Step 5: TTA推理
        - 翻转(水平/垂直)
        - 多尺度(0.8x/1.0x/1.2x)

      Step 6: 融合
        - 多模型WBF融合(iou_thr=0.6)
        - 置信度阈值搜索

      Step 7: 后处理
        - Soft-NMS
        - 类别特定阈值
        - 极小框过滤
      ```
- 3.2 关键超参数 <!-- markmap: fold --> <!-- #32 -->
  - 📊 表：参数 ｜ 推荐值 ｜ 说明 <!-- markmap: fold -->
    - img_size｜推荐值：640/1024/1280；说明：根据目标大小选择
    - batch_size｜推荐值：4/8；说明：检测模型显存占用大
    - learning_rate｜推荐值：1e-3 \~ 1e-2；说明：比分类大
    - mosaic_prob｜推荐值：0.5；说明：Mosaic增强概率
    - mixup_prob｜推荐值：0.1；说明：Mixup概率
    - iou_thr_wbf｜推荐值：0.5\~0.7；说明：WBF IoU阈值
    - skip_box_thr｜推荐值：0.0001；说明：WBF低分框过滤
    - conf_thr｜推荐值：网格搜索；说明：置信度阈值

## 四、CV分割Pipeline <!-- markmap: fold --> <!-- #cvpipeline_2 -->
- 4.1 核心Pipeline <!-- markmap: fold --> <!-- #41-pipeline -->
  - 💻 代码（28 行） <!-- markmap: fold -->
    - ```text
      Step 1: 数据分析
        - 图像尺寸分布
        - 类别像素占比
        - 边界复杂度

      Step 2: 模型训练
        - Encoder: EfficientNetV2 / ConvNeXt / Swin
        - Decoder: UNet++ / DeepLabV3+ / FPN
        - 损失: BCE + Dice 或 BCE + Lovasz
        - 增强强增强(旋转/翻转/弹性变形/CutMix)

      Step 3: 多尺度推理
        - 0.75x/1.0x/1.25x/1.5x
        - 取sigmoid平均

      Step 4: TTA
        - 翻转(水平/垂直/对角)
        - 旋转(90/180/270度)

      Step 5: 融合
        - 多模型概率平均
        - 多尺度概率平均

      Step 6: 后处理
        - CRF精修边界
        - 阈值搜索(每类别独立阈值)
        - 小区域过滤
        - 生成提交文件(RLE编码)
      ```
- 4.2 关键超参数 <!-- markmap: fold --> <!-- #42 -->
  - 📊 表：参数 ｜ 推荐值 ｜ 说明 <!-- markmap: fold -->
    - image_size｜推荐值：256/384/512；说明：分割通常比分类小
    - batch_size｜推荐值：8/16；说明：分割显存占用大
    - learning_rate｜推荐值：1e-4 \~ 5e-4；说明：-
    - encoder_lr｜推荐值：1e-5；说明：encoder学习率更小
    - loss_bce_weight｜推荐值：0.5；说明：BCE损失权重
    - loss_dice_weight｜推荐值：0.5；说明：Dice损失权重
    - tta_scales｜推荐值：\[0.75,1.0,1.25\]；说明：TTA尺度

## 五、时序预测Pipeline <!-- markmap: fold --> <!-- #pipeline_1 -->
- 5.1 核心Pipeline <!-- markmap: fold --> <!-- #51-pipeline -->
  - 💻 代码（28 行） <!-- markmap: fold -->
    - ```text
      Step 1: 时间线分析
        - 检测分布变化点
        - 对抗验证(训练/测试分布)
        - 确定验证策略(时间划分/滚动验证)

      Step 2: 特征工程
        - 时间特征: year/month/day/dayofweek/hour
        - 周期编码: sin(2*pi*day/7), cos(2*pi*day/7)
        - 滞后特征: lag_1/lag_7/lag_14/lag_28
        - 滚动统计: rolling_mean_7/rolling_std_14
        - 扩展统计: expanding_mean/expanding_std
        - 差分特征: diff_1/diff_7
        - 交叉特征: 类别x时间统计

      Step 3: 模型训练
        - LightGBM(主力)
        - XGBoost(多样性)
        - CatBoost(类别特征)
        - 多折时间序列CV

      Step 4: 融合
        - 加权平均(权重=OOF分数)
        - Stacking(可选)

      Step 5: 后处理
        - 截断(预测值限制在合理范围)
        - 平滑(移动平均)
        - 规则修正
      ```
- 5.2 关键超参数 <!-- markmap: fold --> <!-- #52 -->
  - 📊 表：参数 ｜ 推荐值 ｜ 说明 <!-- markmap: fold -->
    - num_leaves｜推荐值：31/63/127；说明：LightGBM叶子数
    - learning_rate｜推荐值：0.01\~0.05；说明：配合n_estimators
    - n_estimators｜推荐值：1000\~10000；说明：配合早停
    - max_depth｜推荐值：-1(不限制)；说明：时序通常不限制深度
    - min_child_samples｜推荐值：20/50；说明：防止过拟合
    - reg_alpha｜推荐值：0.1\~1.0；说明：L1正则
    - reg_lambda｜推荐值：0.1\~1.0；说明：L2正则
    - lag_window｜推荐值：\[1,7,14,28\]；说明：滞后窗口

## 六、推荐系统Pipeline <!-- markmap: fold --> <!-- #pipeline_2 -->
- 6.1 核心Pipeline <!-- markmap: fold --> <!-- #61-pipeline -->
  - 💻 代码（32 行） <!-- markmap: fold -->
    - ```text
      Step 1: 数据分析
        - 用户/物品分布
        - 冷启动比例
        - 交互稀疏度

      Step 2: 召回阶段(多路)
        - ItemCF(相似物品召回)
        - UserCF(相似用户召回)
        - 热门物品召回
        - 向量召回(双塔DNN)
        - 序列召回(SASRec)
        - 合并去重(1000~3000候选)

      Step 3: 特征工程
        - 用户统计特征(点击率/活跃度)
        - 物品统计特征(热度/类别)
        - 交叉统计特征(用户-类别点击率)
        - 序列特征(最近N个交互物品的Embedding)

      Step 4: 排序模型
        - DeepFM / DCN V2 / DIN
        - 多目标(MMOE/PLE)
        - 特征重要性筛选

      Step 5: 重排
        - 多样性过滤(同类去重)
        - 新鲜度加权
        - 业务规则修正

      Step 6: 融合
        - 多模型排序分数加权
        - 倒数排名融合(RRF)
      ```
- 6.2 关键超参数 <!-- markmap: fold --> <!-- #62 -->
  - 📊 表：参数 ｜ 推荐值 ｜ 说明 <!-- markmap: fold -->
    - recall_top_k｜推荐值：100\~500；说明：每路召回数量
    - embed_dim｜推荐值：64/128；说明：Embedding维度
    - hidden_dims｜推荐值：\[256,128,64\]；说明：隐藏层维度
    - learning_rate｜推荐值：1e-3；说明：推荐模型通常较大
    - batch_size｜推荐值：4096/8192；说明：推荐数据量大
    - neg_sample_ratio｜推荐值：1:4；说明：正负样本比
    - dnn_dropout｜推荐值：0.1\~0.3；说明：DNN Dropout

## 七、通用实验管理模板 <!-- markmap: fold --> <!-- #_1 -->
- 7.1 实验记录表 <!-- markmap: fold --> <!-- #71 -->
  - 📊 表：字段 ｜ 说明 <!-- markmap: fold -->
    - experiment_id｜说明：实验编号
    - description｜说明：改动描述
    - model｜说明：模型名称
    - hyperparams｜说明：关键超参数
    - cv_score｜说明：CV分数
    - lb_score｜说明：LB分数(如有)
    - oof_path｜说明：OOF预测文件路径
    - model_path｜说明：模型文件路径
    - notes｜说明：备注
- 7.2 提交记录表 <!-- markmap: fold --> <!-- #72 -->
  - 📊 表：字段 ｜ 说明 <!-- markmap: fold -->
    - submit_id｜说明：提交编号
    - model_ids｜说明：使用的模型编号
    - ensemble_method｜说明：融合方式
    - lb_score｜说明：LB分数
    - cv_score｜说明：CV分数
    - timestamp｜说明：提交时间

## [🏆 冠军方案实例：实战Pipeline模板](25-案例-1.md) <!-- embed --> <!-- markmap: fold -->
## 这一章连到哪里 <!-- markmap: fold --> <!-- #xref -->
- 📊 表：去哪 ｜ 为什么 <!-- markmap: fold -->
  - ML基础 15 PyTorch 实战手册｜为什么：Dataset / DataLoader / 训练循环的标准写法，模板里的骨架
  - 模型上线之后 17 版本回溯与可复现｜为什么：实验管理模板想解决的问题，生产里已经有成熟做法
  - 模型上线之后 01 训练完才是开始｜为什么：竞赛 Pipeline 到此为止，生产 Pipeline 从这里开始

## ✅ 检查点 <!-- markmap: fold --> <!-- #ckpt -->
- 1\. 为什么「先拿到一个能提交的完整链路」这么重要？
- 2\. 一个 Pipeline 模板至少应该包含哪几个可替换的模块？
- 3\. 实验管理模板该记录什么？
- 4\. 照抄模板时最容易忽略的是什么？
- ▸ 答案与解析 <!-- markmap: fold -->
  - 1\. 因为完整链路会立刻暴露真正的瓶颈，而半成品不会。而且它给了你一个可比较的基准分数——之后每个改动的收益都能被量化。更实际的一点：提交格式、内存限制、运行时限这些工程约束，只有真的提交过一次才会暴露，而它们经常在最后一天把人卡死。
  - 2\. ①数据加载与切分（含验证策略，最该被独立出来的一块）②特征/预处理（训练和推理必须共用同一个函数）③模型定义 ④训练循环（含早停、检查点）⑤评估（用赛题的真实指标）⑥推理与提交。关键是每一块都能单独替换而不影响其他块。
  - 3\. 每次实验一行：时间戳、代码版本/commit、改动了什么（一句话）、超参、CV 分数 ± 标准差、LB 分数、耗时、备注。最关键的是「改动了什么」和「CV ± 标准差」这两列——前者让你能回溯，后者让你能判断提升是不是噪声。
  - 4\. 训练和推理的预处理没有共用同一段代码。模板里为了清晰常常把它们写在两处，照抄之后各自改了一点，就出现了 CV 正常但提交后分数明显偏低 的经典症状。正确做法：把预处理封装成一个函数（或一个 Pipeline 对象），两边都只调它。

## 本节回顾 <!-- markmap: fold --> <!-- #recap -->
- 先记住这几件事
- 先用模板跑通从数据到提交的完整链路，获得基准结果。
- 加载、预处理、模型、训练、评估与推理各自保持可替换和可检查。
- 记录版本、改动、分数波动与耗时，训练和推理共享预处理。
