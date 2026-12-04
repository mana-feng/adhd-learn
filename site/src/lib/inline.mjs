// XMind 主题文字 → 行内 HTML。
// 支持 $…$ / $$…$$ 公式（构建时用 KaTeX 渲染）、**粗体**、`代码`，其余按纯文字转义。
import katex from 'katex';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 大纲转换阶段已把站内网址换成相对链接。
export function externalLinkProps(href) {
  return /^(?:https?:)?\/\//i.test(href ?? '') ? { target: '_blank', rel: 'noopener' } : {};
}

function anchor(escapedHref, html) {
  const attrs = Object.entries(externalLinkProps(escapedHref)).map(([name, value]) => ` ${name}="${value}"`).join('');
  return `<a href="${escapedHref}"${attrs}>${html}</a>`;
}

export function linkedInline(text, href) {
  return anchor(esc(href), inline(text));
}

// 行内链接：生成脚本写成 文字相对路径，路径为空时只显示文字。
function plain(s) {
  const code = [];
  // 长度前缀选用原文未占用的标记，恢复时不会改写正文中相同形状的文字。
  let marker = '\uE010';
  while (s.includes(marker)) marker += '\uE010';
  const escaped = esc(s).replace(/`([^`]+)`/g, (_, text) => `${marker}${code.push(text) - 1}\uE011`);
  return escaped
    .replace(/([\s\S]*?)([\s\S]*?)/g, (_, text, href) => (href ? anchor(href, text) : text))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(new RegExp(`${marker}(\\d+)\uE011`, 'g'), (_, i) => `<code>${code[i]}</code>`);
}

// 公式讲解（2026-11-26）：Lesson.astro 在渲染本页前调 setFormulaHelp(page.formulaHelp)。
// 独立公式的 TeX（去掉空白和开头的 \displaystyle）和登记的整条相同时，改用带标记的 TeX 渲染：
// 可点的部分包在 \htmlData{fh=<第几条>-<第几项>}{…} 里，KaTeX 输出成 <span data-fh="…">；popups.js 给它们接上解释。
// 构建是一页一页依次渲染的（Astro 默认 build.concurrency = 1），所以用模块里的一个变量记「当前页」。
const compactTex = (s) => s.replace(/\s+/g, '').replace(/^\\displaystyle/, '');
let HELP = new Map();
export function setFormulaHelp(list = []) {
  HELP = new Map(list.map((f, k) => [compactTex(f.tex), { f, k }]));
}
function helped(src) {
  const hit = HELP.get(compactTex(src));
  if (!hit) return null;
  const marked = hit.f.marked.replace(/\\htmlData\{fh=@(\d+)\}/g, (_, i) => `\\htmlData{fh=${hit.k}-${i}}`);
  try {
    return katex.renderToString(marked, {
      displayMode: true, throwOnError: true, strict: 'ignore',
      // 只放行我们自己的标记（KaTeX 给的属性名是 data-fh）
      trust: (ctx) => ctx.command === '\\htmlData' && Object.keys(ctx.attributes || {}).join() === 'data-fh' && /^\d+-\d+$/.test(ctx.attributes['data-fh']),
    });
  } catch {
    return null; // 标记渲染失败：照常渲染原式，不加讲解
  }
}

function tex(src, display) {
  if (display) {
    const h = helped(src);
    if (h) return h;
  }
  try {
    return katex.renderToString(src, { displayMode: display, throwOnError: true, strict: 'ignore' });
  } catch {
    // 不是合法 TeX（例如正文里的美元金额）：保留原文
    return null;
  }
}

export function inline(text = '') {
  let out = '';
  let last = 0;
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  for (const m of text.matchAll(re)) {
    // 美元金额（「$5000，在凌晨……$5000」）会被当成公式：去掉 	ext{…} 这类文字命令后还有中文的，不当公式
    const body = (m[1] ?? m[2]).replace(/\\(text|mathrm|textbf|mbox|operatorname)\{[^}]*\}/g, '');
    if (/[　-〿一-鿿＀-￯]/.test(body)) continue;
    const html = tex(m[1] ?? m[2], m[1] !== undefined);
    if (html === null) continue;
    out += plain(text.slice(last, m.index)) + html;
    last = m.index + m[0].length;
  }
  return out + plain(text.slice(last));
}

export function display(src) {
  return tex(src, true) ?? `<code>${esc(src)}</code>`;
}

const SHIKI = new Set(['python', 'cpp', 'bash', 'sql', 'javascript', 'markdown', 'powershell', 'html',
  'yaml', 'json', 'shell', 'http', 'lua', 'dockerfile', 'nginx', 'console']);
export const codeLang = (lang) => (SHIKI.has(lang) ? lang : 'plaintext');

// 站内路径（仓库相对，如「机器学习与深度学习基础/03-线性模型.html#s1」）→ 相对当前页的链接。
export function siteHref(target, pathname) {
  if (!target) return null;
  if (/^[a-z]+:/i.test(target)) return target;
  const depth = decodeURI(pathname).replace(/^\//, '').split('/').length - 1;
  return '../'.repeat(depth) + target;
}
