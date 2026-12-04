---
title: "Skills Explained: How Skills Compares to Prompts, Projects, MCP, and Subagents（Skills 与提示词、Projects、MCP、子 Agent 的对比）"
url: "Claude博客资料库/智能体技能-02-Skills与其他机制对比.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# Skills Explained: How Skills Compares to Prompts, Projects, MCP, and Subagents（Skills 与提示词、Projects、MCP、子 Agent 的对比）

## Skills 与提示词、Projects、MCP、子 Agent 的对比

## 四种机制，别混着用

## Skills 与提示词、Projects、MCP、子 Agent 的对比 <!-- markmap: fold -->
- 一句话 <!-- markmap: fold --> <!-- #tldr -->
  - 提示词表达当前请求，Projects 组织持续资料，Skills 打包方法，子 Agent 隔离任务，MCP 连接系统。五者可以组合，选择时分别考虑持久性、上下文与工具权限。
  - 本页先解决：资料、方法、任务隔离与工具连接分别该放在哪？
  - Claude 博客资料库 · 智能体技能
  - 资料、方法、任务隔离与工具连接分别该放在哪？
  - 提示词表达当前请求，Projects 和 Skills 承载的资料与方法各有侧重。
  - 读完可以：区分资料、方法、隔离任务与外部工具连接，再看它们如何配合。
  - 来自 Claude 官方博客
  - 原文标题
  - Skills Explained: How Skills Compares to Prompts, Projects, MCP, and Subagents（Skills 与提示词、Projects、MCP、子 Agent 的对比）
  - 原文链接
  - https://claude.com/blog/skills-explained
  - 作者
  - Anthropic（Claude 博客）
  - 发布日期
  - 2026-03-05
  - Claude 的 Agent 生态由五个互补组件构成——Skills、提示词、Projects、子 Agent、MCP——各有分工。理解何时用哪个，才能搭出兼具专业能力、持久知识与工具连接的复杂工作流。
  - 提示词表达当前请求，Projects 和 Skills 承载的资料与方法各有侧重。
- Skills vs 提示词（Prompts） <!-- markmap: fold --> <!-- #skills-vs-prompts -->
  - Skills：持久、可复用的程序性知识，跨对话动态加载；采用渐进式披露——先加载约 100 token 的元数据，相关时才加载 \<5K token 的完整指令
  - 提示词：会话内的一次性自然语言指令，不跨会话持续
  - 切换时机：反复输入类似指令（如「按 OWASP 标准审查这段代码的安全漏洞」）就是创建 Skill 的信号
- Skills vs Projects <!-- markmap: fold --> <!-- #skills-vs-projects -->
  - Projects：自包含的工作空间，承载持久上下文——文档、知识库、定制指令；200K 上下文窗口，RAG 模式下可扩展至 10 倍
  - Skills：按需激活的动态专长，节省上下文窗口
  - 关键区分：Projects 回答「你需要知道什么」；Skills 回答「怎么做事」。参考资料（市场研究、竞品分析、产品规格）放 Projects；程序性知识和可执行代码放 Skills
  - 任务隔离与外部工具连接回答不同问题，不能仅因都扩展能力就互相替代。
- Skills vs 子 Agent（Subagents） <!-- markmap: fold --> <!-- #skills-vs-agentsubagents -->
  - 子 Agent：独立的 AI 助手，有隔离的上下文窗口、定制系统提示词、受限工具权限；自主处理离散任务后返回结果
  - Skills：可移植的专长，任何 Agent 实例都能取用
  - 策略：多个 Agent 需要相同专长（安全审查流程、数据分析方法）→ Skills；需要独立任务执行 + 特定工具限制 + 上下文隔离 → 子 Agent；两者可组合——子 Agent 可以调用 Skills 应用专门方法论
- Skills vs MCP <!-- markmap: fold --> <!-- #skills-vs-mcp -->
  - MCP：连接外部数据源和工具（Google Drive、Slack、GitHub、数据库、私有系统）的标准化通道
  - Skills：教 Claude 有效使用这些连接工具的程序性知识
  - 互补关系：MCP 让 Claude 接入外部系统，Skills 教 Claude 如何用好那些数据。例：MCP 连上公司数据库，Skill 教最优查询模式（「查询我们的数据库时永远先按日期范围过滤」）
  - 用原案例比较组合方式，再选择当前任务真正缺少的那一层。
- 具体案例 <!-- markmap: fold --> <!-- #_1 -->
  - 品牌规范 Skill <!-- markmap: fold --> <!-- #skill -->
    - 包含公司色板、字体规则、版式规范。Claude 制作演示文稿或文档时自动应用这些标准，无需每次重复解释。
  - 竞争情报工作流（五件套协同） <!-- markmap: fold --> <!-- #_2 -->
    - 1\. Project：上传行业报告、竞品文档、客户反馈、历史研究
    - 2\. MCP：连接 Google Drive（共享研究文档）、GitHub（竞品仓库）、Web 搜索（实时数据）
    - 3\. Skill：competitive-analysis 技能提供组织文件系统内的结构化搜索策略
    - 4\. 子 Agent：market-researcher（Read/Grep/Web-search 工具）+ technical-analyst（Read/Bash/Grep 工具）并行执行
    - 5\. 提示词：对话式微调方向
    - 一个请求（「分析前三名竞品如何定位 AI 功能并找出可利用的缺口」）触发全套协同：Project 上下文加载 → MCP 连接激活 → Skill 框架介入 → 子 Agent 并行 → 提示词细化。
- 建议 <!-- markmap: fold --> <!-- #_3 -->
  - 1\. 评估持久性：反复用的专长 → Skills；一次性指导 → 提示词；跨对话持续上下文 → Projects
  - 2\. 评估范围：提示词管眼前；Skills 保证跨对话一致；Projects 按主题组织多个对话；子 Agent 隔离专门任务；MCP 连接外部系统
  - 3\. 分层组合：「Projects 说这是你需要知道的；Skills 说这是做事的方法」
  - 4\. 渐进式成长路径：从 Projects + 提示词开始 → 指令跨 Project 重复时提炼成 Skills → 流程复杂时引入带工具限制的子 Agent → 需求扩展时用 MCP 接入外部数据
- ✅ 检查点 <!-- markmap: fold --> <!-- #ckpt -->
  - 1\. Skills、提示词、Projects、子 Agent、MCP 各解决什么问题？
  - 2\. Skills 与常驻上下文有什么区别？
  - 3\. 什么时候应组合 Skills 和子 Agent 或 MCP？
  - ▸ 答案与解析 <!-- markmap: fold -->
    - 1\. 提示词表达当前请求；Projects 组织持续资料与主题上下文；Skills 打包可复用方法；子 Agent 隔离任务与工具权限；MCP 标准化连接工具和外部数据。
    - 2\. Skills 先暴露名称和描述，相关时再加载正文与附件；常驻说明持续占用上下文。按需加载减少预载负担，但仍有发现、读取和执行成本。
    - 3\. 多个任务需要同一方法时共享 Skill；任务需独立探索时用子 Agent；要访问外部系统时用 MCP。技能说明做法，不会自行授予工具权限。
- 本节回顾 <!-- markmap: fold --> <!-- #recap -->
  - 先记住这几件事
  - 提示词、Projects、Skills、子 Agent、MCP 是五种互补机制。
  - 资料、做法、任务隔离与系统连接可以分别选择。
  - 组合后检查实际触发、上下文成本与权限，不只看配置是否存在。
