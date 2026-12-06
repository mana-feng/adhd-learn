<p align="center">
  <a href="https://adhd-learn.manafeng.com/"><img src="site/public/assets/logo.png" width="88" height="88" alt="adhd-learn Logo"></a>
</p>
<h1 align="center">adhd-learn</h1>
<p align="center"><strong>把 AI 学习，拆成走得动的小步。</strong></p>
<p align="center">写给没有相关专业基础、或读着读着容易分心的人。<br><strong>20 个学习板块 · 946 个阅读单元</strong></p>
<p align="center">
  <a href="https://adhd-learn.manafeng.com/">在线阅读</a> ·
  <a href="https://adhd-learn.manafeng.com/#practice-routes">学习路线</a> ·
  <a href="https://github.com/mana-feng/adhd-learn/archive/refs/heads/gh-pages.zip">离线下载</a> ·
  <a href="site/README.md">站点工程说明</a> ·
  <a href="LICENSE">AGPL-3.0</a>
</p>

## 特殊设计规范与页面实证（源自 AGENTS.md）

[AGENTS.md](AGENTS.md) 把「少让读者一边学、一边整理」写成了具体规则：先给地图、把同一次计算放在一起、只在需要时展开辅助内容。这些是为了降低阅读与工作记忆负担的教学设计约定（§1.2、§4.6、§5），不是医学干预，也没有经过正式真人试读或 ADHD 临床验证。下面是课程页面的实拍（前 6 张为线上桌面版，第 7 张为实体平板本地预览），展示具体页面如何实现这些规则，不代表全站验收。

| 特殊设计 | 规则要求 | 看页面怎么做 |
| --- | --- | --- |
| 首屏五要素（§5.2、§5.3） | 先给地图和结论，再进入细节 | [01 · 看懂这一页](#design-first-screen) |
| 用图替代文字（§6.1–§6.3） | 需要比较的对象对齐，图注交代怎么读 | [02 · 把线程对齐看](#design-diagram) |
| 公式与算例就近（§4.2、§4.4、§5.5、§6.4） | 定义、代入和结果不隔开，控件只改变该观察的变量 | [03 · 手算再拖滑块](#design-formula) |
| 笔记和杂念分开（§6.7） | 当前页的理解与跨页待办分开记录，不打断正文 | [04 · 记下来，再接着读](#design-notebook) |
| 代码固定深色（§7.1、§7.4） | 网页换主题，代码配色不跟着变 | [05 · 代码与运行结果分开](#design-code) |
| 检查点先想再看（§4.8） | 换数字独立作答，答案按需展开 | [06 · 用新数字检验理解](#design-checkpoint) |
| 平板按需手写（§6.7 扩展） | 仅平板界面显示手写标签；按页记录与跨页草稿分开，纯本机存储 | [07 · 平板直接动笔算](#design-tablet-ink) |

<a name="design-first-screen"></a>
### 01 · 不滚动，先看懂这一页

- **规则（[§5.2、§5.3](AGENTS.md#reading-rules)）：** 桌面首屏给出核心问题、知识地图、一句话结论、可检查的目标和先修；扫读则靠小节开头的结论，不靠反复加粗。
- **图里可见：** GPU 课先问「换个张量形状、加个条件或换成 Softmax，为什么 GPU 的工作方式就变了？」四格总览给出阅读顺序：看尾组、看分支、看汇总，最后做排查。目标、先修和右侧小节导航也在首屏。

<img src="site/brand/readme/first-screen-and-map.png" alt="GPU 执行模型课程首屏：核心问题、四步读图路线、一句话结论、学习目标、先修、四格总览与小节导航" width="860">

*实拍：[AI 基础设施 02-3 · 执行模型](https://adhd-learn.manafeng.com/AI基础设施/02-3.html)。*

<a name="design-diagram"></a>
### 02 · 把需要比较的线程对齐看

- **规则（[§6.1–§6.3、§4.6](AGENTS.md)）：** 图承担关系说明，不逐句复述正文；图注指出先看哪里、哪些标记容易误读，并给出依据。
- **图里可见：** 奇偶两行沿相同的线程编号对齐。斜线表示「不参与当前指令」，不是没有输入；图注提示对齐看这两行，并链接 NVIDIA 的 CUDA 说明。

<img src="site/brand/readme/diagram-replaces-prose.png" alt="分支发散白板图：奇偶线程的两条指令按列对齐，斜线表示未参与当前指令，图下注明 CUDA 依据" width="860">

*实拍：[AI 基础设施 02-3 · 分支发散](https://adhd-learn.manafeng.com/AI基础设施/02-3.html#s2)。*

<a name="design-formula"></a>
### 03 · 在公式旁手算，再拖一个滑块

- **规则（[§4.2、§4.4、§5.5、§6.4](AGENTS.md)）：** 公式旁解释符号并保留数字代入；例子不靠故事，交互说清改什么、看哪里。
- **图里可见：** 用 `3×2 + 4×1 + 10 = 20` 手算预测值。下方控件只改第一个特征，其他项固定；图中把每项贡献和预测值一起更新。截图中的滑块位置不同于手算例。

<img src="site/brand/readme/formula-and-widget.png" alt="线性回归预测式、逐项符号解释、等于 20 的数字算例，以及改变第一个特征的预测滑块" width="860">

*实拍：[机器学习基础 03 · 预测式](https://adhd-learn.manafeng.com/机器学习与深度学习基础/03-线性模型.html#s1)。*

<a name="design-notebook"></a>
### 04 · 笔记记理解，杂念先放一边

- **规则（[§6.7](AGENTS.md#notebook-panel)）：** 页内笔记和跨页杂念分区，只在当前浏览器保存；浮窗在桌面不能遮住主栏。
- **图里可见：** 右侧同时看得到「笔记」「杂念」标签、本机保存提示和导出、清空入口；课程正文仍在左侧。图示的是空白状态，没有录入个人内容。

<img src="site/brand/readme/notebook-thoughts-panel.png" alt="浅色课程正文旁打开的笔记本，杂念标签选中，显示空清单、本机保存提示、导出和删除入口" width="860">

*实拍：[AI 基础设施 02-3 · 笔记本](https://adhd-learn.manafeng.com/AI基础设施/02-3.html)。桌面截图中只有「笔记」「杂念」两个标签；识别为平板界面时，才会出现[「手写」标签](#design-tablet-ink)。*

<a name="design-code"></a>
### 05 · 网页是浅色，代码仍是深色

- **规则（[§7.1、§7.4](AGENTS.md#code-theme)，见 §4.5）：** 代码主体使用统一的固定深色背景；运行结果与源代码分开，便于对照。
- **图里可见：** 浅色页面里，带行号的 Python 代码和下方独立的「运行结果（3 行）」框都是深色。`#1e1e1e` 来自[代码阅读器样式](site/public/assets/code-reader.css)的共享颜色变量；截图只展示一个页面的状态，不是全站对比度或代码复跑结果。

<img src="site/brand/readme/fixed-dark-code.png" alt="浅色课程页面中的固定深色 Python 代码阅读器，带行号和单独的三行运行结果框" width="860">

*实拍：[机器学习基础 03 · 线性回归](https://adhd-learn.manafeng.com/机器学习与深度学习基础/03-线性模型.html)。*

<a name="design-checkpoint"></a>
### 06 · 换一组数，先自己算

- **规则（[§4.8](AGENTS.md)）：** 计算和解释题不先给选项，答案和解析放在折叠区；回顾题可把读者带回用到的前课。
- **图里可见：** 把算例换成 200 万个元素重新估算，另有「容量与带宽」复习回链和自我总结。截图展开了共用的「答案与解析」，可对照上方题干查看中间计算。

<img src="site/brand/readme/checkpoint-recall.png" alt="算术强度课程检查点：无选项的换数字计算题、容量与带宽复习回链，以及已展开的答案和计算步骤" width="860">

*实拍：[AI 基础设施 03-2 · 检查点](https://adhd-learn.manafeng.com/AI基础设施/03-2.html#_10)。*

<a name="design-tablet-ink"></a>
### 07 · 平板界面才出现的「手写」纸面

- **什么时候显示：** 课程页结合视口短边（至少 600 CSS 像素）、触控能力和设备特征识别平板界面。普通桌面、鼠标优先的触屏笔电和手机保持原来的「笔记」「杂念」两栏；平板分屏缩得太窄时，已打开的「手写」会切回「笔记」。
- **怎么写：** 触控平板默认启用「仅笔」时，触控笔落笔、单指滚动纸面，也兼容把笔上报为鼠标主键的浏览器。关闭「仅笔」后可用手指书写、双指滚动。纸面可切换宽窄栏、向下加长，并提供三种随主题变化的墨色、橡皮、撤销／重做和 PNG 导出。
- **保存在哪里：** 「记录」按课程页保存，「草稿」跨页共用。矢量笔迹保存在当前浏览器的 IndexedDB，不上传，也不做文字识别。实现见[笔记脚本](site/public/assets/notebook-panel.js)和[样式](site/public/assets/notebook-panel.css)。本版已通过局域网实体平板复测，尚未部署到线上。

- **图里可见：** 左侧为课程首屏，右侧展开笔记本的「手写」标签，可见「记录 / 草稿」切换、笔、橡皮、三色墨水、撤销／重做、「仅笔」开关、「窄栏」切换、点阵纸面、清空与导出按钮，以及底部的纯本机保存提示。

<img src="site/brand/readme/tablet-handwriting.jpg" alt="实体平板上的课程页与右侧展开的笔记本手写标签，显示记录与草稿切换、笔、橡皮、三色墨水、撤销重做、仅笔开关、窄栏切换、点阵纸面、清空导出和本机保存提示" width="860">

*实拍：[PyTorch 这个框架本身 04 · detach / no_grad / requires_grad](https://adhd-learn.manafeng.com/PyTorch这个框架本身/04-detach与no_grad.html)（实体平板本地预览）。*

### 一份大纲，两种读法

课程以 [Markdown 总纲](index.md)和各板块源码为准：同一份大纲能用 Markmap 看知识关系，也能由 [Astro](site/README.md) 生成静态课程。首页有按方向和按成果的路线，课程地图用于找路，不是必须从头打卡的清单。下载静态站点解压后可打开 `index.html` 离线阅读；StatCounter 只在 HTTPS 生产域名下加载。

## 从哪里开始

| 如果你现在…… | 可以先做这一小步 |
| --- | --- |
| 还没写过代码 | [先看一行输入怎么变成一个预测](https://adhd-learn.manafeng.com/机器学习与深度学习基础/01-10分钟训练你的第一个模型.html#lesson-result)，不用先装环境。 |
| 会 Python，没学过机器学习 | [动手运行第一个小模型](https://adhd-learn.manafeng.com/机器学习与深度学习基础/01-10分钟训练你的第一个模型.html#lesson-run)，比较训练与测试结果。 |
| 已有经验，想选个方向 | [先看大模型全景导论](https://adhd-learn.manafeng.com/大模型全景导论/00-怎么用这份导论.html)，再选模型原理、部署、知识库或多模态。 |

## 课程地图

下表按站点的八个分组组织。阅读单元数不含板块目录页；20 个板块合计 944 个，加上站点根目录的独立阅读页，共 946 个。另可直接阅读专题：[现代 Transformer：四个小升级](https://adhd-learn.manafeng.com/transformer-four-upgrades.html)。

| 分组 | 板块 | 讲什么 | 阅读单元 |
| --- | --- | --- | ---: |
| 设备、算力与框架 | ⚙️ [AI 基础设施](https://adhd-learn.manafeng.com/AI基础设施/index.html) | 理解显存、带宽、并行和推理服务，让模型跑得起。 | 73 |
| 设备、算力与框架 | 🔥 [PyTorch 这个框架本身](https://adhd-learn.manafeng.com/PyTorch这个框架本身/index.html) | 理解张量、autograd、nn.Module 与模型保存的工作方式。 | 23 |
| 编程与数据准备 | 🔢 [NumPy 与向量化思维](https://adhd-learn.manafeng.com/NumPy与向量化思维/index.html) | 从广播、索引到内存布局，学会把数组作为整体思考。 | 41 |
| 编程与数据准备 | 🗄️ [SQL 查询这一关](https://adhd-learn.manafeng.com/SQL查询这一关/index.html) | 把问题写成查询，避开 JOIN、NULL 和窗口函数的陷阱。 | 37 |
| 编程与数据准备 | 🗃️ [数据这一关](https://adhd-learn.manafeng.com/数据这一关/index.html) | 处理脏数据、标注、评测集与泄漏，守住模型的输入。 | 64 |
| 数学与模型原理 | 🔬 [机器学习的数学原理](https://adhd-learn.manafeng.com/机器学习的数学原理/index.html) | 从最大似然到反向传播，补上方法背后的「为什么」。 | 30 |
| 数学与模型原理 | 🔍 [不靠数据的 AI](https://adhd-learn.manafeng.com/不靠数据的AI/index.html) | 从搜索、约束到贝叶斯网络，认识另一条解决问题的路。 | 55 |
| 数学与模型原理 | 🧱 [机器学习与深度学习基础](https://adhd-learn.manafeng.com/机器学习与深度学习基础/index.html) | 从第一个预测开始，理解树模型、神经网络和训练调试。 | 54 |
| 深度算法进阶 | 🗺️ [大模型全景导论](https://adhd-learn.manafeng.com/大模型全景导论/index.html) | 看清 Transformer、RAG、微调与多模态，找到想深入的方向。 | 35 |
| 深度算法进阶 | 🎨 [扩散模型](https://adhd-learn.manafeng.com/扩散模型/index.html) | 从噪声与去噪，到 Latent Diffusion、CFG 和 ControlNet。 | 19 |
| 深度算法进阶 | 🎮 [强化学习基础](https://adhd-learn.manafeng.com/强化学习基础/index.html) | 从 MDP、Q-learning 到 PPO，再理解 RLHF 与 DPO。 | 33 |
| 专项建模与实验 | 🎯 [推荐算法](https://adhd-learn.manafeng.com/推荐算法/index.html) | 从协同过滤、工业推荐系统，到深度模型与生成式推荐。 | 71 |
| 专项建模与实验 | 🧪 [科学问题怎么变成模型](https://adhd-learn.manafeng.com/科学问题怎么变成模型/index.html) | 数据昂贵时，如何结合领域知识、表示与实验设计。 | 10 |
| 专项建模与实验 | 🏆 [Kaggle 竞赛方法论](https://adhd-learn.manafeng.com/Kaggle竞赛方法论/index.html) | 围绕验证、特征和调参，查阅 NLP、CV 与时序竞赛方法。 | 65 |
| 智能体与应用 | 🤖 [智能体工程](https://adhd-learn.manafeng.com/智能体工程教程/index.html) | 从 Agent 循环到工具、MCP、评测与安全，逐步构建智能体。 | 88 |
| 智能体与应用 | 📚 [Claude 博客资料库](https://adhd-learn.manafeng.com/Claude博客资料库/index.html) | 按主题查阅官方博客的中文整理，保留原文链接与出处。 | 38 |
| 工程交付与上线 | 🧱 [AI 全栈](https://adhd-learn.manafeng.com/AI全栈/index.html) | 把模型包成产品：流式接口、数据库、多租户与部署。 | 93 |
| 工程交付与上线 | 📡 [模型上线之后](https://adhd-learn.manafeng.com/模型上线之后/index.html) | 从灰度回滚到漂移监控、归因与 A/B 实验。 | 29 |
| 决策与安全专题 | ⚖️ [博弈论与集体决策](https://adhd-learn.manafeng.com/博弈论与集体决策/index.html) | 从逻辑到博弈、匹配、公平分配与集体决策。 | 60 |
| 决策与安全专题 | 🔐 [密码学与信息安全](https://adhd-learn.manafeng.com/密码学与信息安全/index.html) | 从加密、哈希到零知识证明，理解信任是怎样建立的。 | 26 |

## 仓库与本地构建

| 分支 | 内容 |
| --- | --- |
| `main` | 从[总纲](index.md)进入各板块的 Markdown；[Astro 工程](site/README.md)维护模板、图示、控件和公共资源。 |
| `gh-pages` | 只发布构建生成的 HTML 与配套资源，GitHub Pages 从分支根目录发布。 |

在仓库根目录运行（需 Python 和与项目依赖兼容的 Node.js）：

```powershell
npm --prefix site ci
python -X utf8 site/scripts/outline_to_json.py
node site/node_modules/astro/bin/astro.mjs build --root site --outDir .astro/pages-build
python -m http.server 8768 --bind 127.0.0.1 --directory site/.astro/pages-build
```

打开 <http://127.0.0.1:8768/>。构建放在 `site/` 下，便于 Astro 预渲染解析本地依赖。修改课程时请改 Markdown，不要直接编辑生成的 HTML。发布时将构建结果连同 `CNAME` 和 `.nojekyll` 一起同步到 `gh-pages`。

源码写法与维护要求见 [AGENTS.md](AGENTS.md)。查看思维导图见 [Markmap 使用说明](tools/markmap/README.md)；也可运行这些检查：

```powershell
npm --prefix tools/markmap ci
node tools/markmap/scripts/dump-tree.mjs . "$env:TEMP/tree.json"
python -B -X utf8 site/scripts/check_readability.py "AI基础设施"
```

## 许可

本项目使用 [AGPL-3.0](LICENSE) 许可。发现错误或有更清楚的讲法，欢迎提交 [Issue](https://github.com/mana-feng/adhd-learn/issues) 或 Pull Request。
