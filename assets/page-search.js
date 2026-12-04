/* 页内搜索（2026-11-26）：速查页共用的一个搜索框。控件 HTML 在 widgets/<板块>/<编号>.html，
 * 写法：<section class="page-search" data-page-search="rows|sections" hidden> … </section>
 *   rows：搜正文里每个表格行，结果显示该行第一格（术语表、报错表）；
 *   sections：搜每个小标题和它下面到下一个小标题之间的全部文字（代码速查）。
 * 结果是跳转链接，正文一条也不隐藏；目标在收起的折叠块里时先展开。
 * 没有 JavaScript 时整个搜索框保持 hidden，读者照常用浏览器的 Ctrl+F。 */
(function () {
  'use strict';
  var MAX = 12;
  function text(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }

  function setup(box, main) {
    var mode = box.dataset.pageSearch === 'sections' ? 'sections' : 'rows';
    var input = box.querySelector('input'), clear = box.querySelector('.ps-clear');
    var status = box.querySelector('.ps-status'), list = box.querySelector('.ps-results');
    var idle = status.textContent;
    var n = 0;
    function uid(prefix) { var id; do { id = prefix + (++n); } while (document.getElementById(id)); return id; }

    var heads = [].filter.call(main.querySelectorAll('h2,h3,h4'), function (h) { return !box.contains(h); });
    function headBefore(el, levels) {
      var hit = null;
      heads.forEach(function (h) {
        if (levels.indexOf(h.tagName) >= 0 && (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) hit = h;
      });
      return hit;
    }

    var items = [];
    if (mode === 'rows') {
      [].forEach.call(main.querySelectorAll('table tbody tr'), function (tr) {
        if (box.contains(tr)) return;
        if (!tr.id) tr.id = uid('ps-row-');
        var h = headBefore(tr, ['H2', 'H3', 'H4']);
        items.push({ el: tr, label: text(tr.cells[0] || tr).slice(0, 90), where: h ? text(h) : '', hay: text(tr).toLowerCase() });
      });
    } else {
      heads.forEach(function (h, i) {
        if (!h.id) h.id = uid('ps-sec-');
        var r = document.createRange();
        r.setStartAfter(h);
        if (heads[i + 1]) r.setEndBefore(heads[i + 1]); else r.setEndAfter(main.lastChild);
        var parent = h.tagName === 'H2' ? null : headBefore(h, ['H2']);
        items.push({ el: h, label: text(h), where: parent ? text(parent) : '', hay: (text(h) + ' ' + r.toString()).toLowerCase(), head: text(h).toLowerCase() });
      });
    }

    function render() {
      list.textContent = '';
      var words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (!words.length) { status.textContent = idle; return; }
      var hits = items.filter(function (it) { return words.every(function (w) { return it.hay.indexOf(w) >= 0; }); });
      // 标题或第一格里就有这个词的排在前面
      hits.sort(function (a, b) {
        var la = (a.head || a.label.toLowerCase()), lb = (b.head || b.label.toLowerCase());
        return (words.some(function (w) { return lb.indexOf(w) >= 0; }) ? 1 : 0) - (words.some(function (w) { return la.indexOf(w) >= 0; }) ? 1 : 0);
      });
      if (!hits.length) { status.textContent = '没有找到。换一个叫法（中文、英文或函数名）再试，或用浏览器的 Ctrl+F。'; return; }
      status.textContent = '找到 ' + hits.length + ' 处' + (hits.length > MAX ? '，下面列出前 ' + MAX + ' 处' : '') + '。点一条跳过去；正文没有隐藏。';
      hits.slice(0, MAX).forEach(function (it) {
        var li = document.createElement('li'), a = document.createElement('a');
        a.href = '#' + encodeURIComponent(it.el.id);
        a.textContent = it.label || '（这一条）';
        a.dataset.target = it.el.id;
        li.appendChild(a);
        if (it.where && it.where !== it.label) {
          var w = document.createElement('span');
          w.className = 'ps-where';
          w.textContent = ' · ' + it.where;
          li.appendChild(w);
        }
        list.appendChild(li);
      });
    }

    list.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-target]');
      if (!a) return;
      var el = document.getElementById(a.dataset.target);
      if (!el) return;
      for (var d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
      [].forEach.call(main.querySelectorAll('.ps-hit'), function (x) { x.classList.remove('ps-hit'); });
      if (el.tagName === 'TR') el.classList.add('ps-hit');
    });
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape' && input.value) { input.value = ''; render(); } });
    if (clear) clear.addEventListener('click', function () { input.value = ''; render(); input.focus(); });
    box.hidden = false;
  }

  function run() {
    var main = document.querySelector('.lesson-main');
    if (!main) return;
    [].forEach.call(document.querySelectorAll('.page-search[data-page-search]'), function (box) { setup(box, main); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
