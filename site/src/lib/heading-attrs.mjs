// 标题末尾的 {#id data-mg-stop .class} 写法：保留旧页面的锚点和阅读标记。
// 例：## 🛵 一、从一个特征到三个特征 {#_2 data-mg-stop}
const TRAILER = /\s*\{([^{}]*)\}\s*$/;

const camel = (name) => name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

function parse(spec) {
  const props = {};
  for (const token of spec.trim().split(/\s+/)) {
    if (!token) continue;
    if (token.startsWith('#')) props.id = token.slice(1);
    else if (token.startsWith('.')) (props.className ??= []).push(token.slice(1));
    else {
      const [key, ...rest] = token.split('=');
      props[camel(key)] = rest.length ? rest.join('=').replace(/^"|"$/g, '') : true;
    }
  }
  return props;
}

function walk(node) {
  if (node.type === 'heading') {
    const last = node.children.at(-1);
    const match = last?.type === 'text' && last.value.match(TRAILER);
    if (match) {
      last.value = last.value.slice(0, match.index);
      node.data ??= {};
      node.data.hProperties = { ...node.data.hProperties, ...parse(match[1]) };
    }
  }
  node.children?.forEach(walk);
}

export default function remarkHeadingAttrs() {
  return (tree) => walk(tree);
}
