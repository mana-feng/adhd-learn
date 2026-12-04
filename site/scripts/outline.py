"""课程大纲（Markdown）的读写规则。迁移脚本、校验脚本和网站生成都用这一份。

目录 课程大纲/：
- index.md                 主大纲（开始学习 / 课程目录 / 跨课专题）
- <板块>/index.md           板块目录
- <板块>/<页面>.md          课程页，网址就是同名 .html
- 维护资料.md、学习小技巧讨论.md   另外两张导图

一个文件就是一张导图：
- `# 标题` 是根；根下一层都写成 `## `；再往下是 `- ` 列表，缩进两格一层。
- 行尾注释：`<!-- markmap: fold -->` 折叠，`<!-- #锚点 -->` 网页里这一节的锚点，
  `<!-- id: 短id -->` 被别处链接的主题，`<!-- embed -->` 把链接指向的文件整个放在这里（板块、课程页）。
- `- 📝 … <!-- note -->` 是上一级主题的备注。
- `- 🖼 图：图注 <!-- fig: 编号 -->` 图的本体在 site/figures/<板块>/<编号>.html。
- `- 🎛 动手：说明 <!-- widget: 编号 -->` 交互控件在 site/widgets/<板块>/<编号>.html。
- 链接：`[文字](相对路径.md#锚点或短id)`，站外 `[文字](<网址>)`。
- 代码：列表项里写围栏代码块。其他多行文字用 `<br>`。
- 公式 `$…$`、`$$…$$` 原样；其余 Markdown 符号用反斜杠转义（手写时可以直接写 **粗体**，网页会显示粗体）。
"""
import json
import os
import re
from urllib.parse import quote, unquote, urlsplit

SITE = "adhd-learn.manafeng.com"
SITE_URL = f"https://{SITE}/"
MATH = re.compile(r"\$\$[\s\S]+?\$\$|\$[^$\n]+?\$")
ASCII_PUNCT = set("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~")
TAIL = re.compile(r"\s*<!-- (markmap: fold|#[^>]*?|id: [^>]*?|fig: [^>]*?|widget: [^>]*?|highlight: [1-9][0-9]{0,5}|embed|note) -->\s*$")
# 网站工程、生成物和本地维护资料不属于现行课程大纲。
SKIP_DIRS = {
    "site", "webpage-rebuild", "node_modules", "tools",
    "docs", "output", "examples", "scripts", "XMind", "课程大纲",
    "_src", "maintenance", "validation",
}
# 行内链接（一行里夹着的 [文字](目标)）读进来后写成 LS 文字 LM 目标 LE，
# 这样反转义之后也不会和普通方括号混在一起。assemble 把目标换成网址，网站把它渲染成 <a>。
LS, LM, LE = "", "", ""
INLINE_LINK = re.compile(LS + "(.*?)" + LM + "(.*?)" + LE, re.S)


# ------------------------------------------------------------------ 转义
def esc(text, heading=False):
    out, last = [], 0
    for m in MATH.finditer(text):
        out.append(_esc_plain(text[last:m.start()]))
        out.append(m.group(0))
        last = m.end()
    out.append(_esc_plain(text[last:]))
    s = "".join(out)
    if not heading:
        # 「- ---」会被当成分隔线
        s = re.sub(r"^(-)(?=[ \t]*-[ \t]*-[- \t]*$)", r"\\\1", s)
        s = re.sub(r"^(#|>|[-+*](?=\s|$)|=+$)", r"\\\1", s)
        s = re.sub(r"^(\d+)([.)])(?=\s|$)", r"\1\\\2", s)
    return s.replace("\r\n", "\n").replace("\n", "<br>")


def _esc_plain(s):
    s = s.replace("\\", "\\\\")
    s = re.sub(r"([`*\[\]<>|~$])", r"\\\1", s)
    s = re.sub(r"&(?=#?\w+;)", r"\\&", s)
    s = re.sub(r"(?<![A-Za-z0-9])_|_(?![A-Za-z0-9])", r"\\_", s)
    return s


def unesc(s):
    """esc 的逆过程：公式原样，反斜杠转义去掉，<br> 变回换行。"""
    out, i = [], 0
    while i < len(s):
        ch = s[i]
        if ch == "\\" and i + 1 < len(s) and s[i + 1] in ASCII_PUNCT:
            out.append(s[i + 1])
            i += 2
            continue
        if ch == "$":
            m = MATH.match(s, i)
            if m:
                out.append(m.group(0))
                i = m.end()
                continue
        if s.startswith("<br>", i):
            out.append("\n")
            i += 4
            continue
        out.append(ch)
        i += 1
    return "".join(out)


# ------------------------------------------------------------------ 读
def split_link(label):
    """整行是一个链接时返回 (文字, 目标)，否则 (原文, None)。"""
    if not label.startswith("["):
        return label, None
    i, depth = 1, 1
    while i < len(label):
        c = label[i]
        if c == "\\":
            i += 2
            continue
        if c == "[":
            depth += 1
        elif c == "]":
            depth -= 1
            if depth == 0:
                break
        i += 1
    rest = label[i + 1:]
    m = re.fullmatch(r"\(<([^>]*)>\)|\(([^)\s]*)\)", rest)
    if depth or not m:
        return label, None
    return label[1:i], m.group(1) if m.group(1) is not None else m.group(2)


def parse_label(raw):
    node = {"title": "", "folded": False, "anchor": None, "sid": None, "fig": None, "widget": None, "embed": False, "note": False, "link": None}
    s = raw.rstrip()
    while True:
        m = TAIL.search(s)
        if not m:
            break
        tag = m.group(1)
        if tag == "markmap: fold":
            node["folded"] = True
        elif tag.startswith("#"):
            node["anchor"] = tag[1:]
        elif tag.startswith("id: "):
            node["sid"] = tag[4:]
        elif tag.startswith("fig: "):
            node["fig"] = tag[5:]
        elif tag.startswith("widget: "):
            node["widget"] = tag[8:]
        elif tag.startswith("highlight: "):
            node["highlight"] = int(tag.split(": ", 1)[1])
        else:
            node[tag] = True
        s = s[:m.start()]
    text, link = split_link(s)
    node["title"], node["link"] = unesc(mark_inline_links(text)), link
    return node


def mark_inline_links(s):
    """把没转义的 [文字](目标) 换成 LS 文字 LM 目标 LE。跳过反斜杠转义、公式和行内代码。"""
    out, i = [], 0
    while i < len(s):
        ch = s[i]
        if ch == "\\":
            out.append(s[i:i + 2])
            i += 2
            continue
        if ch == "$":
            m = MATH.match(s, i)
            if m:
                out.append(m.group(0))
                i = m.end()
                continue
        if ch == "`":
            j = s.find("`", i + 1)
            if j > 0:
                out.append(s[i:j + 1])
                i = j + 1
                continue
        if ch == "[":
            m = re.match(r"\[((?:\\.|[^\[\]\\])*)\](\(<[^>]*>\)|\([^)\s]*\))", s[i:])
            if m:
                target = m.group(2)[1:-1]
                if target.startswith("<"):
                    target = target[1:-1]
                out.append(LS + m.group(1) + LM + target + LE)
                i += m.end()
                continue
        out.append(ch)
        i += 1
    return "".join(out)


def read_file(path):
    with open(path, encoding="utf-8") as f:
        src = f.read()
    meta = {}
    m = re.match(r"^---\n(.*?)\n---\n", src, re.S)
    if m:
        for line in m.group(1).split("\n"):
            k = re.match(r"^(\w+):\s*(.+)$", line)
            if k:
                v = k.group(2).strip()
                try:
                    meta[k.group(1)] = json.loads(v)
                except ValueError:
                    meta[k.group(1)] = v
        src = src[m.end():]
    lines = src.split("\n")
    root, heads, stack = None, [], []  # heads: [(level, node)]，stack: [(indent, node)]
    i = 0
    while i < len(lines):
        line = lines[i]
        h = re.match(r"^(#{1,6}) (.*)$", line)
        li = re.match(r"^( *)- (.*)$", line)
        if h:
            node = parse_label(h.group(2))
            node["children"] = []
            node["line"] = i
            level = len(h.group(1))
            while heads and heads[-1][0] >= level:
                heads.pop()
            if heads:
                heads[-1][1]["children"].append(node)
            else:
                root = node
            heads.append((level, node))
            stack = []
        elif li:
            indent = len(li.group(1))
            body = li.group(2)
            start = i
            f = re.match(r"^(`{3,})(.*)$", body)
            if f:
                pad = " " * (indent + 2)
                code, i = [], i + 1
                while i < len(lines) and lines[i] != pad + f.group(1):
                    code.append(lines[i][len(pad):] if lines[i].startswith(pad) else lines[i].lstrip(" "))
                    i += 1
                node = {"title": "\n".join(code), "folded": False, "anchor": None, "sid": None,
                        "embed": False, "note": False, "link": None, "lang": f.group(2)}
            else:
                node = parse_label(body)
            node["children"] = []
            node["line"] = start
            while stack and stack[-1][0] >= indent:
                stack.pop()
            parent = stack[-1][1] if stack else heads[-1][1]
            parent["children"].append(node)
            stack.append((indent, node))
        i += 1
    return meta, root


# ------------------------------------------------------------------ 拼回整棵树
def site_url(path, frag=""):
    return SITE_URL + quote(path) + (("#" + frag) if frag else "")


def assemble(base):
    """把 课程大纲/ 拼回 XMind 那样的导图：[{title, rootTopic}]，主题字段与 content.json 相同。"""
    files = {}
    for dirpath, dirs, names in os.walk(base):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.startswith(".")]
        for n in names:
            if n.endswith(".md") and n != "README.md":
                rel = os.path.relpath(os.path.join(dirpath, n), base).replace(os.sep, "/")
                files[rel] = read_file(os.path.join(dirpath, n))
    sid_file = {}
    for rel, (meta, root) in files.items():
        for n in walk(root):
            if n.get("sid"):
                sid_file[n["sid"]] = rel

    def href_of(n, rel):
        here = rel[:-3] + ".html"
        if n.get("anchor"):
            return site_url(here, n["anchor"])
        return resolve(n.get("link"), rel)

    def inline_links(text, rel):
        return INLINE_LINK.sub(lambda m: LS + m.group(1) + LM + (resolve(m.group(2), rel) or "") + LE, text)

    def resolve(link, rel):
        if not link:
            return None
        if re.match(r"^[a-z][a-z0-9+.-]*:", link, re.I):
            return link
        path, _, frag = link.partition("#")
        target = os.path.normpath(os.path.join(os.path.dirname(rel), unquote(path))).replace(os.sep, "/")
        if frag and sid_file.get(frag) == target:
            return "xmind:#" + frag
        return site_url(target[:-3] + ".html", frag)

    def topic(n, rel, seen):
        if n.get("embed"):
            path = n["link"].partition("#")[0]
            target = os.path.normpath(os.path.join(os.path.dirname(rel), unquote(path))).replace(os.sep, "/")
            if target in seen:
                raise ValueError(f"{rel}: 循环嵌入 {target}")
            meta, root = files[target]
            t = topic(root, target, seen | {target})
            t["id"] = target  # 页面和板块的标题以它自己文件里的 # 标题为准
            if meta.get("url"):
                t["href"] = site_url(meta["url"])
            else:
                t.pop("href", None)
            if n["folded"]:
                t["branch"] = "folded"
            else:
                t.pop("branch", None)
            return t
        t = {"id": n.get("sid") or "", "title": inline_links(n["title"], rel)}
        if n.get("line") is not None:
            t["src"] = [rel, n["line"]]  # 这个主题在大纲里的位置：文件、行号（从 0 数，不含开头的 --- 元信息）
        if n.get("fig"):
            t["fig"] = n["fig"]
        if n.get("widget"):
            t["widget"] = n["widget"]  # 交互控件编号：site/widgets/<板块>/<编号>.html  # 图文件编号：site/figures/<板块>/<编号>.html
        if n.get("highlight"):
            t["highlight"] = n["highlight"]
        h = href_of(n, rel)
        if h:
            t["href"] = h
        if n["folded"]:
            t["branch"] = "folded"
        kids = []
        for c in n["children"]:
            if c.get("note"):
                note = inline_links(c["title"], rel)
                t["notes"] = {"plain": {"content": note[2:] if note.startswith("📝 ") else note}}
            else:
                kids.append(topic(c, rel, seen))
        if kids:
            t["children"] = {"attached": kids}
        return t

    sheets = sorted(((meta.get("sheet"), rel) for rel, (meta, _) in files.items() if meta.get("sheet")))
    out = []
    for _, rel in sheets:
        meta, root = files[rel]
        out.append({"title": meta.get("sheetTitle", root["title"]), "rootTopic": topic(root, rel, {rel})})
    return out


def walk(n):
    yield n
    for c in n.get("children", []):
        yield from walk(c)
