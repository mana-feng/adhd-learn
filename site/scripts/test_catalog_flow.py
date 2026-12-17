"""Verify all index flowcharts, and that the rest of the site is unchanged."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import json
import sys
from urllib.parse import unquote, urlsplit


class Flow(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.stages, self.chapters, self.subpages = [], [], []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get("class", "").split()
        if tag == "li" and "catalog-flow-stage" in cls:
            self.stages.append(a["id"])
        if tag == "a":
            if "catalog-flow-chapter" in cls:
                self.chapters.append((a["href"], a["data-md"]))
            elif "catalog-flow-subpage" in cls:
                self.subpages.append(a["href"])


dist, prior = map(Path, sys.argv[1:3])
manifest = json.loads(Path(sys.argv[3]).read_text(encoding="utf-8"))
assert {f.relative_to(dist) for f in dist.rglob("*.html")} == {f.relative_to(prior) for f in prior.rglob("*.html")}
indexpaths = {Path(d) / "index.html" for d in manifest["modules"]}
for f in dist.rglob("*.html"):
    path = f.relative_to(dist)
    if path not in indexpaths:
        assert f.read_bytes() == (prior / path).read_bytes(), f"out-of-scope edit: {path}"
counts = Counter()
for directory, module in manifest["modules"].items():
    f = Path(directory) / "index.html"
    text = (dist / f).read_text(encoding="utf-8")
    old = (prior / f).read_text(encoding="utf-8")
    before, after = old.split('<h2 class="catalog-heading" id="catalog">', 1)
    new_before, new_after = text.split('<h2 class="catalog-heading" id="catalog">', 1)
    assert new_before.replace('<link rel="stylesheet" href="../assets/catalog-flow.css">', '') == before, f
    boundary = '<footer class="catalog-foot">'
    assert after.split(boundary)[1] == new_after.split(boundary)[1], f
    view = Flow(text)
    assert view.stages == ["stage-" + str(i + 1) for i in range(len(module["groups"]))], f
    def href(p):
        return p.split("/", 1)[1] if p.startswith(directory + "/") else "../" + p
    expected = [(href(p), p.rsplit("/", 1)[-1][:-5] + ".md") for g in module["groups"] for p in g["pages"]]
    subs = [href(sub) for g in module["groups"] for p in g["pages"] for sub in g["subpages"].get(p, [])]
    assert view.chapters == expected, f
    assert view.subpages == subs, f
    for link in [v[0] for v in expected] + subs:
        assert (dist / directory / unquote(urlsplit(link).path)).is_file(), (f, link)
    counts.update(index_pages=1, chapters=len(expected), subpages=len(subs), stages=len(view.stages))
assert counts["subpages"] > 0, counts
print(dict(counts), "all chapter/subpage destinations, orders and unchanged surrounding pages verified")
