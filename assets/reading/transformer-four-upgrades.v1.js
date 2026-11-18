/* Root Transformer topic: theme-only restoration and original synchronous renderer. */
(function(){try{var t=localStorage.getItem('recsys-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();
window.initializeTransformerFourUpgrades = function () {
const steps = JSON.parse(document.getElementById("transformer-four-upgrades-data").textContent);
const lesson = document.getElementById('lesson');
const tabs = [...document.querySelectorAll('[role="tab"]')];
let active = 0;

function render(index, focusPanel = false) {
  active = index;
  const item = steps[index];
  lesson.innerHTML = `<div class="crumb">${item.label}</div><div class="lesson-grid"><div><h2 class="lesson-title">${item.title}</h2><p class="one-line">${item.one}</p><div class="explain">${item.body}</div></div><aside class="visual" aria-label="${item.title} 的小图">${item.visual}</aside></div><div class="actions"><span class="progress">现在只要理解这一块就够了。</span><button class="next" type="button">${index === steps.length - 1 ? '回到第一块' : '我懂一点了，看下一块'}</button></div>`;
  tabs.forEach((tab, tabIndex) => {
    tab.id = `upgrade-tab-${tabIndex}`;
    tab.setAttribute('aria-selected', String(tabIndex === index));
    tab.tabIndex = tabIndex === index ? 0 : -1;
  });
  lesson.setAttribute('role', 'tabpanel');
  lesson.setAttribute('aria-labelledby', tabs[index].id);
  if (focusPanel) {
    const heading = lesson.querySelector('.lesson-title');
    heading.tabIndex = -1;
    heading.focus();
  }
  lesson.querySelector('.next').addEventListener('click', () => render((active + 1) % steps.length, true));

  const gate = document.getElementById('gate');
  if (gate) gate.addEventListener('input', event => {
    const z = Number(event.target.value);
    const factor = z / (1 + Math.exp(-z));
    const product = 2 * factor;
    document.getElementById('gateValue').textContent = String(z);
    document.getElementById('gateFactor').textContent = factor.toFixed(3);
    document.getElementById('outputValue').textContent = product.toFixed(3);
    const bar = document.getElementById('outputBar');
    bar.style.width = `${Math.min(Math.abs(product) / 6, 1) * 100}%`;
    bar.style.background = product < 0 ? 'var(--blue)' : 'var(--orange)';
  });

  const rope = document.getElementById('ropeToggle');
  if (rope) rope.addEventListener('click', () => {
    const words = [...lesson.querySelectorAll('.word')];
    const before = words[0].textContent;
    words[0].textContent = words[2].textContent;
    words[2].textContent = before;
    const cat = document.getElementById('ropeCaption');
    const swapped = words[0].textContent === '狗';
    cat.textContent = swapped ? '现在：狗在前，猫在后。同一批词，位置变了，意思也变了。' : '现在：猫在前，狗在后。RoPE 会把这种位置关系带进注意力。';
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => render(index));
  tab.addEventListener('keydown', event => {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;
    else return;
    event.preventDefault();
    render(nextIndex);
    tabs[nextIndex].focus();
  });
});
render(0);

document.getElementById("upgrade-static-fallback").hidden = true;
};
