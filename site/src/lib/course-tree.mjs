// A unit has a permanent ID. Moving a chapter changes its displayed number only.
export function courseUnits(module) {
  const units = module.page.tree.flatMap(part => part.chapters.flatMap(chapter =>
    chapter.lessons.map(unit => ({
      ...unit,
      part: part.title,
      chapter: chapter.number,
      chapterTitle: chapter.title,
      slug: module.dir + '/' + unit.id,
      progressId: 'unit:' + unit.id,
      prior: [...new Set(unit.readings.map(ref => ref.slug.split('/').pop() + '.md'))],
    }))
  ));
  const ids = new Set();
  units.forEach(u => {
    if (ids.has(u.id)) throw new Error('Duplicate lesson ID ' + u.id);
    ids.add(u.id);
  });
  return units;
}

const label = s => s.replace(/^(?:[一二三四五六七八九十]+、|\d+[.．、]\s*|\d+\s*·\s*)/, '');
const direction = u => u ? { slug: u.slug, title: u.number + ' · ' + u.title } : null;

// Source URLs and anchors remain valid even when the same reading serves two units.
export function buildCoursePages(module, bySlug) {
  const units = courseUnits(module);
  return units.map((u, index) => {
    const sections = [];
    const sources = new Map();
    const anchors = new Set();
    function uniqueAnchors(blocks) {
      return blocks.map(block => {
        const b = {...block};
        if (b.anchor && anchors.has(b.anchor)) delete b.anchor;
        if (b.anchor) anchors.add(b.anchor);
        if (b.blocks) b.blocks = uniqueAnchors(b.blocks);
        return b;
      });
    }
    const add = (title, blocks) => {
      const n = sections.length + 1;
      sections.push({ title: u.number + '.' + n + ' · ' + label(title).replace('一句话 · 结果和队列决定下一步','运行总图'), anchor: 'topic-' + n, blocks:uniqueAnchors(blocks) });
    };
    const paragraph = (text, href) => ({t: 'p', text, href});
    for (const item of u.explanations) add(item.title, item.blocks);
    if (u.blocks.some(b => b.t === 'code')) add('动手实现', u.blocks);
    for (const ref of u.readings) {
      const source = bySlug.get(ref.slug);
      if (!source) throw new Error('Missing reading ' + ref.slug);
      sources.set(source.slug, source);
      const selected = source.sections.filter(s => !ref.anchor || ref.anchor === s.anchor);
      if (ref.anchor && !selected.length) throw new Error(u.number + ': unknown anchor ' + ref.anchor);
      if (u.referenceOnly) continue;
      if (!ref.anchor && source.intro.length && source.sections.length)
        add('阅读准备', source.intro);
      // Overview-only source files contain indices into the original edition.
      // Their URLs stay in the reference list instead of repeating that directory.
      for (const s of selected) {
        if (/^(接下来去哪|下一页 ·|这一章连到哪里)/.test(s.title)) continue;
        add(s.title, s.blocks);
      }
    }
    const originals = [...sources.values()];
    // Reference-only units need a direct route to each omitted section.
    const links = new Map();
    for (const ref of u.referenceOnly ? u.readings : originals) {
      const source = sources.get(ref.slug);
      const anchor = u.referenceOnly && ref.anchor;
      const section = anchor && source.sections.find(s => s.anchor === anchor);
      const url = ref.slug + '.html' + (anchor ? '#' + encodeURIComponent(anchor) : '');
      links.set(url, paragraph('查看原文 · ' + (section ? section.title : source.title), url));
    }
    const blocks = [
      paragraph(u.selfCheck?.question ?? u.question),
      {t:'details', title:'展开核对回答', blocks:[paragraph(u.selfCheck?.answer ?? u.takeaway)]},
      ...links.values(),
    ];
    add('自检与原文', blocks);
    const used = new Set(originals.flatMap(s => s.uses));
    if (u.blocks.some(b => b.t === 'code')) used.add('code');
    return {
      module: module.dir, slug:u.slug, file:u.id, title:direction(u).title,
      cover:{kicker:'第 ' + u.chapter + ' 章 · ' + u.chapterTitle + ' · ' + u.tag,
             question:u.question, dek:[u.takeaway]},
      intro:u.blocks.some(b => b.t === 'code') ? [] : u.blocks,
      sections, sources:originals.flatMap(s => s.sources),
      uses:[...used], glossary:originals.some(s => s.glossary),
      widgetAssets:originals.find(s => s.uses.includes('widget'))?.widgetAssets,
      progress:{key:module.progressKey,file:u.progressId,prior:u.prior},
      chapterAnchor:'chapter-' + u.chapter, prev:direction(units[index-1]), next:direction(units[index+1]),
    };
  });
}
