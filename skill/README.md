# 面向 ADHD 读者的教程设计 Skill

[adhd-tutorial-design](./adhd-tutorial-design/SKILL.md) 从本项目的 [AGENTS.md](../AGENTS.md) 提炼出一套跨学科教程方法：先让读者知道自己在哪里、接下来要做什么，再把必要的解释、示范和练习放在用到它们的位置。适用于科学、编程、财务、设计、法律、烹饪、语言学习、工作流程等主题；不限制教学文章的体裁，也不要求每篇都写公式或代码。

一份 Markdown 大纲供 Markmap 显示知识关系，也可经适配器交给 Astro 生成静态 HTML。Skill 保留这套工作流，但不携带本站的组件、题库索引、进度键或构建依赖。仅复制 Skill 不会安装 Astro 或让现有解析器自动识别新标记。

## 使用

- **在本仓库试用：** 指定入口文件，例如「按 `adhd-tutorial-design` 帮我把这篇教程重构成一个可在中断后接着读的 Markmap 大纲；先不构建站点」。此目录是可移植源码，不是自动发现目录。
- **在其他项目复用：** 把 `adhd-tutorial-design/` 整个复制到该客户端支持的技能根下，保留子目录。Antigravity 可用项目 `.agents/skills/` 或全局 `~/.gemini/config/skills/`；Claude Code 可用项目 `.claude/skills/`；Codex 优先用 `.agents/skills/`，只有所用版本明确支持时才用 `.codex/skills/`。以客户端现行发现规则为准。
- **在本站制作正式课程：** 同时遵守项目的来源、授权与构建规则。Skill 模板不是课程目录，不能直接发布；需填好占位、核对资源，并完成相应载体验收。

| 内容 | 从哪里开始 |
| --- | --- |
| 工作模式、方法与验收入口 | [SKILL.md](./adhd-tutorial-design/SKILL.md) |
| 讲解跳步、复用原文、读完不会独立做 | [示范、预测与错因反馈](./adhd-tutorial-design/references/07-guided-practice.md) |
| Markmap 字段、Astro 接入与 HTML 输出 | [载体规范](./adhd-tutorial-design/references/05-carrier-md-astro-html.md) |
| 可复制大纲 | [通用单页](./adhd-tutorial-design/resources/templates/tutorial-page-outline.md) · [对比选型](./adhd-tutorial-design/resources/templates/comparison-decision-outline.md) · [系列目录](./adhd-tutorial-design/resources/templates/module-catalog-outline.md) |
| 只读静态检查 | [check_tutorial.py](./adhd-tutorial-design/scripts/check_tutorial.py) · [验收指南](./adhd-tutorial-design/references/06-verification-and-audit.md) |

```powershell
python -X utf8 skill/adhd-tutorial-design/scripts/check_tutorial.py "路径/教程.md" "路径/教程.html"
```

建议传目标文件或课程子目录，不要用整仓根扫描模板和维护文档。脚本不判定教学效果。本文所说的「低阅读负担」是设计目标，不是医学干预或已经验证对 ADHD 有效的承诺。
