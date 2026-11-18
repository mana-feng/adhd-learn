# adhd-learn

**一套为「没有基础 + 注意力容易跑掉」的人重新组织过的中文 AI / 机器学习教程库。**

23 个板块，536 个阅读页，全部是静态 HTML，下载后双击就能离线看。

在线版：[adhd-learn.manafeng.com](https://adhd-learn.manafeng.com)

## 怎么读

- **在线读：** 打开[总目录](https://adhd-learn.manafeng.com/)，选一个板块进入。
- **离线读：** 下载仓库（`Code → Download ZIP`），解压后双击 `index.html`。没有构建步骤，不需要安装任何东西。

不知道从哪里开始，可以先读[《大模型全景导论》](https://adhd-learn.manafeng.com/大模型全景导论/index.html)，它用来帮你选方向。

## 课程知识大纲

[下载 Draw.io 课程大纲](./knowledge-architecture.drawio)，在文件页点 **Download raw file**。用 draw.io 桌面版打开，或在 [app.diagrams.net](https://app.diagrams.net/) 选择「设备」后打开下载的文件。

大纲共 32 页，按课程、章节、小节和要点组织，并标出学习路线。这是 2026 年 11 月 13 日的快照。课程后续更新以站点为准，图中的规划项也可能还未实施。

黄色节点标记隐藏规划图层的入口。打开后可以在图层面板查看，节点点击行为取决于打开方式。图中部分原文和维护源链接指向原本地工作区，下载后可能打不开。阅读课程请从[站点首页](https://adhd-learn.manafeng.com/)进入。

## 页面上的固定零件

大多数课程页带有下面几样东西，用来应对中途被打断的情况：

| 零件 | 用途 |
| --- | --- |
| ⏱ 时间徽章 | 估计读完这一页需要多久 |
| 🎯 一句话 | 把整页压成一句结论，只读这一句也可以 |
| ⚡ 走神救援 | 把要点拆成可以扫读的短条目，隔几天回来先读这一块 |
| ✅ 检查点 | 几道带答案和解析的题，用来确认自己读懂了 |

另外，正文里的常见术语可以点开看白话解释，代码块统一使用深色阅读器，流程和结构用图表示。

阅读进度保存在你自己浏览器的 localStorage 里。在线版会加载 StatCounter 的访问统计，离线打开时不加载。

## 23 个板块

括号里是阅读页数，不含板块目录页。

### 先打地基

| 板块 | 讲什么 |
| --- | --- |
| [机器学习与深度学习基础](https://adhd-learn.manafeng.com/机器学习与深度学习基础/index.html)（33） | 其余板块都建在它上面 |
| [机器学习的数学原理](https://adhd-learn.manafeng.com/机器学习的数学原理/index.html)（19） | 上一层为什么能起作用 |
| [大模型全景导论](https://adhd-learn.manafeng.com/大模型全景导论/index.html)（35） | 索引式的导览，帮你选方向 |

### 各个方向

| 板块 | 讲什么 |
| --- | --- |
| [智能体工程教程](https://adhd-learn.manafeng.com/智能体工程教程/index.html)（75） | 大模型应用层，从裸 HTTP 到框架 |
| [强化学习基础](https://adhd-learn.manafeng.com/强化学习基础/index.html)（17） | 序贯决策、RLHF、DPO |
| [推荐算法](https://adhd-learn.manafeng.com/推荐算法/index.html)（27） | 工业系统视角的推荐 |
| [Kaggle竞赛方法论](https://adhd-learn.manafeng.com/Kaggle竞赛方法论/index.html)（25） | 打榜时查阅的手册 |
| [不靠数据的AI](https://adhd-learn.manafeng.com/不靠数据的AI/index.html)（22） | 搜索、α-β 剪枝、约束满足、贝叶斯网络 |
| [博弈论与集体决策](https://adhd-learn.manafeng.com/博弈论与集体决策/index.html)（29） | 对手会算计你时怎么决策 |
| [密码学与信息安全](https://adhd-learn.manafeng.com/密码学与信息安全/index.html)（26） | 密码学和安全的基本功 |
| [扩散模型](https://adhd-learn.manafeng.com/扩散模型/index.html)（12） | 从噪声到样本的生成路线 |
| [科学问题怎么变成模型](https://adhd-learn.manafeng.com/科学问题怎么变成模型/index.html)（10） | 把科学问题转换成假设、模型与检验 |

### 让它真的跑起来

这四个板块接成一条产品线：数据 → 建模 → 包成产品 → 上线之后。

| 板块 | 讲什么 |
| --- | --- |
| [数据这一关](https://adhd-learn.manafeng.com/数据这一关/index.html)（22） | 数据进模型之前的那一半 |
| [AI全栈](https://adhd-learn.manafeng.com/AI全栈/index.html)（29） | 后端、流式、存储、认证、队列、部署 |
| [AI基础设施](https://adhd-learn.manafeng.com/AI基础设施/index.html)（28） | 算力与工程底座 |
| [模型上线之后](https://adhd-learn.manafeng.com/模型上线之后/index.html)（22） | 模型训完之后的那一半 |

### 手上的工具

这几个板块不是 API 教程，讲的是那些不报错、但结果是错的地方。

| 板块 | 讲什么 |
| --- | --- |
| [Python会咬你的地方](https://adhd-learn.manafeng.com/Python会咬你的地方/index.html)（12） | 名字与对象、生成器、装饰器、GIL、编码 |
| [NumPy与向量化思维](https://adhd-learn.manafeng.com/NumPy与向量化思维/index.html)（13） | 广播、视图与拷贝、内存布局、整数溢出 |
| [SQL查询这一关](https://adhd-learn.manafeng.com/SQL查询这一关/index.html)（12） | 执行顺序、JOIN、NULL 三值逻辑、窗口函数 |
| [PyTorch这个框架本身](https://adhd-learn.manafeng.com/PyTorch这个框架本身/index.html)（12） | autograd、就地操作、state_dict、自定义算子 |
| [框架底下是C++](https://adhd-learn.manafeng.com/框架底下是C++/index.html)（8） | 从 Python 报错往下追会遇到的几堵墙 |
| [代码题拆解](https://adhd-learn.manafeng.com/代码题拆解/index.html)（10） | 代表题的不变量、边界和可运行代码 |

### 一手资料

| 板块 | 讲什么 |
| --- | --- |
| [Claude博客资料库](https://adhd-learn.manafeng.com/Claude博客资料库/index.html)（38） | 官方博客整理，可回溯原文 |

另有一个独立专题页：[现代 Transformer：四个小升级](https://adhd-learn.manafeng.com/transformer-four-upgrades.html)。

## 仓库里有什么

| 位置 | 用途 |
| --- | --- |
| `index.html` | 总目录 |
| 23 个板块目录 | 每个目录一个 `index.html` 加若干课程页 |
| `transformer-four-upgrades.html` | 独立专题页 |
| `knowledge-architecture.drawio` | 课程知识大纲单文件 |
| `assets/` | 样式、阅读交互脚本、公式渲染（KaTeX）、字体和图 |
| `AGENTS.md` | 给协作 Agent 的编辑规则 |
| `CNAME`、`.nojekyll` | GitHub Pages 部署配置 |

仓库发布静态站点和课程知识大纲单文件。课程页直接维护，没有构建步骤。规范草稿、脚本和实验工程等本地工作资料不进仓库，`AGENTS.md` 不依赖这些文件也能完整使用。

在本地工作区，可从根目录的 `XMind/` 打开最新版课程大纲，旧版保存在 `XMind/历史版本/`。

课程里的实验目录和命令用于解释实现流程，下载本仓库不能直接运行完整实验。

## 许可

[AGPL-3.0](LICENSE)

内容整理自公开资料与课程讲义。发现错误或有更好的写法，欢迎提 Issue 或 Pull Request。
