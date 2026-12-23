#!/usr/bin/env python3
"""只读检查 Markmap Markdown 和静态 HTML；提示是复核线索，不是验收结果。"""

import argparse
from dataclasses import dataclass, field
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlsplit


METHOD = "计数：排除 $$…$$ 与同行 $…$；每个 U+3400–U+9FFF 汉字、每段连续英文或数字计 1（允许内部 . _ ' -）。"
LIMITATION = "静态近似：不能替代浏览器计算样式、首屏目视、交互或读者测试；Markdown 与 HTML 统计不直接比较。"
MATH = re.compile(r"(?<!\\)\$\$[\s\S]*?(?<!\\)\$\$|(?<![\\$])\$(?!\$)[^\n$]+?(?<!\\)\$(?!\$)")
WORDS = re.compile(r"[\u3400-\u9fff]|[A-Za-z0-9]+(?:[._'-][A-Za-z0-9]+)*")
COMMENTS = re.compile(r"<!--.*?-->")
LINK = re.compile(r"!?\[([^\]\n]*)\]\((?:<[^>\n]*>|[^)\n]*)\)")
URL = re.compile(r"https?://[^\s<>()]+")
BOLD = re.compile(r"\*\*(\S(?:.*?\S)?)\*\*|__(\S(?:.*?\S)?)__")
INLINE_CODE = re.compile(r"(?<!`)(`+)(?!`).+?(?<!`)\1(?!`)")
CODE_LIKE = re.compile(r"(?<!\w)(?:[A-Za-z_]\w*(?:(?:::|\.)[A-Za-z_]\w*)+(?:\([^()\n]{0,40}\))?|[A-Za-z_]\w*\([^()\n]{0,40}\)|[A-Za-z_]\w*(?:Error|Exception))(?!\w)", re.ASCII)
EMOJI = r"[\U0001f300-\U0001faff\u2600-\u27bf](?:[\ufe0f\U0001f3fb-\U0001f3ff])?(?:\u200d[\U0001f300-\U0001faff\u2600-\u27bf]\ufe0f?)*"
EMPHASIS = re.compile(r"【[^】]*】|(?:" + EMOJI + r"){2,}")
HEADING = re.compile(r"^(#{1,6})\s+(.+)$")
ITEM = re.compile(r"^([ \t]*)(?:[-+*]|\d+[.)])\s+(.+)$")
FENCE = re.compile(r"^(`{3,}|~{3,})(.*)$")
SECTION = re.compile(r"^(?:第[一二三四五六七八九十\d]+[节课]|[一二三四五六七八九十\d]+[.、．]\s*)")
OPENING = {
    "核心问题": ("核心问题：",),
    "知识地图": ("读图路线：", "🖼 图："),
    "一句话": ("一句话：",),
    "读完会做什么": ("读完会做什么：",),
    "先修": ("先修：",),
    "最容易卡在哪": ("最容易卡在哪：",),
}
QUIZ = re.compile(r"^(?:✅\s*)?检查点")
SKIP_TAGS = set("script style svg nav aside pre template noscript math details".split())
SKIP_CLASSES = set("toc-box toc pagenav donebar lesson-rail hint site ml-quiz ml-q check katex katex-display".split())
VOID_TAGS = set("area base br col embed hr img input link meta param source track wbr".split())
H_TAGS = {f"h{level}" for level in range(1, 7)}


@dataclass
class Node:
    tag: str
    line: int
    text: str = ""
    depth: int = 0
    folded: bool = False
    attrs: dict = field(default_factory=dict)
    children: list = field(default_factory=list)


def count(text):
    return len(WORDS.findall(MATH.sub(" ", text)))


def clean_md(text):
    return LINK.sub(r"\1", COMMENTS.sub("", text)).strip()


def skip_fence(line):
    item = ITEM.match(line)
    return FENCE.match((item[2] if item else line).strip())


def parse_md(source):
    lines = source.splitlines()
    root = Node("root", 1)
    frontmatter = {}
    start = 0
    if lines and lines[0].strip() == "---":
        end = next((i for i in range(1, len(lines)) if lines[i].strip() == "---"), None)
        if end is not None:
            start = end + 1
            for line in lines[1:end]:
                if re.match(r"^(?:title|url|markmap):", line):
                    key, _, value = line.partition(":")
                    frontmatter[key] = value.strip()
    heads = [root]
    items = []
    paragraph = None
    fence = None
    for number, line in enumerate(lines[start:], start + 1):
        if fence:
            token = line.strip()
            if token and len(token) >= len(fence) and all(char == fence[0] for char in token):
                fence = None
            continue
        marker = skip_fence(line)
        if marker:
            paragraph = None
            fence = marker[1]
            continue
        if not line.strip():
            paragraph = None
            continue
        if not clean_md(line):
            continue
        heading = HEADING.match(line)
        item = ITEM.match(line)
        if heading:
            depth = len(heading[1])
            while len(heads) > 1 and heads[-1].depth >= depth:
                heads.pop()
            node = Node("heading", number, heading[2], depth)
            heads[-1].children.append(node)
            heads.append(node)
            items.clear()
            paragraph = None
        elif item:
            depth = len(item[1].expandtabs(4))
            while items and items[-1].depth >= depth:
                items.pop()
            text = item[2]
            folded = text.startswith("▸") or "<!-- markmap: fold -->" in text
            node = Node("item", number, text, depth, folded)
            (items[-1] if items else heads[-1]).children.append(node)
            items.append(node)
            paragraph = None
        else:
            indent = len(line) - len(line.lstrip())
            if paragraph is not None:
                paragraph.text += "\n" + line.strip()
            elif items and indent > items[-1].depth:
                items[-1].text += "\n" + line.strip()
            else:
                items.clear()
                paragraph = Node("paragraph", number, line.strip())
                heads[-1].children.append(paragraph)
    return root, frontmatter


def flatten(nodes):
    for node in nodes:
        yield node
        yield from flatten(node.children)


def md_audit(source, warn, check_code, record=None):
    root, frontmatter = parse_md(source)
    nodes = list(flatten(root.children))
    catalog = any(n.tag == "heading" and clean_md(n.text) == "📄 目录页" for n in nodes)
    opening = {}
    for node in nodes:
        text = clean_md(node.text)
        if node.tag == "heading" and node.depth >= 2 and not any(text.startswith(p) for ps in OPENING.values() for p in ps):
            break
        if node.tag in {"item", "heading", "paragraph"}:
            for name, prefixes in OPENING.items():
                if any(text.startswith(p) and text[len(p):].strip() for p in prefixes):
                    opening.setdefault(name, node.line)
    if not catalog:
        for name in OPENING.keys() - opening.keys():
            warn(1, f"开篇未找到「{name}」。")

    main_chunks = []
    scan_units = 0

    def visit(node, section=None, table=False):
        nonlocal scan_units
        text = clean_md(node.text)
        if QUIZ.match(text) and node.tag in {"heading", "item"}:
            return
        is_heading = node.tag == "heading"
        if is_heading:
            section = []
            content = (node.depth == 2 and SECTION.match(text)) or (
                node.depth == 3 and not any(text.startswith(p) for ps in OPENING.values() for p in ps)
            )
            if content and not (node.children and clean_md(node.children[0].text).startswith("结论：")):
                warn(node.line, "小节标题后未找到首行「结论：」。")
        table_header = text.startswith(("📊 表", "📊 对照"))
        if (table or table_header) and "｜" in text and any(len(cell.strip()) > 60 for cell in text.split("｜")):
            warn(node.line, "表格单元格超过 60 字符。")
        if text.startswith("一句话：") and len(text.removeprefix("一句话：").strip()) > 100:
            warn(node.line, "「一句话」超过 100 字符；可尝试约 40–60 字，勿删成立条件。")
        if text.startswith("💡") and section is not None:
            section.append(node.line)
            if len(section) == 2:
                warn(node.line, "同一小节使用了多个提示块。")
        if node.tag == "paragraph" and not text.startswith(("依据：", "|", ">")) and count(text) > 80:
            warn(node.line, f"段落为 {count(text)} 字，超过 80 字的参考预算。")
        prose = INLINE_CODE.sub(" ", MATH.sub(" ", text))
        if EMPHASIS.search(prose) or BOLD.fullmatch(prose):
            warn(node.line, "疑似过度强调（括号、连续图标或整行加粗）。")
        if check_code and not text.startswith("依据："):
            detected = list(dict.fromkeys(m.group() for m in CODE_LIKE.finditer(URL.sub(" ", prose))))
            if detected:
                warn(node.line, "疑似未用反引号标记的代码：" + "、".join(detected))
        if not node.folded:
            if (record and not catalog and not is_heading and not (table or table_header)
                    and not text.startswith(("依据：", "🖼", "💻", "🎛"))):
                record(node.line, text)
            main_chunks.append(text)
        scan_text = text.split("依据：", 1)[0] if text.startswith("🖼 图：") else text
        if (is_heading or node.folded or text.startswith(("结论：", "💡", "🖼 图："))) and not (table and not table_header):
            scan_units += count(scan_text)
        elif not (table or table_header or text.startswith("依据：")):
            scan_units += sum(count(m[1] or m[2]) for m in BOLD.finditer(MATH.sub(" ", text)))
        if node.folded:
            return
        leaves = node.children
        if (node.tag == "item" and not (table or table_header) and leaves
                and not text.startswith(("💻", "🖼", "🎛", "💡", "❓", "🔗"))
                and all(child.tag == "item" and not child.children and not child.folded for child in leaves)
                and sum(len(clean_md(child.text)) for child in leaves) >= 40 * len(leaves)):
            warn(node.line, "叶子列表平均长度达到 40 字符，旧适配器可能输出段落组。")
        for child in node.children:
            visit(child, section, table or table_header)

    for node in root.children:
        visit(node)
    main_units = count("\n".join(main_chunks))
    if main_units > 2000:
        warn(1, f"主线 {main_units} 字，超过 2,000 字参考预算。")
    if scan_units > 1000:
        warn(1, f"估算扫读层 {scan_units} 字，超过 1,000 字参考预算。")
    return {"kind": "catalog" if catalog else "tutorial", "frontmatter": sorted(frontmatter),
            "opening": opening, "main_words": main_units, "scan_words_estimate": scan_units}


class HTMLTree(HTMLParser):
    """为平衡的静态生成页建立轻量文本树，不实现浏览器的排版或纠错。"""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("document", 1)
        self.stack = [self.root]

    def add_tag(self, tag, attrs, opens):
        node = Node(tag, self.getpos()[0], attrs=dict(attrs))
        self.stack[-1].children.append(node)
        if opens and tag not in VOID_TAGS:
            self.stack.append(node)

    def handle_starttag(self, tag, attrs):
        self.add_tag(tag, attrs, True)

    def handle_startendtag(self, tag, attrs):
        self.add_tag(tag, attrs, False)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                break

    def handle_data(self, data):
        self.stack[-1].children.append(Node("text", self.getpos()[0], data))


def hidden_for_count(node):
    return node.tag in SKIP_TAGS or bool(SKIP_CLASSES.intersection((node.attrs.get("class") or "").split()))


def html_text(node, *, keep_math=False):
    if keep_math and (node.tag == "math" or
                      {"katex", "katex-display"}.intersection((node.attrs.get("class") or "").split())):
        # Prefer the original TeX over KaTeX's two rendered copies.
        source = next((n for n in flatten(node.children) if n.tag == "annotation"
                       and n.attrs.get("encoding") == "application/x-tex"), node)
        formula = "".join(n.text for n in flatten(source.children) if n.tag == "text")
        return "$" + formula.strip() + "$"
    if hidden_for_count(node):
        return " "
    if node.tag == "text":
        return node.text
    if node.tag == "br":
        return " "
    return "".join(html_text(child, keep_math=keep_math) for child in node.children)


def host_of(url):
    try:
        return urlsplit(url).hostname
    except ValueError:
        return None


def html_audit(source, warn, record=None):
    parser = HTMLTree()
    parser.feed(source)
    parser.close()
    nodes = list(flatten(parser.root.children))
    container = next((n for n in nodes if n.tag == "main"), None)
    if container is None:
        container = next((n for n in nodes if n.tag == "body"), parser.root)
    local_hosts = set()
    for node in nodes:
        if node.tag == "base" or (node.tag == "link" and "canonical" in (node.attrs.get("rel") or "").split()):
            host = host_of(node.attrs.get("href") or "")
            if host:
                local_hosts.add(host)
    paragraph_lengths = []
    list_items = 0
    last_level = 0
    quiz_level = None
    main_chunks = []

    def visit(node):
        nonlocal list_items, last_level, quiz_level
        if hidden_for_count(node):
            main_chunks.append(" ")
            return
        if node.tag in H_TAGS:
            level = int(node.tag[1])
            if QUIZ.match(html_text(node).strip()):
                quiz_level = level
                return
            if quiz_level is not None and level <= quiz_level:
                quiz_level = None
            if quiz_level is None:
                if last_level and level > last_level + 1:
                    warn(node.line, f"标题层级从 h{last_level} 跳到 h{level}。")
                last_level = level
        if node.tag == "text":
            if quiz_level is None:
                main_chunks.append(node.text)
            return
        if quiz_level is None:
            if node.tag == "p":
                text = html_text(node)
                if record and not text.strip().startswith(("依据：", "查看原文")):
                    record(node.line, html_text(node, keep_math=True))
                length = count(text)
                paragraph_lengths.append(length)
                if length > 80:
                    warn(node.line, f"段落为 {length} 字，超过 80 字的参考预算。")
            if node.tag == "li":
                list_items += 1
            if node.tag == "img" and "alt" not in node.attrs:
                warn(node.line, "图片没有 alt 属性。")
            if node.tag == "a":
                href = (node.attrs.get("href") or "").strip()
                if re.match(r"^(?:https?:)?//", href, re.I) and host_of(href) not in local_hosts:
                    target = (node.attrs.get("target") or "").lower()
                    rel = (node.attrs.get("rel") or "").lower().split()
                    if target != "_blank" or "noopener" not in rel:
                        warn(node.line, "外链未同时设置 target=\"_blank\" 和 rel=\"noopener\"。")
        separated = node.tag in H_TAGS or node.tag in {"p", "li", "div", "section", "br", "td", "th", "figcaption"}
        if separated:
            main_chunks.append(" ")
        for child in node.children:
            visit(child)
        if separated:
            main_chunks.append(" ")

    visit(container)
    main_units = count("".join(main_chunks))
    if main_units > 2000:
        warn(container.line, f"主线 {main_units} 字，超过 2,000 字参考预算。")
    return {"scope": container.tag, "main_words": main_units, "paragraphs": len(paragraph_lengths),
            "long_paragraphs": sum(length > 80 for length in paragraph_lengths), "list_items": list_items}


def inputs(args, paths):
    files = {}
    suffixes = {".md", ".html"}
    for path in paths:
        if path.is_file() and path.suffix.lower() in suffixes:
            files.setdefault(path.resolve(), path)
        elif path.is_dir():
            for child in sorted(path.rglob("*")):
                if child.is_file() and child.suffix.lower() in suffixes:
                    files.setdefault(child.resolve(), child)
        else:
            args.error(f"无法检查 {path}：请提供 Markdown、HTML 文件或目录。")
    if not files:
        args.error("没有找到 Markdown 或 HTML 文件。")
    return files.values()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("paths", type=Path, nargs="+", help="目标文件或只含教程的目录")
    cli.add_argument("--check-code", action="store_true", help="提示 Markdown 中疑似未标记的行内代码")
    cli.add_argument("--json", action="store_true", help="输出结构化统计与提示")
    cli.add_argument("--duplicates", action="store_true", help="按格式分开检查跨文件重复的正文段落，至少 24 个计数单位")
    args = cli.parse_args()
    seen = {}
    files = []
    for path in inputs(cli, args.paths):
        try:
            source = path.read_text(encoding="utf-8-sig")
        except (OSError, UnicodeError) as error:
            cli.error(f"无法以 UTF-8 读取 {path}：{error}")
        warnings = []

        def warn(line, message):
            warnings.append({"line": line, "message": message})

        is_md = path.suffix.lower() == ".md"
        def record(line, text):
            # Preserve punctuation, case, numbers and operators. Compare like formats only.
            normalized = " ".join(text.split())
            if count(normalized) < 24:
                return
            first, number = seen.setdefault((is_md, normalized), (path, line))
            if first != path:
                warn(line, f"跨页重复候选，与 {first.as_posix()}:{number} 相同。请核对是否为必要回顾。")

        callback = record if args.duplicates else None
        result = (md_audit(source, warn, args.check_code, callback) if is_md
                  else html_audit(source, warn, callback))
        files.append({"file": path.as_posix(), "format": "md" if is_md else "html",
                      **result, "warnings": sorted(warnings, key=lambda item: item["line"])})
    if args.json:
        print(json.dumps({"counting": METHOD, "limitation": LIMITATION, "files": files}, ensure_ascii=False, indent=2))
        return
    print(METHOD)
    print(LIMITATION)
    for result in files:
        path = result["file"]
        if result["format"] == "md":
            opening = "、".join(f"{name}@{line}" for name, line in result["opening"].items()) or "—"
            print(f"{path}：主线 {result['main_words']} 字，估算扫读层 {result['scan_words_estimate']} 字；"
                  f"开篇字段：{opening}" + ("（系列目录，免单页开篇检查）" if result["kind"] == "catalog" else ""))
        else:
            print(f"{path}：<{result['scope']}> 主线 {result['main_words']} 字；"
                  f"段落 {result['paragraphs']}（长段 {result['long_paragraphs']}），列表项 {result['list_items']}。")
        for item in result["warnings"]:
            print(f"{path}:{item['line']}: {item['message']}")
    print(f"检查 {len(files)} 个文件；{sum(len(result['warnings']) for result in files)} 处待复核。")


if __name__ == "__main__":
    main()
