---
title: "06f · 工具调用、MCP 与 GUI 边界"
url: "大模型全景导论/06f-工具调用、MCP与GUI边界.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 06f · 工具调用、MCP 与 GUI 边界

## 大模型全景导论 / 06f

## 模型发出了调用建议，怎样知道工具真的算过？

## 读完能做：沿调用记录定位选错工具、参数不合格、权限拒绝或回包过期。

## 先修：知道[约束解码](06e-约束解码与结构化输出.md#pitfalls)能约束格式，不能替应用授权。

## 一句话：模型提出调用，应用核验并调度；只有收到与本次调用匹配的真实结果，才有工具执行的证据。

## 读图路线：1 · 提出建议 → 2 · 核验与执行 → 3 · 放回观察

## 🖼 图：沿箭头找执行发生在哪，不把建议数成一次执行。依据：[OpenAI 函数调用指南](<https://developers.openai.com/api/docs/guides/function-calling>)。 <!-- fig: 06f-工具调用、MCP与GUI边界-overview -->

## 1. 模型的建议和工具结果怎么分？ <!-- #tool-call-loop -->
- 函数调用（Function Calling）让模型按约定提出工具名和参数；应用可以拒绝，而不是照单执行。
- 问「250 厘米是多少米？」时，模型可以直接答对，但答案文字不能证明它真的调用过换算器。若应用要验证工具这一步，就得把建议和执行结果分别记录。
- 最容易卡在哪：看见合法的调用格式，不等于工具选对、已经获准或已经运行。
- 有些模型用调用示范学习何时、怎样提出建议。聊天模板（chat template）规定消息怎样拼成模型所读的序列；是否用特殊 token、是否用调用数据训练，都依模型而异。应用见到的字段不一定等于模型输入里的标记。依据：[TRL 训练文档](<https://huggingface.co/docs/trl/sft_trainer>)、[Transformers 聊天模板](<https://huggingface.co/docs/transformers/chat_templating>)。
- 🖼 图：向下看状态怎样改变，重点比较应用执行前后的两行。图中的调用编号是教学记号，不是统一的消息格式。依据：[OpenAI 函数调用指南](<https://developers.openai.com/api/docs/guides/function-calling>)。 <!-- fig: 06f-工具调用、MCP与GUI边界-01 -->
- 本例应用只登记只读函数 `cm_to_m`。它的参数模式（schema）规定对象只有一个键 `cm`，值是 0 到 10,000 的整数；这是教学程序的输入范围，不是换算公式的限制。通过模式只说明参数合格，还要由应用检查是否获准执行。
- 换算时，厘米（cm）和米（m）都是长度单位。100 厘米才凑成 1 米，所以同一长度的米数等于厘米数除以 100：250 ÷ 100 = 2 + 50 ÷ 100 = 2.5。依据：[国际计量局 SI 前缀表](<https://www.bipm.org/en/measurement-units/si-prefixes>)。
- 观察（observation）是应用拿到并交回模型的执行反馈。本例先比对调用编号，再交回 `2.5 m`；旧回包即使恰好写着同一个数，也不是这次执行的证据。

## 2. 函数调用、MCP 和 GUI 分别在哪一层？ <!-- #mcp-gui-boundary -->
- 函数调用描述模型怎样提议；MCP 规范应用怎样接服务；GUI 是工具观察和操作的界面。三者可以并用。
- 最容易卡在哪：模型消息里有工具名，不代表它在直接发送 MCP 请求。
- 模型上下文协议（Model Context Protocol，MCP）是应用接入外部能力的协议。宿主（host）是管理连接与调用的应用；客户端（client）负责和对应的服务端通信；服务端（server）提供能力，比如暴露换算工具。
- 工具发现回答「有什么」：客户端用 `tools/list` 读到工具和参数定义。调用回答「用哪个」：获准后，客户端可用 `tools/call` 请求服务端执行。传输则回答「消息怎么送」：此版定义 `stdio`（标准输入和输出）和 Streamable HTTP 两种标准方式。应用自行决定怎样把工具描述和结果交给模型。依据：[MCP 架构](<https://modelcontextprotocol.io/specification/2025-11-25/architecture>)、[工具](<https://modelcontextprotocol.io/specification/2025-11-25/server/tools>)、[传输](<https://modelcontextprotocol.io/specification/2025-11-25/basic/transports>)。
- 图形用户界面（Graphical User Interface，GUI）也可由工具提供。若同样的换算只有界面可用，模型可能依据截图定位控件。坐标格式正确不代表当前画面上的目标正确；有实际影响的动作仍要按应用规则确认。依据：[Anthropic 计算机使用文档](<https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool>)。
- 📊 表：对象 ｜ 要检查的证据
  - 带类型参数的函数 ｜ 名称和参数是否符合约定，返回值是否对应本次调用
  - MCP 接入 ｜ 能力是否由预期服务端提供，连接及调用回执是否匹配
  - GUI 操作 ｜ 当前画面的目标是否正确，执行后是否看到预期变化

## 3. 只看一条日志，能定位哪一步出错吗？ <!-- #verify-code -->
- 按顺序核对工具、参数、权限和回包；第一个不通过的检查说明本例停在哪里。
- 下方 Python 标准库示例用固定的字典代替模型建议。前三种错误不运行换算；最后一种已计算，但模拟拿到旧回包，不把它当本次观察。没有模型采样、外部服务、网络或实际界面操作。
- 💻 代码（python，27 行）
  - ```python
    from decimal import Decimal

    def cm_to_m(cm):
        return Decimal(cm) / 100

    def run(name, args, allowed=True, reply_id="current"):
        if name != "cm_to_m":
            return "wrong tool; not executed"
        if (not isinstance(args, dict) or set(args) != {"cm"}
                or type(args["cm"]) is not int or not 0 <= args["cm"] <= 10_000):
            return "schema error; not executed"
        if not allowed:
            return "permission denied; not executed"
        value = cm_to_m(args["cm"])
        if reply_id != "current":
            return "stale response; not written"
        return f"observation: {value} m"

    cases = [
        ("baseline", ("cm_to_m", {"cm": 250})),
        ("wrong tool", ("m_to_cm", {"cm": 250})),
        ("bad schema", ("cm_to_m", {"cm": "250"})),
        ("denied", ("cm_to_m", {"cm": 250}, False)),
        ("stale", ("cm_to_m", {"cm": 250}, True, "old")),
    ]
    for label, case in cases:
        print(f"{label}: {run(*case)}")
    ```
  - 运行结果
    - ```text
      baseline: observation: 2.5 m
      wrong tool: wrong tool; not executed
      bad schema: schema error; not executed
      denied: permission denied; not executed
      stale: stale response; not written
      ```
- `run` 依次检查名称、字段和值，再看应用提供的许可。模拟回包若不对应当前编号，函数不返回成功观察。实际系统还可能需要检查结果内容和数据时效，编号匹配不代表值一定正确。

## ✅ 检查点 <!-- #checkpoint -->
- 1\. 把输入换成 375 厘米，其他条件和正常用例一样。写出换算步骤和新的观察。
- 2\. 某次建议的名称、参数都正确，应用却拒绝执行。把接入换成 MCP 会让这次建议自动获准吗？为什么？
- 3\. 间隔复习：降低温度后，两个候选原有的分数排序会不会反过来？回看[温度改变什么](06c-解码参数怎么调.md#temperature)。
- 4\. 用一两句话总结：看到调用记录时，怎样知道它是建议、已经执行，还是能作为本次回答的证据？
- ▸ 答案与解析
  - 1\. 100 厘米等于 1 米。375 ÷ 100 = 3 + 75 ÷ 100 = 3.75，观察是 `3.75 m`。
  - 2\. 不会。权限由应用策略及相应执行环境核验，MCP 规定客户端和服务端怎样交换消息，不把合法参数变成授权。
  - 3\. 不会。用同一个正温度去除每个分数不会颠倒排序；降温拉大分数差，只改变生成偏好，不执行也不授权。
  - 4\. 参考：建议只记录想用什么及其参数；核验通过后由应用调度执行，匹配本次调用的工具反馈才可作为本次观察。必含：建议不是执行；应用管核验和调度；回包要与本次调用对应。

## 本节回顾与下一步 <!-- #summary -->
- 排查时先找最后一个有证据的状态，再查下一步。不要靠调采样参数来修没有执行或拿错结果的问题。
- [09 推理范式](09-推理范式.md#_5)接着问：观察交回模型后，它能怎样决定下一步？需要实现时，分别看[智能体 07 工具设计](../智能体工程教程/07-工具设计-能力的上限.md#_3)、[08 MCP 接入](../智能体工程教程/08-MCP-接入外部世界.md#function-calling-mcp-a2a)和[09 界面操作](../智能体工程教程/09-计算机与浏览器使用.md#_4)。