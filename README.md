# adhd-learn

一套面向没有专业基础、容易分心的读者的中文 AI / 机器学习教程。

- **在线阅读：** [adhd-learn.manafeng.com](https://adhd-learn.manafeng.com/)
- **离线阅读：** [下载 `gh-pages` 的静态站点](https://github.com/mana-feng/adhd-learn/archive/refs/heads/gh-pages.zip)，解压后打开首页。

## 仓库与发布

| 分支 | 内容 |
| --- | --- |
| `main` | Markdown 课程大纲（根目录与各板块）、Astro 构建工程 [`site/`](site/README.md)、[`tools/markmap/`](tools/markmap/README.md)、[`AGENTS.md`](AGENTS.md) |
| `gh-pages` | 构建生成的 HTML、样式、脚本和站点资源；GitHub Pages 从分支根目录发布 |

课程以 Markdown 为唯一维护源，不直接编辑生成的 HTML。图示、控件和公共资源随 Astro 工程维护。访问统计仅在 HTTPS 生产域名上加载，本地预览不加载 StatCounter。

## 本地构建与预览

在仓库根目录运行（需 Python 和项目依赖兼容的 Node.js）：

```powershell
npm --prefix site ci
python -X utf8 site/scripts/outline_to_json.py
node site/node_modules/astro/bin/astro.mjs build --root site --outDir .astro/pages-build
python -m http.server 8768 --bind 127.0.0.1 --directory site/.astro/pages-build
```

打开 <http://127.0.0.1:8768/>。构建输出放在 `site/` 内，便于 Astro 预渲染解析本地依赖。发布时将构建结果（包括自定义域名配置和 `.nojekyll`）同步到 `gh-pages`。

用 Markmap 查看导图、检查大纲结构，也可检查阅读负担：

```powershell
npm --prefix tools/markmap ci
node tools/markmap/scripts/dump-tree.mjs . "$env:TEMP/tree.json"
python -B -X utf8 site/scripts/check_readability.py "AI基础设施"
```

模板、图示和控件见 [网站工程说明](site/README.md)。

## 课程目录

当前构建包含 **20 个板块、946 个阅读单元**（含独立根目录阅读页）。下表按各板块实际生成的阅读页计数，不含板块目录页。

| 板块 | 目录阅读单元数 |
| --- | ---: |
| [AI 基础设施](https://adhd-learn.manafeng.com/AI%E5%9F%BA%E7%A1%80%E8%AE%BE%E6%96%BD/index.html) | 73 |
| [PyTorch 这个框架本身](https://adhd-learn.manafeng.com/PyTorch%E8%BF%99%E4%B8%AA%E6%A1%86%E6%9E%B6%E6%9C%AC%E8%BA%AB/index.html) | 23 |
| [NumPy 与向量化思维](https://adhd-learn.manafeng.com/NumPy%E4%B8%8E%E5%90%91%E9%87%8F%E5%8C%96%E6%80%9D%E7%BB%B4/index.html) | 41 |
| [SQL 查询这一关](https://adhd-learn.manafeng.com/SQL%E6%9F%A5%E8%AF%A2%E8%BF%99%E4%B8%80%E5%85%B3/index.html) | 37 |
| [数据这一关](https://adhd-learn.manafeng.com/%E6%95%B0%E6%8D%AE%E8%BF%99%E4%B8%80%E5%85%B3/index.html) | 64 |
| [机器学习的数学原理](https://adhd-learn.manafeng.com/%E6%9C%BA%E5%99%A8%E5%AD%A6%E4%B9%A0%E7%9A%84%E6%95%B0%E5%AD%A6%E5%8E%9F%E7%90%86/index.html) | 30 |
| [不靠数据的 AI](https://adhd-learn.manafeng.com/%E4%B8%8D%E9%9D%A0%E6%95%B0%E6%8D%AE%E7%9A%84AI/index.html) | 55 |
| [机器学习与深度学习基础](https://adhd-learn.manafeng.com/%E6%9C%BA%E5%99%A8%E5%AD%A6%E4%B9%A0%E4%B8%8E%E6%B7%B1%E5%BA%A6%E5%AD%A6%E4%B9%A0%E5%9F%BA%E7%A1%80/index.html) | 54 |
| [大模型全景导论](https://adhd-learn.manafeng.com/%E5%A4%A7%E6%A8%A1%E5%9E%8B%E5%85%A8%E6%99%AF%E5%AF%BC%E8%AE%BA/index.html) | 35 |
| [扩散模型](https://adhd-learn.manafeng.com/%E6%89%A9%E6%95%A3%E6%A8%A1%E5%9E%8B/index.html) | 19 |
| [强化学习基础](https://adhd-learn.manafeng.com/%E5%BC%BA%E5%8C%96%E5%AD%A6%E4%B9%A0%E5%9F%BA%E7%A1%80/index.html) | 33 |
| [推荐算法](https://adhd-learn.manafeng.com/%E6%8E%A8%E8%8D%90%E7%AE%97%E6%B3%95/index.html) | 71 |
| [科学问题怎么变成模型](https://adhd-learn.manafeng.com/%E7%A7%91%E5%AD%A6%E9%97%AE%E9%A2%98%E6%80%8E%E4%B9%88%E5%8F%98%E6%88%90%E6%A8%A1%E5%9E%8B/index.html) | 10 |
| [Kaggle 竞赛方法论](https://adhd-learn.manafeng.com/Kaggle%E7%AB%9E%E8%B5%9B%E6%96%B9%E6%B3%95%E8%AE%BA/index.html) | 65 |
| [智能体工程](https://adhd-learn.manafeng.com/%E6%99%BA%E8%83%BD%E4%BD%93%E5%B7%A5%E7%A8%8B%E6%95%99%E7%A8%8B/index.html) | 88 |
| [Claude 博客资料库](https://adhd-learn.manafeng.com/Claude%E5%8D%9A%E5%AE%A2%E8%B5%84%E6%96%99%E5%BA%93/index.html) | 38 |
| [AI 全栈](https://adhd-learn.manafeng.com/AI%E5%85%A8%E6%A0%88/index.html) | 93 |
| [模型上线之后](https://adhd-learn.manafeng.com/%E6%A8%A1%E5%9E%8B%E4%B8%8A%E7%BA%BF%E4%B9%8B%E5%90%8E/index.html) | 29 |
| [博弈论与集体决策](https://adhd-learn.manafeng.com/%E5%8D%9A%E5%BC%88%E8%AE%BA%E4%B8%8E%E9%9B%86%E4%BD%93%E5%86%B3%E7%AD%96/index.html) | 60 |
| [密码学与信息安全](https://adhd-learn.manafeng.com/%E5%AF%86%E7%A0%81%E5%AD%A6%E4%B8%8E%E4%BF%A1%E6%81%AF%E5%AE%89%E5%85%A8/index.html) | 26 |

## 课程知识大纲

[下载 Draw.io 课程大纲](./knowledge-architecture.drawio)，在文件页点 **Download raw file**。用 draw.io 桌面版打开，或在 [app.diagrams.net](https://app.diagrams.net/) 选择「设备」后打开下载的文件。

大纲共 32 页，按课程、章节、小节和要点组织，并标出学习路线。这是 2026 年 11 月 13 日的快照。课程后续更新以 Markdown 大纲为准，图中的规划项也可能还未实施。

黄色节点标记隐藏规划图层的入口。打开后可以在图层面板查看，节点点击行为取决于打开方式。图中部分原文和维护源链接指向原本地工作区，下载后可能打不开。阅读课程请从[站点首页](https://adhd-learn.manafeng.com/)进入。

## 许可

[AGPL-3.0](LICENSE)。发现错误或有更好的写法，欢迎提 Issue 或 Pull Request。
