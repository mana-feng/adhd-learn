"""把课程大纲（本文件夹里的 *.md）里的课程页批量转换成 Astro 可读的 JSON（只读大纲，不改它）。

usage（在本文件夹根目录运行）:
    python -X utf8 site/scripts/outline_to_json.py [--only 机器学习与深度学习基础]

输出到 site/src/content/xmind/，每页一个 JSON，另写 _catalog.json、_report.json。
Astro 的 src/pages/[...slug].astro、[module]/index.astro、index.astro 读这些 JSON 生成网页。

识别规则（沿用大纲里现有的标题前缀约定）：
- 页面：「课程目录」「跨课专题」「开始学习」下、链接到站内 .html 的主题；同一个网址出现多次时取内容最多的那个。
  还没有网址的新页（如「03a-1 · …」）按编号生成临时网址。
- 页首：一句话：／读完会做什么：／先修：（旧页面里的「🎯 一句话」小节也认）。
- 小节：页面下有子主题、又不是下面这些块的主题。链接里带 #锚点 的保留原锚点。
- 块：$$…$$ 公式、📊 表：、📊 对照、💻 代码（语言，N 行）、💡 要点：、✅ 检查点 ／ ❓ 题目、▸ 折叠、🖼 图：、📖 本页术语、依据、
  「标签：内容」、带子主题的列表，其余是段落。
"""
import argparse
import html
import subprocess
import collections
import json
import os
import posixpath
import re
import shutil
import sys
from urllib.parse import unquote, urlsplit

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skins  # noqa: E402  页面外观、图、进度键：site/ 里的本地数据

HERE = os.path.dirname(os.path.abspath(__file__))
PILOT = os.path.dirname(HERE)
OUT = os.path.join(PILOT, "src", "content", "xmind")
SITE = "adhd-learn.manafeng.com"
ROOTS = ("课程目录", "跨课专题", "开始学习")

with open(os.path.join(PILOT, "data", "hidden-modules.json"), encoding="utf-8") as config:
    HIDDEN_MODULES = set(json.load(config))

# 显式粗体交给行内渲染器，避免把 **标签：** 从冒号处拆开。
LEGACY_LABEL = re.compile(r"^(?!\*\*)([^\s：:$]{1,8})：\s*(.+)$", re.S)
LABEL = re.compile(r"^(?!https?://)(?!\d+[.、．])([^，。！？；,;!$：:\n]{1,18})(：)(\s*)(.+)$", re.S)
STEP_MARK = re.compile(r"^[①②③④⑤⑥⑦⑧⑨⑩]\s*")
SUB_DOT = re.compile(r"^·\s+")
STRUCTURED_ITEM = re.compile(r"^(?:[①②③④⑤⑥⑦⑧⑨⑩]|·\s|❌|✅|⚠️|\*\*[^*\n]{1,22}\*\*)")
QUIZ_TAG = re.compile(r"^❓\s*(?:（([^）]{1,6})）)?\s*(?:\d+[.、．]\s*)?(.*)$", re.S)
OPTION = re.compile(r"^([A-H])[.、．]\s*(.*)$", re.S)
JUDGMENT_OPTION = re.compile(r"^([✓✗])[.、．]\s*(.+)$", re.S)
JUDGMENT_KEYS = {"✓": "t", "✗": "f"}
CODE = re.compile(r"^💻 代码(?:：(.*?))?(?:（([^，）]+)，(\d+) 行）|（(\d+) 行）)?$")
POINT = "💡 要点："
COMPARISON = "📊 对照"
READING_LINKS = "🔗 延伸阅读"
NEW_PAGE = re.compile(r"^(\d+[a-z]?-(?:\d+|案例-\d+|选读)) · ")  # 拆出的子页（05-1）、案例页（05-案例-1）、选读页（05-选读）


def kids(t):
    return t.get("children", {}).get("attached", [])


def size(t):
    return 1 + sum(size(c) for c in kids(t))


def title(t):
    return (t.get("title") or "").strip()


def site_path(href):
    """站内网址 → 仓库相对路径（中文原文）；不是站内页面返回 None。"""
    if not href:
        return None
    u = urlsplit(href)
    if u.netloc != SITE:
        return None
    return unquote(u.path).lstrip("/"), u.fragment


def is_hidden_path(path):
    return path.partition("/")[0] in HIDDEN_MODULES


class Report:
    def __init__(self):
        self.kinds = collections.Counter()
        self.unknown = collections.Counter()
        self.notes = 0

    def note(self, kind):
        self.kinds[kind] += 1


R = Report()


# ------------------------------------------------------------------ 块
def text_of(t):
    """主题文字；有备注时一起带上（备注当作补充段落）。"""
    return title(t)


def split_named(s, names):
    """「列名：值；列名：值」按已知列名切开；切不出来时退回按短列名（≤20 字）切。"""
    cuts, pos = [], 0
    for n in names[1:]:
        k = s.find("；" + n + "：", pos) if n else -1
        if k < 0:
            break
        cuts.append(k)
        pos = k + 1
    if len(cuts) == len(names) - 1:
        parts = [s[a:b] for a, b in zip([0] + [c + 1 for c in cuts], cuts + [len(s)])]
        return [p[len(n) + 1:] if n and p.startswith(n + "：") else p for p, n in zip(parts, names)]
    rest = re.split(r"；(?=[^；：]{1,20}：)", s)
    return [re.sub(r"^[^：]{1,20}：", "", x, count=1) for x in rest]


def table(t, caption):
    head, rows = [], []
    # 常见写法：列名写在表题里（「📊 表：a ｜ b ｜ c」），没有单独的「列：」行。
    # 这时表题就是表头，不再重复当标题。
    if "｜" in caption and not any(title(c).startswith("列：") for c in kids(t)):
        head = [x.strip() for x in re.split(r"\s*｜\s*", caption.strip())]
        caption = ""
    for c in kids(t):
        s = title(c)
        if s.startswith("列："):
            head = [x.strip() for x in re.split(r"\s*｜\s*", s[2:])]
            continue
        cells = [x.strip() for x in re.split(r"\s*｜\s*", s)]
        # 旧格式：「首格｜列名：值；列名：值」
        if head and len(cells) == 2 and len(head) > 2 and "：" in cells[1]:
            cells = [cells[0]] + split_named(cells[1], head[1:])
        else:
            # 两列表的「首格｜列名：值」：去掉和表头重复的「列名：」
            cells = [x[len(head[i]) + 1:] if 0 < i < len(head) and head[i] and x.startswith(head[i] + "：") else x
                     for i, x in enumerate(cells)]
        rows.append(cells)
    if not head and rows:
        head, rows = rows[0], rows[1:]
    R.note("table")
    return {"t": "table", "caption": caption, "head": head, "rows": rows}


def code(t, m):
    ks = kids(t)
    body = title(ks[0]) if ks else ""
    out, label = None, None
    for c in ks[1:]:
        if title(c).startswith(("运行结果", "实测输出", "实跑输出", "输出")):
            out = "\n".join(title(x) for x in kids(c)) or None
            # 「运行结果（跑三次）」这类带说明的标题：说明留在结果框的标签上
            label = title(c).rstrip("：:") if title(c).startswith("运行结果（") else None
    lang = (m.group(2) or "text").strip().lower()
    R.note("code")
    result = {"t": "code", "title": m.group(1) or "", "lang": lang, "code": body, "output": out, "outputLabel": label}
    highlight = t.get("highlight")
    if highlight and highlight <= len(body.splitlines()):
        result["highlight"] = highlight
    return result


def is_quiz_question(t):
    m = QUIZ_TAG.match(title(t))
    # 不带题型、没有子项的「❓」也可以是正文提示，不应渲染成空答题卡。
    return bool(m and (m.group(1) or kids(t)))


def question(t):
    m = QUIZ_TAG.match(title(t))
    q = {"kind": m.group(1) or "单选", "stem": m.group(2).strip(), "options": [], "answer": "", "explain": []}
    for c in kids(t):
        s = title(c)
        judgment = JUDGMENT_OPTION.match(s) if q["kind"] == "判断" else None
        o = OPTION.match(s)
        if judgment and not kids(c):
            q["options"].append(judgment.group(2).strip())
            q.setdefault("optionKeys", []).append(JUDGMENT_KEYS[judgment.group(1)])
        elif o and not kids(c):
            q["options"].append(o.group(2).strip())
        elif s.startswith("▸"):
            for x in kids(c):
                xs = title(x)
                if xs.startswith("答案："):
                    q["answer"] = xs[3:].strip()
                else:
                    q["explain"].append(xs)
        elif s.startswith("答案："):
            q["answer"] = s[3:].strip()
        elif s.startswith("选项："):
            q["options"] += [x.strip() for x in s[3:].split("／")]
        else:
            q["explain"].append(s)
    R.note("question")
    return q


def link(t):
    """主题上的链接：站内页面 → 站内相对路径（带 #锚点），站外 → 原网址，XMind 内部跳转不要。"""
    h = t.get("href") or ""
    if h.startswith("xmind:#"):
        # XMind 内部跳转：指向某个课程页主题时换成那一页的网址
        return ID2PATH.get(h[7:])
    sp = site_path(h)
    if sp:
        if sp[0] in NOT_WEB_PAGES or is_hidden_path(sp[0]):
            return None  # 附加导图和隐藏板块仍保留在大纲中
        return sp[0] + ("#" + sp[1] if sp[1] else "")
    return h if h.startswith(("https://", "http://")) else None


NOT_WEB_PAGES = {"维护资料.html", "学习小技巧讨论.html"}

# 行内链接：outline.py 读成 文字网址。这里把网址换成相对当前页的路径，
# 站内找不到的只留文字；inline.mjs 再把它渲染成 <a>。
INLINE_LINK = re.compile("(.*?)(.*?)", re.S)


def inline_hrefs(obj, page_path):
    """page_path 为 None 时只留链接文字（目录页这类不知道相对位置的地方）。"""
    if isinstance(obj, dict):
        return {k: inline_hrefs(v, page_path) for k, v in obj.items()}
    if isinstance(obj, list):
        return [inline_hrefs(v, page_path) for v in obj]
    if not isinstance(obj, str) or "" not in obj:
        return obj

    def one(m):
        target = link({"href": m.group(2)}) if page_path else None
        if target and not target.startswith(("https://", "http://")):
            p, _, frag = target.partition("#")
            if p == page_path:
                target = "#" + frag if frag else None
            else:
                target = posixpath.relpath(p, posixpath.dirname(page_path) or ".") + ("#" + frag if frag else "")
        return "" + m.group(1) + "" + (target or "") + ""
    return INLINE_LINK.sub(one, obj)


def _item_label(s):
    if s.startswith(('**', '')):
        return None
    m = LABEL.match(s)
    if m and not re.search(r'[`*]', m[1]) and not m[1].strip().isdigit():
        return m[1], m[2] + m[3], m[4]
    if STEP_MARK.match(s) or SUB_DOT.match(s):
        m = re.match(r'^([^。！？：`*$]{1,18}?)(？\s*|：\s*| → )(.+)$', s, re.S)
        if m:
            return m[1], m[2], m[3]
    return None


def list_item(t, with_labels=True):
    text = text_of(t)
    it = {"text": text, "href": link(t), "children": items(t, with_labels)}
    if anchor := own_anchor(t):
        it["anchor"] = anchor
    if with_labels and (parts := _item_label(text)):
        it["label"], it["sep"], it["text"] = parts
    return it


def items(t, with_labels=True):
    return [list_item(c, with_labels) for c in kids(t)]


def _structured_text(s):
    return bool(STRUCTURED_ITEM.match(s) or _item_label(s) or ' → ' in s[:28])


def _concise(rows, nested=False):
    texts = [title(c) for c in rows]
    if not texts:
        return False
    avg = sum(map(len, texts)) / len(texts)
    mx = max(map(len, texts))
    structured = sum(map(_structured_text, texts)) * 2 >= len(texts)
    if nested:
        return (avg < 75 and mx <= 120) or (structured and avg < 95 and mx <= 140)
    return avg < 40 or (len(texts) >= 2 and ((avg < 65 and mx <= 110) or (structured and avg < 95 and mx <= 150)))


def _plain(c):
    return not block_kind(c) and not is_task(c)


def _list_candidate(ks):
    if not all(_plain(c) for c in ks):
        return False
    if all(not kids(c) for c in ks):
        return _concise(ks) and not any(STEP_MARK.match(title(c)) for c in ks)
    return (len(ks) >= 2 and all(len(title(c)) <= 65 and not NUMBERED.match(title(c)) and
            not STEP_MARK.match(title(c)) and (not kids(c) or (_concise(kids(c), nested=True) and
            all(not kids(g) and _plain(g) and not STEP_MARK.match(title(g)) for g in kids(c)))) for c in ks))


def block(t):
    s = title(t)
    ks = kids(t)
    if re.fullmatch(r"(?:\s*\$\$.+?\$\$\s*)+", s, re.S):
        # 一个主题里可能连着写几条公式：$$a$$ $$b$$
        R.note("math")
        return {"t": "math", "tex": [x.strip() for x in re.findall(r"\$\$(.+?)\$\$", s, re.S)]}
    if s.startswith("📊 表"):
        return table(t, re.sub(r"^📊 表：?", "", s))
    if s.startswith(POINT) and not ks:
        R.note("point")
        return {"t": "point", "text": s[len(POINT):].strip()}
    if s == COMPARISON and ks:
        pairs = [title(c).partition("｜") for c in ks]
        R.note("comparison")
        return {"t": "comparison", "items": [{"title": name.strip(), "text": text.strip()} for name, _, text in pairs]}
    if s == READING_LINKS and ks and not any(kids(c) for c in ks):
        R.note("reading-links")
        return {"t": "reading-links", "items": items(t, with_labels=False)}
    m = CODE.match(s)
    if m:
        return code(t, m)
    if s.startswith("✅") and has_questions(t):
        qs = [question(c) for c in ks if is_quiz_question(c)]
        R.note("quiz")
        return {"t": "quiz", "title": s.lstrip("✅ ").strip() or "检查点", "href": link(t), "src": t.get("src"), "questions": qs}
    if s.startswith("❓"):
        if not is_quiz_question(t):
            prompt = {"t": "p", "text": s}
            if anchor := own_anchor(t):
                prompt["anchor"] = anchor
            return prompt
        R.note("quiz")
        return {"t": "quiz", "title": "", "questions": [question(t)]}
    if s.startswith("▸"):
        R.note("details")
        return {"t": "details", "title": s.lstrip("▸ ").strip(), "anchor": own_anchor(t), "src": t.get("src"), "blocks": [block(c) for c in ks]}
    if t.get("widget"):
        h = skins.widget(t["widget"], CUR_PAGE[0], [title(c) for c in ks])
        if h:
            R.note("widget")
            return {"t": "widget", "id": t["widget"], "title": s, "html": h}
        WIDGET_MISS.append([CUR_PAGE[0], t["widget"]])
    if s.startswith("🖼"):
        R.note("figure")
        cap, lines = re.sub(r"^🖼\s*图?：?", "", s), [title(c) for c in ks]
        svg = skins.figure(t["fig"], CUR_PAGE[0], lines) if t.get("fig") else None
        FIG_STATS[0 if svg else 1] += 1
        if not svg:
            FIG_MISS.append([CUR_PAGE[0], cap[:40]])
        return {"t": "figure", "caption": cap, "lines": lines, "html": svg}
    if s.startswith("📖 本页术语"):
        R.note("glossary")
        return {"t": "glossary", "items": [title(c) for c in ks]}
    if ks:
        if _list_candidate(ks):
            R.note("list")
            return {"t": "list", "title": s, "href": link(t), "anchor": own_anchor(t), "src": t.get("src"), "items": items(t)}
        R.note("group")
        return {"t": "group", "title": s, "href": link(t), "anchor": own_anchor(t), "src": t.get("src"), "blocks": child_blocks(ks)}
    if m := LEGACY_LABEL.match(s):
        R.note("labeled")
        return {"t": "p", "label": m[1], "text": m[2], "href": link(t)}
    R.note("p")
    result = {"t": "p", "text": s, "href": link(t)}
    if parts := _item_label(s):
        result["lead"] = list(parts)  # 保留 text 给旧封面识别器；只改变正文排版。
    return result


def is_task(c):
    """原页面上是可勾选任务的一项：标题在 data/tasks.json 里，下面有内容。"""
    return bool(CUR_TASKS[0]) and title(c) in CUR_TASKS[0] and bool(kids(c))


def task_item(c):
    """一项任务。下面第一行是短标签（如「合同」）时放进 reading-task-time，其余是正文块。
    编号按本页出现顺序，和原页面的 data-task-key 一致。"""
    ks = kids(c)
    TASK_N[0] += 1
    time = ""
    t0 = title(ks[0]) if ks else ""
    if len(ks) >= 2 and not kids(ks[0]) and (len(t0) <= 12 or t0.startswith("参考用时")) and not block_kind(ks[0]):
        time, ks = title(ks[0]), ks[1:]
    return {"n": TASK_N[0], "title": title(c), "time": time, "body": [block(x) for x in ks]}


def child_blocks(ks):
    """一组子主题 → 块；连续的任务项合成一个可勾选清单。"""
    out, run = [], []
    i = 0
    while i < len(ks):
        c = ks[i]
        i += 1
        if is_task(c):
            run.append(task_item(c))
            continue
        if run:
            out.append({"t": "tasks", "items": run})
            run = []
        first = STEP_MARK.match(title(c))
        if first and not kids(c) and _plain(c):
            j, steps, expected = i, [list_item(c)], ord(first[0][0]) + 1
            while j < len(ks) and not kids(ks[j]) and _plain(ks[j]):
                nxt = ks[j]
                mark = STEP_MARK.match(title(nxt))
                if mark and ord(mark[0][0]) == expected:
                    steps.append(list_item(nxt))
                    expected += 1
                elif SUB_DOT.match(title(nxt)):
                    steps[-1]["children"].append(list_item(nxt))
                else:
                    break
                j += 1
            if len(steps) >= 2:
                R.note("steps")
                out.append({"t": "list", "style": "steps", "start": ord(first[0][0]) - ord('①') + 1,
                            "title": "", "items": steps})
                i = j
                continue
        out.append(block(c))
    if run:
        out.append({"t": "tasks", "items": run})
    return out


def own_anchor(t):
    """大纲里 `<!-- #锚点 -->` 记的本页锚点（旧链接靠它）；指向别的页面的链接不算。"""
    sp = site_path(t.get("href"))
    return sp[1] if sp and sp[1] and sp[0] == CUR_PAGE[0] else None


def block_kind(t):
    """这个主题是不是一个特殊块（表、代码、题目……），而不是普通文字。"""
    s = title(t)
    if t.get("widget"):
        return True
    if s.startswith("✅"):
        return has_questions(t)
    return (s in (COMPARISON, READING_LINKS) or s.startswith(("$$", "📊 表", POINT, "❓", "▸", "🖼", "📖 本页术语")) or bool(CODE.match(s)))


def has_questions(t):
    return any(is_quiz_question(c) for c in kids(t))


# ------------------------------------------------------------------ 页面
HEAD_KEYS = {"一句话": "oneLine", "读完会做什么": "outcome", "先修": "prereq"}


def page(t, path):
    data = {"title": title(t), "oneLine": "", "outcome": "", "prereq": "", "intro": [], "sections": [], "sources": []}
    n = 0
    for c in kids(t):
        s = title(c)
        if id(c) in PAGE_PATH and c is not t:
            # 挂在本页下面的另一个课程页（拆出的子页、案例页）：只放一个链接，正文在它自己的页里
            target = data["sections"][-1]["blocks"] if data["sections"] else data["intro"]
            target.append({"t": "p", "text": s, "href": PAGE_PATH[id(c)]})
            continue
        m = LEGACY_LABEL.match(s)
        if m and m.group(1) in HEAD_KEYS and not kids(c):
            data[HEAD_KEYS[m.group(1)]] = m.group(2)
            continue
        if re.match(r"^🎯\s*一句话", s) and kids(c) and not data["oneLine"]:
            first, *rest = kids(c)
            data["oneLine"] = title(first)
            data["intro"] += [block(x) for x in rest]
            continue
        if s == "依据" or s.startswith("依据："):
            data["sources"] = [title(x) for x in kids(c)] or [s[3:]]
            continue
        if s.startswith("✅") and has_questions(c):
            n += 1
            anchor = (site_path(c.get("href")) or ("", ""))[1] or "check"
            data["sections"].append({"title": s, "anchor": anchor, "src": c.get("src"), "blocks": [block(c)]})
            continue
        if kids(c) and not block_kind(c):
            n += 1
            anchor = (site_path(c.get("href")) or ("", ""))[1] or f"s{n}"
            data["sections"].append({"title": s, "anchor": anchor, "src": c.get("src"), "blocks": child_blocks(kids(c))})
            continue
        target = data["sections"][-1]["blocks"] if data["sections"] else data["intro"]
        target.append(block(c))
    data["cover"] = cover(data)
    unwrap_shell(data, path)
    return data


# 单一外壳：旧页面迁移时整页正文挂在一个 `##` 下面，原来的 h2（零、一、二……检查点、本节回顾）变成了下一层。
# 把这一层提回小节，网页上的目录、学习路线栏才和原来一样。
NUMBERED = re.compile(r"^(?:[零一二三四五六七八九十]+、|\d+[.、．]\s|✅|本节回顾|和站内)")


def list_as_blocks(b):
    """提成小节时保留列表；小节标题由外层模板负责。"""
    return [dict(b, title="")]


def unwrap_shell(data, path):
    secs = data["sections"]
    out = []
    for s in secs:
        # 四项升级控件用同一节里的四个编号小标题组织标签页。
        if path == "transformer-four-upgrades.html" and s["anchor"] == "lesson":
            out.append(s)
            continue
        heads = [b for b in s["blocks"] if b["t"] in ("group", "quiz", "list") and b.get("title")]
        numbered = sum(1 for b in heads if NUMBERED.match(b["title"]))
        if not (numbered >= 3 or (len(secs) == 1 and len(heads) >= 3)):
            out.append(s)
            continue
        cur = None
        for b in s["blocks"]:
            if b["t"] in ("group", "quiz", "list") and b.get("title"):
                hp, _, frag = (b.get("href") or "").partition("#")
                if hp != path:
                    frag = ""  # 指向别的页面的链接，不是本页锚点
                cur = {"title": b["title"], "anchor": frag or f"{s['anchor']}-{len(out) + 1}", "src": b.get("src"),
                       "blocks": b["blocks"] if b["t"] == "group" else
                       ([dict(b, title="")] if b["t"] == "quiz" else list_as_blocks(b))}
                out.append(cur)
            elif cur:
                cur["blocks"].append(b)
            elif data["cover"]["headline"] == s["title"] and not out:
                data["intro"].append(b)
            else:
                cur = {"title": s["title"], "anchor": s["anchor"], "src": s.get("src"), "blocks": [b]}
                out.append(cur)
    data["sections"] = out


# 旧页面迁移进大纲时，封面上的几行（栏目标签、问题、导语、读完能判断）变成了页首的普通行。
# 认出来放回封面；认不出的保持原样留在正文开头。
KICKER = re.compile(r"^(?:[^\s·/]{1,16}\s*[·/]\s*\d+[a-z]?|\d+[a-z]?\s*/\s*.{1,24})$")
COVER_LABELS = {"核心问题": "question", "读完能判断": "outcome", "读完能做的判断": "outcome", "读完能做": "outcome",
                "一句话带走": "dek", "本页问题": "question"}


def cover(data):
    out = {"kicker": "", "headline": "", "question": "", "dek": [], "outcome": "", "outcomeLabel": ""}

    def take(blocks):
        n = 0
        for b in blocks:
            if b["t"] != "p" or b.get("href"):
                break
            s, lab = b["text"], b.get("label")
            if lab and COVER_LABELS.get(lab):
                k = COVER_LABELS[lab]
                if k == "dek":
                    out["dek"].append(s)
                elif not out[k]:
                    out[k] = s
                    if k == "outcome":
                        out["outcomeLabel"] = lab
                else:
                    break
            elif lab:
                break
            elif not out["kicker"] and KICKER.match(s):
                out["kicker"] = s
            elif not out["question"] and re.search(r"[？?]$", s):
                out["question"] = s
            elif len(s) <= 120 and len(out["dek"]) < 3:
                out["dek"].append(s)
            else:
                break
            n += 1
        return n

    n = take(data["intro"])
    data["intro"] = data["intro"][n:]
    # 引导页：第一个小节就是封面（标题是大字导语，下面先是「02 / 先看直觉」这类标签行）
    if data["sections"] and not data["intro"]:
        s0 = data["sections"][0]
        bl = s0["blocks"]
        if bl and bl[0]["t"] == "p" and not bl[0].get("label") and KICKER.match(bl[0]["text"]) and not out["kicker"]:
            m = take(bl)
            out["headline"] = s0["title"]
            if len(out["dek"]) >= 2 and not out["outcome"]:
                out["outcome"] = out["dek"].pop()  # 引导页封面：导语之后那一行是「读完会做什么」
            s0["blocks"] = bl[m:]
            if not s0["blocks"]:
                data["sections"].pop(0)
    return out


def find_pages(root):
    """按文档顺序找出课程页主题，返回 [(路径, 主题, 板块目录)]。"""
    found = collections.OrderedDict()

    def walk(t, inside, module, in_page=False):
        sp = site_path(t.get("href"))
        emb = t.get("id") or ""
        if is_hidden_path(emb) or (sp and is_hidden_path(sp[0])):
            return
        if sp and sp[0].endswith("/index.html") and not sp[1]:
            module = sp[0].split("/")[0]
        if inside:
            path, new = None, False
            m = NEW_PAGE.match(title(t))
            starts_new = bool(kids(t)) and title(kids(t)[0]).startswith("一句话：")
            own = emb[:-3] + ".html" if emb.endswith(".md") else ""
            if own and not emb.endswith("index.md") and "/" in emb and (not sp or (sp[0] == own and not sp[1])):
                # 课程大纲里单独成文件、被嵌入进来的页：网址就是文件名（元信息里写了 url: 的，必须和文件名一致）。
                # 「新页」= 原网站没有的页（拆出的子页、选读页、案例页）：打卡沿用本板块的进度键，任务和讲解按原章节找。
                # 「网址待定」只看元信息里有没有 url:，和是不是新页无关。
                path, new = own, own not in skins.SKINS
                if not sp:
                    PENDING.add(own)
            # 新页：按编号命名的拆分页（即使还挂着旧页的链接），或不在别的页面里、没有网址、以「一句话：」开头的页
            # （页面里面的「总览：…」这类小节也以「一句话：」开头，但它不是单独的页）
            elif starts_new and (m or (not sp and not in_page)):
                name = m.group(1) if m else re.split(r"[：（(·]", title(t))[0].strip()
                path, new = (f"{module}/{name}.html" if module else f"{name}.html"), True
                if not sp:
                    PENDING.add(path)
            elif sp and sp[0].endswith(".html") and not sp[1] and not sp[0].endswith("index.html"):
                path = sp[0]
            if path:
                sz = size(t)
                if sz > 3 and (path not in found or sz > found[path][1]):
                    found[path] = (t, sz, path.split("/")[0] if "/" in path else "", new)
        here = inside and any(v[0] is t for v in found.values())
        for c in kids(t):
            walk(c, inside or title(t) in ROOTS, module, in_page or here)

    walk(root, False, None)
    NEWLY.update(p for p, v in found.items() if v[3])
    return [(p, v[0], v[2]) for p, v in found.items()]


NEWLY = set()
PENDING = set()  # 网址待定：元信息里还没有 url: 的页，网址暂按文件名
MODULE_KEYS = {}  # 板块 → 打卡进度键（目录页的进度条用）
CUR_PAGE = [None]  # 正在生成的页面路径（图编号和锚点按它解析）
CUR_TASKS = [set()]  # 本页原来能勾选的任务标题
TASK_N = [0]  # 本页任务清单的编号（data-task-key）
TASKS = skins.tasks()
WIDGET_MISS = []
FORMULA_HELP, GLOSSARY_PAGES, GLOSSARY_LOCAL = skins.popups()
FH_STATS = {"pages": 0, "formulas": 0, "unmatched": []}  # 原页有讲解、新页里找不到同一条公式的，记下来


def compact_tex(s):
    """认公式用：去掉全部空白和开头的 \\displaystyle（独立公式本来就按 display 排）。
    整条 TeX 改过的公式不再认（AGENTS 6.6：完整 TeX 不符就不加讲解，保留原式）。"""
    return re.sub(r"^\\displaystyle", "", re.sub(r"\s+", "", s))


def formula_help(d, source):
    """本页用到的、原页面有讲解的公式（按去掉空白后的 TeX 整条相等来认）。"""
    known = FORMULA_HELP.get(source) or []
    if not known:
        return []
    texs = set()

    def scan(o):
        if isinstance(o, dict):
            if o.get("t") == "math":
                texs.update(compact_tex(x) for x in o.get("tex") or [])
            for v in o.values():
                scan(v)
        elif isinstance(o, list):
            for v in o:
                scan(v)
        elif isinstance(o, str) and "$$" in o:
            texs.update(compact_tex(x) for x in re.findall(r"\$\$(.+?)\$\$", o, re.S))
    scan(d["intro"])
    scan(d["sections"])
    hit = [f for f in known if compact_tex(f["tex"]) in texs]
    FH_USED.setdefault(source, set()).update(compact_tex(f["tex"]) for f in hit)
    return hit


FH_USED = {}


def formula_help_report():
    """原页面有讲解的公式里，没在任何新页面上找到的（大纲改过公式写法、或者删了）。"""
    miss = []
    for src, fs in FORMULA_HELP.items():
        for f in fs:
            if compact_tex(f["tex"]) not in FH_USED.get(src, set()):
                miss.append([src, f["tex"][:80]])
    return {"formulas": sum(len(v) for v in FORMULA_HELP.values()), "matched": sum(len(v) for v in FH_USED.values()), "missing": miss}
# 每个小节末尾放「记住这一段」按钮的板块（原 NumPy 页面就有；存的位置和侧栏「记住当前位置」是同一条记录）
SECTION_SAVE_MODULES = {"NumPy与向量化思维"}
# 原网站用自己的键保存勾选的任务清单：页面 → 旧键（值是 ["t1","t2",…]）。新清单第一次打开时读它，以前勾过的不丢
LEGACY_TASK_STORES = {"机器学习与深度学习基础/18-挑战项目A-手搓mini-torch.html": "minitorch-task-progress-v1"}
FIG_STATS = [0, 0]
FIG_MISS = []
SKINNED = [0]
PAGE_PATH = {}  # 课程页主题（按对象）→ 站内路径
ID2PATH = {}


# ------------------------------------------------------------------ 打卡进度键
def progress_map():
    """每个原页面的打卡进度键（AGENTS.md 3.3：进度键必须保留），已冻结在 data/progress.json。"""
    return skins.progress()


# ------------------------------------------------------------------ 首页和板块目录
CATALOG_FIELDS = {"栏目": "kicker", "标题": "title", "问题": "question", "导语": "dek", "读完会做什么": "outcome",
                  "简介": "intro", "按钮": "buttons", "首页卡片": "homeCard"}


def home_page(root):
    """主大纲 index.md 末尾「📄 首页」这一组 → 首页的封面、今天只走一小步、各节标题、约定、页脚。
    「标题」「导语」「目录提示」里的 ｜ 是换行；「小节」「一小步」的步骤、「约定」的每条是「标题 ｜ 说明」。"""
    cfg = next((c for c in kids(root) if title(c).startswith("📄 首页")), None)
    d = {"buttons": [], "sections": [], "steps": [], "rules": []}
    split = lambda s: [x.strip() for x in re.split(r"\s*｜\s*", s)]
    for c in kids(cfg) if cfg else []:
        s = title(c)
        k, _, v = s.partition("：")
        v = v.strip()
        if k == "按钮":
            d["buttons"].append(v)
        elif k == "小节":
            d["sections"].append(split(v))
        elif k in ("标题", "导语", "目录提示", "导航"):
            d[k] = split(v)
        elif k == "一小步":
            d["stepTitle"] = v
            for x in kids(c):
                xs = title(x)
                xk, _, xv = xs.partition("：")
                if xk in ("标签", "结尾"):
                    d["step" + {"标签": "Label", "结尾": "Foot"}[xk]] = xv.strip()
                else:
                    d["steps"].append(split(xs))
        elif s == "约定":
            d["rules"] = [split(title(x)) for x in kids(c)]
        else:
            d[k] = v
    return d


def course_tree(node, mdir):
    """教材目录：篇 → 章 → 可选主题 → 带独立 id 的数字小节。选段只引用原文，不改变原文 URL。"""
    parts, identifiers = [], set()
    chapter_no = 0
    for part in kids(node):
        chapters = []
        for chapter in kids(part):
            chapter_no += 1
            name, goal, check = title(chapter).split("｜")
            prefix, label = name.split(" · ", 1)
            if prefix != f"第 {chapter_no} 章":
                raise ValueError(f"章号不连续：{name}")
            lessons = []
            for group in kids(chapter):
                grouped = not re.match(r"^\d+\.\d+ · ", title(group))
                for item in kids(group) if grouped else [group]:
                    identity = item.get("id", "")
                    number, rest = title(item).split(" · ", 1)
                    lesson, tag = rest.split("｜")
                    if (not re.fullmatch(r"u[0-9]+", identity) or identity in identifiers
                            or number != f"{chapter_no}.{len(lessons) + 1}"):
                        raise ValueError(f"小节编号或稳定 ID 错误：{title(item)} / {identity}")
                    identifiers.add(identity)
                    question, takeaway, *entries = kids(item)
                    readings, blocks, explanations = [], [], []
                    self_check = None
                    reference_only = False
                    for entry in entries:
                        target = site_path(entry.get("href"))
                        match = CODE.match(title(entry))
                        if title(entry).startswith("讲解："):
                            explanations.append({"title": title(entry)[3:], "blocks": [
                                {"t": "p", "text": title(x)} for x in kids(entry)
                            ]})
                        elif title(entry).startswith("自检："):
                            prompt = title(entry)[3:].strip()
                            if self_check or not prompt or len(kids(entry)) != 1:
                                raise ValueError(f"{number} 需要一道自检题和一条解析")
                            answer, = kids(entry)
                            if not title(answer) or kids(answer):
                                raise ValueError(f"{number} 自检解析须为单条非空文本，不支持嵌套子项")
                            self_check = {"question": prompt, "answer": title(answer)}
                        elif title(entry) == "仅引用原文":
                            reference_only = True
                        elif target:
                            path, anchor = target
                            if not path.startswith(mdir + "/") or not path.endswith(".html"):
                                raise ValueError(f"教材选段路径无效：{path}")
                            readings.append({"slug": path[:-5], "anchor": unquote(anchor)})
                        elif match:
                            blocks.append(code(entry, match))
                        else:
                            blocks.append({"t": "p", "label": "依据" if entry.get("href") else "",
                                           "text": title(entry), "href": entry.get("href")})
                    if not readings:
                        raise ValueError(f"缺少教材选段：{number}")
                    lessons.append({"id": identity, "number": number, "title": lesson, "tag": tag,
                                    "group": title(group) if grouped else "", "question": title(question),
                                    "takeaway": title(takeaway), "readings": readings, "blocks": blocks, "explanations": explanations,
                                    "referenceOnly": reference_only, **({"selfCheck": self_check} if self_check else {})})
            chapters.append({"title": label, "number": chapter_no, "goal": goal, "check": check, "lessons": lessons})
        parts.append({"title": title(part), "chapters": chapters})
    return parts


def catalog_page(mt, mdir):
    """板块 index.md 里「📄 目录页」这一组 → 目录页的封面、按钮、补充说明和卡片的图标、时长。"""
    d = {"kicker": "", "title": "", "question": "", "dek": [], "outcome": "", "intro": [], "buttons": [],
         "extras": [], "cards": {}, "homeCard": ""}
    tree = next((c for c in kids(mt) if title(c) == "📄 教材目录"), None)
    if tree:
        d["tree"] = course_tree(tree, mdir)
    cfg = next((c for c in kids(mt) if title(c).startswith("📄")), None)
    for c in kids(cfg) if cfg else []:
        s = title(c)
        m = re.match(r"^(栏目|标题|问题|导语|读完会做什么|简介|按钮|首页卡片)：(.*)$", s, re.S)
        if m and not kids(c):
            k = CATALOG_FIELDS[m.group(1)]
            if isinstance(d[k], list):
                d[k].append(m.group(2).strip())
            else:
                d[k] = m.group(2).strip()
        elif s == "分篇目录":
            # 每章用第一张原页的文件名定位。实际顺序、跨课链接与子页仍来自 embed。
            d["volumes"] = []
            for part in kids(c):
                chapters = []
                for item in kids(part):
                    start, name, check = (v.strip() for v in title(item).split("｜"))
                    if not all((start, name, check)):
                        raise ValueError(f"{mdir} 分章缺少起始页、标题或自测题")
                    chapters.append({"start": start, "title": name, "check": check})
                if not chapters:
                    raise ValueError(f"{mdir} 分篇不能为空")
                d["volumes"].append({"title": title(part), "chapters": chapters})
        elif s == "卡片":
            for x in kids(c):
                parts = [q.strip() for q in re.split(r"\s*｜\s*", title(x))]
                d["cards"][parts[0]] = {"badge": parts[1] if len(parts) > 1 else "",
                                        "time": parts[2] if len(parts) > 2 else ""}
        elif any(title(x).startswith("🖼") for x in kids(c)):
            path = f"{mdir}/index.html"
            blocks = []
            for x in kids(c):
                if not title(x).startswith("🖼"):
                    blocks.append({"t": "p", "text": title(x)})
                    continue
                cap = re.sub(r"^🖼\s*图?：?", "", title(x)).strip()
                lines = [title(k) for k in kids(x)]
                fragment = skins.figure(x["fig"], path, lines) if x.get("fig") else None
                R.note("figure")
                FIG_STATS[0 if fragment else 1] += 1
                if not fragment:
                    FIG_MISS.append([path, cap[:40]])
                blocks.append({"t": "figure", "caption": cap, "lines": lines, "html": fragment})
            d["extras"].append({"title": s, "items": [], "blocks": blocks})
        else:
            d["extras"].append({"title": s, "items": [title(x) for x in kids(c)]})
    return d


def catalog(root, pages):
    """首页和各板块目录页用的结构：分组 → 页面（按 XMind 顺序）。"""
    by_id = {id(t): p for p, t, _ in pages}
    topics_by_path = {p: t for p, t, _ in pages}

    def page_refs(t):
        out = []
        if id(t) in by_id:
            out.append(by_id[id(t)])
        for c in kids(t):
            out += page_refs(c)
        return out

    def find_page_topic(t):
        sp = site_path(t.get("href"))
        if sp and not sp[1]:
            for p, pt, _ in pages:
                if p == sp[0]:
                    return p
        return None

    modules, groups = {}, []
    top = {title(c): c for c in kids(root)}
    for g in kids(top.get("课程目录", {})):
        mods = []
        for mt in kids(g):
            sp = site_path(mt.get("href"))
            if not (sp and sp[0].endswith("/index.html")):
                continue
            if is_hidden_path(sp[0]):
                continue
            mdir = sp[0].split("/")[0]
            sec = []
            for st in kids(mt):
                if title(st).startswith("📄"):
                    continue
                # 显式主题组只取直属章页。章内 embed 仍由 subpages 收集，避免重复计入进度。
                topic_starts = {}
                if any(title(c).startswith("主题组：") for c in kids(st)):
                    refs = []
                    for group in kids(st):
                        label, _, goal = title(group).removeprefix("主题组：").partition("｜")
                        if not title(group).startswith("主题组：") or not label.strip() or not kids(group):
                            raise ValueError(f"{mdir} / {title(st)} 的主题组需要标题与章节")
                        for i, item in enumerate(kids(group)):
                            path = by_id.get(id(item))
                            if not path or path in refs:
                                raise ValueError(f"{mdir} / {label} 的章节缺失或重复：{title(item)}")
                            if i == 0:
                                topic_starts[path] = {"title": label.strip(), "goal": goal.strip()}
                            refs.append(path)
                else:
                    # 只列阶段下直接挂的章节；拆出的子页从章节点页进入
                    refs = [by_id[id(c)] for c in kids(st) if id(c) in by_id] or page_refs(st) or \
                        ([find_page_topic(st)] if find_page_topic(st) else [])
                if refs:
                    refs = list(dict.fromkeys(refs))
                    # 目录顶层顺序原样保留；展开真正嵌在章下的独立子页，不猜文件名前缀。
                    # 跨板块迁移的章节仍用大纲指定的路径和父子关系。
                    subpages = {
                        p: list(dict.fromkeys(q for q in page_refs(topics_by_path[p]) if q != p))
                        for p in refs
                    }
                    stage = {"title": title(st), "pages": refs, "subpages": subpages}
                    if topic_starts:
                        stage["topicStarts"] = topic_starts
                    sec.append(stage)
            modules[mdir] = {"title": title(mt), "dir": mdir, "groups": sec, "page": catalog_page(mt, mdir)}
            mods.append(mdir)
        # 首页用：分类的锚点（<!-- #锚点 -->）和一行小标题（📝 … <!-- note -->，outline.py 记在 notes 里）
        sp = site_path(g.get("href"))
        note = ((g.get("notes") or {}).get("plain") or {}).get("content", "")
        groups.append({"title": title(g), "modules": mods, "anchor": sp[1] if sp and sp[1] else None,
                       "subtitle": note.strip()})
    def tree(t, depth):
        # 课程页本身只给链接，不展开正文
        if id(t) in by_id:
            return {"title": title(t), "href": by_id[id(t)], "children": []}
        note = ((t.get("notes") or {}).get("plain") or {}).get("content", "")
        return {"title": title(t), "href": link(t) or ID2PATH.get(t["id"]),
                "note": note.strip(),
                "children": [tree(c, depth + 1) for c in kids(t)] if depth < 4 else []}

    start = [tree(c, 0) for c in kids(top.get("开始学习", {})) if not title(c).startswith("📄")]
    topics = []
    for c in kids(top.get("跨课专题", {})):
        if id(c) in by_id:
            topics.append({"title": title(c), "href": by_id[id(c)], "blocks": []})
        else:
            topics.append({"title": title(c), "href": link(c), "blocks": [block(x) for x in kids(c)]})
    return {"groups": groups, "modules": modules, "start": start, "topics": topics}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--outline", default=os.path.dirname(PILOT), help="课程大纲 Markdown 目录（课程的唯一来源），默认是 site/ 的上一级")
    ap.add_argument("--only", help="只转换这个板块目录")
    a = ap.parse_args()
    if a.only in HIDDEN_MODULES:
        ap.error(f"这个板块已在网站隐藏：{a.only}")

    # Markdown 拼成一棵主题树（结构沿用当初 XMind 的格式，后面的识别规则不用改）
    import outline  # 同目录的 outline.py
    sheets = outline.assemble(a.outline)
    a.source = a.outline
    pages = find_pages(sheets[0]["rootTopic"])
    PAGE_PATH.update({id(t): p for p, t, _ in pages})
    ID2PATH.update({t["id"]: p for p, t, _ in pages})
    progress = progress_map()
    if a.only:
        pages = [p for p in pages if p[2] == a.only]

    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    by_module = collections.defaultdict(list)
    for path, t, module in pages:
        by_module[module].append((path, t))

    written = []
    for module, lst in by_module.items():
        # 新页沿用本板块最常见的进度键；原来没有打卡的页面仍然没有
        keys = collections.Counter(progress[p]["key"] for p, _ in lst if p in progress)
        module_key = keys.most_common(1)[0][0] if keys else None
        MODULE_KEYS[module] = module_key
        for i, (path, t) in enumerate(lst):
            stem = path.rsplit("/", 1)[-1][:-5]
            prog = progress.get(path)
            if path in NEWLY and module_key:
                prog = {"key": module_key, "file": stem + ".md"}
            sk = skins.skin(path, path in NEWLY, prog and prog["file"])
            SKINNED[0] += bool(sk)
            CUR_PAGE[0] = path
            CUR_TASKS[0] = set(TASKS.get(sk["source"], [])) if sk else set()
            TASK_N[0] = 0
            d = page(t, path)
            uses, wids = set(), []

            def scan(o):
                if isinstance(o, dict):
                    if o.get("t"):
                        uses.add(o["t"])
                    if o.get("t") == "widget":
                        wids.append(o["id"])
                    for v in o.values():
                        scan(v)
                elif isinstance(o, list):
                    for v in o:
                        scan(v)
            scan(d["intro"])
            scan(d["sections"])
            src = sk["source"] if sk else path
            glossary_local = GLOSSARY_LOCAL.get(path, GLOSSARY_LOCAL.get(src))
            d.update({
                "uses": sorted(uses),
                "widgetAssets": skins.widget_assets(wids, path),
                # 原来「本节学习路线」侧栏记位置用的章节名（lesson-place:<章节>），统一侧栏读旧记录用
                "legacyLesson": (sk or {}).get("lesson"),
                "legacyTasks": LEGACY_TASK_STORES.get(path),
                # 拆出的章节可单独指定术语，未指定时沿用原页面的解释。
                "formulaHelp": formula_help(d, src),
                "glossary": src in GLOSSARY_PAGES or bool(glossary_local),
                "glossaryLocal": glossary_local,
                "sectionSave": module in SECTION_SAVE_MODULES,
                "slug": path[:-5],
                "module": module,
                "file": stem,
                "isNew": path in NEWLY,
                "urlPending": path in PENDING,
                "progress": prog,
                "skin": sk,
                "prev": {"slug": lst[i - 1][0][:-5], "title": title(lst[i - 1][1])} if i else None,
                "next": {"slug": lst[i + 1][0][:-5], "title": title(lst[i + 1][1])} if i + 1 < len(lst) else None,
            })
            d = inline_hrefs(d, path)
            dest = os.path.join(OUT, *path[:-5].split("/")) + ".json"
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, "w", encoding="utf-8") as f:
                json.dump(d, f, ensure_ascii=False, indent=1)
            written.append(path)

    cat = catalog(sheets[0]["rootTopic"], pages)
    report = {
        "source": a.source,
        "pages": len(written),
        "new_pages": sorted(NEWLY),
        "url_pending": sorted(PENDING),
        "no_progress_key": [p for p in written if p not in progress and p not in NEWLY],
        "modules": {m: len(v) for m, v in by_module.items()},
        "blocks": dict(R.kinds.most_common()),
        "figures": {"matched": FIG_STATS[0], "unmatched": FIG_STATS[1], "pages_unmatched": FIG_MISS},
        "skinned": SKINNED[0],
        "widget_missing": WIDGET_MISS,
        "formula_help": formula_help_report(),
    }
    with open(os.path.join(OUT, "_catalog.json"), "w", encoding="utf-8") as f:
        # 目录页里的链接按各板块目录页的位置换成相对路径，阅读指南的链接按首页的位置处理
        cpages = {d: inline_hrefs(m.pop("page"), f"{d}/index.html") for d, m in cat["modules"].items()}
        topics = inline_hrefs(cat.pop("topics"), "index.html")
        cat = inline_hrefs(cat, None)
        for d, m in cat["modules"].items():
            m["page"] = cpages[d]
            m["progressKey"] = MODULE_KEYS.get(d)
            # 目录读数按独立小节计算，保留原始页作为参考链接，不重复计数。
            if "tree" in m["page"]:
                m["pageCount"] = sum(len(ch["lessons"]) for part in m["page"]["tree"] for ch in part["chapters"])
            else:
                m["pageCount"] = len(by_module.get(d, []))
        # 首页：链接按站点根目录的 index.html 的位置换成相对路径
        cat["topics"] = topics
        cat["home"] = inline_hrefs(home_page(sheets[0]["rootTopic"]), "index.html")
        cat["pageCount"] = len(written) + sum(
            m["pageCount"] - len(by_module.get(d, []))
            for d, m in cat["modules"].items() if "tree" in m["page"]
        )
        json.dump(cat, f, ensure_ascii=False, indent=1)
    with open(os.path.join(OUT, "_report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in report.items() if k != "modules"}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
