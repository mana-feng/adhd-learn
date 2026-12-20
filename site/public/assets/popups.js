/* 术语弹窗和公式讲解（2026-11-26）：全站课程页共用这一个脚本、一个弹窗。
 *
 * 公式讲解：构建时已经把登记过的独立公式渲染成带标记的 KaTeX（可点的部分是 <span data-fh="第几条-第几项">），
 *   讲解文字在页内 <script id="formula-help-data">。这里给标记接上点击和键盘，公式下面加一行「逐项看」。
 *   文字来自旧网站各章的公式讲解（2026-11-26 原样收来，见 data/formula-help.json）。
 * 术语弹窗：正文里第一次出现的常见术语变成可点的按钮（每页最多 14 个），解释来自 glossary-terms.js；
 *   页内 <script class="lesson-glossary"> 可以改写术语解释，或用 names 指定本页要标注的词。
 * 没有 JavaScript 时：公式照常显示，术语是普通文字，正文不受影响。 */
(function () {
  'use strict';

  /* ---------- 共用的弹窗 ---------- */
  var dialog, opener;
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function getDialog() {
    if (dialog) return dialog;
    dialog = el('dialog', 'pop');
    dialog.id = 'lesson-pop';
    dialog.setAttribute('aria-labelledby', 'pop-title');
    dialog.innerHTML =
      '<div class="pop-sheet">' +
      '<div class="pop-top"><div><p class="pop-kicker"></p><h2 class="pop-title" id="pop-title"></h2></div>' +
      '<button type="button" class="pop-close" aria-label="关闭解释">×</button></div>' +
      '<div class="pop-formula"></div>' +
      '<section class="pop-sec"><h3>它是什么</h3><p class="pop-meaning"></p></section>' +
      '<section class="pop-sec"><h3 class="pop-role-label"></h3><p class="pop-role"></p></section>' +
      '<section class="pop-sec pop-ex"><h3 class="pop-ex-label"></h3><pre class="pop-code"></pre><p class="pop-example"></p></section>' +
      '<details class="pop-context"><summary>再看一眼整条公式</summary><div class="pop-context-body"></div></details>' +
      '<p class="pop-hint">按 Esc、点窗口外面或点 × 都能关闭。</p></div>';
    document.body.appendChild(dialog);
    dialog.querySelector('.pop-close').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) {
      if (e.target !== dialog) return;
      var r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    });
    return dialog;
  }
  function q(s) { return dialog.querySelector(s); }
  function open(o, from) {
    getDialog();
    opener = from;
    q('.pop-kicker').textContent = o.kicker || '';
    q('.pop-title').textContent = o.title || '';
    q('.pop-meaning').textContent = o.meaning || '';
    q('.pop-role-label').textContent = o.roleLabel;
    q('.pop-role').textContent = o.role || '';
    q('.pop-role').parentElement.hidden = !o.role;
    q('.pop-ex-label').textContent = o.exLabel;
    q('.pop-code').textContent = o.code || '';
    q('.pop-code').hidden = !o.code;
    q('.pop-example').textContent = o.example || '';
    q('.pop-example').hidden = !o.example;
    q('.pop-ex').hidden = !o.code && !o.example;
    q('.pop-formula').innerHTML = o.formulaHtml || '';
    q('.pop-formula').hidden = !o.formulaHtml;
    var ctx = q('.pop-context');
    ctx.hidden = !o.context;
    ctx.open = false;
    var body = q('.pop-context-body');
    body.textContent = '';
    if (o.context) body.appendChild(o.context);
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    q('.pop-close').focus();
  }
  function activate(node, fn) {
    node.addEventListener('click', function (e) { e.preventDefault(); fn(node); });
    node.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(node); }
    });
  }

  /* ---------- 公式讲解 ---------- */
  function formulas() {
    var src = document.getElementById('formula-help-data');
    if (!src) return;
    var data;
    try { data = JSON.parse(src.textContent); } catch (e) { return; }
    var main = document.querySelector('.lesson-main');
    var heads = [].slice.call(main.querySelectorAll('h2,h3'));
    function headingBefore(node) {
      var hit = null;
      heads.forEach(function (h) { if (h.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) hit = h; });
      return hit ? hit.textContent.trim() : '';
    }
    var done = {};
    [].forEach.call(main.querySelectorAll('[data-fh]'), function (node) {
      var m = /^(\d+)-(\d+)$/.exec(node.getAttribute('data-fh'));
      var f = m && data[+m[1]], part = f && f.parts[+m[2]];
      if (!part) return;
      var display = node.closest('.katex-display') || node.closest('.katex');
      function show(from) {
        var context = display.cloneNode(true);
        [].forEach.call(context.querySelectorAll('[data-fh]'), function (x) { x.removeAttribute('data-fh'); x.removeAttribute('tabindex'); x.removeAttribute('role'); x.className = x.className.replace(/\bfh-target\b/, ''); });
        open({
          kicker: '你正在看：' + (headingBefore(display) || '本页公式'),
          title: part.title, meaning: part.meaning,
          roleLabel: '在这条公式里做什么', role: part.role,
          exLabel: '看个小例子', example: part.example,
          formulaHtml: part.html, context: context
        }, from);
      }
      node.classList.add('fh-target');
      node.tabIndex = 0;
      node.setAttribute('role', 'button');
      node.setAttribute('aria-haspopup', 'dialog');
      node.setAttribute('aria-label', '解释：' + part.title);
      activate(node, show);
      // 每条公式下面一行：逐项看（同一个解释只列一次）
      var key = m[1];
      if (!done[key]) done[key] = { display: display, items: [], titles: {} };
      if (!done[key].titles[part.title]) { done[key].titles[part.title] = 1; done[key].items.push([part.title, show]); }
    });
    Object.keys(done).forEach(function (k) {
      var d = done[k], block = d.display.closest('.xm-math') || d.display.closest('p,li,td,th') || d.display;
      var list = el('details', 'fh-list');
      list.appendChild(el('summary', null, '公式里带虚线的部分能点开看解释 · 逐项看（' + d.items.length + ' 项）'));
      var box = el('div', 'fh-list-items');
      d.items.forEach(function (it) {
        var b = el('button', 'fh-item', it[0]);
        b.type = 'button';
        b.addEventListener('click', function () { it[1](b); });
        box.appendChild(b);
      });
      list.appendChild(box);
      block.after(list);
    });
  }

  /* ---------- 术语弹窗 ---------- */
  var MAX_TERMS = 14;
  function glossary() {
    var terms = window.SITE_GLOSSARY_TERMS || [], selected = [];
    var byId = Object.create(null);
    terms.forEach(function (t) { byId[t.id] = Object.assign({}, t); });
    // 有 names 的条目组成页面词表；旧页面仅覆盖解释，仍用全站词表。
    var local = document.querySelector('main script.lesson-glossary[type="application/json"]');
    if (local) {
      try {
        var L = JSON.parse(local.textContent);
        Object.keys(L).forEach(function (id) {
          var entry = L[id];
          if (!entry || typeof entry !== 'object') return;
          var names = Array.isArray(entry.names) ? entry.names.filter(function (name) {
            return typeof name === 'string' && name.trim();
          }) : [];
          var term = byId[id];
          if (names.length) {
            term = byId[id] = Object.assign({}, term, { id: id, names: names });
            selected.push(term);
          }
          if (!term) return;
          ['title', 'group'].forEach(function (k) { if (typeof entry[k] === 'string' && entry[k].trim()) term[k] = entry[k]; });
          ['meaning', 'role', 'example'].forEach(function (k) { if (typeof entry[k] === 'string') term[k] = entry[k]; });
        });
      } catch (e) { /* 本页数据坏了不影响全站术语表 */ }
    }
    if (selected.length) terms = selected;
    if (!terms.length) return;
    // 页面标题不放按钮；其余跳过的是控件、代码、公式和侧栏（和旧网站一致，另加统一外壳里的几个控件）
    var SKIP = 'h1,script,style,pre,code,a,button,summary,label,[role=button],textarea,select,option,svg,math,.katex,' +
      '.lesson-side,.page-search,.section-save,.fh-list,.pop,.glossary-term,.cr-card,.pagenav,.donebar,.reading-task-title,dialog';
    function skip(node) { var p = node.parentElement; return !p || p.closest(SKIP); }
    function matches(text, used, remaining) {
      var lower = text.toLowerCase(), cands = [];
      terms.forEach(function (t) {
        if (used[t.id]) return;
        t.names.forEach(function (name) {
          var i = 0, needle = name.toLowerCase();
          while (i < text.length) {
            var at = lower.indexOf(needle, i);
            if (at === -1) break;
            var ascii = /^[a-z0-9-]$/i.test(name.charAt(0));
            // 英文术语要整词匹配（「token」不认「tokens」里面那段）
            if (!ascii || (!/[a-z0-9_]/i.test(text.charAt(at - 1)) && !/[a-z0-9_]/i.test(text.charAt(at + name.length)))) cands.push({ s: at, e: at + name.length, t: t });
            i = at + name.length;
          }
        });
      });
      cands.sort(function (a, b) { return a.s - b.s || (b.e - b.s) - (a.e - a.s); });
      var out = [], end = -1;
      cands.forEach(function (c) {
        if (!remaining || c.s < end || used[c.t.id]) return;
        out.push(c);
        end = c.e;
        used[c.t.id] = true;
        if (!c.t.optional) remaining--;
      });
      return out;
    }
    var root = document.querySelector('main');
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    // 先为原有术语留出名额，新增的可选术语只使用本页剩余的名额。
    var used = Object.create(null), count = 0, pending = [];
    nodes.forEach(function (node) {
      if (count >= MAX_TERMS || skip(node)) return;
      var text = node.nodeValue;
      if (!text || !text.trim()) return;
      var found = matches(text, used, MAX_TERMS - count);
      if (!found.length) return;
      found.forEach(function (m) { if (!m.t.optional) count++; });
      pending.push({ node: node, found: found });
    });
    pending.forEach(function (entry) {
      var node = entry.node, text = node.nodeValue;
      var ms = entry.found.filter(function (m) {
        if (!m.t.optional) return true;
        if (count >= MAX_TERMS) return false;
        count++;
        return true;
      });
      if (!ms.length) return;
      var frag = document.createDocumentFragment(), cur = 0;
      ms.forEach(function (m) {
        frag.appendChild(document.createTextNode(text.slice(cur, m.s)));
        var b = el('button', 'glossary-term', text.slice(m.s, m.e));
        b.type = 'button';
        b.dataset.glossaryId = m.t.id;
        b.setAttribute('aria-haspopup', 'dialog');
        b.setAttribute('aria-label', '查看术语：' + text.slice(m.s, m.e));
        frag.appendChild(b);
        cur = m.e;
      });
      frag.appendChild(document.createTextNode(text.slice(cur)));
      node.parentNode.replaceChild(frag, node);
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('.glossary-term');
      var t = b && byId[b.dataset.glossaryId];
      if (!t) return;
      var localEx = typeof t.example === 'string';
      open({
        kicker: t.group, title: t.title || t.names[0], meaning: t.meaning,
        roleLabel: '它有什么用', role: t.role,
        exLabel: localEx ? '放回本页看' : '最小示例',
        code: localEx ? '' : t.code, example: localEx ? t.example : ''
      }, b);
    });
  }

  function run() {
    formulas(); // 先接公式：术语扫描跳过 .katex 和「逐项看」
    glossary();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
