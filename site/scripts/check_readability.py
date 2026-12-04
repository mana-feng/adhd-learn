"""只读报告课程 Markdown 中可能漏标的代码和过长的摘要、表格单元格。"""

import argparse
import os
import re
from pathlib import Path

from outline import INLINE_LINK, MATH, SKIP_DIRS, read_file


INLINE_CODE = re.compile(r"(?<!`)(?P<ticks>`+)[^\n]+?(?<!`)(?P=ticks)(?!`)")
URL = re.compile(r"https?://[^\s<>()]+")
CODE_LIKE = re.compile(
    r"(?<!\w)(?:[A-Za-z_]\w*(?:(?:::|\.)[A-Za-z_]\w*)+(?:\([^()\n]{0,40}\))?"
    r"|[A-Za-z_]\w*\([^()\n]{0,40}\)|[A-Za-z_]\w*(?:Error|Exception))(?!\w)",
    re.ASCII,
)
SUMMARY_LIMIT = 100
TABLE_CELL_LIMIT = 60


def course_files(path):
    if path.is_file():
        if path.suffix == ".md":
            yield path
        return
    for directory, subdirs, files in os.walk(path):
        subdirs[:] = sorted(name for name in subdirs if name not in SKIP_DIRS and not name.startswith("."))
        for name in sorted(files):
            if name.endswith(".md") and name != "README.md":
                yield Path(directory, name)


def scan(node, table_row=False):
    if "lang" in node:
        return
    text = node["title"]
    line = node["line"]
    if text.startswith("一句话：") and len(text.removeprefix("一句话：")) > SUMMARY_LIMIT:
        yield line, f"「一句话」超过 {SUMMARY_LIMIT} 字符"
    if table_row and any(len(cell.strip()) > TABLE_CELL_LIMIT for cell in text.split("｜")):
        yield line, f"表格单元格超过 {TABLE_CELL_LIMIT} 字符"
    if not node.get("link"):
        prose = text
        for pattern in (INLINE_CODE, INLINE_LINK, MATH, URL):
            prose = pattern.sub(" ", prose)
        matches = list(dict.fromkeys(CODE_LIKE.findall(prose)))
        if matches:
            yield line, "疑似未标记的行内代码 " + "、".join(matches)
    for child in node["children"]:
        yield from scan(child, text.startswith("📊 表"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", nargs="+", type=Path, help="要检查的 Markdown 文件或课程目录")
    args = parser.parse_args()
    files = {}
    for path in args.paths:
        if not path.exists():
            parser.error(f"找不到 {path}")
        for course_file in course_files(path):
            files.setdefault(course_file.resolve(), course_file)
    count = 0
    for path in files.values():
        source = path.read_text(encoding="utf-8")
        header = re.match(r"^---\n(.*?)\n---\n", source, re.S)
        offset = header[0].count("\n") if header else 0
        _, root = read_file(path)
        if root is None:
            continue
        for line, message in scan(root):
            print(f"{path}:{offset + line + 1}: {message}")
            count += 1
    print(f"检查 {len(files)} 个文件，发现 {count} 处待复核。")


if __name__ == "__main__":
    main()
