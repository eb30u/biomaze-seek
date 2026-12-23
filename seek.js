(() => {
  'use strict';

  const STEP = 5;
  const held = new Map();

  function visibleArea(video) {
    if (!video.readyState || video.error || !video.duration) return 0;
    if (video.checkVisibility && !video.checkVisibility({
      checkOpacity: true, checkVisibilityCSS: true
    })) return 0;

    const r = video.getBoundingClientRect();
    const width = Math.min(innerWidth, r.right) - Math.max(0, r.left);
    const height = Math.min(innerHeight, r.bottom) - Math.max(0, r.top);
    return Math.max(0, width) * Math.max(0, height);
  }

  function findPlayer() {
    let best;
    let highest = 0;
    function scan(root) {
      for (const video of root.querySelectorAll('video')) {
        if (!Number.isFinite(video.duration) && !video.seekable.length) continue;
        const score = visibleArea(video) * (video.paused ? 1 : 4);
        if (score > highest) {
          best = video;
          highest = score;
        }
      }
      // Look inside custom players when there is no ordinary video.
      if (!best) {
        for (const element of root.querySelectorAll('*')) {
          if (element.shadowRoot) scan(element.shadowRoot);
        }
      }
    }
    scan(document);
    return best;
  }

  function seek(video, delta) {
    let start = 0;
    let end = video.duration;
    if (!Number.isFinite(end)) {
      const ranges = video.seekable;
      if (!ranges.length) return false;
      start = ranges.start(0);
      end = ranges.end(ranges.length - 1);
    }
    video.currentTime = Math.max(start, Math.min(end, video.currentTime + delta));
    return true;
  }

  function handle(event) {
    const button = event.button;
    if (button !== 3 && button !== 4) return;

    // Seek once on press and cancel the browser's navigation on release.
    if (event.type === 'mousedown') {
      held.delete(button);
      const video = findPlayer();
      if (!video || !seek(video, button === 3 ? -STEP : STEP)) return;
      held.set(button, event.timeStamp);
    } else {
      if (!held.has(button)) return;
      if (event.type === 'mouseup') {
        const press = held.get(button);
        setTimeout(() => {
          if (held.get(button) === press) held.delete(button);
        }, 0);
      }
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  window.addEventListener('blur', () => held.clear());
  for (const name of ['mousedown', 'mouseup', 'auxclick']) {
    window.addEventListener(name, handle, true);
  }
})();
