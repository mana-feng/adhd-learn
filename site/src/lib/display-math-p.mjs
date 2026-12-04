// 旧页面把块公式写成 <p>$$…$$</p>，浏览器里的 KaTeX auto-render 渲染后变成
// <p><span><span class="katex-display">…。assets/guided-lessons.js 再把公式框插在这个 span 里。
// 这里生成同样的 <p><span>…</span></p>，公式框的位置和宽度与旧页面一致。
const isDisplay = (n) => n.type === 'element' && n.tagName === 'span' &&
  [n.properties?.className].flat().includes('katex-display');

function walk(node) {
  if (!node.children) return;
  if (!(node.type === 'element' && (node.tagName === 'p' || node.tagName === 'span'))) {
    node.children = node.children.map((child) =>
      isDisplay(child) ? { type: 'element', tagName: 'p', properties: {}, children: [
        { type: 'element', tagName: 'span', properties: {}, children: [child] }] } : child);
  }
  node.children.forEach(walk);
}

export default function rehypeDisplayMathP() {
  return (tree) => walk(tree);
}
