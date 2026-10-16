/* Presentation only: one local preference, no runtime or provider configuration. */
'use strict';
(function () {
  const key = 'hearthstead.appearance';
  let enabled = true;
  try { enabled = localStorage.getItem(key) !== 'classic'; } catch (_) {}
  const root = document.documentElement;
  root.dataset.skin = enabled ? 'hearthstead' : 'classic';
  document.addEventListener('DOMContentLoaded', function () {
    const originalNoScan = document.body.classList.contains('no-scan');
    const start = document.getElementById('sp-press');
    const originalStart = start ? start.textContent : '';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'hs-theme-toggle';
    toggle.id = 'hs-theme-toggle';
    toggle.title = 'Switch between the countryside skin and the original StarNet interface';
    function apply() {
      root.dataset.skin = enabled ? 'hearthstead' : 'classic';
      // The same existing flag controls the canvas post-process AND its inverse
      // pointer mapping. Keep the artwork clear and the controls aligned.
      document.body.classList.toggle('no-scan', enabled || originalNoScan);
      document.title = enabled ? 'Hearthstead · Your quiet corner of the world' : 'StarNet';
      toggle.textContent = enabled ? 'Original view' : 'Countryside view';
      toggle.setAttribute('aria-pressed', String(enabled));
      if (start) start.textContent = window.__HEARTHSTEAD_VISUAL_PREVIEW__
        ? 'Explore the world  →'
        : enabled ? 'Open the garden gate  →' : originalStart;
      document.dispatchEvent(new Event('hearthstead:appearance'));
    }
    toggle.addEventListener('click', function () {
      enabled = !enabled;
      try { localStorage.setItem(key, enabled ? 'hearthstead' : 'classic'); } catch (_) {}
      apply();
    });
    const dock = document.getElementById('bottombar');
    if (dock) dock.appendChild(toggle);
    apply();
  }, { once: true });
})();
