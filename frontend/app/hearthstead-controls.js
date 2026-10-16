/* Browser-local appearance controls. Agent configuration stays with StarNet. */
'use strict';
const HearthsteadControls = (() => {
  const R=HearthsteadRealm;
  let dialog,openButton,baseBackdrop=null,lastMode='',galleryKey='';
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const $=id=>document.getElementById(id);
  function message(text){if($('hs-realm-status'))$('hs-realm-status').textContent=text;}
  function chooseProfile(id){
    if(!Object.prototype.hasOwnProperty.call(R.PROFILES,id))return;
    R.update({overseer:id},'overseer');
    message(R.profile().name+' watches over your world. Your agent settings stay as you chose them.');
  }
  function chooseMode(mode){
    R.setMode(mode);message(mode==='orthanc'?'The dark tower is yours.':'Welcome back to the village.');
  }
  function visit(kind){
    const st=typeof App!=='undefined'&&App.station(),rooms=st&&st.serialize().rooms;
    const entry=rooms&&Object.values(rooms).find(room=>room.kind===kind);
    if(!entry){message('Add this room in Build to give it a place in your world.');return;}
    dialog.close();World.frameReviewRoom(entry.id,true);
  }
  function backgrounds(){
    const c=R.getCatalog(),dark=R.dark();
    return [{id:dark?'ash':'meadow',label:dark?'The dark foundry':'Painted meadow',url:dark?R.backgroundURL('ash'):''},...(!dark?c.backgrounds:[]),...(c.custom?[{id:'custom',label:'Your own map',url:R.backgroundURL('custom')}]:[])];
  }
  function sync(){
    if(!dialog)return;
    const state=R.current(),profile=R.profile(),dark=R.dark();
    dialog.dataset.realm=dark?'orthanc':'village';
    $('hs-realm-title').textContent=dark?'Build your dark tower':'Make yourself at home';
    $('hs-realm-kicker').textContent=dark?'MIDDLEWORK · ORTHANC':'MIDDLEWORK · THE VILLAGE';
    openButton.textContent=dark?'Your dark tower':'Your realm';
    dialog.querySelectorAll('[data-realm-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.realmMode===state.mode)));
    dialog.querySelectorAll('[data-overseer]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.overseer===state.overseer)));
    $('hs-cottages').checked=state.cottages;$('hs-atmosphere').checked=state.atmosphere;
    $('hs-map-size').value=state.mapSize;$('hs-volume').value=Math.round(state.volume*100);
    $('hs-residents').value=state.residents;$('hs-motion').value=state.motion;
    const people=typeof MiddleworkResidents!=='undefined'?MiddleworkResidents.descriptors():[];
    $('hs-resident-list').textContent=people.length?people.map(p=>p.label||p.name||p.role).join(' · '):'A quieter village. You can bring the neighbours back at any time.';
    const rows=backgrounds(),key=JSON.stringify(rows);
    if(key!==galleryKey){
      galleryKey=key;
      $('hs-backgrounds').innerHTML=rows.map(p=>'<button type="button" data-background="'+p.id+'" aria-pressed="false"><span class="hs-map-art '+(dark?'hs-ash':'hs-meadow')+'">'+(p.url?'<img src="'+esc(p.url)+'" alt="" loading="lazy">':'<span aria-hidden="true">'+(dark?'♜':'❧')+'</span>')+'</span><span>'+esc(p.label)+'</span></button>').join('');
      $('hs-backgrounds').querySelectorAll('[data-background]').forEach(b=>b.addEventListener('click',()=>R.update(dark?{orthancBackground:b.dataset.background}:{villageBackground:b.dataset.background},'background')));
    }
    const selected=R.background();
    $('hs-backgrounds').querySelectorAll('[data-background]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.background===selected||(!rows.some(r=>r.id===selected)&&b===b.parentElement.firstChild))));
    for(const kind of Object.keys(R.ROOMS)){
      const p=R.room(kind),button=dialog.querySelector('[data-room-kind="'+kind+'"]');
      button.querySelector('strong').textContent=p.label;button.querySelector('small').textContent=p.description;
      button.style.setProperty('--room-color',dark?p.darkColor:p.color);
      const img=button.querySelector('img'),url=R.iconURL(p.icon);img.hidden=!url;if(url&&img.getAttribute('src')!==url)img.src=url;
    }
    syncSound();
  }
  function syncSound(){
    const sound=HearthsteadAmbience.status();
    if($('hs-sound')){$('hs-sound').textContent=sound.enabled?'Ambient sound on':'Turn on ambient sound';$('hs-sound').setAttribute('aria-pressed',String(sound.enabled));}
  }
  function nativeBackdrop(){
    // A native resize may have already applied the realm's visible background.
    // Read the saved presentation preference rather than snapshotting that
    // temporary layer as Original's backdrop. This is a read-only accessor.
    try{
      if(typeof StationUI!=='undefined'&&StationUI.lookNow){
        const value=StationUI.lookNow().backdrop;
        if(typeof value==='string'&&value)return value;
      }
    }catch(_){ /* Standalone art previews can omit native settings. */ }
    const current=baseBackdrop===null?SpaceBG.getBackdrop():baseBackdrop;
    return current==='realm'?'void':current;
  }
  function appearance(e){
    if(typeof SpaceBG!=='undefined'){
      if(R.active()){
        if(baseBackdrop===null)baseBackdrop=nativeBackdrop();
        SpaceBG.setBackdrop('realm');
      }else if(baseBackdrop!==null){SpaceBG.setBackdrop(nativeBackdrop());baseBackdrop=null;}
      SpaceBG.invalidate();
    }
    if(lastMode!==R.current().mode){
      lastMode=R.current().mode;
      if(typeof PropSprites!=='undefined')PropSprites.userArtChanged();
    }
    sync();
  }
  function mount(){
    if(window.__HEARTHSTEAD_VISUAL_PREVIEW__)document.body.classList.add('hs-visual-preview');
    dialog=document.createElement('dialog');dialog.id='hs-realm-dialog';dialog.setAttribute('aria-labelledby','hs-realm-title');
    dialog.innerHTML='<header class="hs-realm-head"><div><p id="hs-realm-kicker"></p><h2 id="hs-realm-title"></h2></div><button type="button" id="hs-realm-close" aria-label="Close realm settings">×</button></header>'+
      '<div class="hs-realm-body"><div class="hs-realm-modes" role="group" aria-label="Realm"><button type="button" data-realm-mode="village">The village <small>Green hills & good company</small></button><button type="button" data-realm-mode="orthanc">Orthanc mode <small>Dark iron & orc industry</small></button></div>'+
      '<section><h3>Who watches over your world?</h3><p class="hs-help">Choose your lead agent\'s appearance. Their name, personality, voice and permissions stay as you chose them. To change personality, use the agent\'s normal configuration.</p><div class="hs-overseers">'+Object.values(R.PROFILES).map(p=>'<button type="button" data-overseer="'+p.id+'" aria-pressed="false"><span class="hs-character-art"><img src="'+p.image+'" alt="'+p.name+'" width="160" height="240"></span><strong>'+p.name+'</strong><span class="hs-character-title">'+p.title+'</span><small>'+p.tone+'</small><q>'+p.line+'</q></button>').join('')+'</div></section>'+
      '<section><h3>A place to call your own</h3><p class="hs-help">Choose a village map or bring your own picture.</p><div id="hs-backgrounds" class="hs-backgrounds"></div><div class="hs-import-row"><button type="button" id="hs-import">Use your own image</button><span class="hs-help">PNG, JPEG or WebP · saved in this browser</span><input type="file" id="hs-background-file" accept="image/png,image/jpeg,image/webp" hidden></div><label class="hs-range">Map scale <input type="range" id="hs-map-size" min="800" max="2400" step="50"></label></section>'+
      '<section><h3>Every room has a story</h3><p class="hs-help">Visit a room to take a closer look.</p><div class="hs-rooms">'+Object.keys(R.ROOMS).map(kind=>'<button type="button" data-room-kind="'+kind+'"><span class="hs-room-icon"><img alt="" hidden><span aria-hidden="true">◇</span></span><span><strong></strong><small></small></span><span aria-hidden="true">↗</span></button>').join('')+'</div></section>'+
      '<section class="hs-neighbours"><h3>Life in the village</h3><p class="hs-help">Neighbours tend the garden and keep the tavern welcoming. They are ambient villagers; your working agents remain in the crew.</p><div class="hs-life-controls"><label>Neighbours<select id="hs-residents"><option value="off">Off</option><option value="low">A couple of neighbours</option><option value="standard">A lively village</option></select></label><label>Ambient motion<select id="hs-motion"><option value="off">Still</option><option value="subtle">Gentle</option><option value="full">Lively</option></select></label></div><p id="hs-resident-list" class="hs-help" aria-live="polite"></p></section>'+
      '<section class="hs-little-details"><h3>The little details</h3><label><input type="checkbox" id="hs-cottages"> Garden edges & lanterns</label><label><input type="checkbox" id="hs-atmosphere"> Floating pollen & drifting embers</label><div class="hs-sound-row"><button type="button" id="hs-sound" aria-pressed="false">Turn on ambient sound</button><label class="hs-range">Volume <input type="range" id="hs-volume" min="0" max="40" step="1"></label></div><p class="hs-help">Birdsong & soft wind in the village. Low furnaces & distant hammers in Orthanc.</p></section>'+
      '</div><footer class="hs-realm-foot"><p id="hs-realm-status" role="status" aria-live="polite">Your world, at your own pace.</p><button type="button" id="hs-realm-done">Back to the world →</button></footer>';
    document.body.appendChild(dialog);
    openButton=document.createElement('button');openButton.type='button';openButton.id='hs-realm-open';openButton.setAttribute('aria-haspopup','dialog');openButton.setAttribute('aria-controls',dialog.id);
    const dock=$('bottombar');if(dock)dock.appendChild(openButton);else document.body.appendChild(openButton);
    const stage=$('stage-wrap');if(stage){
      // Keep appearance controls reachable when the native bottom dock is full.
      // Reuse the existing controls and listeners, including Original view.
      const appearanceDock=document.createElement('div');appearanceDock.id='hs-appearance-dock';
      appearanceDock.setAttribute('role','group');appearanceDock.setAttribute('aria-label','World appearance');
      appearanceDock.appendChild(openButton);
      const comparison=$('hs-theme-toggle');if(comparison)appearanceDock.appendChild(comparison);
      stage.appendChild(appearanceDock);
    }
    const open=()=>{sync();dialog.showModal();};openButton.addEventListener('click',open);
    for(const id of ['hs-realm-close','hs-realm-done'])$(id).addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
    dialog.querySelectorAll('[data-realm-mode]').forEach(b=>b.addEventListener('click',()=>chooseMode(b.dataset.realmMode)));
    dialog.querySelectorAll('[data-overseer]').forEach(b=>b.addEventListener('click',()=>chooseProfile(b.dataset.overseer)));
    dialog.querySelectorAll('[data-room-kind]').forEach(b=>b.addEventListener('click',()=>visit(b.dataset.roomKind)));
    $('hs-import').addEventListener('click',()=>$('hs-background-file').click());
    $('hs-background-file').addEventListener('change',async e=>{
      const file=e.target.files[0];if(!file)return;$('hs-import').disabled=true;
      try{await R.importBackground(file);message('Your background is ready.');}catch(error){message(error.message||'That image could not be opened.');}
      finally{$('hs-import').disabled=false;e.target.value='';}
    });
    $('hs-cottages').addEventListener('change',e=>R.update({cottages:e.target.checked}));
    $('hs-atmosphere').addEventListener('change',e=>R.update({atmosphere:e.target.checked}));
    $('hs-residents').addEventListener('change',e=>R.update({residents:e.target.value},'residents'));
    $('hs-motion').addEventListener('change',e=>R.update({motion:e.target.value},'motion'));
    $('hs-map-size').addEventListener('input',e=>R.update({mapSize:Number(e.target.value)}));
    $('hs-volume').addEventListener('input',e=>R.update({volume:Number(e.target.value)/100},'volume'));
    $('hs-sound').addEventListener('click',async()=>{try{await HearthsteadAmbience.toggle();}catch(e){message(e.message);}});
    document.addEventListener('hearthstead:realm',appearance);
    document.addEventListener('hearthstead:art-ready',()=>{if(typeof PropSprites!=='undefined')PropSprites.userArtChanged();});
    document.addEventListener('hearthstead:sound',syncSound);
    function worldReady(){
      baseBackdrop=null;appearance();
      if(window.__HEARTHSTEAD_VISUAL_PREVIEW__)setTimeout(()=>{
        if(typeof World==='undefined')return;World.frameReviewRoom(null,true);
        for(const [id,x,y]of [['agent',34,7],['rowan',9,8],['moss',57,8],['wren',12,26],['bryn',36,26],['fern',59,26]])World._dbgReviewWalk(id,x,y);
      },800);
    }
    document.addEventListener('hearthstead:world-ready',worldReady);
    appearance();
    // A cached save can finish booting before DOMContentLoaded mounts the editor.
    if($('screen-game')&&$('screen-game').classList.contains('active'))worldReady();
  }
  document.addEventListener('DOMContentLoaded',mount,{once:true});
  return {chooseProfile,chooseMode,visit};
})();
