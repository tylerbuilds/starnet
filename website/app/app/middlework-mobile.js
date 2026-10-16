/* Phone presentation only: the existing world, Crew, conversation and tools keep
   their nodes, handlers and native state. No persisted mobile open/closed state. */
'use strict';
(function (root) {
  const QUERY = '(max-width:760px), (max-width:1000px) and (max-height:540px) and (pointer:coarse)';
  function createMobile(win, doc) {
    let phone = false, current = null, mounted = false, opener = null, raf = 0;
    let nav, backdrop, game, crewCount, lastCount = -1, commsScroll = null;
    const panels = {}, closeButtons = {}, launchers = {}, originalAttrs = new Map(), inertBefore = new Map();
    const relocated = [];
    const media = win.matchMedia(QUERY), html = doc.documentElement;
    const $ = id => doc.getElementById(id);
    const conversationId = () => {
      try { return win.Workstreams && typeof win.Workstreams.activeId === 'function' ? win.Workstreams.activeId() : null; }
      catch (_) { return null; }
    };
    const fire = (name, detail) => doc.dispatchEvent(new win.CustomEvent(name, { detail }));
    const visible = n => !!n && !n.hidden && (n.offsetWidth > 0 || n.offsetHeight > 0);
    const focus = n => { if (n && n.isConnected && typeof n.focus === 'function') { try { n.focus({ preventScroll: true }); } catch (_) { n.focus(); } } };
    function attrs(node, values) {
      for (const [key, value] of Object.entries(values)) {
        if (value == null) node.removeAttribute(key); else node.setAttribute(key, value);
      }
    }
    function restoreInert() {
      for (const [node, value] of inertBefore) node.inert = value;
      inertBefore.clear();
    }
    function blockBackground(panel) {
      // Native floating windows remain independent: a real dossier or workflow
      // opened by an existing control must still be able to receive focus.
      const nodes = [$('topbar'), $('stage-wrap'), nav, $('logo'), $('crew-resizer'), ...Object.values(panels)];
      for (const node of nodes) if (node && node !== panel) {
        inertBefore.set(node, !!node.inert); node.inert = true;
      }
    }
    function sheetEvent() { fire('middlework:sheet', { phone, open: current }); }
    function close(options) {
      const restoreFocus = !options || options.restoreFocus !== false;
      if (!current) return false;
      const name = current, panel = panels[name], target = opener || launchers[name];
      if (name === 'comms') commsScroll = { id: conversationId(), rows: ['chat-log','gc-log'].map($).filter(Boolean).map(node => ({
        node, y: node.scrollTop, bottom: node.scrollHeight - node.clientHeight - node.scrollTop <= 2
      })) };
      current = null; opener = null;
      restoreInert(); panel.classList.remove('mw-phone-sheet');
      attrs(panel, originalAttrs.get(panel));
      html.classList.remove('mw-phone-overlay'); html.removeAttribute('data-mw-sheet');
      backdrop.hidden = true;
      for (const key of Object.keys(launchers)) launchers[key].setAttribute('aria-expanded', 'false');
      sheetEvent();
      if (restoreFocus && phone) focus(target);
      return true;
    }
    function open(name) {
      if (!phone || !panels[name] || !game.classList.contains('active')) return false;
      if (current === name) return true;
      const target = doc.activeElement;
      close({ restoreFocus: false });
      current = name;
      opener = target && nav.contains(target) ? target : launchers[name];
      const panel = panels[name];
      originalAttrs.set(panel, Object.fromEntries(['role','aria-modal','aria-label','tabindex'].map(a => [a, panel.getAttribute(a)])));
      panel.classList.add('mw-phone-sheet');
      attrs(panel, { role: 'dialog', 'aria-modal': 'true', 'aria-label': name === 'crew' ? 'Crew and sessions' : name === 'comms' ? 'Conversation' : 'Station tools', tabindex: '-1' });
      html.classList.add('mw-phone-overlay'); html.setAttribute('data-mw-sheet', name);
      backdrop.hidden = false;
      blockBackground(panel);
      launchers[name].setAttribute('aria-expanded', 'true');
      updateViewport(); sheetEvent(); focus(closeButtons[name]);
      if (name === 'comms' && commsScroll) {
        const saved = commsScroll, id = conversationId();
        if (id != null && saved.id === id) win.requestAnimationFrame(() => {
          if (current === 'comms' && conversationId() === id) for (const row of saved.rows) row.node.scrollTop = row.bottom ? row.node.scrollHeight : row.y;
        });
        else commsScroll = null;
      }
      win.dispatchEvent(new win.Event('resize'));
      return true;
    }
    function updateCount() {
      if (!crewCount) return;
      const count = doc.querySelectorAll('#crew .crew-row[data-agent-id]').length;
      if (count === lastCount) return;
      lastCount = count; crewCount.textContent = String(count);
      launchers.crew.setAttribute('aria-label', 'Open crew and sessions, ' + count + ' agent' + (count === 1 ? '' : 's'));
    }
    function updateViewport() {
      raf = 0;
      if (!phone) return;
      const viewport = win.visualViewport;
      // Only sheets use the visual viewport. Keyboard movement never resizes or
      // replaces the canvas, and no camera or operational setting is touched.
      const height = Math.round(viewport ? viewport.height : win.innerHeight);
      html.classList.toggle('mw-phone-short', height < 540);
      html.style.setProperty('--mw-phone-vh', height + 'px');
      html.style.setProperty('--mw-phone-vtop', Math.round(viewport ? viewport.offsetTop : 0) + 'px');
      const composer = $('chat-inputrow');
      if (current === 'comms' && composer && typeof composer.getBoundingClientRect === 'function') {
        // Leave room for the native popup's bottom offset and border. These are
        // physical viewport coordinates, independent of native text counterzoom.
        const room = composer.getBoundingClientRect().top - (viewport ? viewport.offsetTop : 0) - 20;
        html.style.setProperty('--mw-phone-picker-room', Math.max(46, Math.floor(room)) + 'px');
      }
    }
    const scheduleViewport = () => { if (!raf) raf = win.requestAnimationFrame(updateViewport); };
    function refresh() {
      if (!mounted) return;
      const next = media.matches && !doc.body.classList.contains('hud-mode');
      if (next !== phone) {
        close({ restoreFocus: false }); phone = next;
        html.classList.toggle('mw-phone', phone);
        for (const saved of relocated) {
          if (phone) panels.tools.appendChild(saved.node);
          else saved.parent.insertBefore(saved.node, saved.next && saved.next.parentNode === saved.parent ? saved.next : null);
        }
        nav.hidden = !phone;
        for (const button of Object.values(closeButtons)) button.hidden = !phone;
        if (!phone) {
          html.classList.remove('mw-phone-short');
          html.style.removeProperty('--mw-phone-vh'); html.style.removeProperty('--mw-phone-vtop');
          html.style.removeProperty('--mw-phone-picker-room');
        }
        fire('middlework:mobile', { phone });
      }
      if (!game.classList.contains('active')) close({ restoreFocus: false });
      updateCount(); updateViewport();
    }
    function focusables(panel) {
      return [...panel.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')]
        // Native roster/session controls use roving -1 indices. They remain
        // clickable and programmatically focusable, but cannot be Tab bounds.
        .filter(n => n.tabIndex >= 0 && visible(n) && !n.closest('[inert]'));
    }
    function nativeWindow(target) { return target && target.closest && target.closest('.term,[role="dialog"]:not(.mw-phone-sheet),dialog[open],.refit-overlay'); }
    function keydown(event) {
      if (!current || event.defaultPrevented) return;
      const panel = panels[current];
      if (nativeWindow(event.target) && !panel.contains(event.target)) { close({ restoreFocus: false }); return; }
      // Native menus own their dismissal and navigation. Other editable fields
      // also use Escape to cancel a rename/edit or clear a search; closing the
      // sheet first could blur a rename and commit text the user meant to cancel.
      const nativeList = event.target.closest && event.target.closest('[role="menu"],[role="listbox"]');
      // The native Sessions list is also a listbox. Its arrows/Escape remain
      // native, while Tab still belongs to the enclosing modal's boundaries.
      if (nativeList && (event.key !== 'Tab' || !panel.contains(nativeList))) return;
      if (event.key === 'Escape' && event.target.closest && event.target.closest('.ws-rename,#ws-search,.turnin-edit,.proj-add input,#model-dock')) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
      if (event.key !== 'Tab') return;
      const items = focusables(panel), first = items[0], last = items[items.length - 1];
      if (!items.length) { event.preventDefault(); focus(panel); return; }
      if (!panel.contains(doc.activeElement)) { event.preventDefault(); focus(first); }
      else if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); focus(last); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); focus(first); }
    }
    function mount() {
      if (mounted) return;
      game = $('screen-game'); panels.crew = $('left'); panels.comms = $('chat-panel'); panels.tools = $('bottombar');
      if (!game || Object.values(panels).some(n => !n)) return;
      mounted = true;
      // The native recovery action can be a long CHECK/RESUME label. Keep the
      // real node and handler in Tools on phones, then return it to the exact
      // header position on desktop; its paused/hidden state is never changed.
      const recovery = $('automation-resume');
      if (recovery && recovery.parentNode) relocated.push({ node: recovery, parent: recovery.parentNode, next: recovery.nextSibling });
      nav = doc.createElement('nav'); nav.id = 'mw-phone-nav'; nav.hidden = true;
      nav.setAttribute('aria-label', 'Station panels');
      backdrop = doc.createElement('button'); backdrop.id = 'mw-phone-backdrop'; backdrop.type = 'button'; backdrop.hidden = true; backdrop.tabIndex = -1;
      backdrop.setAttribute('aria-label', 'Close the open panel'); backdrop.addEventListener('click', () => close());
      game.append(backdrop, nav);
      for (const [name, label] of [['crew','Crew'],['comms','Comms'],['tools','Tools']]) {
        const button = doc.createElement('button'); button.id = 'mw-phone-' + name; button.type = 'button';
        button.textContent = label; button.setAttribute('aria-controls', panels[name].id); button.setAttribute('aria-expanded', 'false');
        button.addEventListener('click', () => open(name)); launchers[name] = button; nav.appendChild(button);
        const x = doc.createElement('button'); x.id = 'mw-phone-close-' + name; x.type = 'button'; x.className = 'mw-phone-close'; x.hidden = true;
        x.textContent = 'Close ×'; x.setAttribute('aria-label', 'Close ' + (name === 'comms' ? 'conversation' : label.toLowerCase())); x.addEventListener('click', () => close());
        closeButtons[name] = x;
        if (name === 'tools') {
          const head = doc.createElement('div'); head.className = 'mw-phone-tools-head';
          const title = doc.createElement('h2'); title.textContent = 'Station tools'; head.append(title, x); panels.tools.prepend(head);
        } else {
          const header = panels[name].querySelector(name === 'crew' ? 'h3 .crew-h3-right' : 'h3 .h3-right') || panels[name].querySelector('h3');
          if (header) header.appendChild(x);
        }
      }
      crewCount = doc.createElement('span'); crewCount.className = 'mw-phone-crew-count'; crewCount.setAttribute('aria-hidden', 'true'); launchers.crew.appendChild(crewCount);
      panels.crew.addEventListener('click', event => {
        if (current !== 'crew' || !event.target.closest) return;
        // Existing selection handlers run first. A session opens its existing
        // transcript. Ordinary crew rows filter the native session list, which
        // stays visible here; a real dossier takes focus through its own path.
        if (event.target.closest('.ws-row[data-id],.ws-search-hit[data-id]')) { open('comms'); return; }
      });
      panels.crew.addEventListener('keydown', event => {
        if (current !== 'crew' || event.altKey || event.ctrlKey || event.metaKey || !['Enter',' '].includes(event.key) || !event.target.closest) return;
        const row = event.target.closest('.ws-row[data-id],.ws-search-hit[data-id]');
        // Native rows select directly on Enter/Space rather than synthesising a
        // click. Observe that selection after their handler; inputs, rename and
        // menu controls retain their own keyboard paths.
        if (!row || event.target !== row || row.classList.contains('renaming')) return;
        const id = row.dataset.id;
        win.requestAnimationFrame(() => {
          if (current === 'crew' && id && conversationId() === id) open('comms');
        });
      });
      panels.tools.addEventListener('click', event => {
        if (current !== 'tools' || !event.target.closest) return;
        const action = event.target.closest('.bb-menu .bb,.term-chip');
        if (action) close({ restoreFocus: false });
      }, true);
      // Capture Escape before the native COMMS textarea can interpret it as
      // "stop this run". Dismissing a presentation sheet must never stop work.
      // Native floating windows keep their own Escape path above.
      doc.addEventListener('keydown', keydown, true);
      doc.addEventListener('focusin', event => {
        if (current && nativeWindow(event.target) && !panels[current].contains(event.target)) close({ restoreFocus: false });
        else if (current === 'comms') updateViewport();
      });
      doc.addEventListener('hearthstead:world-ready', refresh);
      doc.addEventListener('hearthstead:realm', refresh);
      // Native task/notification navigation supplies the intent. Merely
      // restoring a conversation at boot does not open a phone sheet.
      doc.addEventListener('starnet:conversation-view', () => { if (phone) open('comms'); });
      if (media.addEventListener) media.addEventListener('change', refresh); else media.addListener(refresh);
      win.addEventListener('resize', refresh);
      if (win.visualViewport) { win.visualViewport.addEventListener('resize', scheduleViewport); win.visualViewport.addEventListener('scroll', scheduleViewport); }
      if (win.MutationObserver) {
        new win.MutationObserver(refresh).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
        new win.MutationObserver(refresh).observe(game, { attributes: true, attributeFilter: ['class'] });
        if ($('crew')) new win.MutationObserver(updateCount).observe($('crew'), { childList: true });
      }
      refresh();
    }
    const api = Object.freeze({ isPhone: () => phone, active: () => current, open, close, refresh });
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
    return api;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { createMobile, QUERY };
  if (root && root.document) root.MiddleworkMobile = createMobile(root, root.document);
})(typeof window === 'undefined' ? null : window);
