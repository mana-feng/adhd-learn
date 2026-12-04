// 构建时高亮代码，但输出和旧页面同一套结构：
//   <div class="codehilite" data-code-language="python"><pre><code><span class="k">…
// 代码阅读器（assets/code-reader.js）只保留 span 的 class，会丢掉行内 style；
// 配色由 assets/code-reader.css 的 --cr-* token 统一决定（AGENTS.md 第 7 节）。
// 所以这里的主题只用“暗号色”给每类记号打标记，再换成 Pygments 的短 class。

const SENTINEL = {
  '#000001': 'k',   // 关键字
  '#000002': 's2',  // 字符串
  '#000003': 'mi',  // 数字
  '#000004': 'nf',  // 函数名
  '#000005': 'c1',  // 注释
  '#000006': 'nb',  // 内置函数
};

export const codehiliteTheme = {
  name: 'codehilite-classes',
  type: 'dark',
  fg: '#ffffff',
  bg: '#1e1e1e',
  colors: { 'editor.foreground': '#ffffff', 'editor.background': '#1e1e1e' },
  tokenColors: [
    { scope: ['keyword', 'storage.type', 'storage.modifier', 'constant.language', 'keyword.operator.logical'],
      settings: { foreground: '#000001' } },
    { scope: ['keyword.operator', 'keyword.operator.assignment', 'keyword.operator.arithmetic'],
      settings: { foreground: '#ffffff' } },
    { scope: ['string', 'punctuation.definition.string'], settings: { foreground: '#000002' } },
    { scope: ['constant.numeric'], settings: { foreground: '#000003' } },
    { scope: ['entity.name.function'], settings: { foreground: '#000004' } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#000005' } },
    { scope: ['support.function.builtin', 'support.type'], settings: { foreground: '#000006' } },
  ],
};

export const codehiliteTransformer = makeCodehiliteTransformer();

export function makeCodehiliteTransformer(highlight) {
  return {
    name: 'codehilite-classes',
    span(node) {
      const color = String(node.properties.style ?? '').match(/color:\s*(#[0-9a-f]{6})/i)?.[1]?.toLowerCase();
      delete node.properties.style;
      const cls = SENTINEL[color];
      if (cls) node.properties.className = [cls];
    },
    code(node) {
      // 普通行沿用 Pygments 结构，只保留需要强调的行包装。
      node.properties = {};
      const isLine = (n) => n.type === 'element' &&
        [n.properties?.class, n.properties?.className].flat().join(' ').split(' ').includes('line');
      let line = 0;
      node.children = node.children.flatMap((child) => {
        if (!isLine(child)) return [child];
        if (++line !== highlight) return child.children;
        child.properties = { className: ['code-line-highlight'] };
        return [child];
      });
    },
    pre(node) {
      node.properties = {};
    },
    root(root) {
      const pre = root.children.find((n) => n.type === 'element' && n.tagName === 'pre');
      if (!pre) return;
      const lang = this.options.lang === 'plaintext' ? 'text' : this.options.lang;
      root.children = [{
        type: 'element',
        tagName: 'div',
        properties: { className: ['codehilite'], dataCodeLanguage: lang },
        children: [pre],
      }];
    },
  };
}
