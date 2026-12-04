/* 笔记侧边浮窗（AGENTS.md 6.7）
 * 两个区：笔记（按页面保存）和杂念（全站共用一张清单）。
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
  var tablist = el('div', { role: 'tablist', 'aria-label': '笔记本分区', 'class': 'nb-tabs' }, [tabNotes, tabThoughts]);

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
  tabs.forEach(function (tab, i) { tab.setAttribute('aria-controls', panes[i].id); });
  function select(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      panes[j].hidden = !on;
    });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) { t.addEventListener('click', function () { select(i); }); });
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

  renderSectionLink();
  renderThoughts();
  restorePanelState();
})();
