/* Injected only by the static preview server, never by the working sidecar.
   Keep preview browser records in their own namespace; never clear native app records. */
'use strict';
(function () {
  const scene = new URLSearchParams(location.search).get('scene') === 'welcome' ? 'welcome' : 'workspace';
  document.documentElement.dataset.visualPreview = 'true';
  const prefix = 'hearthstead.preview.' + scene + '.';
  const mapKey = key => /^(?:starnet|skynet)[._]/.test(String(key)) ? prefix + key : key;
  for (const method of ['getItem', 'setItem', 'removeItem']) {
    const original = Storage.prototype[method];
    Storage.prototype[method] = function (key, ...args) { return original.call(this, mapKey(key), ...args); };
  }
  // The welcome route always shows the first-run design, including after a prior preview visit.
  if (scene === 'welcome') localStorage.removeItem('starnet.save');
  window.__HEARTHSTEAD_VISUAL_PREVIEW__ = Object.freeze({ scene });

  // The real splash advances on pointerdown or any key, before a normal click handler.
  // In this static preview it should open the seeded world, never provider setup.
  function exploreWorld(event) {
    const splash = document.getElementById('screen-splash');
    if (scene !== 'welcome' || !splash || !splash.classList.contains('active')) return;
    if (event.type === 'keydown') {
      if (event.ctrlKey || event.altKey || event.metaKey ||
          ['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) {
        event.stopImmediatePropagation();
        return; // Keep browser shortcuts and normal focus navigation.
      }
    } else if (!splash.contains(event.target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.location.assign('/?scene=workspace');
  }
  window.addEventListener('pointerdown', exploreWorld, true);
  window.addEventListener('click', exploreWorld, true);
  window.addEventListener('keydown', exploreWorld, true);
})();
