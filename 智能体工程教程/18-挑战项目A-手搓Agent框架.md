---
title: "挑战项目 A · 手搓一个迷你 Agent 框架"
url: "智能体工程教程/18-挑战项目A-手搓Agent框架.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 挑战项目 A · 手搓一个迷你 Agent 框架

## 智能体工程 · 18

## 最小Agent框架，怎样留下可解释的运行证据？

## 读完能做的判断：对照架构图、四阶段清单和代码骨架核对完成标准。

## 用时：5–7 天 ｜ 难度 ★★★★☆ ｜ 前置：第 1–11 节；护栏/协作/评测可先查第 12–14 节

## 为什么选这个项目（它的「特点」） <!-- markmap: fold --> <!-- #_1 -->
- 市面上的 Agent 教程都教你用 LangChain / Agent SDK。这个项目反过来：从一个裸的 HTTP 请求开始，把框架本身造出来。
- 操作步骤
- 1\. 你会亲手实现这些"框架黑箱"里的东西：
- 2\. 工具注册与调度（装饰器自动生成 schema）
- 3\. 上下文压缩（对话满了自动总结重启）——第 4 节
- 4\. 子 Agent 派生（隔离上下文，只回摘要）——第 4、13 节
- 5\. 护栏（max_steps / 超时 / 预算上限）——第 1 节
- 6\. 可观测性（结构化 trace，能回放每一步）——第 14 节
- 7\. 做完你会得到一个"啊，原来 LangChain 就这？"的顿悟。
- 8\. 之后用任何框架，你都知道皮下是什么，出问题知道去哪找。
- 这个项目无可替代的价值：把前 11 节的概念焊死成代码。读十遍「上下文压缩」，不如自己写一次触发压缩的那个 if。

## 目标架构 <!-- markmap: fold --> <!-- #_2 -->
- 🖼 图：目标架构示意：工具、压缩、子任务与护栏共同支持主循环，Tracer记录可观察步骤、调用与结果摘要。下面的教学骨架仍需完成共享预算、截止时间、深度等约束；图示不代表已经通过验收。 <!-- markmap: fold --> <!-- fig: 18-挑战项目A-手搓Agent框架-01 -->
  - 此图按原尺寸显示。可左右滑动，或聚焦后用左右方向键平移。
- 唯一的外部依赖：一个 LLM API（或第 1 节的 MockModel 升级版，用于零成本开发）。不许用任何 Agent 框架——这是重点。

## 可中断的任务切分 <!-- markmap: fold --> <!-- #adhd -->
- 第一阶段：核心循环 + 工具系统（Day 1–2） <!-- markmap: fold --> <!-- #day-12 -->
  - 任务 T1
    - 参考用时 · 90 分钟
    - @tool 装饰器：读函数的类型注解和 docstring，自动生成 {name, description, parameters} schema。这样注册工具只需 @tool 一行
  - 任务 T2
    - 参考用时 · 90 分钟
    - MiniAgent.run()：第 1 节循环 + max_steps/超时/预算三道护栏。护栏触发时要优雅退出（返回已有进展），不是崩溃
  - 任务 T3
    - 参考用时 · 60 分钟
    - 用 MockModel 跑通（MockModel 升级：能按工具 schema 生成合法调用）
  - 任务 T4
    - 参考用时 · 45 分钟
    - 接真模型（用官方 tool use API，对比自己解析 JSON 的差别）
- 第二阶段：上下文管理（Day 3–4） <!-- markmap: fold --> <!-- #day-34 -->
  - 框架的精华
  - 任务 T5
    - 参考用时 · 90 分钟
    - Tracer：把步骤、调用、脱敏结果摘要、用量和耗时记成 JSON；记录可观察行为，不要求或保存隐藏思维链。这是后面 debug 一切的眼睛
  - 任务 T6
    - 参考用时 · 120 分钟
    - compact()：先用字符数作教学占用指标；接真实模型后使用对应 tokenizer 或计数接口，超过阈值时调模型总结历史。关键难点：摘要必须显式保留「已完成/当前状态/下一步/关键事实（路径、决策、报错）」，否则压缩后 Agent 会失忆重错
  - 任务 T7
    - 参考用时 · 60 分钟
    - 压缩测试：造一个需要 20+ 轮的任务，验证压缩后 Agent 没丢关键信息、能继续正确工作
- 第三阶段：子 Agent（Day 5） <!-- markmap: fold --> <!-- #agentday-5 -->
  - 任务 T8
    - 参考用时 · 90 分钟
    - spawn_subagent(task, tools)：开一个全新 MiniAgent 实例（干净上下文），跑完只把最终摘要返回主 Agent
  - 任务 T9
    - 参考用时 · 60 分钟
    - 把「spawn_subagent」本身也做成一个 @tool，让主 Agent 能自己决定「这个调查派给子 Agent」
  - 任务 T10
    - 参考用时 · 45 分钟
    - 验证上下文隔离：子 Agent 读了 8000 字，主 Agent 的上下文只增加了那 200 字摘要
- 第四阶段：压测 + 报告（Day 6–7） <!-- markmap: fold --> <!-- #day-67 -->
  - 任务 T11
    - 参考用时 · 90 分钟
    - 用你的框架重做第 17 节项目一（研究助手），证明框架能撑起真实任务
  - 任务 T12
    - 参考用时 · 60 分钟
    - 可观测性验收：从 Tracer 的 JSON 完整回放一次任务的决策路径，画成时序图
  - 任务 T13
    - 参考用时 · 90 分钟
    - README：架构图、三个核心机制的实现讲解、「我从造轮子里理解了什么」

## 关键骨架 <!-- markmap: fold --> <!-- #_3 -->
- 下面是待完成的接口骨架，不是可直接部署的框架。参数 schema 仍是简化草稿，token_budget 实际被用于当前上下文占用阈值，未实现累计消费硬上限；循环边界的超时检查不能打断正在阻塞的请求。派生子任务也还没有共享预算、截止时间、深度和并发限制，不能把这些通关要求写成已通过。
- 💻 代码（python，89 行） <!-- markmap: fold -->
  - ```python
    import inspect, json, time
    from typing import Callable

    # ============ @tool 装饰器：自动生成 schema ============
    def tool(fn: Callable):
        sig = inspect.signature(fn)
        params = {
            name: {"type": "string", "desc": ""}  # 简化：都当 string，真实版按注解映射
            for name in sig.parameters
        }
        fn._schema = {
            "name": fn.__name__,
            "description": (fn.__doc__ or "").strip(),
            "parameters": params,
        }
        return fn

    # ============ 迷你 Agent ============
    class MiniAgent:
        def __init__(self, model, tools, max_steps=20, token_budget=50_000,
                     compact_at=0.75, timeout_s=300):
            self.model = model
            self.tools = {t._schema["name"]: t for t in tools}
            self.max_steps = max_steps
            self.token_budget = token_budget
            self.compact_at = compact_at
            self.timeout_s = timeout_s
            self.messages = []
            self.trace = []

        def _est_tokens(self):
            return sum(len(m["content"]) for m in self.messages) // 3  # 粗估

        def compact(self):
            """历史 → 摘要，保留关键事实（框架的灵魂）"""
            history = "\n".join(f"{m['role']}: {m['content']}" for m in self.messages)
            prompt = (f"总结以下 Agent 工作历史，必须保留：已完成的事、当前状态、"
                      f"下一步计划、所有关键事实（文件路径/决策/报错原文）。\n\n{history}")
            summary = self.model.chat([{"role": "user", "content": prompt}])
            # 只保留 system + 摘要，历史被压缩掉
            system = self.messages[0]
            self.messages = [system, {"role": "user",
                                      "content": f"【历史摘要】\n{summary}\n\n请继续。"}]
            self.trace.append({"event": "compact", "summary_len": len(summary)})

        def run(self, task, system_prompt):
            self.messages = [{"role": "system", "content": system_prompt},
                             {"role": "user", "content": task}]
            start = time.time()
            for step in range(self.max_steps):
                if time.time() - start > self.timeout_s:
                    return self._finish("超时护栏触发", step)
                if self._est_tokens() > self.token_budget * self.compact_at:
                    self.compact()

                reply = self.model.chat(self.messages)
                self.messages.append({"role": "assistant", "content": reply})

                call = self._parse_tool_call(reply)
                if call is None:
                    self.trace.append({"step": step, "type": "final", "content": reply})
                    return reply

                tool_fn = self.tools.get(call["tool"])
                result = (tool_fn(**call["args"]) if tool_fn
                          else f"错误：无 {call['tool']} 工具")
                self.messages.append({"role": "user", "content": f"工具结果：\n{result}"})
                self.trace.append({"step": step, "type": "tool",
                                   "call": call, "result": result[:200]})
            return self._finish("达到最大步数", self.max_steps)

        def spawn_subagent(self, task, tools, system_prompt):
            """派生子 Agent：干净上下文，只回摘要"""
            sub = MiniAgent(self.model, tools, max_steps=self.max_steps)
            result = sub.run(task, system_prompt)
            self.trace.append({"event": "subagent", "task": task[:80],
                               "sub_steps": len(sub.trace)})
            return result  # 只有这个摘要回到主 Agent，子 Agent 的 8000 字历史被丢弃

        def _parse_tool_call(self, reply):
            try:
                c = json.loads(reply.strip())
                return c if "tool" in c else None
            except json.JSONDecodeError:
                return None

        def _finish(self, reason, step):
            self.trace.append({"event": "halt", "reason": reason, "step": step})
            return f"[{reason}] 已完成步骤：{step}"
    ```

## 专属坑 <!-- markmap: fold --> <!-- #_4 -->
- 📊 表：坑 ｜ 说明 <!-- markmap: fold -->
  - 压缩丢关键信息 ｜说明：摘要提示词不够具体 → Agent 压缩后忘了文件路径重新犯错。摘要必须列明「关键事实」清单
  - token 估算不准｜说明：字符/3 仅是本骨架的占用近似，不可靠地计量中文或不同模型 token。真实上下文限制使用对应 tokenizer；累计费用另外从各次 usage 记账，压缩不能清零已花费预算
  - 子 Agent 无限递归｜说明：子 Agent 又派生子 Agent…… 加一个 depth 上限
  - 护栏触发后崩溃｜说明：超时/超步数要优雅返回已有进展，不是抛异常
  - Tracer 太啰嗦或太简略｜说明：记全每步的输入输出会爆，只记 type/call/result 前 200 字 + token
  - MockModel 太假｜说明：让 MockModel 至少能按工具 schema 生成合法调用，否则测不出真问题

## 这一章连到哪里 <!-- markmap: fold --> <!-- #_5 -->
- 📊 表：去哪 ｜ 为什么 <!-- markmap: fold -->
  - AI基础设施 16｜为什么：第二阶段「上下文管理」为什么能省钱：前缀缓存在显存里的物理形态
  - 全景导论 06｜为什么：你在框架里调的那些旋钮，底层对应哪几件武器
  - 上线之后 17｜为什么：第四阶段的压测报告要能复现 —— 否则数字没人信
- 做完这个项目再去看 16b · 框架这层皮：你手搓出来的每一块，正好对得上市面框架的一个模块 —— 那份对照表会让这个项目的价值翻倍。

## 通关标准 <!-- markmap: fold --> <!-- #_6 -->
- 1\. @tool 装饰器能自动生成 schema，加工具只需一行注解
- 2\. 20+ 轮的长任务会自动触发压缩，且压缩后不丢关键信息、能继续正确工作
- 3\. 子 Agent 读大量内容后，主 Agent 上下文只增加摘要那点量（可从 token 曲线看出）
- 4\. 三道护栏都能优雅触发（造极端输入验证）
- 5\. 能从 Tracer 的 JSON 完整回放一次任务

## 加分 <!-- markmap: fold --> <!-- #_7 -->
- 加提示缓存意识：把稳定的 system prompt 放最前，动态内容放后（第 12 节）
- 实现一个 @tool 的防呆版本：参数校验失败返回可行动的错误
- 支持并行子 Agent（第 17 节项目三就能直接用你的框架跑）

## ✅ 检查点 <!-- markmap: fold --> <!-- #_8 -->
- 1\. @tool 装饰器要自动生成什么？为什么值得花力气做这一步？
- 2\. Agent 主循环里的三道护栏分别防什么？
- 3\. compact() 压缩上下文时，摘要里必须保留什么？为什么？
- 4\. 子 Agent 的核心价值是什么？主 Agent 的上下文应该只增加多少？
- 5\. Tracer 为什么要输出结构化 JSON 而不是打日志？
- 6\. 做完这个项目之后，你看框架源码的感受会有什么变化？
- ▸ 答案与解析 <!-- markmap: fold -->
  - 1\. 自动从函数签名和 docstring 生成 JSON schema。值得做是因为加一个工具的成本决定了你会加多少工具——手写 schema 时你会懒得加，一行注解时你会自然地把能力做全。
  - 2\. 本项目要求最大轮数、总时间与累计 token/费用预算；重复调用和递归深度另作补充。当前骨架仅展示轮数、循环边界时间检查及占用触发压缩，累计预算与调用内超时仍需实现和测试。
  - 3\. 关键事实清单——已确认的结论、已做的决定、还没解决的问题、文件路径这类具体值。因为压缩是有损的，而"损掉的恰好是关键事实"是最常见的失败。摘要写得再流畅，丢了一个文件路径就得重新查一遍。
  - 4\. 隔离上下文——子 Agent 读一大堆内容，主 Agent 只拿到结论。主 Agent 的上下文只应增加摘要那点量（可以从 token 曲线明显看出来）。
  - 5\. 因为结构化才能回放和分析。打日志只能"看"，JSON trace 能：按步骤回放、统计各工具调用次数和耗时、自动比对两次运行的差异、喂给评测脚本。这就是第 13 章 LLMOps说的可观测性。
  - 6\. 从"框架很神秘"变成"框架就是我写的这几个机制 + 一堆适配器和边界处理"。之后你会更容易判断"这个框架值不值得用"，而不是被它的抽象吓住。

## 本节回顾 <!-- markmap: fold --> <!-- #_9 -->
- 走神救援
- 先记住这几件事
- 先用 MockModel 跑通循环和工具调用，再接真实模型。
- 轮数、预算与重复调用都设边界；触发限制时返回已有进展。
- 压缩摘要保留已完成、当前状态、下一步和关键事实，不能只写模糊概述。
- 子 Agent 使用独立上下文并限制深度；主 Agent 接收有用摘要。
- 用结构化 Tracer 回放步骤，检查调用、耗时与上下文增长。
- 下一个挑战 19-挑战项目B-评测驱动开发.md
