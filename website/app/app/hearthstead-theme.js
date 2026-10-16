/* Display skin only; overseer choices use the existing agent configuration. */
'use strict';
(function () {
  document.addEventListener('DOMContentLoaded', function () {
    const originalNoScan = document.body.classList.contains('no-scan');
    const start = document.getElementById('sp-press');
    const originalStart = start ? start.textContent : '';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'hs-theme-toggle';
    toggle.id = 'hs-theme-toggle';
    toggle.title = 'Switch between the countryside skin and the original StarNet interface';
    let previousAppearance='';
    function apply() {
      const enabled = HearthsteadRealm.active(), dark = HearthsteadRealm.dark();
      // The same existing flag controls the canvas post-process AND its inverse
      // pointer mapping. Keep the artwork clear and the controls aligned.
      document.body.classList.toggle('no-scan', enabled || originalNoScan);
      document.title = enabled ? dark ? 'Orthanc · The work of the dark tower' : 'Hearthstead · Your quiet corner of the world' : 'StarNet';
      toggle.textContent = enabled ? 'Original view' : 'Return to realm';
      toggle.setAttribute('aria-pressed', String(enabled));
      if (start) start.textContent = window.__HEARTHSTEAD_VISUAL_PREVIEW__
        ? 'Explore the world  →'
        : enabled ? dark ? 'Enter the dark tower  →' : 'Open the garden gate  →' : originalStart;
      document.querySelectorAll('.hs-wordmark').forEach(n => {
        const label = [...n.childNodes].find(c => c.nodeType === 3);
        if (label) label.textContent = dark ? 'Orthanc' : 'Hearthstead';
      });
      const title=document.querySelector('.hs-title'),intro=document.querySelector('.hs-intro');
      if(title)title.textContent=dark?'Orthanc':'Hearthstead';
      if(intro)intro.innerHTML=dark?'A darker kind of industry.<br>A tower of your own.<br>Put the work in motion.':'Good company.<br>Thoughtful work.<br>A little room to grow.';
      const appearance=HearthsteadRealm.current().mode+':'+HearthsteadRealm.profile().id;
      if(appearance!==previousAppearance){previousAppearance=appearance;document.dispatchEvent(new Event('hearthstead:appearance'));}
    }
    toggle.addEventListener('click', function () {
      HearthsteadRealm.toggleClassic();
    });
    document.addEventListener('hearthstead:realm', apply);
    const dock = document.getElementById('bottombar');
    if (dock) dock.appendChild(toggle);
    apply();
    HearthsteadRealm.initArt();
  }, { once: true });
})();
