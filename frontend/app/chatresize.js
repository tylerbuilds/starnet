/* STARNET — chatresize.js : draggable COMMS / stage divider.
   The station grid pins COMMS to a fixed width; this lets the Commander grab the seam on the
   panel's left edge and drag it LEFT to widen COMMS (the centre stage gives up the space) or
   RIGHT to shrink it. The width is a CSS var (--chat-w) the grid reads, persisted per machine.
   The stage canvas re-fits on its own — world.js observes #stage-wrap via ResizeObserver. */
'use strict';

(() => {
  const KEY = 'starnet.chatw';
  const THEME_KEY = 'hearthstead.comms.v1';
  const handle = document.getElementById('comms-resizer');
  const game = document.getElementById('screen-game');
  if (!handle || !game) return;
  const panel = document.getElementById('chat-panel');
  const themed = () => /^(hearthstead|orthanc)$/.test(document.documentElement.dataset.skin || '');
  const phone = () => document.documentElement.classList.contains('mw-phone') ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(max-width:760px), (max-width:1000px) and (max-height:540px) and (pointer:coarse)').matches && !document.body.classList.contains('hud-mode'));
  // A local appearance preference, separate from the native divider width. Returning to
  // Original restores the native value; no station, agent or conversation data is written.
  let themePrefs = { width: null, collapsed: false }, hasThemePref = false, nativeInline = '', wasThemed = false;
  try {
    const p = JSON.parse(localStorage.getItem(THEME_KEY) || 'null');
    if (p && typeof p === 'object' && !Array.isArray(p)) { hasThemePref = true; themePrefs = {
      width: Number.isFinite(p.width) && p.width >= 300 && p.width <= 2000 ? p.width : null,
      collapsed: p.collapsed === true
    }; }
  } catch (_) {}
  const saveTheme = () => { hasThemePref = true; try { localStorage.setItem(THEME_KEY, JSON.stringify(themePrefs)); } catch (_) {} };
  const collapse = panel && document.createElement('button');
  if (collapse) {
    collapse.id = 'comms-collapse'; collapse.type = 'button';
    collapse.setAttribute('aria-controls', 'chat-panel'); collapse.hidden = true;
    const head = panel.querySelector('h3 .h3-right') || panel.querySelector('h3');
    if (head) head.appendChild(collapse);
  }

  // Focus is temporary: never overwrite either saved divider width or the crew preference.
  const expand = document.getElementById('comms-expand');
  if (expand) expand.addEventListener('click', () => {
    const expanded = game.classList.toggle('comms-expanded');
    expand.textContent = expanded ? 'RESTORE' : 'EXPAND';
    expand.setAttribute('aria-pressed', String(expanded));
    expand.setAttribute('aria-label', expanded ? 'Restore station layout' : 'Expand conversation');
    // Existing canvas, overlays and logo trackers share this layout notification.
    window.dispatchEvent(new Event('resize'));
  });

  // All of these are VISUAL px, and so is --chat-w. The grid holds the cabinet at its designed
  // size regardless of TEXT SIZE (app.css `#screen-game.active` counter-zooms every frame
  // dimension), so the padding/gap/rail the seam has to clear no longer move with the zoom — and a
  // width the Commander dragged means the same thing at every text size instead of silently
  // meaning 45% more at HUGE.
  const LEFT_COL = 232, PAD = 11, GAP = 9, MIN = 300;
  const stageWrap = document.getElementById('stage-wrap');
  // COMMS may swallow the centre stage ENTIRELY (stage width → 0) — Commanders who don't want
  // to see the station while they work drag the seam all the way to the crew rail. The stage's
  // left edge is fixed by the grid, so the ceiling is everything right of it minus one gap;
  // world.js's resize() floors the canvas at 1px, so a zero-width stage is safe.
  function nativeMaxWidth() {
    const stageLeft = stageWrap ? stageWrap.getBoundingClientRect().left : LEFT_COL + PAD + GAP;
    return Math.max(MIN, window.innerWidth - PAD - GAP - stageLeft);
  }
  function themeEdges() {
    const box = game.getBoundingClientRect(), style = getComputedStyle(game);
    if (!box.width) return { right: window.innerWidth - 16, gap: 12 };
    const scale = game.offsetWidth ? box.width / game.offsetWidth : 1;
    return { right: box.right - (parseFloat(style.paddingRight) || PAD) * scale,
      gap: (parseFloat(style.columnGap) || GAP) * scale };
  }
  function maxWidth() {
    if (!themed()) return nativeMaxWidth();
    const edges = themeEdges();
    const left = (stageWrap && stageWrap.getBoundingClientRect().left) || LEFT_COL + 28;
    // The explicit native reading-focus button remains independent. A normal resize keeps
    // a useful world viewport, and the row layout below 861px ignores this column width.
    return Math.max(MIN, Math.min(560, edges.right - edges.gap - left - 320));
  }
  const clamp = w => {
    const value = Math.max(MIN, Math.min(maxWidth(), w));
    return themed() ? Math.round(value) : value;
  };
  function apply(w) {
    const value = clamp(w) + 'px';
    if (game.style.getPropertyValue('--chat-w') !== value) game.style.setProperty('--chat-w', value);
    if (themed()) {
      handle.setAttribute('aria-valuemin', String(MIN));
      handle.setAttribute('aria-valuemax', String(Math.round(maxWidth())));
      handle.setAttribute('aria-valuenow', String(clamp(w)));
      handle.setAttribute('aria-valuetext', clamp(w) + ' pixels wide');
    }
  }

  // restore a saved width (re-clamped to the current window)
  let legacyWidth = null;
  try { const s = parseInt(localStorage.getItem(KEY), 10); if (s > 0) legacyWidth = s; } catch (_) {}
  if (!themed() && legacyWidth && !phone()) apply(legacyWidth);
  nativeInline = legacyWidth ? (phone() ? legacyWidth : Math.max(MIN, Math.min(nativeMaxWidth(), legacyWidth))) + 'px' : game.style.getPropertyValue('--chat-w');
  const wantedWidth = () => themePrefs.width || (window.innerWidth > 1440 ? 380 : 340);

  let dragging = false, pendingW = null, moveRaf = 0;
  // A COMMS reading the newest line stays on it while the seam moves: re-wrapping at a new width
  // changes row heights, and the browser's scroll anchoring holds the TOP of the view still, so the
  // bottom drifted up to ~180px mid-drag. Pinned = at the bottom when the drag began.
  const log = document.getElementById('chat-log');
  let pinned = false;
  let collapsedScroll = null, collapsedPinned = false;
  const repin = () => { if (pinned && log) log.scrollTop = log.scrollHeight; };
  function syncCollapse() {
    const closed = themed() && themePrefs.collapsed && !phone();
    if (closed && !game.classList.contains('mw-comms-collapsed') && log) {
      collapsedScroll = log.scrollTop;
      collapsedPinned = log.scrollHeight - log.clientHeight - log.scrollTop <= 2;
    }
    game.classList.toggle('mw-comms-collapsed', closed);
    if (collapse) {
      collapse.hidden = !themed() || phone(); collapse.textContent = closed ? 'COMMS ‹' : 'Hide';
      collapse.setAttribute('aria-expanded', String(!closed));
      collapse.setAttribute('aria-label', closed ? 'Show conversation panel' : 'Collapse conversation panel');
      collapse.title = closed ? 'Show conversation panel' : 'Collapse conversation panel; your draft and messages stay here';
    }
    if (!closed && collapsedScroll != null && log) {
      const y = collapsedScroll, bottom = collapsedPinned; collapsedScroll = null;
      requestAnimationFrame(() => { log.scrollTop = bottom ? log.scrollHeight : y; });
    }
  }
  if (collapse) collapse.addEventListener('click', () => {
    if (!themed() || phone()) return;
    if (game.classList.contains('comms-expanded') && expand) expand.click();
    themePrefs.collapsed = !themePrefs.collapsed; saveTheme(); syncCollapse();
    window.dispatchEvent(new Event('resize'));
  });
  function syncRealm() {
    const active = themed();
    if (active && !wasThemed) {
      nativeInline = game.style.getPropertyValue('--chat-w') || nativeInline;
      if (!hasThemePref && legacyWidth) themePrefs.width = Math.max(MIN, Math.min(2000, legacyWidth));
    }
    if (!active && wasThemed) {
      if (nativeInline) game.style.setProperty('--chat-w', nativeInline);
      else game.style.removeProperty('--chat-w');
    }
    wasThemed = active;
    handle.tabIndex = active && !phone() ? 0 : -1;
    handle.title = active ? 'Resize conversation: drag, or use Left/Right arrows; Home for minimum, End for maximum, Enter to reset' : 'drag to resize COMMS';
    if (active) {
      handle.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight Home End Enter');
      if (!phone() && !game.classList.contains('comms-expanded')) apply(wantedWidth());
    } else {
      for (const attr of ['aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext','aria-keyshortcuts']) handle.removeAttribute(attr);
    }
    syncCollapse();
  }
  document.addEventListener('hearthstead:realm', syncRealm);
  document.addEventListener('middlework:mobile', () => {
    syncRealm();
    if (!phone() && !themed() && nativeInline) apply(parseFloat(nativeInline));
  });
  syncRealm();
  function persistWidth() {
    const cur = parseInt(game.style.getPropertyValue('--chat-w'), 10);
    if (themed()) { themePrefs.width = cur || null; saveTheme(); }
    else {
      nativeInline = game.style.getPropertyValue('--chat-w');
      legacyWidth = cur || null;
      try { if (cur) localStorage.setItem(KEY, cur); } catch (_) {}
    }
  }
  // coalesce to one width write per frame: pointermove can fire several times between paints, and each
  // write resizes the centre stage's canvas — batching to rAF keeps the resize cadence in step with paint.
  function flushMove() {
    moveRaf = 0;
    if (pendingW != null) { apply(pendingW); pendingW = null; repin(); }
  }
  function onMove(e) {
    if (!dragging) return;
    // COMMS right edge is the window edge minus padding; its width is that edge minus the cursor x.
    // clientX/innerWidth and --chat-w are all visual px now, so there is nothing to convert.
    pendingW = themed() ? themeEdges().right - e.clientX : (window.innerWidth - e.clientX) - PAD;
    if (!moveRaf) moveRaf = requestAnimationFrame(flushMove);
    e.preventDefault();
  }
  function onUp(e) {
    if (!dragging) return;
    dragging = false;
    if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
    if (pendingW != null) { apply(pendingW); pendingW = null; }   // land the final position the rAF hadn't flushed yet
    document.body.classList.remove('col-resizing');
    repin();   // rows that sat out the drag (app.css col-resizing) wrap to the final width now
    pinned = false;
    try { handle.releasePointerCapture(e.pointerId); } catch (_) {}
    persistWidth();
    try { if (typeof SFX === 'object' && SFX.click) SFX.click(); } catch (_) {}
  }
  handle.addEventListener('pointerdown', e => {
    if (phone()) return;
    if (themed() && (e.button !== 0 || game.classList.contains('mw-comms-collapsed'))) return;
    dragging = true;
    pinned = !!log && log.scrollHeight - log.clientHeight - log.scrollTop <= 2;
    document.body.classList.add('col-resizing');
    try { handle.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', onUp);
  handle.addEventListener('pointercancel', onUp);

  // double-click the seam to snap COMMS back to its default width
  function resetWidth() {
    if (themed()) {
      pinned = !!log && log.scrollHeight - log.clientHeight - log.scrollTop <= 2;
      themePrefs.width = null; legacyWidth = null; saveTheme(); apply(wantedWidth());
      repin(); pinned = false;
    }
    else {
      game.style.removeProperty('--chat-w'); nativeInline = ''; legacyWidth = null;
      try { localStorage.removeItem(KEY); } catch (_) {}
    }
    try { if (typeof SFX === 'object' && SFX.close) SFX.close(); } catch (_) {}
  }
  handle.addEventListener('dblclick', resetWidth);
  handle.addEventListener('keydown', e => {
    if (!themed() || phone() || !['ArrowLeft','ArrowRight','Home','End','Enter'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Enter') { resetWidth(); return; }
    pinned = !!log && log.scrollHeight - log.clientHeight - log.scrollTop <= 2;
    const current = parseInt(game.style.getPropertyValue('--chat-w'), 10) || wantedWidth();
    const step = e.shiftKey ? 48 : 16;
    apply(e.key === 'Home' ? MIN : e.key === 'End' ? maxWidth() : current + (e.key === 'ArrowLeft' ? step : -step));
    repin(); pinned = false; persistWidth();
  });

  // a shrinking window can leave a stored width too wide — re-clamp on resize
  window.addEventListener('resize', () => {
    if (phone()) return;
    if (game.classList.contains('comms-expanded')) return;
    if (themed()) { apply(wantedWidth()); return; }
    const cur = parseInt(getComputedStyle(game).getPropertyValue('--chat-w'), 10);
    if (cur) apply(cur);
  });
})();
