/* ML 03a 的五个小实验（拆成 03a-1…4 后，每页只放其中几个；不在本页的会跳过）。 */
(function () {
  'use strict';
  const sigmoid = z => 1 / (1 + Math.exp(-z));
  const orders = [
    { name: '样本 1', x: [2, 0, 1], label: 0 },
    { name: '样本 2', x: [4, 6, 1], label: 1 },
    { name: '样本 3', x: [3, 2, 1], label: 1 }
  ];
  const initial = [0.8, 0.5, -4];
  const score = (x, params) => x.reduce((sum, value, j) => sum + value * params[j], 0);
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const predicted = orders.map(order => sigmoid(score(order.x, initial)));
  const gradient = initial.map((_, j) =>
    mean(orders.map((order, i) => (predicted[i] - order.label) * order.x[j])));
  const loss = params => mean(orders.map(order => {
    const z = score(order.x, params);
    return Math.log1p(Math.exp(order.label ? -z : z));
  }));
  const initialLoss = loss(initial);
  const fixed = (number, digits = 2) => number.toFixed(digits).replace('-', '−');

  function lab(name, calculate) {
    const group = document.querySelector('[data-03a-lab="' + name + '"]');
    if (!group) return; // 拆页后每个子页只放了其中几个小实验
    const output = group.querySelector('output');
    const update = () => { output.textContent = calculate(); };
    group.addEventListener('input', update);
    update();
  }

  lab('sigmoid', () => {
    const z = document.getElementById('lr-z').valueAsNumber;
    const p = sigmoid(z);
    return 'z = ' + fixed(z, 1) + ' → 1 ÷ (1 + ' + fixed(Math.exp(-z), 4)
      + ') ≈ ' + fixed(p, 4) + '（' + fixed(p * 100) + '%）';
  });

  lab('threshold', () => {
    const threshold = document.getElementById('lr-threshold').valueAsNumber;
    let fp = 0;
    let fn = 0;
    const decisions = orders.map((order, i) => {
      const late = predicted[i] >= threshold;
      if (late && order.label === 0) fp++;
      if (!late && order.label === 1) fn++;
      return order.name + (late ? ' 判 1' : ' 判 0');
    });
    return ['阈值 ' + fixed(threshold), ...decisions, '漏报 ' + fn + '，误报 ' + fp].join(' · ');
  });

  lab('bce', () => {
    const p = document.getElementById('lr-p').valueAsNumber;
    const y = Number(document.getElementById('lr-y').value);
    const q = y === 1 ? p : 1 - p;
    return 'p̂ = ' + fixed(p) + ' · q = ' + fixed(q) + ' · −ln(q) ≈ ' + fixed(-Math.log(q), 4);
  });

  lab('descent', () => {
    const rate = document.getElementById('lr-rate').valueAsNumber;
    const next = 2 - rate * 4;
    const height = next * next;
    const cx = 180 + 48 * next;
    const cy = 146 - 14 * height;
    const dot = document.getElementById('lr-descent-dot');
    const line = document.getElementById('lr-descent-line');
    dot.setAttribute('cx', cx);
    dot.setAttribute('cy', cy);
    line.setAttribute('x2', cx);
    line.setAttribute('y2', cy);
    return '2 − ' + fixed(rate) + ' × 4 = ' + fixed(next) + ' · 高度 4.00 → ' + fixed(height);
  });

  lab('batch', () => {
    const rate = document.getElementById('lr-batch-rate').valueAsNumber;
    const next = initial.map((param, j) => param - rate * gradient[j]);
    return 'η = ' + fixed(rate) + ' · 新参数 (' + next.map(value => fixed(value, 4)).join(', ')
      + ') · 平均损失 ' + fixed(initialLoss, 4) + ' → ' + fixed(loss(next), 4);
  });
})();
