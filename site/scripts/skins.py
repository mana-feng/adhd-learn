"""生成网站用的本地数据：只读 site/ 里的文件。

- data/source-pages.json：原来的 536 个页面网址 → 原「本节学习路线」的章节名（没有的为 null）。
  用来找拆分出来的子页属于哪个原章节（打卡、任务清单、公式讲解按原章节登记），以及读旧的阅读位置记录。
- data/progress.json：每个页面的打卡进度键
- data/tasks.json：页面上能勾选的任务标题
- figures/<板块>/<编号>.html：图的本体；大纲里用 `- 🖼 图：图注 <!-- fig: 编号 -->` 引用
- widgets/<板块>/<编号>.html：交互控件；大纲里用 `- 🎛 动手：说明 <!-- widget: 编号 -->` 引用

改图就改 figures/ 里的文件，加新图就在 figures/ 里新建一个文件并在大纲里写上编号。
"""
import fnmatch
import glob
import html
import json
import os
import re

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(SITE, "data")
FIGURES = os.path.join(SITE, "figures")
WIDGETS = os.path.join(SITE, "widgets")

with open(os.path.join(DATA, "source-pages.json"), encoding="utf-8") as fh:
    SKINS = json.load(fh)


def progress():
    with open(os.path.join(DATA, "progress.json"), encoding="utf-8") as fh:
        return json.load(fh)


def passthrough():
    """直接放在 public/ 里、不由大纲生成的页面；当前为空。"""
    with open(os.path.join(DATA, "passthrough.json"), encoding="utf-8") as fh:
        return set(json.load(fh))


def source_page(path, is_new):
    """生成页用哪一份外观：网址相同的原页面；拆出的子页（09-3、05-选读、01-案例-1）用原章节页。"""
    if not is_new and path in SKINS:
        return path
    d, _, name = path.rpartition("/")
    m = re.match(r"(\d+[a-z]?)-", name)
    if not d or not m:
        return None
    pre = m.group(1)
    for key in sorted(SKINS):
        kd, _, kn = key.rpartition("/")
        # 原章节页的编号后面是「-」或「_」（Kaggle 用下划线）；跳过别的子页
        if kd == d and re.match(re.escape(pre) + r"[-_]", kn) and not re.match(re.escape(pre) + r"-(\d+|选读|案例)", kn):
            return key
    return None


def skin(path, is_new, progress_file=None):
    """生成页对应的原页面：{"source": 原页面网址, "lesson": 原「本节学习路线」章节名或 None}。找不到返回 None。"""
    src = source_page(path, is_new)
    if not src:
        return None
    return {"source": src, "lesson": SKINS[src]}


def popups():
    """公式讲解和术语弹窗的数据（2026-11-26 从旧网站收来）：
    formula-help.json：原页面 → [{tex, marked, parts}]；glossary-pages.json：原来有术语弹窗的页面；
    glossary-local.json：原页面 → 本页对某些术语的改写。"""
    def j(n):
        with open(os.path.join(DATA, n), encoding="utf-8") as fh:
            return json.load(fh)
    return j("formula-help.json"), set(j("glossary-pages.json")), j("glossary-local.json")


def tasks():
    """原页面上能勾选的任务标题：{原页面: [标题]}。生成器据此把大纲里的任务组输出成可勾选清单。"""
    with open(os.path.join(DATA, "tasks.json"), encoding="utf-8") as fh:
        return json.load(fh)


def _resolve(base, fid, page_path):
    rel = fid if "/" in fid else f"{page_path.rsplit('/', 1)[0] if '/' in page_path else '_root'}/{fid}"
    p = os.path.join(base, *rel.split("/")) + ".html"
    return p if os.path.isfile(p) else None


def _fragment(base, identifier, page_path, lines):
    path = _resolve(base, identifier, page_path)
    if not path:
        return None
    with open(path, encoding="utf-8") as fh:
        fragment = fh.read().strip()
    if "{{文字:" not in fragment:
        return fragment
    # 模板提供结构；大纲子行「字段名：文字」提供纯文本，插入文本或引号内属性前转义。
    values = {}
    for line in lines:
        name, sep, value = line.partition("：")
        if sep:
            if name in values:
                raise ValueError(f"{page_path}: {identifier} 的字段重复：{name}")
            values[name] = value

    def fill(match):
        name = match[1]
        if name not in values:
            raise ValueError(f"{page_path}: {identifier} 缺少大纲字段：{name}")
        return html.escape(values[name], quote=True)

    return re.sub(r"\{\{文字:([^{}]+)\}\}", fill, fragment)


def widget(wid, page_path, lines=()):
    """交互控件编号 → HTML。找不到返回 None。"""
    return _fragment(WIDGETS, wid, page_path, lines)


def figure(fid, page_path, lines=()):
    """图编号 → 去掉结尾 </figure> 的 HTML（图注由模板按大纲补上）。"""
    fragment = _fragment(FIGURES, fid, page_path, lines)
    if fragment and fragment.endswith("</figure>"):
        return fragment[:-len("</figure>")]
    return fragment


def widget_assets(wids, page_path):
    """本页用到的交互控件 → 需要的脚本（相对 public/assets/）和 body 属性，见 widgets/manifest.json。"""
    with open(os.path.join(WIDGETS, "manifest.json"), encoding="utf-8") as fh:
        man = {k: v for k, v in json.load(fh).items() if "/" in k}
    mod = page_path.rsplit("/", 1)[0] if "/" in page_path else "_root"
    scripts, body = [], {}
    for w in wids:
        key = w if "/" in w else f"{mod}/{w}"
        for pat, dep in man.items():
            if fnmatch.fnmatchcase(key, pat):
                scripts += [s for s in dep.get("scripts", []) if s not in scripts]
                body.update(dep.get("body", {}))
    return {"scripts": scripts, "body": body}
