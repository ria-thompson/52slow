/* One motion clock, independent of viewport width and CSS animation timing. */
(function (global) {
  const SPEED = 28; // CSS pixels per second
  const MAX_STEP = 64;
  function advance(offset, elapsed, width) {
    return width > 0 ? (offset + SPEED * Math.min(MAX_STEP, Math.max(0, elapsed)) / 1000) % width : 0;
  }

  function createTicker(track, container) {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let values = [], row, repeatWidth = 0, offset = 0, previous = null, frame = null;
    function paint() {
      track.style.transform = 'translate3d(' + (-offset) + 'px,0,0)';
    }
    function pause() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      previous = null;
    }
    function tick(now) {
      frame = null;
      if (document.hidden || motion.matches || !repeatWidth) return pause();
      if (previous !== null) offset = advance(offset, now - previous, repeatWidth);
      previous = now;
      paint();
      frame = requestAnimationFrame(tick);
    }
    function wake() {
      if (motion.matches) {
        pause();
        offset = 0;
        paint();
      } else if (!document.hidden && repeatWidth && frame === null) {
        previous = null;
        frame = requestAnimationFrame(tick);
      }
    }
    function appendPair() {
      for (const value of values) {
        const span = document.createElement('span');
        span.textContent = value;
        row.append(span);
      }
    }
    function fit() {
      if (!row) return;
      const required = container.clientWidth + 96;
      let width = row.getBoundingClientRect().width;
      if (!width) { repeatWidth = 0; pause(); return; }
      if (width < required) {
        track.children[1]?.remove();
        while (width < required && row.children.length < 128) {
          appendPair();
          width = row.getBoundingClientRect().width;
        }
      }
      if (track.children.length !== 2) track.append(row.cloneNode(true));
      repeatWidth = width;
      offset %= repeatWidth;
      paint();
      track.dataset.ready = 'true';
      wake();
    }
    function setText(label, stamp) {
      if (values[0] === label && values[1] === stamp) return;
      values = [label, stamp];
      row = document.createElement('div');
      for (let i = 0; i < 6; i++) appendPair();
      track.replaceChildren(row);
      container.setAttribute('aria-label', label + ' — ' + stamp);
      fit();
    }
    if (motion.addEventListener) motion.addEventListener('change', wake);
    else motion.addListener(wake);
    return {setText, fit, pause, wake};
  }
  const api = {advance, createTicker};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.SlowTicker = api;
})(typeof window !== 'undefined' ? window : globalThis);
