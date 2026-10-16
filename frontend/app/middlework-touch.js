/* Touch uses the same native canvas camera and selection handlers as a mouse.
   No second picking, actor position, room geometry or operational state exists
   here. A pinch becomes the native anchored wheel gesture; a cancelled touch
   releases the native drag on window, never a selection on the canvas. */
'use strict';
(() => {
  function mount() {
    const wrap = document.getElementById('stage-wrap');
    if (!wrap || typeof PointerEvent === 'undefined') return;
    let canvas = null, controller = null, points = new Map(), start = null;
    let moved = false, multi = false, pinch = null;
    const mouse = (type, point, buttons = 0, target = canvas) => target && target.dispatchEvent(new MouseEvent(type, {
      bubbles: type !== 'mouseleave', cancelable: true, view: window,
      clientX: point ? point.x : 0, clientY: point ? point.y : 0,
      button: 0, buttons
    }));
    function release() {
      // Native mouseup on the canvas can open equipment. Cancellation must only
      // clear its existing drag; mouseleave also releases inspection/hover state.
      mouse('mouseup', null, 0, window);
      mouse('mouseleave', null);
    }
    function reset() {
      if (points.size) release();
      points.clear(); start = null; pinch = null; moved = false; multi = false;
    }
    function pair() {
      if (points.size !== 2) return null;
      const [a, b] = [...points.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
    }
    function attach() {
      const next = document.getElementById('stage');
      if (next === canvas) return;
      reset();
      if (controller) controller.abort();
      canvas = next;
      if (!canvas) return;
      controller = new AbortController();
      const options = { signal: controller.signal, passive: false };
      // This is the world surface, not a page scroll region. Sheets retain their
      // own native touch scrolling. Canvas recovery copies this style safely.
      canvas.style.touchAction = 'none';
      canvas.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'touch') return;
        event.preventDefault();
        try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
        const point = { x: event.clientX, y: event.clientY };
        points.set(event.pointerId, point);
        if (points.size === 1) {
          start = point; moved = false; multi = false;
          canvas.focus({ preventScroll: true });
          mouse('mousedown', point, 1);
        } else {
          // Never let the first finger of a pinch become an equipment tap.
          multi = true; release(); pinch = pair();
          if (pinch) mouse('mousedown', pinch, 1);
        }
      }, options);
      canvas.addEventListener('pointermove', event => {
        if (event.pointerType !== 'touch' || !points.has(event.pointerId)) return;
        event.preventDefault();
        const point = { x: event.clientX, y: event.clientY };
        points.set(event.pointerId, point);
        if (multi) {
          const nextPair = pair();
          if (pinch && nextPair && pinch.distance > 8 && nextPair.distance > 8) {
            const ratio = nextPair.distance / pinch.distance;
            canvas.dispatchEvent(new WheelEvent('wheel', {
              // Zoom about the old midpoint, then pan that point to the new
              // midpoint. Anchoring at the new midpoint would count its motion
              // twice when one finger moves and the other stays planted.
              bubbles: true, cancelable: true, clientX: pinch.x, clientY: pinch.y,
              deltaY: -Math.log(ratio) / 0.0015, deltaMode: 0
            }));
            mouse('mousemove', nextPair, 1);
          }
          pinch = nextPair;
        } else if (start) {
          moved = moved || Math.hypot(point.x - start.x, point.y - start.y) > 8;
          if (moved) mouse('mousemove', point, 1);
        }
      }, options);
      function end(event) {
        if (event.pointerType !== 'touch' || !points.has(event.pointerId)) return;
        event.preventDefault();
        const point = { x: event.clientX, y: event.clientY };
        if (event.type === 'pointerup' && !multi && !moved && start && Math.hypot(point.x - start.x, point.y - start.y) <= 8) {
          // Use the final tap position for native picking and the room-name
          // inspection, even with a little natural fingertip jitter.
          mouse('mousedown', point, 1);
          mouse('mouseup', point);
        } else release();
        points.delete(event.pointerId); pinch = null;
        if (!points.size) { start = null; multi = false; moved = false; }
      }
      canvas.addEventListener('pointerup', end, options);
      canvas.addEventListener('pointercancel', end, options);
      canvas.addEventListener('lostpointercapture', event => {
        if (points.has(event.pointerId)) reset();
      }, options);
    }
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
    document.addEventListener('middlework:sheet', reset);
    new MutationObserver(attach).observe(wrap, { childList: true });
    attach();
  }
  document.addEventListener('DOMContentLoaded', mount, { once: true });
})();
