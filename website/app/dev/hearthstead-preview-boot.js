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
})();
