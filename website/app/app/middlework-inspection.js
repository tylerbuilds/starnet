/* Room labels are an inspection of existing geometry, never an input to work.
   No frame loop: refresh only on pointer, focus or appearance events. */
'use strict';
(() => {
  function mount() {
    const wrap = document.getElementById('stage-wrap');
    if (!wrap) return;
    const reveal = document.createElement('div');
    reveal.id = 'mw-room-reveal'; reveal.hidden = true;
    reveal.setAttribute('role', 'status'); reveal.setAttribute('aria-live', 'polite'); reveal.setAttribute('aria-atomic', 'true');
    const name = document.createElement('strong'), detail = document.createElement('span');
    reveal.append(name, detail); wrap.appendChild(reveal);
    const help = document.createElement('span');
    help.id = 'mw-room-help'; help.className = 'mw-inspection-help';
    help.textContent = 'Drag to pan, pinch to zoom, or tap a room to reveal its name. With a keyboard, inspect rooms with Left and Right arrows. Press Enter to view the room, or Escape to hide its name.';
    wrap.appendChild(help);
    const active = () => typeof HearthsteadRealm !== 'undefined' && HearthsteadRealm.active();
    const rooms = () => typeof App !== 'undefined' && App.station()
      ? Object.values(App.station().serialize().rooms).map(r => ({ id: r.id, name: r.name, kind: r.kind })) : [];
    let selected = null, canvas = null, controller = null, original = null, down = null, key = '';
    function show(room) {
      if (!active() || !room) { reveal.hidden = true; key = ''; return; }
      const themed = HearthsteadRealm.room(room.kind);
      const next = [room.id, room.name, themed.label].join('|');
      if (key !== next) {
        name.textContent = room.name || themed.label;
        detail.textContent = themed.label + ' · ' + themed.description;
        key = next;
      }
      reveal.hidden = false;
    }
    function attributes() {
      if (!canvas) return;
      if (active()) {
        canvas.tabIndex = 0;
        canvas.setAttribute('aria-label', 'Middlework world — inspect rooms');
        canvas.setAttribute('aria-describedby', [...new Set(((original['aria-describedby'] || '') + ' ' + help.id).trim().split(/\s+/))].join(' '));
        canvas.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight Enter Escape');
      } else {
        for (const [attr, value] of Object.entries(original)) {
          if (value == null) canvas.removeAttribute(attr); else canvas.setAttribute(attr, value);
        }
      }
    }
    function attach() {
      const next = document.getElementById('stage');
      if (next === canvas) return;
      if (controller) controller.abort();
      canvas = next; down = null; if (!canvas) return;
      controller = new AbortController(); const opts = { signal: controller.signal };
      // Native recovery copies attributes from the old canvas. Keep the first
      // true native snapshot rather than treating our copied labels as native.
      if (!original) original = Object.fromEntries(['tabindex', 'aria-label', 'aria-describedby', 'aria-keyshortcuts'].map(a => [a, canvas.getAttribute(a)]));
      attributes();
      const under = e => typeof World !== 'undefined' && World.roomInspectionAt ? World.roomInspectionAt(e.clientX, e.clientY) : null;
      canvas.addEventListener('mousemove', e => { if (!down) show(under(e)); }, opts);
      canvas.addEventListener('mouseleave', () => { down = null; show(selected); }, opts);
      canvas.addEventListener('mousedown', e => { down = { x: e.clientX, y: e.clientY }; }, opts);
      canvas.addEventListener('mouseup', e => {
        if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 4) { selected = under(e); show(selected); }
        down = null;
      }, opts);
      canvas.addEventListener('focus', () => { if (active()) { selected = selected || rooms()[0]; show(selected); } }, opts);
      canvas.addEventListener('blur', () => { down = null; show(null); }, opts);
      canvas.addEventListener('keydown', e => {
        if (!active() || e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight','Home','End','Enter','Escape'].includes(e.key)) return;
        const list = rooms(); if (!list.length) return;
        e.preventDefault(); e.stopPropagation();
        if (e.key === 'Escape') { selected = null; show(null); return; }
        let index = Math.max(0, list.findIndex(r => selected && r.id === selected.id));
        if (e.key === 'ArrowLeft') index = (index + list.length - 1) % list.length;
        if (e.key === 'ArrowRight') index = (index + 1) % list.length;
        if (e.key === 'Home') index = 0;
        if (e.key === 'End') index = list.length - 1;
        selected = list[index]; show(selected);
        if (e.key === 'Enter') World.frameReviewRoom(selected.id, true);
      }, opts);
    }
    document.addEventListener('hearthstead:realm', () => { selected = null; show(null); attributes(); });
    document.addEventListener('hearthstead:world-ready', () => { selected = null; show(null); attach(); });
    new MutationObserver(attach).observe(wrap, { childList: true });
    attach();
  }
  document.addEventListener('DOMContentLoaded', mount, { once: true });
})();
