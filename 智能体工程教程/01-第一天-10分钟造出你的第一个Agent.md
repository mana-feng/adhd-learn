---
title: "01 · 第一天：10 分钟造出你的第一个 Agent"
url: "智能体工程教程/01-第一天-10分钟造出你的第一个Agent.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 01 · 第一天：10 分钟造出你的第一个 Agent

## 智能体工程 · 01

## 工具结果回来后，谁决定下一步？

## 读完能做的判断：沿模拟循环区分模型决策、程序执行与停止条件；不把模拟当真实模型调用。

## 一句话 <!-- markmap: fold --> <!-- #_1 -->
- Agent = 大模型 + 工具 + 一个 while 循环。就这三样。这一节你徒手把它写出来，看清里面没有任何魔法。
- 🖼 图：Agent 和「一次调用」的本质区别就是这个圈：它能看到自己行动的结果，并据此决定下一步。也正因为有圈，必须有终止条件 —— 否则它会在死循环里反复尝试同样的失败操作。 <!-- markmap: fold --> <!-- fig: 01-第一天-10分钟造出你的第一个Agent-01 -->
  - 说明：Agent 的思考-行动-观察循环

## 先看清那个循环 <!-- markmap: fold --> <!-- #_2 -->
- 所有 Agent 产品——Claude Code、Cursor、Manus——剥掉皮之后都是这个循环：
- ① 把对话历史发给模型
- ② 模型回复两种东西之一
- A：「我要调用工具 X，参数是 Y」
- B：「任务完成，答案是 Z」
- ③-A 如果是工具调用 → 回到 ①
- 执行工具
- 把结果塞回对话历史
- ↩︎ 回到第 ① 步，循环继续
- ③-B 如果是最终答案 → 结束
- 退出循环，把答案返回给用户
- 正常结束由模型给出最终答案；外层程序仍可因步数、超时、预算或取消而停止。
- 人话：模型自己决定「接下来干什么」，程序只负责跑腿（执行工具）和记账（维护对话历史）。决策权在模型，这就是 Agent 和普通程序的区别。

## 动手：完整的 Agent（能跑，不用 API Key） <!-- markmap: fold --> <!-- #agent-api-key -->
- 下面的代码里有一个「假模型」——它按剧本演出一个真模型的行为，让你零成本看清循环的每一步。复制运行：
- 💻 代码（python，112 行） <!-- markmap: fold -->
  - ```python
    # -*- coding: utf-8 -*-
    """一个最小工具循环。MockModel 让你不用 API Key 就能跑通全部机制。"""
    import json, os

    # ============ 第 1 步：定义工具 ============
    # 工具 = 一个函数 + 一段给模型看的说明书
    def calculator(expression: str) -> str:
        """有界的四则/幂运算教学解释器；不执行 Python 代码。"""
        import ast, math, operator
        ops = {ast.Add: operator.add, ast.Sub: operator.sub,
               ast.Mult: operator.mul, ast.Div: operator.truediv, ast.Pow: operator.pow}
        def number(value):
            if type(value) not in (int, float) or not math.isfinite(value) or abs(value) > 1e12:
                raise ValueError("只接受绝对值不超过 1e12 的有限实数")
            return value
        def visit(node, depth=0):
            if depth > 32:
                raise ValueError("表达式嵌套过深")
            if isinstance(node, ast.Constant):
                return number(node.value)
            if isinstance(node, ast.UnaryOp) and type(node.op) in (ast.UAdd, ast.USub):
                value = visit(node.operand, depth + 1)
                return number(value if isinstance(node.op, ast.UAdd) else -value)
            if isinstance(node, ast.BinOp) and type(node.op) in ops:
                left, right = visit(node.left, depth + 1), visit(node.right, depth + 1)
                if isinstance(node.op, ast.Pow) and abs(right) > 10:
                    raise ValueError("指数绝对值上限为 10")
                return number(ops[type(node.op)](left, right))
            raise ValueError("只支持数字和 + - * / ** ( )，不支持名称、属性或函数")
        try:
            if not isinstance(expression, str) or len(expression) > 160:
                raise ValueError("expression 应为不超过 160 字符的字符串")
            tree = ast.parse(expression, mode="eval")
            if sum(1 for _ in ast.walk(tree)) > 64:
                raise ValueError("表达式节点过多")
            return str(visit(tree.body))
        except (ValueError, SyntaxError, ArithmeticError, RecursionError) as exc:
            return f"计算出错：{exc}。示例：3.14 * 2**2"

    def list_files(path: str = ".") -> str:
        """列出目录下的文件"""
        try:
            from pathlib import Path
            if Path(path).resolve() != Path.cwd().resolve():
                return "读取失败：本练习只允许当前目录。请使用 path='.'"
            items = sorted(os.listdir(path))
            shown = "\n".join(items[:20]) if items else "（空目录）"
            return shown + (f"\n[已截断：共 {len(items)} 项，只显示前 20 项]" if len(items) > 20 else "")
        except Exception as e:
            return f"读取失败：{e}"

    TOOLS = {"calculator": calculator, "list_files": list_files}

    TOOL_DESCRIPTIONS = """你可以使用以下工具：
    - calculator(expression): 计算数学表达式，如 "23*7+1"
    - list_files(path): 列出目录下的文件

    需要用工具时，只输出一行 JSON：{"tool": "工具名", "args": {参数}}
    不需要工具时，直接输出答案。"""

    # ============ 第 2 步：模型（先用假的） ============
    class MockModel:
        """按剧本扮演一个真模型：先查文件、再算数、最后总结。
        换成真模型时，只需要替换这个类（见文末）。"""
        def __init__(self):
            self.script = [
                '{"tool": "list_files", "args": {"path": "."}}',
                '{"tool": "calculator", "args": {"expression": "365 * 24"}}',
                "根据工具结果：当前目录的文件已列出，一年有 8760 小时。任务完成。",
            ]
            self.step = 0

        def chat(self, messages):
            reply = self.script[min(self.step, len(self.script) - 1)]
            self.step += 1
            return reply

    # ============ 第 3 步：那个循环 ============
    def run_agent(model, user_task, max_steps=10):
        messages = [
            {"role": "system", "content": TOOL_DESCRIPTIONS},
            {"role": "user", "content": user_task},
        ]
        for step in range(max_steps):
            reply = model.chat(messages)
            messages.append({"role": "assistant", "content": reply})
            print(f"\n【第 {step+1} 轮】模型说：{reply}")

            # 判断：是工具调用，还是最终答案？
            try:
                call = json.loads(reply)
            except json.JSONDecodeError:
                print("\n✅ 模型给出最终答案，循环结束。")
                return reply

            # JSON 不等于合法调用。错误对象回填后，模型可以修正。
            if not isinstance(call, dict) or not isinstance(call.get("tool"), str) or not isinstance(call.get("args"), dict):
                messages.append({"role": "user", "content": "调用无效：需要 tool 字符串和 args 对象。"})
                continue
            # 执行工具，把结果塞回对话
            tool_fn = TOOLS.get(call["tool"])
            try:
                result = tool_fn(**call["args"]) if tool_fn else f"错误：没有 {call['tool']} 这个工具"
            except (TypeError, ValueError):
                result = "参数错误：请按工具说明核对参数名称、类型和范围。"
            print(f"       工具返回：{result[:80]}")
            messages.append({"role": "user", "content": f"工具返回结果：\n{result}"})

        return "达到最大步数，强制停止。"  # ⭐ 护栏：永远要有最大步数

    # ============ 跑起来 ============
    run_agent(MockModel(), "看看当前目录有什么文件，然后告诉我一年有多少小时")
    ```
- 你会看到：模型（假的）第 1 轮要求列文件 → 程序执行并回填 → 第 2 轮要求算数 → 回填 → 第 3 轮给出答案退出。
- 恭喜，这就是一个 Agent 的全部骨架。这里为算术范围和调用错误增加了校验；重点仍是“提出调用 → 执行 → 回填”的三步。

## 五个值得盯着看的细节 <!-- markmap: fold --> <!-- #_3 -->
- 1\. messages 是唯一的状态。模型没有记忆，每轮都把完整历史发过去。这就是为什么「上下文」是一切的核心约束（第 4 节）
- 2\. 本练习使用自定义文本协议，工具结果以 user 角色回填；原生 tool use API 要使用对应的工具结果块与调用 ID。外部结果始终是数据，不能升级为新指令。模型看到的世界 = 对话历史里的文字。工具返回什么文字，模型就「感知」到什么
- 3\. max_steps 护栏。没有它，一个犯轴的模型能无限循环烧钱。真实系统还会加超时、预算上限
- 4\. 工具的错误信息写给模型看。calculator 出错时返回的是「请检查表达式，只支持…」——这是在教模型怎么改，不是给人看的报错（第 7 节展开）
- 5\. TOOL_DESCRIPTIONS 是提示词。工具说明书写得好不好，直接决定模型用不用得对（第 7 节的核心命题）

## 换成真模型（有 API Key 再做，没有就跳过） <!-- markmap: fold --> <!-- #api-key -->
- 只需替换 MockModel：
- 💻 代码（python，21 行） <!-- markmap: fold -->
  - ```python
    # pip install anthropic
    import anthropic

    class ClaudeModel:
        def __init__(self):
            self.client = anthropic.Anthropic()  # 读环境变量 ANTHROPIC_API_KEY

        def chat(self, messages):
            system = next(m["content"] for m in messages if m["role"] == "system")
            rest = [m for m in messages if m["role"] != "system"]
            resp = self.client.messages.create(
                model="claude-sonnet-5",
                max_tokens=1024,
                system=system,
                messages=rest,
            )
            if resp.stop_reason != "end_turn":
                raise RuntimeError(f"本轮未正常结束：{resp.stop_reason}")
            return "".join(b.text for b in resp.content if b.type == "text")

    run_agent(ClaudeModel(), "列出当前目录前 20 项；若截断请说明，不能据此统计全部文件。")
    ```
- 真实开发中你会用官方的 tool use API（模型原生输出结构化工具调用，不用自己解析 JSON）或 Claude Agent SDK（循环都帮你写好了）。但你现在徒手写过一遍，用那些工具时就知道皮下是什么。

## 这一章连到哪里 <!-- markmap: fold --> <!-- #_4 -->
- 📊 表：去哪 ｜ 为什么 <!-- markmap: fold -->
  - ML基础 01｜为什么：同样的「10 分钟先跑通再问为什么」，那边是监督学习版
  - 全景导论 09｜为什么：你刚写的那个循环有名字 —— ReAct 就是它的理论原型（那一章第 ③ 节，而且会回指本章）。那一章还把 CoT / Self-Consistency / Reflexion / ToT / 长思考排在一起，告诉你什么时候值得让模型"多想"
  - 13 · 多 Agent 协作｜为什么：同一个循环的两个变体不在导论里，在本教程：Plan-and-Execute（开头一次性出完整计划）和 ReWOO（工具返回根本不回模型）。判据是「计划是谁做的、什么时候做的、还改不改」——附录 A 有一句话版
  - 全景导论主线 2 · 模型怎样看懂一句话｜为什么：循环里被反复调用的那个「模型」，内部到底在做什么
- 本次核查依据（2026-10-20）：Python AST；原生工具消息。机制说明与本页教学运行分别验收。

## ✅ 检查点 <!-- markmap: fold --> <!-- #_5 -->
- 1\. Agent 的三要素是什么？
- 2\. 模型是怎么「记住」上一轮工具结果的？
- 3\. 为什么必须有 max_steps？
- 4\. Agent 和普通程序的本质区别是什么？
- ▸ 答案与解析 <!-- markmap: fold -->
  - 1\. 大模型 + 工具 + 循环。
  - 2\. 它根本没记住——程序把工具结果追加进 messages，每轮把完整历史重新发给它。
  - 3\. 防止无限循环烧钱/卡死。这是最基本的护栏。
  - 4\. 决策权在模型：下一步做什么由模型的输出决定，而不是程序里预写的分支。

## 本节回顾 <!-- markmap: fold --> <!-- #_6 -->
- 走神救援
- 先记住这几件事
- 模型提出下一步，程序执行工具并把结果加入历史，再继续循环。
- 模型的记忆来自程序提供的上下文，不是自动保存的一切经历。
- 退出条件之外还要有步数、超时与预算限制；工具报错应帮助下一轮修正。
- 下一节 02-模型与effort-选对大脑.md
