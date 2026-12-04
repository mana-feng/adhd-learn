---
title: "Building Verification Loops in Claude Code with Skills（用 skills 在 Claude Code 中构建验证循环）"
url: "Claude博客资料库/ClaudeCode实践-06-用Skills构建验证循环.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# Building Verification Loops in Claude Code with Skills（用 skills 在 Claude Code 中构建验证循环）

## 用 skills 在 Claude Code 中构建验证循环

## 把「怎么验收」也打包进去

## 用 skills 在 Claude Code 中构建验证循环 <!-- markmap: fold -->
- 一句话 <!-- markmap: fold --> <!-- #tldr -->
  - Skill 不只装「怎么做」，更该装「怎么确认做对了」。把验证步骤写进 Skill，Agent 就能自己跑完「做→验→改」的闭环，而不需要人在中间盯着。
  - 本页先解决：验证步骤怎样进入可复用的 Skill？
  - Claude 博客资料库 · ClaudeCode实践
  - 验证步骤怎样进入可复用的 Skill？
  - 先找验证插在工作流的哪一步，再判断它产生什么可核对信号。
  - 读完可以：从两个配置示例找到验证信号，再选择部署方式与失败处理。
  - 来自 Claude 官方博客
  - 原文标题
  - Building Verification Loops in Claude Code with Skills（用 skills 在 Claude Code 中构建验证循环）
  - 原文链接
  - https://claude.com/blog/building-verification-loops-in-claude-code-with-skills
  - 作者
  - Delba de Oliveira（Claude Code 团队）
  - 发布日期
  - 2026-07-22
  - 把重复的手动检查步骤编码成可复用的 skill，就能变成自动化的验证循环——让 Claude 自我纠错、自主迭代，开发者得以专注于更高层的工作。
  - 先找验证插在工作流的哪一步，再判断它产生什么可核对信号。
- 验证循环如何工作 <!-- markmap: fold --> <!-- #_1 -->
  - Agent 开发工作流有三个阶段：收集上下文 → 采取行动 → 验证结果。除了类型检查、测试这些确定性信号，团队还可以创建 Claude 自动运行的自定义检查。
  - 内置验证机制（/verify skill、GitHub Actions 集成、Code Review 工具）之外，团队可以针对自己的需求设计自定义验证循环。
  - 读配置时分别找触发条件、检查内容与失败反馈；部署位置不会自动改变判据。
- 配置示例 <!-- markmap: fold --> <!-- #_2 -->
  - 独立的验证 skill（日志规范检查）：
  - 💻 代码（9 行） <!-- markmap: fold -->
    - ```text
      # .claude/skills/verify-log-hygiene/SKILL.md
      ---
      name: verify-log-hygiene
      description: "检查错误日志包含 request ID 且绝不……"
      allowed-tools: [Read, Edit, Grep]
      ---
      读取当前 diff 中的错误处理路径。
      对错误路径上的每个日志调用，确认它包含 request ID
      且没有传入请求体……
      ```
  - 链式调用多个验证：
  - 💻 代码（3 行） <!-- markmap: fold -->
    - ```text
      # .claude/skills/safe-refactor/SKILL.md
      先对当前 diff 运行 /simplify。
      /simplify 完成后，调用 /verify-no-public-api-changes。
      ```
- 四种部署方式 <!-- markmap: fold --> <!-- #_3 -->
  - 📊 表：方式 ｜ 说明 ｜ 适用 <!-- markmap: fold -->
    - 独立（Standalone）｜说明：手动调用；适用：横切性检查——安全扫描、许可证核验
    - 嵌入（Embedded）｜说明：作为某个工作流的一部分自动执行；适用：单一工作流内的检查（如脚手架 skill 末尾追加 eslint 验证）
    - 链式（Chained）｜说明：一个 skill 完成后调用下一个；适用：端到端验证
    - PR 级（PR-wide）｜说明：基础设施层面应用到团队所有 PR；适用：全员强制的检查
  - 验证也要迭代：哪些失败应回到实现，哪些说明检查本身需要改进。
- 最佳实践 <!-- markmap: fold --> <!-- #_4 -->
  - 1\. 从观察开始：找出你经常手动做的检查，然后用平实的英语把流程写下来——就像讲给新同事听
  - 2\. 用 skill-creator：借助 skill-creator 插件引导式开发，而非手写 markdown
  - 3\. 部署方式匹配范围：检查适用于一个工作流（嵌入）、多个工作流（链式）、还是所有变更（PR 级）
  - 4\. 捕捉确定性规则：项目专属的检查（如「拒绝没有回填就删列的迁移」）非常适合做成验证循环，即使通用 linter 抓不到
  - 5\. 先测试再扩大：确认嵌入式检查确实在 skill 输出中触发了，再去部署链式或 PR 级验证
  - 6\. 平衡自动化与灵活性：步骤真正独立时不要强行链式——链式会增加 token 消耗、降低开发者的控制力
- 结论 <!-- markmap: fold --> <!-- #_5 -->
  - 通过 skills 把验证系统化，团队能减少手工投入、提升一致性。从独立检查 → 嵌入流程 → 链式工作流 → 团队基础设施的演进路径，代表了走向自动化、自纠错开发流程的进化。这让 Claude 能自己闭合反馈环，开发者则专注于 skill 无法捕捉的创造性判断工作。
- ✅ 检查点 <!-- markmap: fold --> <!-- #ckpt -->
  - 1\. 为什么 Skill 里应该包含验证步骤？
  - 2\. 一个好的验证步骤应该满足什么条件？
  - 3\. 这种「自带验证的 Skill」适合什么场景？
  - ▸ 答案与解析 <!-- markmap: fold -->
    - 1\. 因为没有验证的 Skill 只能保证「按流程做了」，不能保证「做对了」。把验证写进去之后，Agent 能自己发现失败并重试，闭环从「人来检查」变成「机器来检查」，才可能无人值守。
    - 2\. 必须是客观的、可自动执行的、返回明确成败信号的。比如跑测试、执行 lint、比对输出格式、检查文件是否生成。只有「让模型自己看一眼」不足以证明正确——那还是模型的自我评价（和循环工程那一章同一个道理）。
    - 3\. 重复性高、验收标准明确、失败可回滚的场景：代码迁移、格式转换、批量重构、按规范生成文件。判据是：你能不能写出一段代码来判断这次做得对不对——能写出来，就能做成自带验证的 Skill。
- 本节回顾 <!-- markmap: fold --> <!-- #recap -->
  - 先记住这几件事
  - Skill 同时说明怎样做和怎样确认结果。
  - 自动检查适合明确规则，视觉与语义质量还需对应的实际验收。
  - 让失败信息指出可修正的问题，并限制重试范围。
