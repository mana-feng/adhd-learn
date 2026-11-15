(() => {
  'use strict';

  const initialized = Symbol.for('adhd-learn.lesson-scroll-progress');

  function init() {
    const bar = document.getElementById('scrollbar');
    if (!bar || bar[initialized]) return;
    bar[initialized] = true;

    const root = document.documentElement;
    let lastWidth;

    function update() {
      const scrollRange = root.scrollHeight - root.clientHeight;
      const fraction = scrollRange > 0 ? root.scrollTop / scrollRange : 0;
      const width = Math.max(0, Math.min(1, fraction)) * 100 + '%';

      if (width !== lastWidth) {
        bar.style.width = width;
        lastWidth = width;
      }
    }

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('pageshow', update);

    if (typeof window.ResizeObserver === 'function') {
      const observer = new window.ResizeObserver(update);
      // The progress bar is fixed. Observe document geometry so width writes
      // do not themselves trigger the observer.
      observer.observe(root);
      if (document.body) observer.observe(document.body);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
