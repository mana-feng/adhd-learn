/* 线性回归四个算例图：无脚本时仍显示可读的算例帧。 */
(() => {
  'use strict';

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const fmt = (x, n = 2) => (Math.abs(x) < 0.5 * 10 ** -n ? 0 : x).toFixed(n).replace('-', '−');
  const signed = x => (x >= 0.05 ? '+' : '') + fmt(x, 1);
  const smooth = (a, b, t) => a + (b - a) * (1 - Math.cos(Math.PI * clamp(t, 0, 1))) / 2;

  function renderPredict(f, x) {
    const width = 552 * (3 * x) / 26;
    const prediction = 3 * x + 14;
    const base = 44 + 552 * 14 / 26;
    f.text('x1', fmt(x, 1));
    f.text('term1', fmt(3 * x, 1));
    f.text('prediction', fmt(prediction, 1));
    f.set('bar', { width });
    f.set('bar-label', { x: base + width / 2, visibility: width < 36 ? 'hidden' : 'visible' });
    f.set('pointer', { x1: base + width, x2: base + width });
    f.text('pointer-label', `ŷ = ${fmt(prediction, 1)}`);
    f.set('pointer-label', { x: clamp(base + width, 44, 586) });
    return `特征一 = ${fmt(x, 1)}；预测 ŷ = ${fmt(prediction, 1)}`;
  }

  function renderMse(f, alpha) {
    const y = value => 204 - (value - 16) * 11.375;
    const fit = x => (5 + 5 * alpha) * x + 17 - 7 * alpha;
    f.set('fit', { y1: y(fit(1 + (52 - 148) / 142)), y2: y(fit(1 + (386 - 148) / 142)) });
    const residuals = [2 * alpha, -3 * alpha];
    residuals.forEach((r, j) => {
      const i = j + 1;
      const actualY = y(j === 0 ? 22 : 27);
      const predY = y(fit(i));
      const size = Math.abs(predY - actualY);
      f.set(`sq${i}`, { x: j === 0 ? 148 - size : 290, y: Math.min(actualY, predY), width: size, height: size });
      f.set(`res${i}`, { y2: predY });
      f.set(`pred${i}`, { cy: predY });
      f.text(`r${i}`, signed(r));
      f.text(`sqval${i}`, fmt(r ** 2));
      f.set(`bar${i}`, { width: 191 * r ** 2 / 13 });
      for (const name of [`sq${i}`, `res${i}`, `bar${i}`]) {
        f.nodes[name].classList.toggle('blue', r >= 0);
        f.nodes[name].classList.toggle('red', r < 0);
      }
    });
    const [a, b] = residuals;
    const loss = (a ** 2 + b ** 2) / 2;
    f.text('sum', `L = (${fmt(a ** 2)} + ${fmt(b ** 2)}) ÷ 2`);
    f.text('loss', `MSE = ${fmt(loss)}`);
    f.set('lossbar', { width: 191 * loss / 10 });
    return `残差 ${signed(a)}、${signed(b)}；MSE = ${fmt(loss)}`;
  }

  function gdAt(k) {
    const decay = 0.9 ** k;
    return { w: 3 + 1.2 * (1 - decay), b: 1 + 0.6 * (1 - decay), r: 3 * decay, loss: 9 * decay ** 2 };
  }

  function renderGd(f, k) {
    const coords = ({ w, b }) => [52 + (w - 2.8) * 150, 203 - (b - 0.8) * 150];
    const old = gdAt(k - 1);
    const now = gdAt(k);
    const [x1, y1] = coords(old);
    const [x2, y2] = coords(now);
    f.trace('history', Array.from({ length: k + 1 }, (_, i) => coords(gdAt(i))));
    f.set('vector', { x1, y1, x2, y2 });
    f.set('current', { cx: x2, cy: y2 });
    f.text('step-title', `第 ${k - 1} → ${k} 步：用同一份旧残差`);
    f.text('w', `${fmt(old.w)} → ${fmt(now.w)}`);
    f.text('b', `${fmt(old.b)} → ${fmt(now.b)}`);
    f.text('pred', fmt(10 - old.r));
    f.text('old-r', `r = ${fmt(old.r)}`);
    f.text('loss', `L = ${fmt(old.loss)}`);
    f.text('gw', `∂L/∂w = ${fmt(-4 * old.r)}`);
    f.text('gb', `∂L/∂b = ${fmt(-2 * old.r)}`);
    f.text('summary', `更新后 ŷ = ${fmt(10 - now.r)}；L = ${fmt(old.loss)} → ${fmt(now.loss)}`);
    return `第 ${k} 步；损失 ${fmt(old.loss)} → ${fmt(now.loss)}`;
  }

  function scalePath(steps, center, eta, curvature) {
    const points = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = center - 108 * (1 - eta) ** i;
      const y = 173 - 108 * 0.32 * (1 - eta * curvature) ** i;
      if (y < 107 || y > 239) {
        const [lastX, lastY] = points.at(-1);
        const wall = clamp(y, 107, 239);
        points.push([lastX + (x - lastX) * (wall - lastY) / (y - lastY), wall]);
        break; // 裁到图框交点，不把发散点伪装成真实迭代点。
      }
      points.push([x, y]);
    }
    return points;
  }

  function renderScale(f, k) {
    for (const [name, center, rate, curvature] of [
      ['div', 164, 0.088, 25], ['raw', 164, 0.068, 25], ['std', 476, 0.35, 1],
    ]) {
      const points = scalePath(k, center, rate, curvature);
      const [cx, cy] = points.at(-1);
      f.trace(name, points);
      f.set(`${name}-point`, { cx, cy });
    }
    return `演示第 ${k} 步；x = 5 → 0，x = 9 → +2`;
  }

  const demos = {
    predict: {
      render: renderPredict,
      sample: t => 2 + 1.5 * Math.sin(2 * Math.PI * t / 6800),
      paths: [['flow-1', 'pulse-1'], ['flow-2', 'pulse-2'], ['flow-3', 'pulse-3'], ['flow-out', 'pulse-out']],
      progress: (t, j) => {
        const p = (t % 1500) / 1500;
        return j < 3 ? (p * 2 - j * 0.08) : (p - 0.61) / 0.32;
      },
    },
    mse: {
      render: renderMse,
      sample(t) {
        const p = t % 7800;
        if (p < 1100) return 1;
        if (p < 2900) return smooth(1, 0, (p - 1100) / 1800);
        if (p < 3900) return 0;
        if (p < 5600) return smooth(0, -0.7, (p - 3900) / 1700);
        return smooth(-0.7, 1, (p - 5600) / 2200);
      },
    },
    gd: {
      render: renderGd,
      sample: t => Math.min(15, 1 + Math.floor((t % (16 * 1150)) / 1150)),
      paths: [['back-w', 'pulse-w'], ['back-b', 'pulse-b']],
      progress: t => ((t % (16 * 1150)) / 1150 >= 15 ? 2 : ((t % 1150) - 200) / 650),
    },
    scale: { render: renderScale, sample: t => Math.min(12, Math.floor((t % (15 * 560)) / 560)) },
  };

  function setup(figure) {
    const demo = demos[figure.dataset.ml03Anim];
    if (!demo || figure.hasAttribute('data-ml03-ready')) return;
    const nodes = Object.fromEntries(Array.from(figure.querySelectorAll('[data-role]'), el => [el.dataset.role, el]));
    const slider = nodes.slider;
    const play = figure.querySelector('.ml03-play');
    const step = figure.querySelector('.ml03-step');
    const reset = figure.querySelector('.ml03-reset');
    const controls = figure.querySelector('.ml03-controls');
    const min = Number(slider.min);
    const max = Number(slider.max);
    const interval = Number(slider.step);
    const initial = slider.valueAsNumber;
    const f = {
      nodes,
      text: (name, value) => { if (nodes[name].textContent !== value) nodes[name].textContent = value; },
      set(name, attrs) {
        for (const [key, value] of Object.entries(attrs)) nodes[name].setAttribute(key, value);
      },
      trace(name, points) { this.set(name, { points: points.map(pair => pair.join(',')).join(' ') }); },
    };
    const flows = (demo.paths || []).map(([p, dot]) => ({ p: nodes[p], dot, length: nodes[p].getTotalLength() }));
    let visible = false;
    let playing = !motion.matches && 'IntersectionObserver' in window;
    let frame = null;
    let started = null;
    let last = null;

    function draw(x) {
      const quantized = clamp(Number((min + Math.round((x - min) / interval) * interval).toFixed(8)), min, max);
      if (last !== quantized) {
        slider.value = quantized;
        f.text('readout', demo.render(f, quantized));
        last = quantized;
      }
      if (step) step.disabled = quantized >= max;
    }

    function pulses(t) {
      flows.forEach(({ p, dot, length }, i) => {
        const progress = t === null ? -1 : demo.progress(t, i);
        if (progress < 0 || progress > 1) {
          f.set(dot, { visibility: 'hidden' });
        } else {
          const point = p.getPointAtLength(progress * length);
          f.set(dot, { visibility: 'visible', cx: point.x, cy: point.y });
        }
      });
    }

    function tick(now) {
      frame = null;
      if (!playing || !visible || document.hidden) return;
      if (started === null) started = now;
      const t = now - started;
      draw(demo.sample(t));
      pulses(t);
      frame = window.requestAnimationFrame(tick);
    }

    function sync() {
      play.textContent = playing ? '暂停' : '播放';
      play.setAttribute('aria-pressed', String(playing));
      nodes.readout.setAttribute('aria-live', playing && visible && !document.hidden ? 'off' : 'polite');
      if (playing && visible && !document.hidden) {
        if (frame === null) frame = window.requestAnimationFrame(tick);
      } else {
        if (frame !== null) window.cancelAnimationFrame(frame);
        frame = null;
        started = null;
        pulses(null);
      }
    }

    play.addEventListener('click', () => { playing = !playing; sync(); });
    slider.addEventListener('input', () => { playing = false; sync(); draw(slider.valueAsNumber); });
    reset.addEventListener('click', () => { playing = false; sync(); draw(initial); });
    if (step) step.addEventListener('click', () => { playing = false; sync(); draw(last + 1); });
    motion.addEventListener('change', event => {
      if (event.matches) { playing = false; sync(); draw(initial); }
    });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }, { threshold: 0.12 });
      observer.observe(figure);
    } else {
      visible = true;
    }
    draw(initial);
    sync();
    figure.setAttribute('data-ml03-ready', '');
    controls.hidden = false;
  }

  function start() { document.querySelectorAll('[data-ml03-anim]').forEach(setup); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
