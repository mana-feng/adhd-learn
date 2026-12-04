// Markdown 链接会把中文文件名转成 %E6%89%8B…。指向同一地址，但旧页面写的是中文原文，
// 这里把站内相对链接还原成原文，生成结果与旧 HTML 的 href 逐字相同。
function walk(node) {
  const href = node.type === 'element' && node.tagName === 'a' && node.properties?.href;
  if (typeof href === 'string' && !/^[a-z]+:/i.test(href)) {
    try { node.properties.href = decodeURI(href); } catch { /* 保留原样 */ }
  }
  node.children?.forEach(walk);
}

export default function rehypeRawHrefs() {
  return (tree) => walk(tree);
}
