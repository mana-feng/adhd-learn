(function () {
  const script = document.currentScript;
  if (script.dataset.controlsProfile === 'unguarded-theme') {
    var t=localStorage.getItem('recsys-theme');
    if(t)document.documentElement.setAttribute('data-theme',t);
    return;
  }
  const key = script.dataset.progressKey;
  const file = script.dataset.progressFile;
  const root = document.documentElement;
  const themeKey = 'recsys-theme';
  const doneSelector = '.js-done-btn';
  const manual = script.dataset.controlsInit === 'manual';
  if (!manual) {
    try {
      const savedTheme = localStorage.getItem(themeKey);
      if (savedTheme) root.setAttribute('data-theme', savedTheme);
    } catch {
      // System theme remains in effect when storage is unavailable.
    }
  }

  function load() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }

  function refresh() {
    const done = !!load()[file];
    for (const button of document.querySelectorAll(doneSelector)) {
      button.classList.toggle('done', done);
      button.textContent = done
        ? (button.dataset.long ? '✅ 已完成本章（点击撤销）' : '✅ 已完成')
        : (button.dataset.long ? '完成了？点这里打卡 ✔' : '☐ 打卡');
    }
  }

  function activate(button) {
    if (button.id === 'themeToggle') {
      const current = root.getAttribute('data-theme');
      const dark = current ? current === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      const next = dark ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem(themeKey, next);
      return;
    }
    const progress = load();
    if (progress[file]) delete progress[file];
    else progress[file] = Date.now();
    localStorage.setItem(key, JSON.stringify(progress));
    refresh();
  }

  if (manual) {
    script.initializeControls = function () {
      document.querySelectorAll(doneSelector).forEach(button => {
        button.addEventListener('click', () => activate(button));
      });
      refresh();
      const themeButton = document.getElementById('themeToggle');
      if (themeButton) themeButton.addEventListener('click', () => activate(themeButton));
    };
    script.initializeScroll = function (targetId) {
      if(targetId){
        const target=document.getElementById(targetId);
        addEventListener('scroll',function(){var h=document.documentElement, m=h.scrollHeight-h.clientHeight;target.style.width=(m>0?(h.scrollTop/m*100):0)+'%';},{passive:true});
        return;
      }
      addEventListener('scroll',function(){var h=document.documentElement,
        m=h.scrollHeight-h.clientHeight;bar.style.width=(m>0?(h.scrollTop/m*100):0)+'%';},{passive:true});
    };
    return;
  }

  const initialButtons = new MutationObserver(records => {
    const hasNewButton = records.some(record => Array.from(record.addedNodes).some(node =>
      node.nodeType === Node.ELEMENT_NODE &&
      (node.matches(doneSelector) || node.querySelector(doneSelector))
    ));
    if (hasNewButton) refresh();
  });
  initialButtons.observe(root, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => initialButtons.disconnect(), { once: true });

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('#themeToggle, .js-done-btn');
    if (!button) return;
    activate(button);
  });

  if (script.dataset.emitScroll !== 'false') {
    addEventListener('scroll', () => {
      const bar = document.getElementById('scrollbar');
      if (!bar) return;
      const range = root.scrollHeight - root.clientHeight;
      bar.style.width = (range > 0 ? root.scrollTop / range * 100 : 0) + '%';
    }, { passive: true });
  }
})();
