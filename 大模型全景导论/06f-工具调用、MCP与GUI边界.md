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

## 读完能做：查执行记录、配对回包、复算返回值。

## 先修：知道[约束解码](06e-约束解码与结构化输出.md#pitfalls)能约束格式，不能替应用授权。

## 一句话：模型提出建议，应用调度。执行查日志，关联查编号，采信前还要核值。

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
- 观察（observation）是应用拿到并交回模型的执行反馈。本例比对调用编号并复算后，交回 `2.5 m`；旧回包即使恰好写着同一个数，也不是这次执行的证据。

## 2. 函数调用、MCP 和 GUI 分别在哪一层？ <!-- #mcp-gui-boundary -->
- 函数调用描述模型怎样提议；MCP 规范应用怎样接服务；GUI 是工具观察和操作的界面。三者可以并用。
- 模型上下文协议（Model Context Protocol，MCP）连接应用和外部服务。应用里的客户端用 `tools/list` 查看服务端提供的工具，获准后用 `tools/call` 请求调用。模型写出工具名时，这两种通信都未必发生。依据：[MCP 工具规范](<https://modelcontextprotocol.io/specification/2025-11-25/server/tools>)。
- 图形用户界面（Graphical User Interface，GUI）也可由工具提供。若同样的换算只有界面可用，模型可能依据截图定位控件。坐标格式正确不代表当前画面上的目标正确；有实际影响的动作仍要按应用规则确认。依据：[Anthropic 计算机使用文档](<https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool>)。
- 📊 表：对象 ｜ 要检查的证据
  - 带类型参数的函数 ｜ 名称和参数是否符合约定，返回值是否对应本次调用
  - MCP 接入 ｜ 能力是否由预期服务端提供，连接及调用回执是否匹配
  - GUI 操作 ｜ 当前画面的目标是否正确，执行后是否看到预期变化

## 3. 只看一条日志，能定位哪一步出错吗？ <!-- #verify-code -->
- 按顺序核对工具、参数、权限和回包；第一个不通过的检查说明本例停在哪里。
- 自编记录中，应用获准并已完成换算。固定输入 480 cm，独立复算 480 ÷ 100 = 4 + 80 ÷ 100 = 4.8 m。即便收到的值错了，也保留执行日志。依据：[函数调用指南中的调用编号](<https://developers.openai.com/api/docs/guides/function-calling>)及上文单位定义。
- 📊 表：执行日志 ｜ 回包关联 ｜ 内容核验和处理
  - 已执行 ｜ 编号匹配 ｜ 4.8 m，复算一致，可采信
  - 已执行 ｜ 旧编号 ｜ 4.8 m，数值虽对，拒绝关联
  - 已执行 ｜ 编号匹配 ｜ 48 m，是预期值的 48 ÷ 4.8 = 10 倍，标错并拒绝采信
- 下方 Python 标准库示例另用 250 cm。前三种错误不运行换算。最后两种先执行，再模拟旧编号或错值。没有外部服务调用。
- 💻 代码（python，31 行）
  - ```python
    from decimal import Decimal

    def cm_to_m(cm):
        return Decimal(cm) / 100

    def run(name, args, allowed=True, reply_id="current", reply_m=None):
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
        received = value if reply_m is None else Decimal(reply_m)
        if received * 100 != args["cm"]:
            return "wrong value; not written"
        return f"observation: {received} m"

    cases = [
        ("baseline", ("cm_to_m", {"cm": 250})),
        ("wrong tool", ("m_to_cm", {"cm": 250})),
        ("bad schema", ("cm_to_m", {"cm": "250"})),
        ("denied", ("cm_to_m", {"cm": 250}, False)),
        ("stale", ("cm_to_m", {"cm": 250}, True, "old")),
        ("wrong value", ("cm_to_m", {"cm": 250}, True, "current", "25")),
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
      wrong value: wrong value; not written
      ```
- `run` 依次检查名称、字段和值，再看应用提供的许可。未指定模拟值时沿用本地结果。编号匹配后，把返回的米数乘 100 换回厘米。25 × 100 = 2500，与输入 250 不符，所以拒绝写回。实际系统还要查时效。

## ✅ 检查点 <!-- #checkpoint -->
- 1\. 把输入换成 375 厘米，其他条件和正常用例一样。写出换算步骤和新的观察。若日志确认已执行，编号匹配却返回 37.5 m，三项判断各是什么？
- 2\. 调用名称和参数正确，应用却拒绝执行。换成 MCP 会自动获准吗？换成 GUI 后，仅有点击前的截图能证明执行吗？
- 3\. 间隔复习：降低温度后，两个候选原有的分数排序会不会反过来？回看[温度改变什么](06c-解码参数怎么调.md#temperature)。
- 4\. 用一两句话总结：看到调用记录时，怎样知道它是建议、已经执行，还是能作为本次回答的证据？
- ▸ 答案与解析
  - 1\. 100 厘米等于 1 米。375 ÷ 100 = 3 + 75 ÷ 100 = 3.75，观察是 `3.75 m`。错值例中，执行和关联均成立，但 37.5 × 100 = 3750，与 375 不符。保留日志，标错并拒绝采信。
  - 2\. 都不能。权限由应用和执行环境核验。截图只显示点击前的目标，还要核对执行后的界面变化与本次操作是否一致。
  - 3\. 不会。用同一个正温度去除每个分数不会颠倒排序；降温拉大分数差，只改变生成偏好，不执行也不授权。
  - 4\. 参考：建议只记录想用什么及其参数；核验通过后由应用调度执行，编号匹配后仍须核值。必含：建议不是执行；应用管核验和调度；分别查关联与内容。

## 本节回顾与下一步 <!-- #summary -->
- 权限验收见[12b 的写入测试](12b-越狱与纵深防御.md#permission-test)。
- [09 推理范式](09-推理范式.md#_5)接着问：观察交回模型后，它能怎样决定下一步？需要实现时，分别看[智能体 07 工具设计](../智能体工程教程/07-工具设计-能力的上限.md#_3)、[08 MCP 接入](../智能体工程教程/08-MCP-接入外部世界.md#function-calling-mcp-a2a)和[09 界面操作](../智能体工程教程/09-计算机与浏览器使用.md#_4)。