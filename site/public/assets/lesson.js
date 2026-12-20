/* 统一课程页（2026-11-25）：主题切换、阅读进度条、打卡、侧栏「本页学习路线」。全站课程页共用这一份。
 * 打卡：沿用原来的进度键（body 上的 data-progress-key / data-progress-file），目录页的进度条读同一份记录。
 * 记住当前位置（侧栏按钮、部分板块每节末尾的「记住这一段」）：存在 reading-place:v1:<页面路径>；读的时候也认原来三种侧栏的旧记录
 *   （overview-reading:v1:<路径>、lesson-place:<章节>），以前记下的位置不会丢。
 * 没有 JavaScript 时：侧栏是普通链接列表，正文、打卡按钮以外的内容照常可读。 */
(function () {
  'use strict';
  var body = document.body;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };

  // 主题
  var tt = document.getElementById('themeToggle');
  if (tt) tt.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    var dark = cur ? cur === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    var next = dark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    store.set('recsys-theme', next);
  });

  // 阅读进度条
  var bar = document.getElementById('scrollbar');
  if (bar) addEventListener('scroll', function () {
    var h = document.documentElement, m = h.scrollHeight - h.clientHeight;
    bar.style.width = (m > 0 ? h.scrollTop / m * 100 : 0) + '%';
  }, { passive: true });

  // 打卡
  var KEY = body.dataset.progressKey, FILE = body.dataset.progressFile;
  var doneBtns = document.querySelectorAll('.js-done-btn');
  function loadDone() { try { return JSON.parse(store.get(KEY)) || {}; } catch (e) { return {}; } }
  // Split units inherit an existing completion until individually overridden.
  var prior = JSON.parse(body.dataset.progressPrior || '[]');
  function isDone(p) {
    if (Object.prototype.hasOwnProperty.call(p, FILE)) return !!p[FILE];
    return prior.length > 0 && prior.every(function (f) { return !!p[f]; });
  }
  function paintDone() {
    var d = isDone(loadDone());
    doneBtns.forEach(function (b) {
      b.classList.toggle('done', d);
      b.textContent = d ? (b.dataset.long ? (prior.length ? '✅ 已完成本节（点击撤销）' : '✅ 已完成本章（点击撤销）') : '✅ 已完成') : (b.dataset.long ? '完成了？点这里打卡 ✔' : '☐ 打卡');
    });
  }
  if (KEY && FILE) {
    doneBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var p = loadDone();
        if (prior.length) p[FILE] = isDone(p) ? false : Date.now();
        else if (p[FILE]) delete p[FILE]; else p[FILE] = Date.now();
        store.set(KEY, JSON.stringify(p));
        paintDone();
      });
    });
    paintDone();
  }

  // 侧栏
  var side = document.querySelector('.lesson-side');
  if (!side) return;
  var toggle = side.querySelector('.side-toggle'), sideBody = side.querySelector('.side-body');
  if (!toggle || !sideBody) return;
  var links = [].slice.call(side.querySelectorAll('.side-links a'));
  // 宽屏上小节名最多显示两行，鼠标停留时显示全称
  links.forEach(function (a) { if (!a.title) a.title = a.textContent.trim(); });
  var targets = links.map(function (a) {
    var id = a.getAttribute('href').slice(1);
    try { id = decodeURIComponent(id); } catch (e) {}
    return document.getElementById(id);
  });
  var pairs = links.map(function (a, i) { return [a, targets[i]]; }).filter(function (p) { return p[1]; });
  var narrow = matchMedia('(max-width:1060px)');
  function setOpen(open) { toggle.setAttribute('aria-expanded', String(open)); sideBody.hidden = !open; }
  setOpen(!narrow.matches);
  narrow.addEventListener('change', function () { setOpen(!narrow.matches); });
  toggle.addEventListener('click', function () { if (narrow.matches) setOpen(sideBody.hidden); });
  side.querySelector('.side-links').addEventListener('click', function (e) {
    if (e.target.closest('a') && narrow.matches) setOpen(false);
  });

  var pos = side.querySelector('.side-progress b'), track = side.querySelector('.side-track span');
  var list = side.querySelector('.side-links');
  var current = 0, shown = -1, queued = false;
  // 小节多时列表只在卡片里滚动：当前小节换了，就把它挪进列表的可见范围（只滚列表，不动页面）
  function keepVisible(a) {
    if (!a || list.scrollHeight <= list.clientHeight) return;
    var top = a.offsetTop - list.offsetTop, pad = 24;
    if (top < list.scrollTop + pad) list.scrollTop = Math.max(0, top - pad);
    else if (top + a.offsetHeight > list.scrollTop + list.clientHeight - pad) list.scrollTop = top + a.offsetHeight - list.clientHeight + pad;
  }
  function update() {
    current = 0;
    pairs.forEach(function (p, i) { if (p[1].getBoundingClientRect().top <= innerHeight * 0.35) current = i; });
    pairs.forEach(function (p, i) {
      if (i === current) p[0].setAttribute('aria-current', 'location'); else p[0].removeAttribute('aria-current');
      p[0].classList.toggle('is-done', i < current); // 已经读过的小节
    });
    if (pos) pos.textContent = pairs.length ? current + 1 : 0;
    if (track && pairs.length) track.style.width = ((current + 1) / pairs.length * 100) + '%';
    if (current !== shown && pairs[current]) { shown = current; keepVisible(pairs[current][0]); }
    queued = false;
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  update();

  // 记住位置：侧栏「记住当前位置」记下当前小节；部分板块每节末尾还有「记住这一段」，记下那一节。
  // 两处存同一条记录。旧记录可能是小节里面某一段的锚点（原 NumPy 页面就是），按它所在的小节显示。
  var path = decodeURI(location.pathname);
  var KEY_PLACE = 'reading-place:v1:' + path;
  var legacy = ['overview-reading:v1:' + path];
  if (body.dataset.legacyLesson) legacy.push('lesson-place:' + body.dataset.legacyLesson);
  var status = side.querySelector('.side-status');
  function sectionOf(id) {
    var el = document.getElementById(id), hit = null;
    if (!el) return null;
    pairs.forEach(function (p) {
      if (p[1] === el || (p[1].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) hit = p;
    });
    return hit;
  }
  function showResume(id, prefix) {
    var hit = sectionOf(id);
    if (!hit || !status) return;
    status.textContent = prefix || '';
    var a = document.createElement('a');
    a.href = '#' + encodeURIComponent(id);
    a.textContent = '回到上次记下的位置：' + hit[0].textContent;
    status.appendChild(a);
  }
  function savePlace(id) {
    if (store.set(KEY_PLACE, id)) { showResume(id, '已记住。'); return true; }
    status.textContent = '没有保存：浏览器存储不可用。可以把本节链接加入书签。';
    return false;
  }
  var saved = store.get(KEY_PLACE);
  for (var i = 0; !saved && i < legacy.length; i++) saved = store.get(legacy[i]);
  if (saved) showResume(saved);
  var save = side.querySelector('.side-save');
  if (save) save.addEventListener('click', function () {
    update();
    var p = pairs[current];
    if (p) savePlace(p[1].id);
  });
  [].forEach.call(document.querySelectorAll('.section-save'), function (row) {
    var btn = row.querySelector('button[data-save]'), out = row.querySelector('.section-save-status');
    row.hidden = false;
    btn.addEventListener('click', function () {
      [].forEach.call(document.querySelectorAll('.section-save-status'), function (s) { s.textContent = ''; });
      out.textContent = savePlace(btn.dataset.save) ? '已记住。下次打开本页，侧栏「本页学习路线」里有回到这里的链接。' : '没有保存：浏览器存储不可用。';
    });
  });
})();
