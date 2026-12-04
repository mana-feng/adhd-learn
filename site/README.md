# 网站工程（site/）

用 Astro 把上一级文件夹里的 `*.md`（课程大纲）生成整个网站，输出到上一级的 `webpage-rebuild/`。

- 只读课程大纲文件夹里的文件，和原来的静态 HTML 网站没有任何关联（2026-11-26 从原仓库复制出来时验证：在独立文件夹构建，输出与原仓库里的构建逐字节相同；每个页面加载的文件都在 `webpage-rebuild/` 里面）。
- 同一天起全站统一：**一个课程页外壳、一个侧栏、一个目录页模板，各一份样式**。不再按板块、按批次各写一套页面样式和侧栏。

## 构建

在上一级文件夹（课程大纲的根目录）运行：

```powershell
python -X utf8 site/scripts/outline_to_json.py
```

```powershell
cd site; $env:ASTRO_TELEMETRY_DISABLED = 1; npx astro build
```

- 第一步读大纲和 `data/`、`figures/`、`widgets/`，每页写一个 JSON 到 `src/content/xmind/`（生成物，可以随时删）。
- 第二步输出到 `../webpage-rebuild/`：约 1,000 个课程页、23 个板块目录页，加上 `public/` 里的静态文件。
- `node_modules/` 已经装好；换机器时在本目录运行 `npm ci`。

要隐藏整个板块，在 `data/hidden-modules.json` 中填入它的目录名，再执行上述两步。首页目录、板块目录页和课程页会从生成结果中移除，站内 Markdown 链接会保留文字。恢复显示时，从列表移除目录名并重新构建。

## 模块：改什么就去哪里

| 模块 | 文件 | 说明 |
| --- | --- | --- |
| 全站基础 | `public/assets/site.css` | 主题色（浅色、深色、跟随系统）、字号、基础排版、页眉。**主题色只在这里定义一次** |
| 网站 logo | `brand/logo.png` + `scripts/make-icons.mjs` | 原图放在 brand/；运行 `node scripts/make-icons.mjs` 生成页眉 logo（`public/assets/logo.png`）、标签页图标（`favicon-32.png`、`public/favicon.ico`）、手机主屏幕图标（`apple-touch-icon.png`）。三种页面的 `<head>` 都引用它们；页眉「总目录」前和首页左上角显示 logo |
| 课程页外壳 | `src/layouts/Lesson.astro` + `public/assets/lesson.css` + `public/assets/lesson.js` | 所有课程页共用。结构：页眉 → 封面 → 侧栏「本页学习路线」→ 正文 → 打卡 → 上下页 |
| 侧栏 | 同上 | 链接按本页小节生成（没有 JavaScript 也能用）；当前位置高亮、第 n / N 节；「记住当前位置」存在 `reading-place:v1:<路径>`，也读原来三种侧栏的旧记录。宽屏在右侧，窄屏（≤1060px）折叠在封面下面 |
| 记住这一段 | `LessonBody.astro` + `lesson.js` | 每节末尾一个按钮，和侧栏「记住当前位置」存同一条记录。哪些板块有：`outline_to_json.py` 的 `SECTION_SAVE_MODULES`（现在只有 NumPy，原网站就有） |
| 术语弹窗、公式讲解 | `public/assets/popups.js` + `lesson.css`；数据 `public/assets/glossary-terms.js`、`data/formula-help.json`、`data/glossary-local.json`、`data/glossary-pages.json` | 一个脚本、一个弹窗。**术语**：正文里第一次出现的常见术语可点（每页最多 14 个），185 条解释在 glossary-terms.js；6 页按本页例子改写了几个术语（glossary-local.json，页内 `script.lesson-glossary`）。**公式**：登记过的独立公式在构建时渲染成带标记的 KaTeX（`inline.mjs` 的 `setFormulaHelp`），可点的部分是 `data-fh`；公式下面一行「逐项看」。认公式按整条 TeX（去空白和开头的 `\displaystyle`）相等，改过的公式不加讲解 |
| 页内搜索 | `public/assets/page-search.js` + `lesson.css` | 速查页共用一个搜索框。控件 HTML 写 `<section class="page-search" data-page-search="rows或sections" hidden>`：rows 搜表格行，sections 搜小标题和它下面的文字。结果是跳转链接，正文不隐藏 |
| 正文块 | `src/components/xm/Block.astro`、`LessonBody.astro` | 段落、列表、小标题、表格、代码、公式、检查点、折叠、图、术语、交互控件、任务清单 |
| 检查点、任务清单 | `public/assets/lesson-components.css` + `quiz.js`、`reading-tasks.js` | 全站一份 |
| 代码 | `public/assets/code-reader.css` + `code-reader.js` | 固定深色代码主题（AGENTS 第 7 节） |
| 图 | `figures/<板块>/<编号>.html` + `public/assets/lesson-figures.css` | 图的本体在 figures/，根目录专题用 `_root`。图的样式按板块限定（`[data-module="板块"] …`） |
| 交互控件 | `widgets/<板块>/<编号>.html` + `widgets/manifest.json` + `public/assets/widgets/` | 根目录专题用 `_root`。manifest 登记控件所需脚本和 body 属性，只有用到的页面才加载 |
| 板块目录页 | `src/pages/[module]/index.astro` + `public/assets/catalog.css` | 23 个板块共用。文字来自 `<板块>/index.md` 的「📄 目录页」 |
| 首页 | `src/pages/index.astro` + `public/assets/home.css` | 文字来自主大纲 `index.md`（「📄 首页」「开始学习」「课程目录」「跨课专题」）和各板块的「首页卡片：」。学习路线按方向和成果组织，阅读指南表格支持行内链接和粗体。颜色用 site.css |
| 大纲读写 | `scripts/outline.py` | 层级、块、行尾注释的规则，和上一级的 `README.md` 一起改 |
| 生成规则 | `scripts/outline_to_json.py`、`scripts/skins.py` | 大纲 → 每页 JSON |
| 数据 | `data/progress.json`、`data/tasks.json`、`data/source-pages.json`、`data/passthrough.json`、`data/formula-help.json`、`data/glossary-*.json` | 打卡进度键、可勾选的任务标题、原来的页面网址（用来找拆出的子页属于哪个原章节，并读旧的阅读位置记录）、直接放在 public/ 的页面（目前为空）、公式讲解、术语弹窗 |
| 静态页 | 无 | 所有页面都从大纲生成，包括 Transformer 四项升级专题 |

新加一种页面元素时：结构写进 `Block.astro`，样式写进 `lesson.css`（或 `lesson-components.css`），**不要按板块单独写**。只有图和交互控件的样式按板块限定。

## 页面怎样拼出来

- 封面：大纲页首的「一句话 / 读完会做什么 / 先修」，以及旧页迁移来的栏目标签、问题、导语。
- 小节：`##` 标题；整页挂在一个 `##` 下的旧页，按「零、一、二……检查点、本节回顾」提回小节。
- 锚点：大纲里的 `<!-- #锚点 -->`。没写的小节用 `s1`、`s2`……。
- 图：`🖼 图：` 一行的 `<!-- fig: 编号 -->` 指向 `figures/` 的文件，图注用大纲的这一行。没有编号的图显示虚线框「图（待接入）」。
- 交互控件：`🎛` 一行换成 `widgets/` 里的 HTML。ML 03a 拆成四个子页后，每页只放其中几个小实验，脚本跳过不在本页的那几个。
- 任务清单：连续的任务项合成一个清单，编号按本页顺序（`data-task-key`），和原网站一致。任务标题要登记在 `data/tasks.json`，任务的内容要缩进在标题下面。原网站用自己的键存勾选记录的页面（ML 18 的 `minitorch-task-progress-v1`）登记在 `outline_to_json.py` 的 `LEGACY_TASK_STORES`，第一次打开时读旧记录。
- 打卡：沿用原来的进度键；目录页的进度条读同一份记录。
- 拆出的子页（`09-3`、`05-选读`、`01-案例-1`）：打卡用自己的文件名，进度键沿用本板块的。

## 现状（2026-11-26）

| | |
| --- | --- |
| 课程页 | 1,003 页，使用统一外壳，有小节的页面显示统一侧栏 |
| 板块目录页 | 23 页，统一模板 |
| 首页 | 从大纲生成，课程目录有八个分类，七条方向路线默认收起，四张成果路线卡片直接显示。阅读指南表格保留原有链接和强调 |
| 图 | 429 张在 figures/，另有 6 张在 NumPy 小实验控件里。PyTorch 01 仍有 1 张待接入 |
| 交互控件 | 19 个，包括 Transformer 专题的四项切换控件和 ML、PyTorch 附录的搜索框 |
| 任务清单 | ML 18 改用统一清单（2026-11-26），NumPy 每节末尾的「记住这一段」接回统一外壳 |
| 术语弹窗 | 全部课程页（原网站所有课程页都有） |
| 公式讲解 | 原网站 33 页、122 条公式有讲解（2026-11-26 从原网站收来）。100 条在新页面上找到同一条公式，接在 40 页上；22 条的 TeX 在大纲里改过（ML 03a、03b、03d、04、03，数学原理 07），没有接，需要时按新公式重写讲解，写进 `data/formula-help.json` |

搜索框的行为统一成「列出跳转链接、正文不隐藏」。原网站 ML 附录B/C 的搜索是把不匹配的卡片藏起来，这里没有沿用。

`lesson-components.css` 末尾手工补了任务阶段跳转（`.reading-stage-nav`）的样式。

还缺的：

- **公式讲解没接上的 22 条**：见上表。`outline_to_json.py` 运行时在报告的 `formula_help.missing` 里列出。
- **非交互的版式块**：原网站正文里的流程块、对比卡片、步骤块、计算框（`visual-block-*`）在大纲里已经变成普通列表。
- **大纲里丢掉的东西**：小节标题前的 emoji、「⏱ 22 分钟 ｜ ⭐ …」一行、正文里的粗体和行内链接、被压平的上标（10⁹ 写成了 109）。
- **尚未全站覆盖的验证**：关闭 JavaScript（已单独验证首页方向路线和 Transformer 专题）、打印、真机、屏幕阅读器。
