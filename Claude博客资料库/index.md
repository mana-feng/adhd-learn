---
title: "Claude 博客资料库"
url: "Claude博客资料库/index.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# Claude 博客资料库

## 📄 目录页 <!-- markmap: fold -->
- 分篇目录 <!-- markmap: fold -->
  - 输入与模型 <!-- markmap: fold -->
    - 提示词工程-01-2026最佳实践｜提示词工程｜原文用什么任务检验提示词改动？
    - 模型选择-01-Claude模型详解｜模型选择｜比较模型时使用了哪些评价条件？
    - 上下文工程-01-有效上下文工程｜上下文工程｜文章如何选择要保留的信息？
  - 开发工具 <!-- markmap: fold -->
    - ClaudeCode实践-01-最佳实践｜Claude Code 实践｜哪些实践依赖特定工具或版本？
    - 工具与MCP-01-think工具｜工具与 MCP｜工具描述和返回值如何影响调用？
    - 智能体技能-01-用Skills装备Agent｜智能体技能｜技能在什么条件下加载？
    - 检索与RAG-01-上下文检索｜检索与 RAG｜原文怎样评估检索质量？
  - 智能体系统 <!-- markmap: fold -->
    - 智能体构建模式-01-构建有效的Agent｜智能体构建模式｜文章怎样划分各个执行步骤的职责？
    - Harness设计-01-长时运行Agent的有效Harness｜Harness 设计｜哪些状态需要跨步骤保留？
    - 智能体评测-01-揭开评测面纱｜智能体评测｜如何区分任务结果与执行过程？
  - 安全与落地 <!-- markmap: fold -->
    - 智能体安全-01-如何约束Claude｜智能体安全｜哪些动作需要额外授权？
    - 企业落地-01-为企业构建AI智能体｜企业应用｜文章在哪些环境中验证过这些做法？
- 首页卡片：📚 ｜ 按主题查阅官方博客的中文整理，保留原文链接与出处。
- 问题：眼前的问题，应该到哪篇原文笔记查证？
- 读完会做什么：按 12 个主题定位 38 篇笔记，并回到原文核对日期、版本与适用条件。
- 简介：**Claude / Anthropic 官方博客核心文章的中文结构化整理笔记。**
- 简介：共 **38 篇**，按 12 个主题归类。每篇顶部标注**原文链接、作者、发布日期**，可点击回溯核对。
- 按钮：[🎓 想系统学？去智能体工程教程](../智能体工程教程/index.md)
- 说明 <!-- markmap: fold -->
  - **📌 这些文档是什么** 每篇是对应官方博客文章的**结构化整理笔记**——保留原文的架构、数据、案例和结论， 但**不是逐字翻译**。用途是快速查阅和交叉引用；遇到要落地的细节，请点开原文核对。 **⚠️ 时效性**：具体的模型名、参数、功能名更新很快，每篇都标注了发布日期供你判断。**方法论比参数持久。**
- 🧵 贯穿全部主题的三条主线 <!-- markmap: fold -->
  - **① 职责持续向模型转移** harness 做减法、系统提示词砍 80%、模型自己写工作流。核心命题： **「harness 的每个组件都编码了一个关于模型局限的假设，而假设会过时。」** 所以要定期问「我可以停止做什么」。
  - **② 渐进式披露无处不在** Skills 三层加载、Tool Search 延迟加载、即时上下文检索，都在解决同一个问题： 找到能达成目标的**最小高信号 token 集合**。
  - **③ 确定性边界兜底概率性防御** 沙箱、VM、出口控制是硬边界；分类器、提示词、训练是软防御。 两起真实安全事件都证明：**软防御必有漏网，硬边界才是底线。**
- 卡片 <!-- markmap: fold -->
  - 提示词工程-01-2026最佳实践 ｜ ✍️ ｜ 
  - 模型选择-01-Claude模型详解 ｜ 🎛️ ｜ 
  - 模型选择-02-模型与effort级别 ｜ 🎛️ ｜ 
  - 上下文工程-01-有效上下文工程 ｜ 🧠 ｜ 
  - 上下文工程-02-Claude5时代新规则 ｜ 🧠 ｜ 
  - ClaudeCode实践-01-最佳实践 ｜ 💻 ｜ 
  - ClaudeCode实践-02-沙箱 ｜ 💻 ｜ 
  - ClaudeCode实践-03-auto模式 ｜ 💻 ｜ 
  - ClaudeCode实践-04-七种引导方式 ｜ 💻 ｜ 
  - ClaudeCode实践-05-循环工程入门 ｜ 💻 ｜ 
  - ClaudeCode实践-06-用Skills构建验证循环 ｜ 💻 ｜ 
  - ClaudeCode实践-07-大规模代码迁移 ｜ 💻 ｜ 
  - 工具与MCP-01-think工具 ｜ 🔧 ｜ 
  - 工具与MCP-02-为Agent写有效工具 ｜ 🔧 ｜ 
  - 工具与MCP-03-MCP代码执行 ｜ 🔧 ｜ 
  - 工具与MCP-04-高级工具使用 ｜ 🔧 ｜ 
  - 工具与MCP-05-触达生产系统 ｜ 🔧 ｜ 
  - 工具与MCP-06-计算机与浏览器使用 ｜ 🔧 ｜ 
  - 智能体技能-01-用Skills装备Agent ｜ 📦 ｜ 
  - 智能体技能-02-Skills与其他机制对比 ｜ 📦 ｜ 
  - 检索与RAG-01-上下文检索 ｜ 🔍 ｜ 
  - 智能体构建模式-01-构建有效的Agent ｜ 🧩 ｜ 
  - 智能体构建模式-02-多Agent研究系统 ｜ 🧩 ｜ 
  - 智能体构建模式-03-并行Claude构建C编译器 ｜ 🧩 ｜ 
  - 智能体构建模式-04-常见工作流模式 ｜ 🧩 ｜ 
  - 智能体构建模式-05-多Agent协作五种模式 ｜ 🧩 ｜ 
  - 智能体构建模式-06-托管Agent大脑双手解耦 ｜ 🧩 ｜ 
  - Harness设计-01-长时运行Agent的有效Harness ｜ 🏗️ ｜ 
  - Harness设计-02-长时应用开发 ｜ 🏗️ ｜ 
  - Harness设计-03-三种设计模式 ｜ 🏗️ ｜ 
  - Harness设计-04-动态工作流 ｜ 🏗️ ｜ 
  - 智能体评测-01-揭开评测面纱 ｜ 🧪 ｜ 
  - 智能体评测-02-抗AI技术评估 ｜ 🧪 ｜ 
  - 智能体评测-03-基础设施噪声 ｜ 🧪 ｜ 
  - 智能体安全-01-如何约束Claude ｜ 🛡️ ｜ 
  - 智能体安全-02-零信任架构 ｜ 🛡️ ｜ 
  - 智能体安全-03-AI原生SDLC安全 ｜ 🛡️ ｜ 
  - 企业落地-01-为企业构建AI智能体 ｜ 🏢 ｜ 

## 提示词工程 <!-- markmap: fold -->
- 主讲位置：提示词的系统讲解在《智能体工程》03；这里是官方原文的整理笔记。
- [Prompt Engineering Best Practices for 2026（2026 年提示词工程最佳实践）](提示词工程-01-2026最佳实践.md) <!-- embed --> <!-- markmap: fold -->

## 模型选择 <!-- markmap: fold -->
- [Claude Models Explained: Choosing the Best Model for Your Use Case（Claude 模型详解与选型）](模型选择-01-Claude模型详解.md) <!-- embed --> <!-- markmap: fold -->
- [Choosing a Claude Model and Effort Level in Claude Code（在 Claude Code 中选择模型与 effort 级别）](模型选择-02-模型与effort级别.md) <!-- embed --> <!-- markmap: fold -->

## 上下文工程 <!-- markmap: fold -->
- [Effective Context Engineering for AI Agents（AI Agent 的有效上下文工程）](上下文工程-01-有效上下文工程.md) <!-- embed --> <!-- markmap: fold -->
- [The New Rules of Context Engineering for Claude 5 Generation Models（Claude 5 时代的上下文工程新规则）](上下文工程-02-Claude5时代新规则.md) <!-- embed --> <!-- markmap: fold -->

## Claude Code 实践 <!-- markmap: fold -->
- [Claude Code: Best Practices for Agentic Coding（Claude Code 智能体编码最佳实践）](ClaudeCode实践-01-最佳实践.md) <!-- embed --> <!-- markmap: fold -->
- [Beyond Permission Prompts: Making Claude Code More Secure and Autonomous with Sandboxing（超越权限弹窗：用沙箱让 Claude Code 更安全更自主）](ClaudeCode实践-02-沙箱.md) <!-- embed --> <!-- markmap: fold -->
- [How We Built Claude Code Auto Mode: A Safer Way to Skip Permissions（Claude Code auto mode：更安全地跳过权限审批）](ClaudeCode实践-03-auto模式.md) <!-- embed --> <!-- markmap: fold -->
- [Steering Claude Code: When to Use CLAUDE.md, Skills, Hooks, and Subagents（引导 Claude Code：何时用 CLAUDE.md / skills / hooks / 子 Agent）](ClaudeCode实践-04-七种引导方式.md) <!-- embed --> <!-- markmap: fold -->
- [Loop Engineering: Getting Started with Loops（循环工程：从循环入门）](ClaudeCode实践-05-循环工程入门.md) <!-- embed --> <!-- markmap: fold -->
- [Building Verification Loops in Claude Code with Skills（用 skills 在 Claude Code 中构建验证循环）](ClaudeCode实践-06-用Skills构建验证循环.md) <!-- embed --> <!-- markmap: fold -->
- [How Anthropic Runs Large-Scale Code Migrations with Claude Code（Anthropic 如何用 Claude Code 做大规模代码迁移）](ClaudeCode实践-07-大规模代码迁移.md) <!-- embed --> <!-- markmap: fold -->

## 工具与 MCP <!-- markmap: fold -->
- 主讲位置：工具设计与 MCP 的系统讲解在《智能体工程》07、08；这里是官方原文的整理笔记。
- [The "Think" Tool: Enabling Claude to Stop and Think（"think" 工具：让 Claude 停下来思考）](工具与MCP-01-think工具.md) <!-- embed --> <!-- markmap: fold -->
- [Writing Effective Tools for Agents—with Agents（用 Agent 为 Agent 写有效的工具）](工具与MCP-02-为Agent写有效工具.md) <!-- embed --> <!-- markmap: fold -->
- [Code Execution with MCP: Building More Efficient Agents（用 MCP 代码执行构建更高效的 Agent）](工具与MCP-03-MCP代码执行.md) <!-- embed --> <!-- markmap: fold -->
- [Introducing Advanced Tool Use on the Claude Developer Platform（Claude 开发者平台的高级工具使用）](工具与MCP-04-高级工具使用.md) <!-- embed --> <!-- markmap: fold -->
- [Building Agents That Reach Production Systems with MCP(用 MCP 构建触达生产系统的 Agent）](工具与MCP-05-触达生产系统.md) <!-- embed --> <!-- markmap: fold -->
- [Best Practices for Computer and Browser Use with Claude（Claude 计算机与浏览器使用最佳实践）](工具与MCP-06-计算机与浏览器使用.md) <!-- embed --> <!-- markmap: fold -->

## 智能体技能 <!-- markmap: fold -->
- [Equipping Agents for the Real World with Agent Skills（用 Agent Skills 装备现实世界的 Agent）](智能体技能-01-用Skills装备Agent.md) <!-- embed --> <!-- markmap: fold -->
- [Skills Explained: How Skills Compares to Prompts, Projects, MCP, and Subagents（Skills 与提示词、Projects、MCP、子 Agent 的对比）](智能体技能-02-Skills与其他机制对比.md) <!-- embed --> <!-- markmap: fold -->

## 检索与 RAG <!-- markmap: fold -->
- [Introducing Contextual Retrieval（上下文检索）](检索与RAG-01-上下文检索.md) <!-- embed --> <!-- markmap: fold -->

## 智能体构建模式 <!-- markmap: fold -->
- [Building Effective Agents（构建有效的 Agent）](智能体构建模式-01-构建有效的Agent.md) <!-- embed --> <!-- markmap: fold -->
- [How We Built Our Multi-Agent Research System（我们如何构建多 Agent 研究系统）](智能体构建模式-02-多Agent研究系统.md) <!-- embed --> <!-- markmap: fold -->
- [Building a C Compiler with a Team of Parallel Claudes（用一组并行 Claude 构建 C 编译器）](智能体构建模式-03-并行Claude构建C编译器.md) <!-- embed --> <!-- markmap: fold -->
- [Common Workflow Patterns for AI Agents—and When to Use Them（AI Agent 常见工作流模式及适用时机）](智能体构建模式-04-常见工作流模式.md) <!-- embed --> <!-- markmap: fold -->
- [Multi-Agent Coordination Patterns: Five Approaches and When to Use Them（多 Agent 协作的五种模式）](智能体构建模式-05-多Agent协作五种模式.md) <!-- embed --> <!-- markmap: fold -->
- [Scaling Managed Agents: Decoupling the Brain from the Hands（规模化托管 Agent：让大脑与双手解耦）](智能体构建模式-06-托管Agent大脑双手解耦.md) <!-- embed --> <!-- markmap: fold -->

## Harness 设计 <!-- markmap: fold -->
- [Effective Harnesses for Long-Running Agents（长时运行 Agent 的有效 Harness）](Harness设计-01-长时运行Agent的有效Harness.md) <!-- embed --> <!-- markmap: fold -->
- [Harness Design for Long-Running Application Development（长时应用开发的 Harness 设计）](Harness设计-02-长时应用开发.md) <!-- embed --> <!-- markmap: fold -->
- [Agent Harness Design: 3 Patterns for Harnessing Claude's Intelligence（Agent Harness 设计的三种模式）](Harness设计-03-三种设计模式.md) <!-- embed --> <!-- markmap: fold -->
- [A Harness for Every Task: Dynamic Workflows in Claude Code（一任务一 Harness：Claude Code 的动态工作流）](Harness设计-04-动态工作流.md) <!-- embed --> <!-- markmap: fold -->

## 智能体评测 <!-- markmap: fold -->
- [Demystifying Evals for AI Agents（揭开 AI Agent 评测的面纱）](智能体评测-01-揭开评测面纱.md) <!-- embed --> <!-- markmap: fold -->
- [Designing AI-Resistant Technical Evaluations（设计抗 AI 的技术评估）](智能体评测-02-抗AI技术评估.md) <!-- embed --> <!-- markmap: fold -->
- [Quantifying Infrastructure Noise in Agentic Coding Evals（量化智能体编码评测中的基础设施噪声）](智能体评测-03-基础设施噪声.md) <!-- embed --> <!-- markmap: fold -->

## 智能体安全 <!-- markmap: fold -->
- [How We Contain Claude Across Products（我们如何在各产品中约束 Claude）](智能体安全-01-如何约束Claude.md) <!-- embed --> <!-- markmap: fold -->
- [Zero Trust for AI Agents（AI Agent 的零信任架构）](智能体安全-02-零信任架构.md) <!-- embed --> <!-- markmap: fold -->
- [How Anthropic Secures Its AI-Native Software Development Lifecycle（Anthropic 如何保障 AI 原生开发生命周期的安全）](智能体安全-03-AI原生SDLC安全.md) <!-- embed --> <!-- markmap: fold -->

## 企业落地 <!-- markmap: fold -->
- [Building AI Agents for the Enterprise（为企业构建 AI Agent）](企业落地-01-为企业构建AI智能体.md) <!-- embed --> <!-- markmap: fold -->
