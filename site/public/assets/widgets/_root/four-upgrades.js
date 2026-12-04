/* 正文和图已经由大纲输出。把连续的四组内容变成标签页，保留无脚本读法。 */
(() => {
  const nav = document.getElementById('transformer-four-upgrades-data');
  const headings = Array.from(document.querySelectorAll('h3[id^="upgrade-tab-"]'));
  if (!nav || !headings.length) return;

  const gate = document.getElementById('gate');
  const bar = document.getElementById('outputBar');
  function updateGate() {
    const z = Number(gate.value);
    const factor = z / (1 + Math.exp(-z));
    const product = 2 * factor;
    document.getElementById('gateValue').textContent = String(z);
    document.getElementById('gateFactor').textContent = factor.toFixed(3);
    document.getElementById('outputValue').textContent = product.toFixed(3);
    bar.style.width = Math.min(Math.abs(product) / 6, 1) * 100 + '%';
    bar.classList.toggle('positive', product >= 0);
  }
  gate.disabled = false;
  gate.addEventListener('input', updateGate);

  const rope = document.getElementById('ropeToggle');
  const caption = document.getElementById('ropeCaption');
  const alternate = caption.nextElementSibling;
  const words = rope.closest('figure').querySelectorAll('.word');
  const original = [words[0].textContent, words[2].textContent, caption.textContent];
  function setOrder(swapped) {
    words[0].textContent = original[swapped ? 1 : 0];
    words[2].textContent = original[swapped ? 0 : 1];
    caption.textContent = swapped ? alternate.textContent : original[2];
    rope.setAttribute('aria-pressed', String(swapped));
  }
  alternate.hidden = true;
  rope.hidden = false;
  rope.addEventListener('click', () => setOrder(rope.getAttribute('aria-pressed') !== 'true'));

  const fallback = document.getElementById("upgrade-static-fallback");
  fallback.hidden = true;
  const tabs = [], panels = [];
  nav.setAttribute('role', 'tablist');
  headings.forEach((heading, i) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = heading.id;
    heading.removeAttribute('id');
    tab.textContent = heading.textContent;
    tab.setAttribute('role', 'tab');
    const panel = document.createElement('section');
    panel.id = 'upgrade-panel-' + i;
    panel.className = 'upgrade-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.setAttribute('aria-controls', panel.id);
    nav.append(tab);

    const copy = document.createElement('div');
    const visual = document.createElement('div');
    const count = document.createElement('small');
    count.textContent = (i + 1) + ' / ' + headings.length;
    copy.append(count);
    let block = heading.nextElementSibling;
    while (block && !block.matches('h3[id^="upgrade-tab-"], hr, h2, #upgrade-static-fallback')) {
      const next = block.nextElementSibling;
      (block.matches('figure,details') ? visual : copy).append(block);
      block = next;
    }
    const actions = document.createElement('div');
    actions.className = 'upgrade-actions';
    const progress = document.createElement('span');
    progress.textContent = nav.dataset.progress;
    const next = document.createElement('button');
    next.type = 'button';
    next.textContent = i === headings.length - 1 ? nav.dataset.restart : nav.dataset.next;
    next.addEventListener('click', () => {
      const index = (i + 1) % panels.length;
      activate(index);
      panels[index].querySelector('h4').focus();
    });
    actions.append(progress, next);
    panel.append(copy, visual, actions);
    heading.replaceWith(panel);
    copy.querySelector('h4').tabIndex = -1;
    tabs.push(tab);
    panels.push(panel);
    tab.addEventListener('click', () => activate(i));
    tab.addEventListener('keydown', event => {
      const last = headings.length - 1;
      const index = { ArrowRight: (i + 1) % headings.length, ArrowLeft: (i + last) % headings.length, Home: 0, End: last }[event.key];
      if (index === undefined) return;
      event.preventDefault();
      activate(index);
      tabs[index].focus();
    });
  });

  function activate(index) {
    panels.forEach((panel, i) => {
      panel.hidden = index !== i;
      tabs[i].tabIndex = index === i ? 0 : -1;
      tabs[i].setAttribute('aria-selected', String(index === i));
    });
    // 旧页重新进入一块时从初始试算和词序开始。
    panels[index].querySelectorAll('details').forEach(detail => { detail.open = false; });
    if (panels[index].contains(gate)) {
      gate.value = gate.defaultValue;
      updateGate();
    }
    if (panels[index].contains(rope)) setOrder(false);
  }
  function openFragment() {
    const target = document.getElementById(location.hash.slice(1));
    fallback.hidden = target !== fallback;
    if (target === fallback) fallback.open = true;
    if (!target) return;
    const index = panels.findIndex((panel, i) => panel.contains(target) || tabs[i] === target);
    if (index < 0) return;
    activate(index);
    const details = target.closest('details');
    if (details) details.open = true;
    target.scrollIntoView({block:'nearest'});
  }
  nav.hidden = false;
  activate(0);
  openFragment();
  window.addEventListener('hashchange', openFragment);
})();
