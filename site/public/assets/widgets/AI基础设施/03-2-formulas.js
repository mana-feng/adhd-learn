/* AI 基础设施 03-2：时间下界折线、有效带宽反比例曲线。 */
(() => {
  'use strict';

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const smooth = (a, b, p) => a + (b - a) * (1 - Math.cos(Math.PI * p)) / 2;
  const originX = 60;
  const originY = 224;
  const memoryTime = 60; // 6 MB / (100 GB/s)，换算为 μs。
  const bwAt = time => 6000 / time; // 6 MB / t，t 用 μs，结果用 GB/s。
  const boundX = work => originX + 3 * work;
  const boundY = time => originY - 1.5 * time;
  const bwX = time => originX + 2.4 * time;
  const bwY = bw => originY - 1.8 * bw;
  const point = t => `${bwX(t).toFixed(3)},${bwY(bwAt(t)).toFixed(3)}`;
  const samples = Array.from({ length: 46 }, (_, index) => point(memoryTime + 2 * index));
  const trace = t => {
    const i = Math.floor((t - memoryTime) / 2);
    const last = memoryTime + 2 * i;
    return `M${samples.slice(0, i + 1).join(' L')}${t > last ? ` L${point(t)}` : ''}`;
  };

  const demos = {
    bound: {
      geometry({ attr, line }, work) {
        const x = boundX(work);
        const yMem = boundY(memoryTime);
        // 本例固定 P = 1 TFLOP/s；work 的 MFLOP 数值恰好等于计算下界的 μs 数值。
        const yComp = boundY(work);
        const yBound = Math.min(yMem, yComp);
        const start = `${originX},${yMem}`;
        const bend = work > memoryTime ? ` ${boundX(memoryTime)},${yMem}` : '';
        attr('active-trace', { points: `${start}${bend} ${x},${yBound}` });
        line('cursor-x', x, originY, x, yBound);
        line('cursor-y', originX, yBound, x, yBound);
        line('gap-line', x, yMem, x, yComp);
        attr('dot-mem', { cx: x });
        attr('dot-comp', { cx: x, cy: yComp });
        attr('dot-max', { cx: x, cy: yBound });
        attr('y-marker', { cy: yBound });
      },
      read({ nodes, text }, work) {
        const bound = Math.max(memoryTime, work);
        const intensity = `${work % 3 === 0 ? '=' : '≈'} ${(work / 6).toFixed(2)}`;
        const cap = work * 1000 / bound;
        const [tone, label, short] = work < memoryTime ? ['blue', '搬运下界更紧（带宽受限）', '搬运下界更紧']
          : work > memoryTime ? ['green', '计算下界更紧（计算受限）', '计算下界更紧']
            : ['amber', '两项相等（拐点 I = 10）', '两项下界相等'];
        text('f-val', `F = ${work} MFLOP`);
        text('i-val', `I ${intensity} FLOP/B`);
        text('tcomp-label', `计算 F/P = ${work} μs`);
        text('tmin-num', `tₘᵢₙ = ${bound} μs`);
        text('perf-cap', `理想上限 ${cap === 1000 ? '= 1,000' : `≈ ${cap.toFixed(1)}`} GFLOP/s`);
        text('regime-text', label);
        for (const color of ['blue', 'green', 'amber']) {
          nodes['regime-box'].classList.toggle(color, color === tone);
          nodes['regime-text'].classList.toggle(`${color}-fill`, color === tone);
        }
        text('readout', `F = ${work} MFLOP；I ${intensity} FLOP/B；tₘᵢₙ = ${bound} μs（${short}）`);
      },
      sample(elapsed) {
        const p = elapsed % 9600;
        if (p < 2400) return smooth(1, 60, p / 2400);
        if (p < 3600) return 60;
        if (p < 5800) return smooth(60, 120, (p - 3600) / 2200);
        if (p < 7000) return 120;
        if (p < 8400) return smooth(120, 1, (p - 7000) / 1400);
        return 1;
      },
    },
    bandwidth: {
      geometry({ attr, line }, time) {
        const x = bwX(time);
        const y = bwY(bwAt(time));
        attr('area-rect', { y, width: x - originX, height: originY - y });
        attr('area-label', { x: (x + originX) / 2, y: (y + originY) / 2 + 5 });
        attr('bw-trace', { d: trace(time) });
        line('gap-bw', x, bwY(bwAt(memoryTime)), x, y);
        line('bw-cursor-x', x, y, x, originY);
        line('bw-cursor-y', originX, y, x, y);
        attr('dot-bw', { cx: x, cy: y });
        attr('bw-y-marker', { cy: y });
      },
      read({ text }, time) {
        const bw = bwAt(time);
        const extra = time - memoryTime;
        const display = bw.toFixed(1);
        const ratio = (100 * bw / bwAt(memoryTime)).toFixed(1);
        text('t-sec', `t = ${(time / 1e6).toFixed(6)} s`);
        text('bw-expr', `6 MB ÷ ${time} μs`);
        text('bw-num', `${Number(display) === bw ? '=' : '≈'} ${display} GB/s`);
        text('ratio-text', extra === 0 ? '达理想下界（100%）' : `演示上限的 ${ratio}%`);
        text('overhead-text', `比下界多 ${extra} μs`);
        text('readout', `Q = 6 MB；t = ${time} μs → 有效带宽 ${display} GB/s（演示上限的 ${ratio}%）`);
      },
      sample(elapsed) {
        const p = elapsed % 9000;
        if (p < 1700) return smooth(100, 60, p / 1700);
        if (p < 2800) return 60;
        if (p < 4800) return smooth(60, 120, (p - 2800) / 2000);
        if (p < 5900) return 120;
        if (p < 6800) return smooth(120, 150, (p - 5900) / 900);
        if (p < 7900) return smooth(150, 100, (p - 6800) / 1100);
        return 100;
      },
    },
  };

  function setup(figure) {
    const demo = demos[figure.dataset.infra032Anim];
    if (!demo || figure.hasAttribute('data-infra032-ready')) return;
    const nodes = Object.fromEntries(Array.from(figure.querySelectorAll('[data-role]'), el => [el.dataset.role, el]));
    const { slider, readout } = nodes;
    const play = figure.querySelector('.infra032-play');
    const reset = figure.querySelector('.infra032-reset');
    const controls = figure.querySelector('.infra032-controls');
    const min = Number(slider.min);
    const max = Number(slider.max);
    const initial = slider.valueAsNumber;
    const observe = 'IntersectionObserver' in window;
    let visible = !observe;
    let playing = false;
    let frame = null;
    let lastFrame = null;
    let elapsed = 0;
    let lastValue = NaN;
    let lastDisplay = NaN;
    const tools = {
      nodes,
      text(name, value) { if (nodes[name].textContent !== value) nodes[name].textContent = value; },
      attr(name, attrs) { for (const [key, value] of Object.entries(attrs)) nodes[name].setAttribute(key, value); },
      line(name, x1, y1, x2, y2) { tools.attr(name, { x1, y1, x2, y2 }); },
    };

    function draw(value) {
      const next = clamp(value, min, max);
      if (next === lastValue) return;
      demo.geometry(tools, next);
      const display = Math.round(next);
      if (display !== lastDisplay) {
        slider.valueAsNumber = display;
        demo.read(tools, display);
        lastDisplay = display;
      }
      lastValue = next;
    }

    function tick(now) {
      frame = null;
      if (!playing || !visible || document.hidden) return;
      if (lastFrame !== null) elapsed += now - lastFrame;
      lastFrame = now;
      const value = demo.sample(elapsed);
      draw(motion.matches ? Math.round(value) : value);
      frame = window.requestAnimationFrame(tick);
    }

    function sync() {
      play.textContent = playing ? '暂停' : '播放';
      play.setAttribute('aria-pressed', String(playing));
      const active = playing && visible && !document.hidden;
      readout.setAttribute('aria-live', active ? 'off' : 'polite');
      if (active) {
        if (frame === null) frame = window.requestAnimationFrame(tick);
      } else {
        if (frame !== null) window.cancelAnimationFrame(frame);
        frame = lastFrame = null;
      }
    }

    function select(value) {
      playing = false;
      elapsed = 0;
      sync();
      draw(value);
    }

    play.addEventListener('click', () => { playing = !playing; sync(); });
    slider.addEventListener('input', () => select(slider.valueAsNumber));
    reset.addEventListener('click', () => select(initial));
    figure.querySelectorAll('[data-preset]').forEach(button => button.addEventListener('click', () => select(Number(button.dataset.preset))));
    motion.addEventListener('change', event => { if (event.matches) select(initial); });
    document.addEventListener('visibilitychange', sync);
    if (observe) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.12;
        sync();
      }, { threshold: 0.12 }).observe(figure);
    }
    draw(initial);
    sync();
    figure.setAttribute('data-infra032-ready', '');
    controls.hidden = false;
  }

  const start = () => document.querySelectorAll('[data-infra032-anim]').forEach(setup);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
