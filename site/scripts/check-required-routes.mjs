// Check the generated Astro page: a syntactically valid Markdown link can still
// disappear in rendering or land on a nonexistent fragment.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const routePath = '智能体工程教程/00b-学习路线与实验状态.html';
const sections = ['route-foundations', 'route-rag', 'route-agent', 'route-interview'];
const origin = 'https://route-check.invalid';
const page = new URL('/' + routePath, origin);
const anchors = (html) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
const hasId = (html, id) => [...html.matchAll(/\sid="([^"]+)"/g)].some((m) => m[1] === id);
const cleanText = (html) => html.replace(/<[^>]*>/g, '').trim();
const href = (raw, base) => new URL(raw.replaceAll('&amp;', '&'), base);

export function checkRequiredRoutes(dir) {
  const html = readFileSync(join(dir, routePath), 'utf8');
  const errors = [];
  let checked = 0;
  for (const section of sections) {
    const start = html.indexOf('<h2 id="' + section + '"');
    if (start < 0) { errors.push(section + '：找不到路线标题'); continue; }
    const next = html.indexOf('<h2 ', start + 1);
    const body = html.slice(start, next < 0 ? undefined : next);
    const tables = [...body.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/g)]
      .filter(([t]) => /<th[^>]*>必读入口<\/th>/.test(t));
    if (tables.length !== 1) { errors.push(section + '：需要一张必读入口表'); continue; }
    const rows = [...tables[0][0].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].slice(1);
    if (rows.length !== 7) errors.push(section + '：预期 7 步，实际 ' + rows.length + ' 步');
    const expectedBack = page.href + '#' + section;
    for (const [i, [, row]] of rows.entries()) {
      const where = section + ' 第 ' + (i + 1) + ' 步';
      try {
        const step = row.match(/<th\b[^>]*>(\d+)<\/th>/)?.[1];
        const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)];
        const links = anchors(cells[0]?.[1] || '');
        if (Number(step) !== i + 1 || cells.length !== 2 || !cleanText(cells[1][1])) {
          throw Error('步号或成果说明缺失');
        }
        if (links.length !== 1 || !cleanText(links[0][2])) throw Error('必读入口必须链接到站内小节或替代任务');
        const target = href(links[0][1], page);
        if (target.origin !== origin || !target.hash || !target.pathname.endsWith('.html') || target.search) {
          throw Error('必读入口必须链接到站内小节或替代任务');
        }
        const fragment = decodeURIComponent(target.hash.slice(1));
        if (target.pathname === page.pathname && !fragment.startsWith('route-task-')) {
          throw Error('页内替代任务必须使用 route-task- 锚点');
        }
        const targetHtml = target.pathname === page.pathname
          ? html : readFileSync(join(dir, decodeURIComponent(target.pathname.slice(1))), 'utf8');
        if (!hasId(targetHtml, fragment)) throw Error('找不到目标锚点 #' + fragment);
        if (!anchors(targetHtml).some(([, raw, label]) => cleanText(label).startsWith('返回')
             && href(raw, target).href === expectedBack)) throw Error('缺少返回原路线的入口');
        checked++;
      } catch (error) {
        errors.push(where + '：' + error.message);
      }
    }
  }
  if (errors.length) throw Error('必读入口检查失败：\n' + errors.join('\n'));
  return checked;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { console.log('必读入口检查通过：' + checkRequiredRoutes(resolve(process.argv[2])) + ' 步'); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
