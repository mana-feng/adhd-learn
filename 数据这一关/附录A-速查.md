---
title: "附录A · 速查"
url: "数据这一关/附录A-速查.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 附录A · 速查

## 数据这一关 / 随时查

## 遇到缺失、重复或泄漏，先核对哪条条件？

## 按症状与操作定位原清单、代码和成立条件；这页用于查找，不要求通读。

## 能从原症状入口跳到完整条目，找到代码及使用前提，继续保留任务勾选状态。

## 随时查，不用通读 ｜ 出问题时先看第一节

## 一句话 <!-- markmap: fold --> <!-- #_1 -->
- 数据出问题不会报错 —— 它让你的任务成功地算出一个错答案，然后你满怀信心地把它上线了。

## 数据出问题了，从这里开始 <!-- markmap: fold --> <!-- #_2 -->
- 操作步骤
- 1\. 变好还是变差 变好也要查（分母被换掉会让一切变好看）
- 2\. 数据还是模型 离线线上差 \> 0.1 时，规定前 3 天不许碰模型
- 3\. 换种切法呢 随机切 vs 按时间切，差 \> 0.03 就是泄漏
- 4\. 拆开看呢 按渠道/城市/新老/覆盖情况分组 —— 整体指标会稀释局部灾难
- 5\. 这是今天的吗 38 条断言全绿也可能是昨天的拷贝
- 6\. 谁不在数据里 被旧系统筛掉的那批人
- 📊 表：症状 ｜ 几乎总是 ｜ 去哪 <!-- markmap: fold -->
  - AUC ＞0.95，而这个问题本来很难 ｜几乎总是：代理变量或时间穿越；去哪：14
  - 去掉一个特征 AUC 从 0.97 掉到 0.70 ｜几乎总是：代理变量，可以确诊；去哪：14
  - 随机 CV 很稳，按时间切掉一大截｜几乎总是：时间穿越；去哪：14
  - CV 折间标准差小得离谱（0.004） ｜几乎总是：泄漏的指纹，不是稳定性；去哪：14
  - 复杂模型比简单模型好得不成比例｜几乎总是：重复样本跨集（只有它们记得住）；去哪：06
  - 对老用户还行、对新用户明显差｜几乎总是：分组泄漏（模型在"认人"）；去哪：14
  - 线上比离线差，但线上服务查下来是对的 ｜几乎总是：point-in-time 违规 —— 离线错了；去哪：18
  - 整体正常，某个渠道彻底坏掉 ｜几乎总是：枚举漂移／数据源只覆盖一部分人群；去哪：03、05
  - 缺失率监控全绿，数据却明显不对 ｜几乎总是：填充发生在监控之前；去哪：05
  - 断言全过，行数波动 0.00% ｜几乎总是：数据停更／复制了昨天的分区；去哪：08
  - 按天看一切正常｜几乎总是：聚合粒度把证据抹掉了（时区）；去哪：04
  - 缓慢下降被判成"漂移"｜几乎总是：灰度会把故障伪装成漂移；去哪：04
  - CTR／正样本率突然变好看 ｜几乎总是：分母被换掉了（上报口径变更）；去哪：02
  - 离线 F1 很好，线上召回只有一半｜几乎总是：标注口径和线上口径不是同一版；去哪：01、09
  - 同意率 90%，一致性却很差｜几乎总是：类别不平衡，Kappa 可能只有 0.20；去哪：10
  - 标签里有一批明显标错的｜几乎总是：用置信学习一类方法定位可疑标签；去哪：11
  - 下一批该标什么说不清｜几乎总是：主动学习（冷启动、采样偏差两个陷阱）；去哪：12
  - 换个评测集，选型结论就翻转｜几乎总是：评测集的抽样/样本量/污染有问题；去哪：13
  - 推荐排序越来越像同一种人｜几乎总是：选择偏差 + 反馈回路，会自我加强；去哪：15
  - 三个月前的模型重现不出来｜几乎总是：上游被覆盖，或被静默 backfill；去哪：17
  - AUC 只差 0.002，个体分数却翻转 ｜几乎总是：聚合指标掩盖个体决策的不稳定；去哪：17
  - 有人说「我们已经匿名了」｜几乎总是：问：最小等价类是多少人；去哪：19
- 判断脏数据危不危险只看一件事：它会不会让程序停下来。会停的代价是几十分钟；不会停的代价是几周 × 每天的业务量。

## 脏数据十种形态速查 <!-- markmap: fold --> <!-- #_3 -->
- 会报错的只有 ①②，其余八种全部静默通过 —— 90% 的排查精力花在会叫的，90% 的损失来自不叫的。
- 📊 表：# ｜ 症状 ｜ 怎么发现 ｜ 怎么修 <!-- markmap: fold -->
  - ① 类型不一致｜症状：join 后行数莫名变少；怎么发现：「可转数值比例」在 0% 和 100% 之间最可疑；怎么修：入口统一 dtype；别用 CAST（它把 "abc" 静默变 NULL）
  - ② 字符编码｜症状：中文乱码；列名多一个不可见字符；怎么发现：查 �／BOM／零宽空格占比；怎么修：全链路 UTF-8，读文件用 utf-8-sig
  - ③ 时区 ｜症状：数据量在某个整点"搬家"；怎么发现：按小时画直方图 + 循环互相关（按天完全不可见）；怎么修：存 UTC epoch 毫秒；契约写 epoch_unit／tz
  - ④ 单位｜症状：均值突然 ×100，分布形状不变；怎么发现：监控分位数不是均值；断言取值上限；怎么修：字段名带单位 amount_cents／dwell_ms
  - ⑤ 字段截断 ｜症状：一批不同实体挤成同一个值；怎么发现：长度直方图在 64／255 这类边界上出现尖峰；怎么修：不可逆，只能回上游重取；长 ID 一律当字符串
  - ⑥ 默认值伪装成真值 ｜症状：年龄 0 占 8%、首单 1970-01-01 占 3%；怎么发现：算每列「最高频单值占比」（连续变量不该有值占到 1%）；怎么修：入口显式转 NULL + 保留缺失指示列
  - ⑦ 枚举漂移｜症状：映射表 default 分支占比缓慢上涨；怎么发现：契约列枚举全集；监控「未知值占比」这条曲线本身；怎么修：禁止 dict.get(x, default) 静默兜底
  - ⑧ 空格与全半角｜症状：groupby 出现两个"一模一样"的分组；怎么发现：归一化后类别数掉 ＞1% 就是带病工作；怎么修：unicodedata.normalize("NFKC", s).strip() 一行解决八成
  - ⑨ 嵌套 JSON 变结构｜症状：解析出的列突然全 NULL，而 JSON 完全合法；怎么发现：采样收集「路径 + 叶子类型」逐天对比；怎么修：上游拍平成物理列；解析失败要计数
  - ⑩ 同名不同义 ｜症状：匹配率 60% 这种不高不低最致命；怎么发现：join 前算交集率，低于 95% 必须问人；怎么修：靠契约的语义定义；加系统前缀 crm_user_id
- ⑤ 和 ⑩ 被低估最多，因为它们不产生任何异常值 —— 取值域校验、缺失率监控、异常检测对它们全盲。30 分钟体检：扫 P0/P1 → 每个字符串列打印长度直方图 + Top-20 取值（十种里有六种靠人扫一眼发现 —— 规则只能查你想到的，Top-20 能让你看见你没想到的）→ 数值列 p1/p50/p99 → 时间列按小时互相关 → 每个 join 先算交集率。

## 缺失三机制 <!-- markmap: fold --> <!-- #_4 -->
- 三种机制：MCAR 和什么都无关，MAR 只取决于已观测字段，MNAR 取决于值本身或看不见的东西；MAR 和 MNAR 不能只凭数据区分 → [05-1](05-1.md)
- 均值填充的偏差会传染：只填 x1，x2 的系数从 −0.80 变成 −0.27；随机回归填充偏 −33.5%，填充模型加上 y 回到 −0.7%，但只适用于估计系数 → [05-1](05-1.md)
- 均值填充五条罪状：压缩方差、稀释相关、造一个假尖峰、抹掉缺失信息、训练和推理不一致 → [05-2](05-2.md)
- 缺失本身是信息：缺失组违约率 23.98%、非缺失组 13.71%；缺失率超过 1% 的字段加 `_is_missing` 列，但标签发生后才填上的字段会变成泄漏 → [05-2](05-2.md)
- 机制诊断用已观测字段预测「会不会缺」，只能证伪、不能证明；MNAR 只能补采解释变量、做敏感性分析或在强假设下建模 → [05-2](05-2.md)、[05-3](05-3.md)
- 工程铁律：统计量只从训练折算并放进 pipeline；训练和推理用同一份代码和统计量；缺失率在填充之前采集 → [05-4](05-4.md)

## 重复与实体解析 <!-- markmap: fold --> <!-- #_5 -->
- 三类：精确重复（哈希）、近重复（MinHash / SimHash / pHash，要定阈值）、同一实体多条（阻塞 → 相似 → 判定 → 合并）；先定义实体，再解析 → [06](06-重复与实体解析.md)
- 归一化在去重之前：字段截断会制造假重复，空格和全半角会掩盖真重复 → [06](06-重复与实体解析.md)
- 重复率 28.6% 时随机切分，验证集 41.5% 的行在训练集里有孪生，有孪生那部分 AUC = 1.0000；要按实体切分 → [06](06-重复与实体解析.md)
- 近重复没有通用阈值：不同型号的两款手机相似度 0.594，同一商品只有 0.492；阈值用人工标注的样本对来定 → [06](06-重复与实体解析.md)
- 传递闭包有相变：误判率从 5e-4 到 1e-3，最大簇从 23 个实体变成 1471 个；簇大小要设上限 → [06](06-重复与实体解析.md)

## 质量门禁清单 <!-- markmap: fold --> <!-- #_7 -->
- 六个维度：完整性、唯一性、有效性、一致性、时效性、准确性；准确性要靠可信参照或独立复核 → [08-1](08-1.md)
- 比率断言要分组：整体缺失率 0.4% 可能是一个新渠道 100% 缺失 → [08-1](08-1.md)
- 能确定违反强规则才 BLOCK，「和昨天不一样」只 WARN；BLOCK 要有回退目标；统计「强制通过」被点的次数 → [08-2](08-2.md)
- 阈值从历史分布算（例如历史 P99 × 1.5），再加一条静态硬底线，防止持续变坏被学成常态 → [08-2](08-2.md)
- 一定要有时效性断言；跨天指纹 md5(本批) != md5(上一批) 专治上游停更、复制昨天的分区 → [08-3](08-3.md)

## 标注 <!-- markmap: fold --> <!-- #_8 -->
- 指南六块：任务与用途、定义加排除项、真实正反例各 ≥ 3、边界样例库、优先级与仲裁、「不确定」的合法出口 → [09-1](09-1.md)
- 试标注收敛要两条同时满足：Kappa 比上轮提升 < 0.05、新增争议 < 3 条；每轮换新样本 → [09-2](09-2.md)
- 质检抽样定绝对条数：n = ln(1−C) / ln(1−p)，95% 把握发现 2% 的缺陷要 149 条；抽 200 条全对只能说错误率 ≤ 1.49% → [09-3](09-3.md)
- 选指标：两人用 Cohen's Kappa，多人且人数固定用 Fleiss' Kappa，人数不齐或有缺失用 Krippendorff's α，有序标签用加权 Kappa → [10](10-标注一致性怎么量.md)
- 同意率 90% 可能只有 Kappa 0.20：混淆矩阵 \[\[883, 50\], \[50, 17\]\] 里有 87.5 个百分点是白送的 → [10](10-标注一致性怎么量.md)
- Kappa 下限：训练集 ≥ 0.60，评测集 ≥ 0.80，高风险 ≥ 0.80 且要仲裁；报 Kappa 时同时报正类专属一致率和分歧条数 → [10](10-标注一致性怎么量.md)
- 低一致性先看分歧矩阵，常常是少数几对类别拖的；换一批人分歧模式不变，就是指南问题 → [09-3](09-3.md)、[10](10-标注一致性怎么量.md)
- 标错的标签怎么找见 [11](11-标签噪声.md)；下一批标什么见 [12](12-标注预算与主动学习.md)（冷启动和采样偏差两个陷阱）；评测集的抽样、样本量、污染和评分器见 [13](13-评测集也是数据.md)。

## 泄漏七种来源 <!-- markmap: fold --> <!-- #_13 -->
- 三个问题：时间（预测那一刻已经产生并查得到吗）、身份（计算用过这一行的标签吗）、边界（有没有同一个东西跨过训练集和测试集）→ [14-1](14-1.md)
- 七种：时间穿越、目标编码没做折外、预处理先于切分、分组泄漏、重复样本跨集、代理变量、外部数据带未来信息 → [14-1](14-1.md) 到 [14-3](14-3.md)
- 单独一种约值 0.13–0.15 AUC；七种一起犯，离线 0.977、诚实评估 0.573 → [14-1](14-1.md)
- 修泄漏让线下分数变难看是必然的；CV 折间标准差小到 0.004 反而是泄漏的指纹 → [14-2](14-2.md)、[14-4](14-4.md)
- 四条门禁：切分体检三个数全为 0；单特征 AUC 榜首 < 0.85；随机切分与按时间切分的 AUC 差 < 0.03；有状态变换都在 Pipeline 里 → [14-4](14-4.md)

## 偏差 <!-- markmap: fold --> <!-- #_14 -->
- 训练数据只有旧系统放行过的样本：招聘、风控、推荐都看不见被拒的那块，多攒几个月数据也没用 → [15](15-采样偏差与幸存者偏差.md)
- 在被老策略拒掉的人群上，只用通过样本训练的模型 AUC 差 0.057；5% 随机流量能补回 83% 的缺口 → [15](15-采样偏差与幸存者偏差.md)
- IPW 卡在正性假设：硬阈值拒绝的区间里 π = 0；拒绝推断四种做法里只有随机流量产生新信息，也只有它有成本 → [15](15-采样偏差与幸存者偏差.md)
- 选择偏差会自我加强：招聘案例 4 个月学校分布熵从 3.1 降到 2.2；评审要问「哪些人不会出现在训练数据里」→ [15](15-采样偏差与幸存者偏差.md)

## 合成数据判断表 <!-- markmap: fold --> <!-- #_15 -->
- 先问「这批数据里的信息从哪来」；统计生成只是把已有信息重排成更多行 → [16-1](16-1.md)
- 边界样例是唯一可以进评测集的合成数据，放独立分区单独报分；长尾补充要封顶（≤ 真实样本量 × 3～5），冷启动数据要带退役日期 → [16-1](16-1.md)
- 四条红线：评测集混进合成数据、模型坍塌、放大原始偏差、大模型造的标注没人核验 → [16-2](16-2.md)
- 坍塌先发生在长尾：方差每代乘 (n−1)/n；质量过滤一代就把尾部占比从 9.96% 压到 0.02%；真实数据一直留在训练池就能刹住 → [16-3](16-3.md)
- 能不能用，按判断表逐条查 → [16-4](16-4.md)

## 版本与血缘 <!-- markmap: fold --> <!-- #_16 -->
- 模型 = f(代码, 参数, 环境, 数据)，四项是短板效应：有一项不可回溯就复现不了 → [17-1](17-1.md)
- 选版本化方案先算日变化率；旧分区不覆盖，训练清单记上游分区和整行指纹 → [17-1](17-1.md)
- `_MANIFEST.json` 和产出物放在同一目录：上游分区与指纹、代码 commit 与参数、过滤条件、数据截止时间、行数和空值率 → [17-2](17-2.md)
- 修复后不要原地回填历史：写新分区或新版本，冻结旧的 → [17-3](17-3.md)
- 复现要核对个体结果：AUC 只差 0.0023，那位申请人的分数却从 0.31 变成 0.44；分级实施从 L1 的产出清单做起 → [17-4](17-4.md)

## 特征存储该不该上 <!-- markmap: fold --> <!-- #_17 -->
- 它解决「同一个特征在四个地方被算了四遍」，不让特征变好、不替你定义口径、不发现漂移、不解决数据质量 → [18](18-特征存储.md)
- 八项各记 1 分：线上 ≥ 10 个模型；有在线实时推理；特征复用率 > 50%；半年 ≥ 2 次训练推理不一致事故（权重最高）；≥ 2 个团队共享；需要严格 point-in-time 回溯；有人长期运维；特征 > 300 且快速增长。
- 0–2 分不上，用三条轻量替代：point-in-time join 函数、特征定义 YAML 加生成器、一张单向同步的 online 表；3–5 分先做前两条；6–8 分可以上，先落实有人维护 → [18](18-特征存储.md)
- 新鲜度看 `_feature_age_h`：日批的中位数约 12 小时；出现负数就是穿越，立刻停 → [18](18-特征存储.md)

## 隐私脱敏 <!-- markmap: fold --> <!-- #_18 -->
- PII 三层：直接标识符、准标识符、敏感属性；重识别靠准标识符 join，只删第一层等于没删 → [19-1](19-1.md)
- {生日到天, 性别, 5 位邮编} 的唯一率 94.9%，生日粗化到年降到 6.6%：风险来自组合 → [19-1](19-1.md)
- 确定性哈希不是加密：可枚举空间扫一遍就能还原，值的分布也原样保留；要秘密映射用 HMAC → [19-2](19-2.md)
- k-匿名取最小等价类；发布门禁 min k ≥ 10 且 min l ≥ 3，再用真实公开名单跑一次重识别演练 → [19-2](19-2.md)
- 差分隐私对大盘几乎免费，对小分组毁灭性；「加了随机噪声」不等于差分隐私，同一查询要缓存、要记预算 → [19-3](19-3.md)
- 一条数据有七个藏身处，每处都要能按主体 ID 删除；已训进模型的用 SISA 分片，4 片时重训成本降到 1/4、精度只掉 0.0006 → [19-4](19-4.md)
- 留存：原始请求日志 7–30 天，脱敏后行为事件 12–24 个月，训练数据快照保留到模型下线后 6 个月 → [19-4](19-4.md)

## 代码速查 <!-- markmap: fold --> <!-- #_19 -->
- 每段自带 import，可以直接复制。
- 1\. 极端值的正样本富集倍数 ｜ 任何会丢弃数据的地方之前 <!-- markmap: fold --> <!-- #1 -->
  - 💻 代码（python，12 行） <!-- markmap: fold -->
    - ```python
      import numpy as np

      def outlier_label_profile(x, y, q=0.999):
          """x: 待检查的数值特征  y: 0/1 标签"""
          x, y = np.asarray(x, float), np.asarray(y, int)
          hi = x > np.nanquantile(x, q)
          base = float(y.mean())
          ext = float(y[hi].mean()) if hi.sum() else float("nan")
          # ⭐ 富集倍数 > 3 = 极端值就是你的信号，任何"删除"都要重新论证
          return {"极端值条数": int(hi.sum()), "总体正样本率": round(base, 5),
                  "极端值正样本率": round(ext, 5),
                  "富集倍数": round(ext / base, 2) if base > 0 else float("nan")}
      ```
- 2\. 按小时找整点位移 ｜ 怀疑时区、怀疑上报时机变了 <!-- markmap: fold --> <!-- #2 -->
  - 💻 代码（python，12 行） <!-- markmap: fold -->
    - ```python
      import numpy as np

      def hour_shift(hours_now, hours_ref):
          """hours_*: 事件发生的小时（0-23 整数数组）"""
          a = np.bincount(np.asarray(hours_ref) % 24, minlength=24).astype(float)
          b = np.bincount(np.asarray(hours_now) % 24, minlength=24).astype(float)
          a, b = a / a.sum() + 1e-9, b / b.sum() + 1e-9
          psi = float(np.sum((b - a) * np.log(b / a)))
          cor = [float(np.corrcoef(a, np.roll(b, -s))[0, 1]) for s in range(24)]
          k = int(np.argmax(cor))
          # ⭐ 实跑：整体 +8h 时按天 PSI≈0、按小时 PSI=1.457，位移 8 的相关系数 1.000
          return k, round(cor[k], 3), round(psi, 3)
      ```
- 3\. 缺失机制探针 ｜ 决定怎么填之前 <!-- markmap: fold --> <!-- #3 -->
  - 💻 代码（python，32 行） <!-- markmap: fold -->
    - ```python
      import numpy as np
      from sklearn.linear_model import LogisticRegression
      from sklearn.metrics import roc_auc_score
      from sklearn.model_selection import StratifiedKFold, cross_val_predict
      from sklearn.pipeline import make_pipeline
      from sklearn.preprocessing import StandardScaler

      def missing_mechanism_probe(X_obs, is_missing, y=None):
          """离线关联检查：使用折外预测；结果不能识别 MAR/MNAR。
          y 仅用于离线探索，不能作为预测部署时未知的填充输入。
          X_obs 必须是完整观测的二维数值特征。
          """
          X = np.asarray(X_obs, dtype=float)
          m = np.asarray(is_missing, dtype=int)
          if X.ndim != 2 or m.ndim != 1 or len(X) != len(m):
              raise ValueError("X 与缺失指示必须有相同的行数")
          labels, counts = np.unique(m, return_counts=True)
          if set(labels) != {0, 1} or counts.min() < 5:
              raise ValueError("缺失与非缺失各至少需要 5 条样本")
          cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
          def auc(features):
              model = make_pipeline(StandardScaler(),
                                    LogisticRegression(max_iter=2000))
              score = cross_val_predict(model, features, m, cv=cv,
                                        method="predict_proba")[:, 1]
              return roc_auc_score(m, score)
          a1 = auc(X)
          a2 = auc(np.column_stack([X, np.asarray(y)])) if y is not None else None
          return a1, a2  # 增益仅说明 y 提供了额外预测信息

      # 保留附录原有调用名；实现与05章一致。
      missing_probe = missing_mechanism_probe
      ```
  - 新版协议：与 05 章缺失关联诊断使用相同的输入检查、五折分层划分和折内标准化/逻辑回归 Pipeline，只对折外预测计算 AUC。missing_probe 保留为原调用名。标签 y 仅用于离线探索，部署时未知的 y 不能进入填充输入；AUC 增益不能识别 MAR/MNAR。
  - 旧版输出：训练内拟合分数，仅作历史参考 <!-- markmap: fold -->
    - 旧注释记录 MCAR 0.505/0.506、MAR 0.829/0.829、MNAR 0.642/0.837；旧代码在同一批样本上拟合后评分，原始运行记录未随页附上。这些值不是新版折外输出，不能与新版数值直接比较，也不能用来判定缺失机制。
  - 新版小例的已执行证据：与 05 章同一份 2500 条合成 MAR 反例、seed=42，两个入口产生完全相同的折外 AUC（四舍五入为 0.488 / 0.860）；仅说明已观测 y 提供额外关联信息。输入维度、行数、类别数和每类至少五条的边界也按相同协议检查。不是业务效果实测。
- 4\. 单特征 AUC 排序 ｜ 抓代理变量最快的一段 <!-- markmap: fold --> <!-- #4-auc -->
  - 💻 代码（python，15 行） <!-- markmap: fold -->
    - ```python
      import numpy as np
      from sklearn.metrics import roc_auc_score

      def single_feature_auc(X, y, names, warn=0.85):
          """⭐ 任何单特征 AUC > 0.85 都要人工过一遍它的【写入时刻】"""
          out = []
          for j, nm in enumerate(names):
              v = np.asarray(X[:, j], dtype=float)
              ok = ~np.isnan(v)
              if ok.sum() < 50 or len(np.unique(y[ok])) < 2:
                  continue
              a = float(roc_auc_score(y[ok], v[ok]))
              a = max(a, 1 - a)                       # ⭐ 方向无所谓，看的是"分得开吗"
              out.append((nm, round(a, 3), "🚨 疑似泄漏" if a > warn else ""))
          return sorted(out, key=lambda r: -r[1])
      ```
- 5\. 切分体检 ｜ 三个边界一次查完，都必须是 0 <!-- markmap: fold --> <!-- #5-0 -->
  - 💻 代码（python，15 行） <!-- markmap: fold -->
    - ```python
      import hashlib
      import numpy as np

      def split_audit(X_tr, X_te, t_tr=None, t_te=None, g_tr=None, g_te=None):
          """时间重叠 / 组重叠 / 重复样本跨集。⭐ 任何一个 > 0，就先别看指标了"""
          rep = {}
          if t_tr is not None:
              rep["时间重叠"] = float(np.max(t_tr) - np.min(t_te))
          if g_tr is not None:
              rep["跨集组数"] = len(set(np.asarray(g_tr).tolist())
                                    & set(np.asarray(g_te).tolist()))
          h = lambda A: {hashlib.md5(np.ascontiguousarray(r).tobytes()).hexdigest()
                         for r in np.asarray(A, dtype=float)}
          rep["跨集重复行"] = len(h(X_tr) & h(X_te))
          return rep
      ```
- 6\. out-of-fold 目标编码 ｜ 高基数类别特征 <!-- markmap: fold --> <!-- #6-out-of-fold -->
  - 💻 代码（python，19 行） <!-- markmap: fold -->
    - ```python
      import numpy as np
      from sklearn.model_selection import KFold

      def oof_target_encode(cat_tr, y_tr, cat_te, k=20, n_splits=5, seed=0):
          """⭐ 训练集用折外值，测试集用全训练集映射；k 是平滑强度（10~50）"""
          cat_tr, y_tr = np.asarray(cat_tr), np.asarray(y_tr, dtype=float)
          prior = float(y_tr.mean())

          def fit_map(c, yy):
              return {v: (yy[c == v].sum() + prior * k) / ((c == v).sum() + k)
                      for v in np.unique(c)}          # ⭐ 低频类别被拉回先验

          oof = np.full(len(cat_tr), prior)
          for a, b in KFold(n_splits, shuffle=True, random_state=seed).split(cat_tr):
              mp = fit_map(cat_tr[a], y_tr[a])        # ⭐ 只用【折外】数据 fit
              oof[b] = [mp.get(v, prior) for v in cat_tr[b]]
          mp_all = fit_map(cat_tr, y_tr)
          # ⚠️ 修好之后 CV 分数一定会掉。掉下去的那部分本来就不是你的
          return oof, np.array([mp_all.get(v, prior) for v in np.asarray(cat_te)])
      ```
- 7\. point-in-time join ｜ 生成任何带时间的训练集 <!-- markmap: fold --> <!-- #7-point-in-time-join -->
  - 💻 代码（python，14 行） <!-- markmap: fold -->
    - ```python
      import pandas as pd

      def point_in_time_join(samples, features, entity="uid",
                             sample_ts="event_time", feat_ts="available_time"):
          """⭐ features 的时间列必须是【可用时间】，不是【业务时间】"""
          out = pd.merge_asof(
              samples.sort_values(sample_ts), features.sort_values(feat_ts),
              left_on=sample_ts, right_on=feat_ts, by=entity,
              direction="backward",           # ⭐ 只向过去找，绝不向未来找
              allow_exact_matches=False,      # ⭐ 同一时刻不算"已可用"，宁可保守
          )
          out["_feature_age_h"] = (out[sample_ts] - out[feat_ts]).dt.total_seconds() / 3600
          # ⭐ 有负数 = 穿越，立刻停；中位数应约等于批任务周期的一半
          return out
      ```
- 8\. 按实体切分 + 跨集泄漏探针 ｜ 切分之前 <!-- markmap: fold --> <!-- #8 -->
  - 💻 代码（python，15 行） <!-- markmap: fold -->
    - ```python
      import numpy as np

      def entity_split(entity_ids, test_size=0.3, seed=0):
          """⭐ 同一实体的所有记录只能落在同一侧；去重必须先于切分"""
          ids = np.asarray(entity_ids)
          uniq = np.unique(ids)
          rng = np.random.default_rng(seed)
          rng.shuffle(uniq)
          test_ids = set(uniq[:int(len(uniq) * test_size)].tolist())
          is_test = np.array([i in test_ids for i in ids])
          return ~is_test, is_test

      def leak_probe(g_train, g_valid):
          """验证集里有多少行在训练集有同实体副本。⭐ 期望是 0，不是「比较小」"""
          return float(np.isin(np.asarray(g_valid), np.unique(g_train)).mean())
      ```
- 9\. Kappa + 正类专属一致率 ｜ 看到「同意率 90%」的时候 <!-- markmap: fold --> <!-- #9-kappa-90 -->
  - 💻 代码（python，17 行） <!-- markmap: fold -->
    - ```python
      import numpy as np
      from sklearn.metrics import cohen_kappa_score

      def kappa_report(a, b, c, d):
          """a=两人都标负  b=A负B正  c=A正B负  d=两人都标正"""
          n = a + b + c + d
          po = (a + d) / n
          p1, p2 = (a + b) / n, (a + c) / n
          pe = p1 * p2 + (1 - p1) * (1 - p2)                  # ⭐ 偶然一致率
          y1 = np.array([0] * a + [0] * b + [1] * c + [1] * d)
          y2 = np.array([0] * a + [1] * b + [0] * c + [1] * d)
          return {"同意率Po": round(po, 4), "偶然一致Pe": round(pe, 6),
                  "Kappa": round(float(cohen_kappa_score(y1, y2)), 4),
                  # ⭐ 不平衡数据必须同时看这一行，它才是真实水平
                  "正类专属一致率": round(2 * d / (2 * d + b + c), 4)}

      print(kappa_report(883, 50, 50, 17))    # Po=0.900，而 Kappa 只有 0.2001
      ```
- 逻辑指纹 ｜ 每次产出训练集都算一次，写进 manifest <!-- markmap: fold --> <!-- #manifest -->
  - 💻 代码（python，55 行） <!-- markmap: fold -->
    - ```python
      import hashlib
      import json
      import math
      import numpy as np
      import pandas as pd


      def logical_fingerprint(df: pd.DataFrame, float_dp: int = 6) -> dict:
          """小表演示：按列名规范化整行，排序后保留每一行（含重复行）。"""
          if not df.columns.is_unique or any(type(c) is not str for c in df.columns):
              raise ValueError("列名必须是唯一字符串")
          if type(float_dp) is not int or not 0 <= float_dp <= 15:
              raise ValueError("float_dp 必须是 0 到 15 的整数")
          cols = sorted(df.columns)

          def normalize(value):
              if isinstance(value, np.generic):
                  value = value.item()  # NumPy 数值标量转成 Python 标量
              if value is None or value is pd.NA:
                  return ["null"]
              if isinstance(value, float):
                  if math.isnan(value):
                      return ["null"]
                  if not math.isfinite(value):
                      raise ValueError("不支持无限值")
                  value = round(value, float_dp)
                  return ["float", format(0.0 if value == 0 else value, f".{float_dp}f")]
              if type(value) in (str, bool, int):
                  return [type(value).__name__, value]
              raise TypeError("示例只支持字符串、布尔、整数、有限浮点和空值")

          def encode(value):
              return json.dumps(value, ensure_ascii=False, separators=(",", ":"))

          def digest(value):
              return hashlib.sha256(encode(value).encode("utf-8")).hexdigest()

          rows = [[normalize(v) for v in row]
                  for row in df[cols].itertuples(index=False, name=None)]
          payload = {"columns": cols, "n_rows": len(df), "float_dp": float_dp,
                     "rows": sorted(encode(row) for row in rows)}  # 不转 set，不丢重复次数
          return {
              "fingerprint": digest(payload),  # 清单保存完整 SHA-256；展示时可以截短
              "n_rows": len(df), "n_cols": len(cols),
              "per_column": {c: digest(sorted(encode(row[i]) for row in rows))
                             for i, c in enumerate(cols)},  # 仅定位列值变化，不能证明行配对
          }


      a = pd.DataFrame({"id": ["A", "B"], "price": [1, 2]})
      b = pd.DataFrame({"id": ["A", "B"], "price": [2, 1]})
      print("换了同行配对，总指纹相同吗：",
            logical_fingerprint(a)["fingerprint"] == logical_fingerprint(b)["fingerprint"])  # False
      print("各列值仍相同吗：",
            logical_fingerprint(a)["per_column"] == logical_fingerprint(b)["per_column"])  # True
      ```

## 关键数字与阈值 <!-- markmap: fold --> <!-- #_20 -->
- 📊 表：主题 ｜ 数字 <!-- markmap: fold -->
  - 时间账｜数字：14 周项目：数据相关 51 人日 = 74%，模型选型 4 人日 = 6%（第 1 天就定了）
  - 换模型 vs 修数据｜数字：11 天 +0.019 vs 13 天 +0.065 —— 收益 3.4 倍
  - 标签噪声实验｜数字：换模型差 0.013；修 10% 噪声 0.019\~0.029；GBDT 比 RF 掉得多（−0.0285）
  - 缺量还是缺质｜数字：训练集随机删一半，指标掉 ＜0.005 = 你不缺量，缺质量
  - 疑似哨兵值｜数字：某个具体数值占比 ＞20%（连续变量则任何值 ＞1%）
  - 疑似泄漏（单特征）｜数字：与标签相关 \|r\| ＞0.8；单特征 AUC ＞0.85
  - 时区错位｜数字：同一份数据：按天 PSI ≈0，按小时 PSI 1.457（位移 8 相关系数 1.000）
  - 3σ 掩蔽效应｜数字：上界 3,248 → 混入 50 条错误后 21,530（涨 6.6 倍），只抓到 39/50
  - 重复跨集｜数字：验证集 41.5% 有孪生；1-NN 虚高 +0.1624；有孪生部分 AUC 1.0000
  - 传递闭包相变｜数字：误判率 5e-4 → 1e-3，最大簇从 23 个实体 → 1471 个（64 倍）
  - 阻塞压缩比｜数字：20 万条：城市 1/339，城市+姓氏首字母 1/8842
  - 质量阈值｜数字：历史 P99 × 1.5（误报 0 次、命中 30/30）；拍脑袋 1% 误报 2 次
  - 缺失指示｜数字：一列 0/1 = +0.0285 AUC；-999 在线性模型上 0.654 → 0.629
  - 缺失率行动线｜数字：＞1% 自动生成 \_is_missing；填充统计量只从训练折算
  - Kappa 下限｜数字：训练集 ≥0.60／评测集 ≥0.80／高风险 ≥0.80 且有仲裁
  - 同意率陷阱｜数字：Po 0.900 而 Kappa 0.2001（Pe = 0.874978）
  - 有序标签加权｜数字：无权 0.3964／线性 0.6747／二次 0.8510（同一份数据）
  - 质检抽样量｜数字：n = ln(1−C)/ln(1−p)：2% 缺陷 149 条；抽 200 条全对 = ≤1.49%
  - 试标注收敛｜数字：Kappa 提升 ＜0.05 且新增争议 ＜3 条/轮，两条同时满足
  - 泄漏落差｜数字：单种 0.13–0.15；七种一起 0.977 → 0.573（0.404）
  - 泄漏门禁｜数字：随机切 vs 按时间切，差 ＜0.03
  - 随机流量｜数字：5% 在"区间被切断"时补回 83% 缺口；额外坏账敞口约 6.1%
  - IPW 有效样本量｜数字：＜实际样本量的 30% 就别信这个结论
  - 合成数据封顶｜数字：稀有类合成量 ≤ 真实样本量 × 3\~5
  - 模型坍塌｜数字：纯自消费十代掉 9.9% 有效模态数；加质量过滤一代掉 44%
  - 复现校验｜数字：抽 1000 条，\|Δscore\| ＞0.02 的比例 ＞1% 就算复现失败
  - 日变化率｜数字：＜2% 内容寻址／2–20% 分区+月快照／＞20% 是口径问题不是存储问题
  - 特征取数延迟｜数字：P99 10–20 ms（一次取 200 个特征，不是单 key）
  - k-匿名门禁｜数字：min k ≥ 10 且 min l ≥ 3 才允许对外发布
  - 泛化代价｜数字：5 岁分箱 AUC 掉 0.0003；整列删掉掉 0.1528（500 倍）
  - 哈希枚举｜数字：纯 Python 单核约 1 M hash/s，扫完手机号全空间 5–8 小时；GPU 耗时没有可复核记录
  - DP 小分组｜数字：ε=1 时 n=3 的相对误差 23.0%，n=5000 是 0.0%
  - SISA 分片｜数字：4 片：成本 25%、AUC 掉 0.0006；8 片掉 0.0185（30 倍）

## 事故一行版 <!-- markmap: fold --> <!-- #_21 -->
- 📊 表：章 ｜ 事故 → 教训 <!-- markmap: fold -->
  - 01｜事故 → 教训：换了四次模型，根因是标注按 2023 版规则而线上已是 2024 版 → 45 人日白费，正确修复只要 9 人日；最贵的是那条一直在涨的离线曲线
  - 02｜事故 → 教训：曝光改成「停留 ≥1s」，字段类型全没变 → 正样本率 4.1%→6.2%，下游阈值全失效，19 天。「指标变好了」从来不是「不用查」的理由
  - 03｜事故 → 教训：新增枚举被 .get(x, 3) 静默映射成 unknown → 该渠道 AUC 0.548、坏账 216 万，而整体只降 0.007。整体指标会稀释局部灾难
  - 04｜事故 → 教训：event_ts 从 UTC 改成本地时间（+8h），灰度 3 周把断崖变成缓坡 → 次日留存 31.2%→35.3%。灰度会把故障伪装成漂移
  - 05｜事故 → 教训：一行 fillna(mean) 把 47% 缺失填成 2180.00 → 非一线 AUC 0.583、坏账 4100 万。填充在监控之前，监控的就是填充逻辑
  - 06｜事故 → 教训：只做精确去重（0.4%），近重复 3.1% → 离线 0.871／线上 0.642，17 次实验结论全作废。共用污染评测集时 A/B 保护不了你
  - 07｜事故 → 教训：3σ 从「截断」改成「删除整行」，只删 0.31% → 累计多损失 380 万。模型按笔数优化，损失按金额结算
  - 08｜事故 → 教训：六天的分区都是同一份拷贝，38 条断言 38 绿（行数波动 0.00%）→ 多核销 430 万。盲区不是偏差太大，是偏差为零
  - 09｜事故 → 教训：32 类互斥、0 条边界样例、没做试标注 → 「投诉↔退款」一致率 51%，41 万 + 延期 5 周。根因是把正交属性塞进了互斥类别表
  - 10｜事故 → 教训：评测集单人标注（"口径最统一"）→ Fleiss 只有 0.38，用仲裁金标重测结论完全翻转，62 万
  - 14｜事故 → 教训：「5 折 CV 折间标准差只有 0.004」被当成可靠证据 → 坏账 2900 万。一致性恰恰是泄漏的指纹
  - 15｜事故 → 教训：93.2% 没进面试的投递全标成负样本 → 模型学的是「HR 会不会点开简历」，真实 AUC 0.71 而非 0.88
  - 16｜事故 → 教训：同一套 prompt 造训练集和评测集 → 离线 0.94、真实 0.61，兜底率 8%→27%。出的题和做的题来自同一支笔
  - 17｜事故 → 教训：backfill 原地改写 + 保留期 90 天 ＜ 追溯期 24 个月 → 省下的 5000 元最后花掉 400 多万
  - 18｜事故 → 教训：特征取的是"截至跑数当天" → 离线 0.83／线上 0.68，210 万。最反直觉的是线上是对的、离线错了
  - 19｜事故 → 教训：删了姓名手机号身份证就叫"已匿名" → 87.3% 的人被指名道姓对上。纪要把「已删除直接标识符」写成了「已匿名」

## 术语对照 <!-- markmap: fold --> <!-- #_22 -->
- 📊 表：中文 ｜ 英文 ｜ 一句话 <!-- markmap: fold -->
  - 数据契约｜英文：data contract；一句话：把「我们说好了不改」变成「你一改，你的 CI 就红」
  - 哨兵值｜英文：sentinel value；一句话：0／-999／1970-01-01，不是 NULL，所以缺失率监控看不到
  - 条件随机缺失｜英文：MAR；一句话：只取决于你已观测到的其他字段
  - 非随机缺失｜英文：MNAR；一句话：取决于这个值本身，任何填充都有偏
  - 阻塞｜英文：blocking；一句话：实体解析里先分桶再两两比较；只降召回，不降精确
  - 传递闭包｜英文：transitive closure；一句话：A=B、B=C ⇒ A=C；有相变点，会滚雪球
  - 一致性（标注）｜英文：inter-annotator agreement；一句话：「比按同样比例乱按好了多少」，不是「标得一样的比例」
  - 普遍性效应｜英文：prevalence effect；一句话：同样的同意率，类别越不平衡 Kappa 越低
  - 置信学习｜英文：confident learning；一句话：用模型的预测概率反过来定位可疑标签（第 11 章）
  - 主动学习｜英文：active learning；一句话：让模型挑下一批标什么；有冷启动和采样偏差两个陷阱
  - 评测集污染｜英文：contamination；一句话：评测样本以某种形式已经被模型见过（第 13 章）
  - 数据泄漏｜英文：data leakage；一句话：训练时用了「预测那一刻拿不到」的信息
  - 代理变量｜英文：target leakage；一句话：一个只有事后才存在的字段，几乎是标签的副本
  - 区间截断｜英文：range restriction；一句话：最好分的那批人被筛掉了，剩下的当然更难分
  - 反事实缺失｜英文：counterfactual missing；一句话：「如果当初批了他会怎样」，数据库里永远没有答案
  - 拒绝推断｜英文：reject inference；一句话：被拒绝的样本永远没有标签，怎么补
  - 逆倾向加权｜英文：IPW；一句话：按「被选中概率」的倒数加权；死穴是正性假设
  - 模型坍塌｜英文：model collapse；一句话：自消费下分布宽度单调收缩、中心随机漂移
  - 回填｜英文：backfill；一句话：长得最像修 bug 的破坏性操作
  - 时点正确性｜英文：point-in-time correctness；一句话：取该样本事件时间之前最后一次可见的特征值
  - 可用时间｜英文：available_time；一句话：这个值线上真正能被读到的时刻，不是它描述的时刻
  - 准标识符｜英文：quasi-identifier；一句话：单独无害，组合起来是指纹；重识别的 join 钥匙
  - k-匿名｜英文：k-anonymity；一句话：每种准标识符组合至少对应 k 个人；取最小值不是平均值
  - 差分隐私｜英文：differential privacy；一句话：一个人在与不在，输出分布最多差 $e^{\varepsilon}$ 倍；是制度不是动作
- 模型上线之后 · 附录A 速查（姊妹篇：训完之后的那一半）／ Kaggle · 23 数据泄露与外部数据（竞赛视角的同一件事）／ ML 基础 · 05 评估与过拟合（切分与交叉验证的基本功）／ 大模型全景导论 · 11 评测体系（"评测集继承同样的歧义"在大模型里的重灾区）
- 回到首页 ／ 想亲手跑一遍：第 20 章 实战与挑战项目
