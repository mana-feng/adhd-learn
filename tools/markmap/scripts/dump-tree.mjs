// 用标准 Markdown 解析器（remark）读 课程大纲/ 的每个文件，输出树（标题、链接、行尾注释），给 Python 交叉比对。
import fs from 'node:fs';
import path from 'node:path';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';

const base = process.argv[2];
const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
function phrasing(nodes, src, info) {
  let s = '';
  for (const n of nodes) {
    if (n.type === 'text') s += n.value;
    else if (n.type === 'inlineMath') s += src.slice(n.position.start.offset, n.position.end.offset);
    else if (n.type === 'inlineCode') s += src.slice(n.position.start.offset, n.position.end.offset); // 行内代码按原文（含反引号）比对
    else if (n.type === 'link') { info.link = n.url; s += phrasing(n.children, src, info); }
    else if (n.type === 'html') {
      if (/^<br\s*\/?>$/i.test(n.value)) s += '\n';
      else if (/^<!-- (markmap: fold|#.*|id: .*|embed|note) -->$/.test(n.value)) info.tags.push(n.value.slice(5, -4));
      else s += n.value;
    } else if (n.children) { info.unexpected = n.type; s += phrasing(n.children, src, info); }
    else { info.unexpected = n.type; s += n.value ?? ''; }
  }
  return s;
}
const mk = (nodes, src) => { const info = { tags: [] }; const title = phrasing(nodes, src, info).replace(/[ \t]+$/, ''); return { title, ...info, children: [] }; };
function parse(file) {
  const src = fs.readFileSync(file, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, (m) => m.replace(/[^\n]/g, ''));
  const tree = parser.parse(src);
  const stack = []; let root = null;
  const items = (list) => list.children.map((li) => {
    const [first, ...rest] = li.children;
    const n = first?.type === 'code' ? { title: first.value, tags: [], children: [] } : mk(first?.children ?? [], src);
    for (const r of rest) if (r.type === 'list') n.children.push(...items(r)); else n.unexpectedBlock = r.type;
    return n;
  });
  for (const b of tree.children) {
    if (b.type === 'heading') {
      const n = mk(b.children, src);
      while (stack.length && stack.at(-1).d >= b.depth) stack.pop();
      if (stack.length) stack.at(-1).n.children.push(n); else root = n;
      stack.push({ d: b.depth, n });
    } else if (b.type === 'list') stack.at(-1).n.children.push(...items(b));
    else (stack.at(-1)?.n ?? {}).unexpectedBlock = b.type;
  }
  return root;
}
const out = {};
const walkDir = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
  const p = path.join(d, e.name);
  if (e.isDirectory()) { if (!['site', 'webpage-rebuild', 'node_modules', 'tools'].includes(e.name)) walkDir(p); } else if (e.name.endsWith('.md') && e.name !== 'README.md') out[path.relative(base, p).split(path.sep).join('/')] = parse(p);
} };
walkDir(base);
fs.writeFileSync(process.argv[3], JSON.stringify(out));
console.log('parsed', Object.keys(out).length, 'files');
