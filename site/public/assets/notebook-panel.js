/* 笔记侧边浮窗（AGENTS.md 6.7）
 * 笔记按页保存，杂念跨页共用。平板手写使用独立的本机 IndexedDB，不上传。
 * 内容只存在本机浏览器 localStorage，键名独立：notebook:v1:notes:<页面路径>、notebook:v1:thoughts。
 * 不碰 recsys-theme、进度、续读等已有键。存储不可用时照常可用，只提示「这次的内容不会保存」。
 */
(function () {
  'use strict';
  if (window.__notebookPanel) return;
  window.__notebookPanel = true;

  var NS = 'notebook:v1:';
  var NOTES_PREFIX = NS + 'notes:';
  var NOTES_KEY = NOTES_PREFIX + location.pathname;
  var THOUGHTS_KEY = NS + 'thoughts';
  var PANEL_STATE_KEY = NS + 'panel-state';
  var WIDE_KEY = NS + 'ink-wide';
  var PEN_KEY = NS + 'ink-pen-only';

  /* ---------- 存储：每次读写都可能失败 ---------- */
  var storageOk = (function () {
    try {
      var k = NS + 'probe';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  })();
  var memory = new Map();
  function read(key) {
    if (memory.has(key)) return memory.get(key);
    try { return localStorage.getItem(key); }
    catch (e) { storageOk = false; return null; }
  }
  function write(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      memory.delete(key);
      return true;
    } catch (e) {
      memory.set(key, value);
      storageOk = false;
      return false;
    }
  }
  function notebookKeys() {
    try {
      return new Set([...Object.keys(localStorage), ...memory.keys()]);
    } catch (e) {
      storageOk = false;
      return new Set(memory.keys());
    }
  }
  function loadThoughts() {
    try {
      var list = JSON.parse(read(THOUGHTS_KEY) || '[]');
      return Array.isArray(list) ? list.filter(function (item) {
        return item && typeof item.id === 'string' && typeof item.what === 'string' && Number.isFinite(item.at);
      }) : [];
    } catch (e) { return []; }
  }
  function saveThoughts(list) { return write(THOUGHTS_KEY, JSON.stringify(list)); }

  /* ---------- 小工具 ---------- */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function stamp(ms) {
    var d = new Date(ms);
    return (d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function pageTitle() {
    var t = document.querySelector('header .title');
    return (t && t.textContent.trim()) || document.title;
  }

  /* ---------- 平板界面：视口尺寸和输入能力一起判断 ---------- */
  var coarsePointer = matchMedia('(pointer: coarse)');
  var anyCoarsePointer = matchMedia('(any-pointer: coarse)');
  function listenMedia(query, handler) {
    if (typeof query.addEventListener === 'function') query.addEventListener('change', handler);
    else if (typeof query.addListener === 'function') query.addListener(handler);
  }
  function isTabletInterface() {
    // 用短边排除横屏手机，也让窄分屏回到普通笔记布局。
    if (Math.min(window.innerWidth || 0, window.innerHeight || 0) < 600) return false;
    var touches = navigator.maxTouchPoints || 0;
    if (!touches && !coarsePointer.matches && !anyCoarsePointer.matches) return false;
    var ua = navigator.userAgent || '';
    var isIPad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && touches > 1);
    var isAndroidTablet = /Android/i.test(ua) && !/Mobile/i.test(ua);
    var isOtherTablet = /Tablet|PlayBook|Silk|HarmonyOS|OpenHarmony/i.test(ua) && !/Mobile/i.test(ua);
    // 已知平板接上鼠标仍保留手写；未知设备只接受触控为主的界面。
    return isIPad || isAndroidTablet || isOtherTablet || coarsePointer.matches;
  }

  /* ---------- 结构 ---------- */
  var sidebarTrigger = document.querySelector('[data-notebook-trigger]');
  var sidebar = sidebarTrigger && sidebarTrigger.closest('.lesson-side');
  var trigger = sidebarTrigger || el('button', {
    type: 'button', 'class': 'nb-trigger', 'aria-expanded': 'false', 'aria-controls': 'nb-panel'
  }, [el('span', { 'aria-hidden': 'true', text: '✎' }), el('span', { text: '笔记' })]);

  var closeBtn = el('button', { type: 'button', 'class': 'nb-close', 'aria-label': '关闭笔记本', text: '×' });
  var head = el('div', { 'class': 'nb-head' }, [el('h2', { id: 'nb-title', text: '笔记本' }), closeBtn]);

  var tabNotes = el('button', { type: 'button', role: 'tab', id: 'nb-tab-notes', 'class': 'nb-tab', 'aria-selected': 'true', tabindex: '0', text: '笔记' });
  var tabThoughts = el('button', { type: 'button', role: 'tab', id: 'nb-tab-thoughts', 'class': 'nb-tab', 'aria-selected': 'false', tabindex: '-1', text: '杂念' });
  var tabInk = el('button', { type: 'button', role: 'tab', id: 'nb-tab-ink', 'class': 'nb-tab', 'aria-selected': 'false', tabindex: '-1', hidden: '', text: '手写' });
  var tablist = el('div', { role: 'tablist', 'aria-label': '笔记本分区', 'class': 'nb-tabs' }, [tabNotes, tabInk, tabThoughts]);

  /* 笔记区 */
  var notesArea = el('textarea', { id: 'nb-notes-text', spellcheck: 'false' });
  var notesLabel = el('label', { 'for': 'nb-notes-text', text: '这一页的笔记：理解、疑问、自己算的例子' });
  var addSectionBtn = el('button', { type: 'button', 'class': 'nb-btn', text: '记下当前小节' });
  var sectionLink = el('a', { 'class': 'nb-section-link', hidden: '' });
  var notesPane = el('div', { role: 'tabpanel', id: 'nb-pane-notes', 'aria-labelledby': 'nb-tab-notes' }, [
    el('div', { 'class': 'nb-pane-inner' }, [notesLabel, notesArea, el('div', { 'class': 'nb-row' }, [addSectionBtn]), sectionLink])
  ]);

  /* 杂念区 */
  var thoughtInput = el('input', { type: 'text', id: 'nb-thought-text', autocomplete: 'off' });
  var addThoughtBtn = el('button', { type: 'submit', 'class': 'nb-btn nb-primary', text: '暂记' });
  var thoughtForm = el('form', { 'class': 'nb-pane-inner' }, [
    el('label', { 'for': 'nb-thought-text' }, [document.createTextNode('写下突然想起的事'), thoughtInput]),
    el('div', { 'class': 'nb-row' }, [addThoughtBtn])
  ]);
  var thoughtList = el('ul', { 'class': 'nb-list', 'aria-label': '杂念清单' });
  var thoughtsPane = el('div', { role: 'tabpanel', id: 'nb-pane-thoughts', 'aria-labelledby': 'nb-tab-thoughts', hidden: '' }, [
    thoughtForm, el('div', { 'class': 'nb-pane-inner' }, [thoughtList])
  ]);

  var body = el('div', { 'class': 'nb-body' }, [notesPane, thoughtsPane]);

  /* 底部：说明、状态、导出、删除 */
  var status = el('p', { 'class': 'nb-status', role: 'status', 'aria-live': 'polite' });
  var exportBtn = el('button', { type: 'button', 'class': 'nb-btn', text: '导出全部' });
  var clearBtn = el('button', { type: 'button', 'class': 'nb-btn', text: '删除全部' });
  var foot = el('div', { 'class': 'nb-foot' }, [
    el('p', { 'class': 'nb-hint', text: '只保存在这台设备的这个浏览器里，清除浏览器数据会一起删掉。' }),
    status,
    el('div', { 'class': 'nb-row' }, [exportBtn, clearBtn])
  ]);

  var content = el('div', { 'class': 'nb-content' }, [body, foot]);
  var panel = el('dialog', { id: 'nb-panel', 'class': 'nb-panel', 'aria-labelledby': 'nb-title' }, [head, tablist, content]);
  var usePopover = typeof panel.showPopover === 'function';
  if (!usePopover && typeof panel.show !== 'function') return;
  if (usePopover) panel.setAttribute('popover', 'manual');

  document.body.appendChild(panel);
  if (sidebarTrigger) {
    trigger.hidden = false;
    sidebar.hidden = false;
    if ('IntersectionObserver' in window) {
      var tools = trigger.parentElement;
      new IntersectionObserver(function (entries) {
        tools.classList.toggle('nb-offscreen', !entries[0].isIntersecting);
      }, { rootMargin: '-54px 0px 0px 0px' }).observe(tools);
    }
  } else {
    document.body.appendChild(trigger);
  }

  /* ---------- 状态提示 ---------- */
  var statusTimer = null;
  function setStatus(text, warning) {
    status.textContent = text;
    status.classList.toggle('is-warning', !!warning);
    clearTimeout(statusTimer);
    if (!warning && text) statusTimer = setTimeout(function () { status.textContent = ''; }, 2500);
  }
  function storageWarning() {
    if (!storageOk || memory.size) setStatus('这个浏览器现在不能保存，这次的内容不会保存。', true);
  }

  /* ---------- 标签页 ---------- */
  var tabs = [tabNotes, tabThoughts];
  var panes = [notesPane, thoughtsPane];
  var ink = null, inkUnavailable = false;
  tabNotes.setAttribute('aria-controls', notesPane.id);
  tabThoughts.setAttribute('aria-controls', thoughtsPane.id);
  function ensureInk() {
    if (!ink && !inkUnavailable) {
      ink = createInk();
      if (!ink) inkUnavailable = true;
      else {
        body.insertBefore(ink.pane, thoughtsPane);
        tabInk.setAttribute('aria-controls', ink.pane.id);
      }
    }
    return ink;
  }
  function select(i, focus) {
    if (i < 0 || i >= tabs.length) return;
    var active = tabs[i] === tabInk;
    if (ink && !active) ink.show(false);
    tabs.forEach(function (t, j) {
      var on = i === j;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      panes[j].hidden = !on;
    });
    body.classList.toggle('is-ink-active', active);
    panel.classList.toggle('is-ink-mode', active);
    // 文字导出/删除只作用于原有两区；手写使用纸面自己的控件。
    exportBtn.hidden = clearBtn.hidden = active;
    if (ink && active) ink.show(true);
    if (focus) tabs[i].focus({ preventScroll: true });
  }
  function syncInkVisibility() {
    var showInk = isTabletInterface() && !!ensureInk();
    if (!showInk && tabInk.getAttribute('aria-selected') === 'true') {
      var moveFocus = document.activeElement === tabInk || ink.pane.contains(document.activeElement);
      select(0, moveFocus);
    }
    tabInk.hidden = !showInk;
    tabs = showInk ? [tabNotes, tabInk, tabThoughts] : [tabNotes, tabThoughts];
    panes = showInk ? [notesPane, ink.pane, thoughtsPane] : [notesPane, thoughtsPane];
  }
  [tabNotes, tabInk, tabThoughts].forEach(function (tab) {
    tab.addEventListener('click', function () { select(tabs.indexOf(tab)); });
  });
  tablist.addEventListener('keydown', function (e) {
    var i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    var next = null;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  });

  /* ---------- 笔记 ---------- */
  notesArea.value = read(NOTES_KEY) || '';
  function sectionReferences(text) {
    return text.matchAll(/^§ \[(.+)\]\(#([^\s]+)\)$/gm);
  }
  function renderSectionLink() {
    sectionLink.hidden = true;
    for (var match of sectionReferences(notesArea.value)) {
      var anchor;
      try { anchor = decodeURIComponent(match[2]); } catch (e) { continue; }
      if (!document.getElementById(anchor)) continue;
      sectionLink.href = '#' + encodeURIComponent(anchor);
      sectionLink.textContent = '返回小节：' + match[1];
      sectionLink.hidden = false;
    }
  }
  function saveNotes() {
    if (write(NOTES_KEY, notesArea.value || null) && storageOk) setStatus('笔记已保存');
    else storageWarning();
    renderSectionLink();
  }
  notesArea.addEventListener('input', saveNotes);

  var main = document.querySelector('.lesson-main') || document.querySelector('main');
  function readingPosition() {
    if (!main) return null;
    var headings = Array.from(main.querySelectorAll('h2[id], h3[id], section[id] > h2, section[id] > h3'));
    var visible = headings.filter(function (heading) { return heading.getClientRects().length; });
    var passed = visible.filter(function (heading) { return heading.getBoundingClientRect().top <= innerHeight * .35; });
    return passed[passed.length - 1] || visible[0] || document.getElementById('page-title');
  }
  var sectionAtOpen = null;
  var scrollAtOpen = 0;
  addSectionBtn.addEventListener('click', function () {
    var heading = scrollY === scrollAtOpen && sectionAtOpen ? sectionAtOpen : readingPosition();
    var title = heading ? heading.textContent.replace(/\s+/g, ' ').trim() : pageTitle();
    var anchor = heading && (heading.id || heading.parentElement.id);
    var line = '§ ' + (anchor ? '[' + title + '](#' + encodeURIComponent(anchor) + ')' : title) + '\n';
    var at = notesArea.selectionStart;
    var prefix = at > 0 && notesArea.value.charAt(at - 1) !== '\n' ? '\n' : '';
    notesArea.setRangeText(prefix + line, at, at, 'end');
    notesArea.focus();
    saveNotes();
  });
  /* ---------- 杂念 ---------- */
  function thoughtText(thought) {
    return thought.when ? thought.when + '：' + thought.what : thought.what;
  }
  function renderThoughts(focusId) {
    var list = loadThoughts();
    thoughtList.textContent = '';
    if (!list.length) {
      thoughtList.appendChild(el('li', { 'class': 'nb-hint', text: '还没有记下的杂念。' }));
    }
    list.slice().reverse().forEach(function (t) {
      var text = thoughtText(t);
      var doneBtn = el('button', { type: 'button', 'class': 'nb-btn', text: t.done ? '撤销' : '已处理' });
      var delBtn = el('button', { type: 'button', 'class': 'nb-btn', text: '删除' });
      doneBtn.setAttribute('aria-label', (t.done ? '撤销已处理：' : '标为已处理：') + text);
      delBtn.setAttribute('aria-label', '删除：' + text);
      doneBtn.addEventListener('click', function () {
        var all = loadThoughts();
        all.forEach(function (x) { if (x.id === t.id) x.done = !x.done; });
        if (!saveThoughts(all)) storageWarning();
        renderThoughts(t.id);
      });
      delBtn.addEventListener('click', function () {
        var all = loadThoughts().filter(function (x) { return x.id !== t.id; });
        if (!saveThoughts(all)) storageWarning();
        renderThoughts();
        thoughtInput.focus();
      });
      thoughtList.appendChild(el('li', { 'class': 'nb-item' + (t.done ? ' is-done' : '') }, [
        el('span', { 'class': 'nb-item-text', text: text }),
        el('span', { 'class': 'nb-item-meta', text: stamp(t.at) + (t.done ? ' · 已处理' : '') }),
        el('span', { 'class': 'nb-item-actions' }, [doneBtn, delBtn])
      ]));
      if (focusId === t.id) doneBtn.focus({ preventScroll: true });
    });
  }
  thoughtForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var what = thoughtInput.value.trim();
    if (!what) {
      setStatus('请先写一条杂念。', true);
      thoughtInput.focus();
      return;
    }
    var all = loadThoughts();
    all.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), what: what, at: Date.now(), done: false });
    var ok = saveThoughts(all);
    thoughtInput.value = '';
    renderThoughts();
    if (!ok) { storageWarning(); thoughtInput.focus(); return; }
    setStatus('已暂记。');
  });

  /* ---------- 导出与删除 ---------- */
  exportBtn.addEventListener('click', function () {
    var parts = ['# 笔记本导出', '', '导出时间：' + new Date().toLocaleString(), ''];
    var noteKeys = Array.from(notebookKeys()).filter(function (key) { return key.startsWith(NOTES_PREFIX); });
    parts.push('## 笔记', '');
    if (!noteKeys.length) parts.push('（没有笔记）', '');
    noteKeys.sort().forEach(function (k) {
      var path = k.slice(NOTES_PREFIX.length);
      var text = k === NOTES_KEY ? notesArea.value : read(k);
      if (!text) return;
      var name = path;
      try { name = decodeURIComponent(path); } catch (e) { /* 保留原样 */ }
      text = text.replace(/^§ \[(.+)\]\(#([^\s]+)\)$/gm, function (_, title, anchor) {
        var link = new URL(location.href);
        link.pathname = path;
        link.search = '';
        link.hash = anchor;
        return '§ [' + title + '](<' + link.href + '>)';
      });
      parts.push('### ' + name, '', text.trimEnd(), '');
    });
    parts.push('## 杂念', '');
    var list = loadThoughts();
    if (!list.length) parts.push('（没有杂念）');
    list.forEach(function (t) {
      parts.push('- [' + (t.done ? 'x' : ' ') + '] ' + thoughtText(t) + '（' + stamp(t.at) + '）');
    });
    var blob = new Blob([parts.join('\n') + '\n'], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = el('a', { href: url, download: '笔记本-' + new Date().toISOString().slice(0, 10) + '.md' });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    if (storageOk) setStatus('已导出。'); else storageWarning();
  });
  clearBtn.addEventListener('click', function () {
    if (!window.confirm('删除所有页面的笔记和全部杂念？删除后不能恢复。可以先点「导出全部」留一份。')) return;
    var keys = notebookKeys();
    keys.forEach(function (key) {
      if (key === THOUGHTS_KEY || key.startsWith(NOTES_PREFIX)) write(key, null);
    });
    notesArea.value = '';
    renderSectionLink();
    renderThoughts();
    if (storageOk) setStatus('已全部删除。'); else storageWarning();
  });

  /* ---------- 打开与关闭 ---------- */
  function isOpen() { return usePopover ? panel.matches(':popover-open') : panel.open; }
  var desktopSidebar = matchMedia('(width > 1060px)');
  var positionFrame = 0;
  function positionPanel() {
    var header = document.querySelector('header.site, body > header');
    var top = 12;
    if (header) {
      var pos = getComputedStyle(header).position;
      var bottom = header.getBoundingClientRect().bottom;
      if ((pos === 'sticky' || pos === 'fixed') && bottom > 0 && bottom < innerHeight / 3) top = Math.round(bottom) + 8;
    }
    panel.style.setProperty('--nb-top', top + 'px');
    if (sidebar && desktopSidebar.matches) {
      var rect = sidebar.getBoundingClientRect();
      panel.style.setProperty('--nb-sidebar-top', Math.max(top, rect.bottom + 12) + 'px');
      panel.style.setProperty('--nb-sidebar-right', document.documentElement.clientWidth - rect.right + 'px');
      panel.style.setProperty('--nb-sidebar-width', rect.width + 'px');
    }
  }
  function queuePosition() {
    if (!positionFrame) positionFrame = requestAnimationFrame(function () {
      positionFrame = 0;
      positionPanel();
    });
  }
  var sidebarObserver = sidebar && typeof ResizeObserver === 'function' ? new ResizeObserver(queuePosition) : null;
  function open(focusTab) {
    if (isOpen()) return;
    sectionAtOpen = readingPosition();
    var previousFocus = document.activeElement;
    document.body.classList.add('nb-open');
    panel.classList.toggle('nb-animate', focusTab);
    positionPanel();
    if (usePopover) panel.showPopover(); else panel.show();
    window.addEventListener('resize', queuePosition);
    window.addEventListener('scroll', onScroll, { passive: true });
    if (sidebarObserver) sidebarObserver.observe(sidebar);
    scrollAtOpen = scrollY;
    trigger.setAttribute('aria-expanded', 'true');
    storageWarning();
    if (ink && !ink.pane.hidden) ink.show(true);
    if (focusTab) {
      var activeTab = tabs.find(function (tab) { return tab.tabIndex === 0; });
      activeTab.focus({ preventScroll: true });
    } else if (panel.contains(document.activeElement)) {
      // dialog.show() 可能主动聚焦浮窗。自动打开时保留原来的焦点。
      if (previousFocus === document.body) document.activeElement.blur();
      else previousFocus.focus({ preventScroll: true });
    }
  }
  function onScroll() {
    if (sidebar && desktopSidebar.matches) queuePosition();
  }
  function close(restoreFocus) {
    if (!isOpen()) return;
    if (ink) ink.show(false);
    var focusTrigger = restoreFocus || panel.contains(document.activeElement);
    if (sidebarObserver) sidebarObserver.disconnect();
    window.removeEventListener('resize', queuePosition);
    window.removeEventListener('scroll', onScroll);
    cancelAnimationFrame(positionFrame);
    positionFrame = 0;
    if (usePopover) panel.hidePopover(); else panel.close();
    document.body.classList.remove('nb-open');
    trigger.setAttribute('aria-expanded', 'false');
    if (focusTrigger) trigger.focus({ preventScroll: true });
  }
  function closeManually() {
    write(PANEL_STATE_KEY, 'closed');
    close(true);
  }
  function restorePanelState() {
    if (read(PANEL_STATE_KEY) === 'closed') close(false);
    else open(false);
  }
  trigger.addEventListener('click', function () {
    if (isOpen()) closeManually();
    else {
      write(PANEL_STATE_KEY, null);
      open(true);
    }
  });
  closeBtn.addEventListener('click', closeManually);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !e.isComposing && !e.defaultPrevented && isOpen() &&
        !document.querySelector('dialog[open]:not(#nb-panel)')) {
      e.preventDefault();
      closeManually();
    }
  });
  /* 非 popover 退路下，dialog 的 cancel 事件也走同一条关闭路径 */
  panel.addEventListener('cancel', function (e) { e.preventDefault(); closeManually(); });

  /* 同步其他标签的修改，以及浏览器从缓存恢复的课程页 */
  window.addEventListener('storage', function (e) {
    if (e.key === PANEL_STATE_KEY || e.key === null) restorePanelState();
    if (e.key === THOUGHTS_KEY || e.key === null) renderThoughts();
    if (e.key === NOTES_KEY || e.key === null) {
      notesArea.value = read(NOTES_KEY) || '';
      renderSectionLink();
    }
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) restorePanelState();
  });

  /* ---------- 手写：视口画布与独立的本机矢量存储 ---------- */
  function createInk() {
    var W = 600, MIN_H = 840, STEP = 600, MARGIN = 220;
    var canvas = el('canvas', { 'class': 'nb-ink-canvas', 'aria-label': '手写画布', text: '画布不可用，请使用文字笔记。' });
    var cache = document.createElement('canvas');
    var ctx, staticCtx;
    try { ctx = canvas.getContext('2d'); staticCtx = cache.getContext('2d'); } catch (_) { return null; }
    if (!ctx || !staticCtx || !window.PointerEvent) return null;

    function button(text, attrs) { return el('button', Object.assign({ type: 'button', 'class': 'nb-btn', text: text }, attrs)); }
    var modeTabs = ['记录', '草稿'].map(function (name, i) {
      return button(name, { role: 'tab', id: 'nb-ink-mode-' + i, 'class': 'nb-tab', 'aria-controls': 'nb-ink-paper', 'aria-selected': String(!i), tabindex: i ? '-1' : '0' });
    });
    var modes = el('div', { 'class': 'nb-ink-modes', role: 'tablist', 'aria-label': '手写纸面' }, modeTabs);
    var wideBtn = button('加宽', { 'aria-pressed': 'false' });
    var bar = el('div', { 'class': 'nb-ink-bar' }, [modes, wideBtn]);
    var penBtn = button('笔', { 'aria-pressed': 'true' });
    var eraserBtn = button('橡皮', { 'aria-pressed': 'false' });
    var colors = { ink: '默认墨色', accent: '强调色', danger: '警示色' };
    var swatches = Object.keys(colors).map(function (name) {
      return button('', { 'class': 'nb-btn nb-swatch', 'data-color': name, 'aria-label': colors[name], title: colors[name], 'aria-pressed': String(name === 'ink') });
    });
    var undo = button('撤销'), redo = button('重做'), clear = button('清空'), exportPng = button('导出');
    var penOnlyBtn = button('仅笔', { 'aria-pressed': 'false', title: '只用触控笔书写，手指滚动纸面' });
    var extend = button('+ 向下加长纸面', { 'class': 'nb-btn nb-ink-extend' });
    var label = el('span', { 'class': 'nb-hint', text: '记录按页保存' });
    var spacer = el('div', { 'class': 'nb-ink-spacer' }, [canvas, extend]);
    var stage = el('div', { 'class': 'nb-ink-stage', role: 'region', 'aria-label': '可向下滚动的手写纸面', tabindex: '0' }, [spacer]);
    var tools = el('div', { 'class': 'nb-ink-tools', role: 'group', 'aria-label': '笔画工具' }, [penBtn, eraserBtn].concat(swatches, [undo, redo, penOnlyBtn]));
    var actions = el('div', { 'class': 'nb-ink-controls' }, [clear, exportPng, label]);
    var paper = el('div', { id: 'nb-ink-paper', 'class': 'nb-ink-paper', role: 'tabpanel', 'aria-labelledby': modeTabs[0].id }, [tools, stage, actions]);
    var pane = el('div', { id: 'nb-pane-ink', role: 'tabpanel', 'aria-labelledby': tabInk.id, hidden: '' }, [bar, paper]);
    var savedWide = read(WIDE_KEY), tablet = matchMedia('(min-width: 960px)');
    var savedPen = read(PEN_KEY);
    var penOnly = savedPen === null ? navigator.maxTouchPoints > 0 && (coarsePointer.matches || anyCoarsePointer.matches) : savedPen === '1';
    var erasing = false, color = 'ink', hintShown = false, activePane = false, mode = 0, board, live, sequence = 0;
    var scale = 1, viewW = 0, viewH = 0, dpr = 1, frame = 0, dirty = true;
    var memoryBoards = new Map(), db = null, opening, dbFailed = false;
    var theme = matchMedia('(prefers-color-scheme: dark)');

    function storageFailed() {
      dbFailed = true;
      if (activePane) setStatus('这个浏览器现在不能保存手写，这次的内容不会保存。', true);
    }
    function connect() {
      if (opening) return opening;
      opening = new Promise(function (resolve) {
        try {
          var req = indexedDB.open('adhd-learn-notebook-ink', 1);
          req.onupgradeneeded = function () { req.result.createObjectStore('boards', { keyPath: 'key' }); };
          req.onsuccess = function () {
            if (dbFailed) { req.result.close(); resolve(null); return; }
            db = req.result;
            db.onversionchange = function () { db.close(); db = null; storageFailed(); };
            resolve(db);
          };
          req.onerror = req.onblocked = function () { storageFailed(); resolve(null); };
        } catch (_) { storageFailed(); resolve(null); }
      });
      return opening;
    }
    function readBoard(key) {
      return new Promise(function (resolve) {
        var timer = setTimeout(function () { storageFailed(); resolve(null); }, 1200);
        function done(record) { clearTimeout(timer); resolve(record); }
        connect().then(function () {
          if (!db || dbFailed) { done(null); return; }
          try {
            var req = db.transaction('boards').objectStore('boards').get(key);
            req.onsuccess = function () { done(req.result); };
            req.onerror = function () { storageFailed(); done(null); };
          } catch (_) { storageFailed(); done(null); }
        });
      });
    }
    function flush(model) {
      if (!model || !model.pending) return;
      clearTimeout(model.timer);
      model.pending = false;
      if (!db || dbFailed) return;
      try {
        var tx = db.transaction('boards', 'readwrite');
        tx.onabort = storageFailed;
        tx.objectStore('boards').put({ key: model.key, logicalHeight: model.logicalHeight, strokes: model.strokes.map(function (s) {
          return { id: s.id, c: s.c, w: s.w, pts: s.pts };
        }), updatedAt: Date.now() });
      } catch (_) { storageFailed(); }
    }
    function save(model) {
      clearTimeout(model.timer);
      model.pending = true;
      model.timer = setTimeout(function () { flush(model); }, 250);
      if (dbFailed) storageFailed();
    }
    function flushAll() { memoryBoards.forEach(flush); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) flushAll(); });
    addEventListener('pagehide', flushAll);

    function extendBounds(s, x, y) {
      s.minX = Math.min(s.minX, x); s.maxX = Math.max(s.maxX, x);
      s.minY = Math.min(s.minY, y); s.maxY = Math.max(s.maxY, y);
    }
    function bounds(s) {
      s.minX = s.minY = Infinity; s.maxX = s.maxY = -Infinity;
      for (var i = 0; i < s.pts.length; i += 3) extendBounds(s, s.pts[i], s.pts[i + 1]);
      return s;
    }
    function getBoard(i) {
      var path = location.pathname.replace(/\/$/, '/index.html');
      var key = i ? 'scratch' : 'page:' + path;
      if (memoryBoards.has(key)) return memoryBoards.get(key);
      var model = { key: key, logicalHeight: MIN_H, strokes: [], undo: [], redo: [], scroll: 0, loading: true };
      memoryBoards.set(key, model);
      readBoard(key).then(function (record) {
        if (record) {
          if (Number.isFinite(record.logicalHeight)) model.logicalHeight = Math.max(MIN_H, record.logicalHeight);
          if (Array.isArray(record.strokes)) model.strokes = record.strokes.filter(function (s) {
            return s && Object.prototype.hasOwnProperty.call(colors, s.c) && Number.isFinite(s.w) && Array.isArray(s.pts) && s.pts.length > 0 && s.pts.length % 3 === 0 && s.pts.every(Number.isFinite);
          }).map(bounds);
        }
        model.loading = false;
        if (model === board) {
          state();
          if (activePane) resize(true);
        }
      });
      return model;
    }
    addEventListener('pageshow', function (e) {
      if (!e.persisted || !memoryBoards.has('scratch')) return;
      var scratch = memoryBoards.get('scratch');
      if (board === scratch && activePane) { memoryBoards.delete('scratch'); board = null; switchBoard(1); }
      else { memoryBoards.delete('scratch'); if (board === scratch) board = null; }
    });

    function state() {
      var ready = board && !board.loading;
      stage.setAttribute('aria-busy', String(!ready));
      undo.disabled = !ready || !board.undo.length;
      redo.disabled = !ready || !board.redo.length;
      clear.disabled = exportPng.disabled = !ready || !board.strokes.length;
      extend.disabled = !ready;
      penBtn.setAttribute('aria-pressed', String(!erasing));
      eraserBtn.setAttribute('aria-pressed', String(erasing));
      swatches.forEach(function (b) { b.setAttribute('aria-pressed', String(!erasing && b.dataset.color === color)); });
      penOnlyBtn.setAttribute('aria-pressed', String(penOnly));
    }
    function layout() {
      var wide = savedWide === null ? tablet.matches || innerWidth >= 768 : savedWide === '1';
      panel.classList.toggle('is-wide', activePane && wide);
      document.body.classList.toggle('nb-wide', activePane && wide);
      wideBtn.textContent = wide ? '窄栏' : '加宽';
      wideBtn.setAttribute('aria-pressed', String(wide));
      if (activePane) requestAnimationFrame(function () { resize(true); });
    }
    function switchBoard(i) {
      finish(false);
      if (board) { if (viewW && activePane) board.scroll = stage.scrollTop / scale; flush(board); }
      mode = i;
      board = getBoard(i);
      modeTabs.forEach(function (t, j) { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
      paper.setAttribute('aria-labelledby', modeTabs[i].id);
      label.textContent = i ? '草稿跨页共用' : '记录按页保存';
      state();
      resize(true);
    }
    modeTabs.forEach(function (t, i) { t.addEventListener('click', function () { switchBoard(i); }); });
    modes.addEventListener('keydown', function (e) {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      var i = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : 1 - mode;
      switchBoard(i); modeTabs[i].focus();
    });
    wideBtn.addEventListener('click', function () {
      savedWide = wideBtn.getAttribute('aria-pressed') === 'true' ? '0' : '1';
      write(WIDE_KEY, savedWide); layout();
    });
    listenMedia(tablet, layout);
    penOnlyBtn.addEventListener('click', function () {
      finish(false); penOnly = !penOnly; write(PEN_KEY, penOnly ? '1' : '0'); state();
      setStatus(penOnly ? '触控笔写字，手指滑动纸面。' : '手指可写字；两指滑动纸面。');
    });
    penBtn.addEventListener('click', function () { erasing = false; state(); });
    eraserBtn.addEventListener('click', function () { erasing = true; state(); });
    swatches.forEach(function (b) { b.addEventListener('click', function () { erasing = false; color = b.dataset.color; state(); }); });

    function paperHeight() { spacer.style.height = Math.max(viewH, Math.round(board.logicalHeight * scale)) + 'px'; }
    function resize(restoreScroll) {
      if (!activePane || !board || !stage.clientWidth || !stage.clientHeight) return;
      var w = stage.clientWidth, h = stage.clientHeight;
      var nextDpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (!restoreScroll && w === viewW && h === viewH && dpr === nextDpr) return;
      var logicalTop = restoreScroll ? board.scroll : stage.scrollTop / scale;
      if (live && (viewW !== w || viewH !== h)) finish(false);
      viewW = w; viewH = h; scale = w / W; dpr = nextDpr;
      canvas.style.height = h + 'px';
      canvas.width = cache.width = Math.round(w * dpr);
      canvas.height = cache.height = Math.round(h * dpr);
      paperHeight();
      stage.scrollTop = logicalTop * scale;
      requestRender(true);
    }
    var resizeFrame = 0;
    if (window.ResizeObserver) new ResizeObserver(function () {
      if (!resizeFrame) resizeFrame = requestAnimationFrame(function () { resizeFrame = 0; resize(false); });
    }).observe(stage);
    addEventListener('resize', function () { layout(); resize(false); });
    stage.addEventListener('scroll', function () {
      if (board && activePane) board.scroll = stage.scrollTop / scale;
      requestRender(true);
    }, { passive: true });
    function requestRender(invalidate) {
      dirty = dirty || invalidate;
      if (activePane && !frame) frame = requestAnimationFrame(render);
    }
    function palette() {
      var css = getComputedStyle(stage);
      var scheme = document.documentElement.getAttribute('data-theme');
      var dark = scheme === 'dark' || (!scheme && theme.matches);
      function tone(value, light, night) {
        return value && value !== 'transparent' && !/^rgba\(0,\s*0,\s*0,\s*0\)$/.test(value) ? value : dark ? night : light;
      }
      return {
        bg: tone(css.backgroundColor, '#f4f0e6', '#1c211c'),
        ink: tone(css.color, '#28362c', '#e8ecdf'),
        border: tone(css.borderTopColor, '#dcd7c8', '#404a3e'),
        accent: tone(getComputedStyle(swatches[1], '::before').backgroundColor, '#395d46', '#a9c9ac'),
        danger: tone(getComputedStyle(swatches[2], '::before').backgroundColor, '#923e3d', '#f1a4a0')
      };
    }
    function dots(target, x, y, width, height, tone) {
      target.fillStyle = tone; target.beginPath();
      for (var j = Math.ceil(y / 28) * 28; j < y + height; j += 28) {
        for (var i = Math.ceil(x / 28) * 28; i < x + width; i += 28) {
          target.moveTo(i + 0.9, j); target.arc(i, j, 0.9, 0, 2 * Math.PI);
        }
      }
      target.fill();
    }
    function draw(target, stroke, tones) {
      var p = stroke.pts, w = stroke.w;
      if (!p.length) return;
      target.strokeStyle = target.fillStyle = tones[stroke.c];
      target.lineCap = target.lineJoin = 'round';
      if (p.length === 3) {
        target.beginPath(); target.arc(p[0], p[1], w * (0.65 + 0.7 * p[2]) / 2, 0, Math.PI * 2); target.fill(); return;
      }
      var x = p[0], y = p[1];
      for (var i = 3; i < p.length; i += 3) {
        var last = i + 3 >= p.length;
        var midX = last ? p[i] : (p[i] + p[i + 3]) / 2;
        var midY = last ? p[i + 1] : (p[i + 1] + p[i + 4]) / 2;
        target.lineWidth = w * (0.65 + 0.35 * (p[i - 1] + p[i + 2]));
        target.beginPath(); target.moveTo(x, y);
        if (last) target.lineTo(p[i], p[i + 1]);
        else target.quadraticCurveTo(p[i], p[i + 1], midX, midY);
        target.stroke();
        x = midX; y = midY;
      }
    }
    var tones;
    function render() {
      frame = 0;
      if (!activePane || !board || !viewW) return;
      var factor = scale * dpr, top = stage.scrollTop / scale, height = viewH / scale;
      if (dirty) {
        tones = palette();
        staticCtx.setTransform(1, 0, 0, 1, 0, 0);
        staticCtx.fillStyle = tones.bg; staticCtx.fillRect(0, 0, cache.width, cache.height);
        staticCtx.setTransform(factor, 0, 0, factor, 0, -stage.scrollTop * dpr);
        dots(staticCtx, 0, top, W, height, tones.border);
        board.strokes.forEach(function (s) { if (s.maxY >= top - 4 && s.minY <= top + height + 4) draw(staticCtx, s, tones); });
        dirty = false;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cache, 0, 0);
      if (live && live.stroke) {
        ctx.setTransform(factor, 0, 0, factor, 0, -stage.scrollTop * dpr);
        draw(ctx, live.stroke, tones);
      }
    }
    new MutationObserver(function () { requestRender(true); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    listenMedia(theme, function () { requestRender(true); });

    function pos(e, box) {
      var p = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
      return [Math.round(Math.max(0, Math.min(W, (e.clientX - box.left) / scale)) * 10) / 10,
        Math.round(Math.max(0, (Math.min(box.bottom, Math.max(box.top, e.clientY)) - box.top + stage.scrollTop) / scale) * 10) / 10,
        Math.round(p * 100) / 100];
    }
    function segmentDistance(px, py, ax, ay, bx, by) {
      var dx = bx - ax, dy = by - ay;
      var t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
      return (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
    }
    function hits(s, a, b) {
      var r = 12, rr = r * r;
      if (s.minX > Math.max(a[0], b[0]) + r || s.maxX < Math.min(a[0], b[0]) - r ||
          s.minY > Math.max(a[1], b[1]) + r || s.maxY < Math.min(a[1], b[1]) - r) return false;
      var p = s.pts;
      for (var i = 0; i < p.length; i += 3) {
        var x = p[i], y = p[i + 1];
        if (segmentDistance(x, y, a[0], a[1], b[0], b[1]) <= rr) return true;
        if (i) {
          var x0 = p[i - 3], y0 = p[i - 2];
          if (segmentDistance(a[0], a[1], x0, y0, x, y) <= rr || segmentDistance(b[0], b[1], x0, y0, x, y) <= rr) return true;
          var det = (b[0] - a[0]) * (y - y0) - (b[1] - a[1]) * (x - x0);
          if (det) {
            var t = ((x0 - a[0]) * (y - y0) - (y0 - a[1]) * (x - x0)) / det;
            var u = ((x0 - a[0]) * (b[1] - a[1]) - (y0 - a[1]) * (b[0] - a[0])) / det;
            if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true;
          }
        }
      }
      return false;
    }
    function erase(a, b) {
      var old = board.strokes.length;
      board.strokes = board.strokes.filter(function (s) { return !hits(s, a, b); });
      if (old !== board.strokes.length) requestRender(true);
    }
    function sample(e, coalesce) {
      var box = canvas.getBoundingClientRect();
      var events = [];
      if (coalesce && typeof e.getCoalescedEvents === 'function') {
        try {
          events = e.getCoalescedEvents().filter(function (sample) {
            return (sample.clientX || sample.clientY) || (!e.clientX && !e.clientY);
          });
        } catch (_) { /* The main event is enough when coalescing is unavailable. */ }
      }
      if (!events.length) events = [e];
      events.forEach(function (event) {
        var p = pos(event, box);
        if (live.stroke) {
          var s = live.stroke;
          if (!live.prev || p[0] !== live.prev[0] || p[1] !== live.prev[1]) {
            s.pts.push(p[0], p[1], p[2]); extendBounds(s, p[0], p[1]);
          }
        } else erase(live.prev || p, p);
        live.prev = p;
      });
      requestRender(false);
    }
    function record(action) {
      board.undo.push(action);
      if (board.undo.length > 60) board.undo.shift();
      board.redo.length = 0;
      save(board); state(); requestRender(true);
    }
    function finish(cancel) {
      if (!live) return;
      var current = live; live = null;
      try { if (canvas.hasPointerCapture(current.id)) canvas.releasePointerCapture(current.id); } catch (_) {}
      if (cancel) {
        if (current.before) board.strokes = current.before;
        requestRender(true); return;
      }
      if (current.stroke && current.stroke.pts.length) {
        var stroke = current.stroke;
        board.strokes.push(stroke);
        if (stroke.maxY > board.logicalHeight - MARGIN) {
          board.logicalHeight = Math.ceil((stroke.maxY + STEP) / 100) * 100;
          paperHeight();
        }
        record({ type: 'add', stroke: stroke });
      } else if (current.before && current.before.length !== board.strokes.length) {
        record({ type: 'erase', before: current.before, after: board.strokes.slice() });
      }
    }
    // The canvas reserves gestures on all browsers. Pointer Events distinguish drawing from panning.
    var activeTouches = new Map(), panLastY = null;
    function capture(e) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* The window still handles release. */ }
    }
    function avgY() {
      var total = 0;
      activeTouches.forEach(function (point) { total += point.y; });
      return total / activeTouches.size;
    }
    function penActive() { return live && live.kind !== 'touch'; }
    canvas.addEventListener('pointerdown', function (e) {
      // 有的笔输入会退化为鼠标主键事件，沿用已实测的兼容路径。
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!board || board.loading) return;
      if (e.pointerType === 'touch') {
        activeTouches.set(e.pointerId, { y: e.clientY, startY: e.clientY, moved: false });
        capture(e);
        if (penOnly || penActive()) return;
        if (activeTouches.size >= 2) {
          if (live && live.kind === 'touch') finish(performance.now() - live.started < 180);
          panLastY = avgY();
          return;
        }
      }
      if (live) finish(live.kind === 'touch' && performance.now() - live.started < 400);
      panLastY = null;
      if (e.cancelable) e.preventDefault();
      capture(e);
      live = { id: e.pointerId, kind: e.pointerType, started: performance.now(), stroke: erasing ? null : bounds({ id: Date.now() + '-' + (++sequence), c: color, w: 2.6, pts: [] }), before: erasing ? board.strokes.slice() : null };
      sample(e, false);
    });
    canvas.addEventListener('pointermove', function (e) {
      var touch = activeTouches.get(e.pointerId);
      var drawing = live && live.id === e.pointerId;
      if (!touch && !drawing) return;
      if (touch) {
        var previous = touch.y;
        touch.y = e.clientY;
        if (Math.abs(touch.y - touch.startY) > 4) touch.moved = true;
      }
      if (drawing) sample(e, true);
      else if (touch && !penActive()) {
        if (penOnly && activeTouches.size === 1) stage.scrollTop += previous - touch.y;
        else if (!penOnly && activeTouches.size >= 2) {
          var y = avgY();
          if (panLastY !== null) stage.scrollTop += panLastY - y;
          panLastY = y;
        }
      }
    });
    function endPointer(e) {
      var drawing = live && live.id === e.pointerId;
      var touch = activeTouches.get(e.pointerId);
      if (!drawing && !touch) return;
      activeTouches.delete(e.pointerId);
      panLastY = activeTouches.size < 2 ? null : avgY();
      if (e.type === 'pointerup') {
        if (drawing) { sample(e, false); finish(false); }
        else if (touch && !touch.moved && penOnly && !penActive() && !hintShown && !dbFailed) {
          setStatus('仅笔已开启：手指滑动纸面，关闭后可用手指写字。'); hintShown = true;
        }
      } else {
        if (drawing) finish(!live.prev || (live.stroke && live.stroke.pts.length <= 3));
      }
    }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (name) { canvas.addEventListener(name, endPointer); });
    ['pointerup', 'pointercancel'].forEach(function (name) { addEventListener(name, endPointer); });
    ['touchstart', 'touchmove'].forEach(function (name) {
      canvas.addEventListener(name, function (e) {
        if (e.cancelable) e.preventDefault();
      }, { passive: false });
    });

    function apply(action, reverse) {
      if (action.type === 'add') {
        if (reverse) board.strokes = board.strokes.filter(function (s) { return s !== action.stroke; });
        else board.strokes.push(action.stroke);
      } else board.strokes = (reverse ? action.before : action.after).slice();
      save(board); state(); requestRender(true);
    }
    undo.addEventListener('click', function () {
      finish(false);
      if (board.undo.length) { var action = board.undo.pop(); board.redo.push(action); apply(action, true); }
    });
    redo.addEventListener('click', function () {
      finish(false);
      if (board.redo.length) { var action = board.redo.pop(); board.undo.push(action); apply(action, false); }
    });
    clear.addEventListener('click', function () {
      if (!confirm('清空当前纸面？清空后仍可撤销。')) return;
      var before = board.strokes.slice(); board.strokes = [];
      record({ type: 'clear', before: before, after: [] });
    });
    extend.addEventListener('click', function () {
      board.logicalHeight += STEP; paperHeight(); save(board);
      stage.scrollBy({ top: Math.round(STEP * 0.55 * scale), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      if (!dbFailed) setStatus('已向下加长纸面。');
    });
    exportPng.addEventListener('click', function () {
      if (!board.strokes.length) { setStatus('当前纸面是空的。'); return; }
      var x = Infinity, y = Infinity, right = -Infinity, bottom = -Infinity;
      board.strokes.forEach(function (s) { x = Math.min(x, s.minX); y = Math.min(y, s.minY); right = Math.max(right, s.maxX); bottom = Math.max(bottom, s.maxY); });
      x -= 24; y -= 24; var w = right + 24 - x, h = bottom + 24 - y;
      var ratio = Math.min(2, 4096 / h), result = document.createElement('canvas'), tone = palette();
      result.width = Math.max(1, Math.ceil(w * ratio)); result.height = Math.max(1, Math.round(h * ratio));
      var out = result.getContext('2d');
      if (!out) { setStatus('无法生成图片。', true); return; }
      out.fillStyle = tone.bg; out.fillRect(0, 0, result.width, result.height);
      out.setTransform(ratio, 0, 0, ratio, -x * ratio, -y * ratio);
      if (h < 8000) dots(out, x, y, w, h, tone.border);
      board.strokes.forEach(function (s) { draw(out, s, tone); });
      var name = (mode ? '草稿-' : '记录-') + new Date().toISOString().slice(0, 10) + '.png';
      result.toBlob(function (blob) {
        if (!blob) { setStatus('无法生成图片。', true); return; }
        var url = URL.createObjectURL(blob), link = el('a', { href: url, download: name });
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
      }, 'image/png');
    });

    return { pane: pane, show: function (active) {
      if (!active && activePane) {
        finish(false);
        if (board) board.scroll = stage.scrollTop / scale;
        flushAll(); activeTouches.clear(); panLastY = null; hintShown = false;
      }
      activePane = active;
      layout();
      if (active) {
        if (!board) switchBoard(mode);
        if (dbFailed) storageFailed();
      }
    } };
  }

  syncInkVisibility();
  window.addEventListener('resize', syncInkVisibility);
  window.addEventListener('orientationchange', syncInkVisibility);
  listenMedia(coarsePointer, syncInkVisibility);
  listenMedia(anyCoarsePointer, syncInkVisibility);
  renderSectionLink();
  renderThoughts();
  restorePanelState();
})();
