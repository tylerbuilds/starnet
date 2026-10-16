/* Browser-local appearance. No provider, permission or layout settings. */
'use strict';
const HearthsteadRealm = (() => {
  const KEY = 'hearthstead.realm.v1';
  const PROFILES = Object.freeze({
    gandalf: { id:'gandalf', name:'Gandalf', skin:'hs_gandalf', title:'The wandering guide', tone:'Warm, wry and patient. Questions assumptions, then finds a practical way forward.', line:'A clear path is usually made one sensible step at a time.', color:'#899780', image:'assets/hearthstead/gandalf.png' },
    elrond: { id:'elrond', name:'Elrond', skin:'hs_elrond', title:'The keeper of counsel', tone:'Measured, precise and quietly compassionate. Weighs consequences and explains the evidence.', line:'Let us consider what we know, and what the choice will cost.', color:'#6caaa2', image:'assets/hearthstead/elrond.png' },
    sauron: { id:'sauron', name:'Sauron', skin:'hs_sauron', title:'The master of the forge', tone:'Commanding, terse and exacting. Demands clear outcomes and reports setbacks without excuses.', line:'Name the objective. We shall put order to the work.', color:'#dc8e4f', image:'assets/hearthstead/sauron.png' }
  });
  const ROOMS = Object.freeze({
    hab: { village:'The study', orthanc:'The command chamber', detail:'Writing desks, books and a place to think.', darkDetail:'Black iron desks, maps and the seat of command.', icon:'cottage', color:'#9e7b4f', darkColor:'#383b34' },
    bridge: { village:'The council hall', orthanc:'The war room', detail:'A council table, maps and silver-green stone.', darkDetail:'A tactical table, standards and ember-lit stone.', icon:'guard-tower', color:'#819585', darkColor:'#444143' },
    lab: { village:'The apothecary', orthanc:'The alchemy works', detail:'Herbs, glass bottles, brass instruments and cool tiles.', darkDetail:'Smoky glass, green reagents and iron benches.', icon:'timber-frame-house', color:'#779d8b', darkColor:'#3b4a3e' },
    factory: { village:'The forge', orthanc:'The great foundry', detail:'Warm copper, an anvil, tools and a working hearth.', darkDetail:'Grimy steel, furnaces, hot slag and drifting embers.', icon:'forge-house', color:'#98704e', darkColor:'#594437' },
    quarters: { village:'The tavern', orthanc:'The mess hall', detail:'A welcoming bar, shared tables, a hearth and good company.', darkDetail:'Long tables, iron braziers and the provision counter.', icon:'cottage', color:'#ac845d', darkColor:'#474038' },
    storage: { village:'The pantry', orthanc:'The stores', detail:'Barrels, baskets, produce and well-stocked shelves.', darkDetail:'Supply crates, chain racks and riveted storage bays.', icon:'granary-house', color:'#9e9065', darkColor:'#464239' },
    corridor: { village:'The garden walk', orthanc:'The iron passage', detail:'A stone path with lanterns and green edges.', darkDetail:'Soot-stained flagstones and narrow ember lamps.', icon:'market-stand-fruits', color:'#8b916e', darkColor:'#343733' }
  });
  function normalise(raw) {
    const r=raw&&typeof raw==='object'?raw:{};
    const mode=['village','orthanc','classic'].includes(r.mode)?r.mode:'village';
    return { mode, lastRealm:['village','orthanc'].includes(r.lastRealm)?r.lastRealm:mode==='orthanc'?'orthanc':'village', overseer:Object.prototype.hasOwnProperty.call(PROFILES,r.overseer)?r.overseer:mode==='orthanc'?'sauron':'gandalf',
      villageBackground:typeof r.villageBackground==='string'&&/^[\w-]{1,40}$/.test(r.villageBackground)?r.villageBackground:'map-1313',
      orthancBackground:['ash','custom'].includes(r.orthancBackground)?r.orthancBackground:'ash',
      mapSize:Math.max(800,Math.min(2400,Number(r.mapSize)||1400)), atmosphere:r.atmosphere!==false, cottages:r.cottages!==false,
      volume:Math.max(0,Math.min(.4,Number.isFinite(r.volume)?r.volume:.12)),
      residents:['off','low','standard'].includes(r.residents)?r.residents:'low',
      motion:['off','subtle','full'].includes(r.motion)?r.motion:'subtle' };
  }
  let saved=null;
  try { saved=JSON.parse(localStorage.getItem(KEY)||'null'); } catch (_) {}
  if(!saved)try{if(localStorage.getItem('hearthstead.appearance')==='classic')saved={mode:'classic'};}catch(_){}
  let state=normalise(saved), lastMode=state.mode==='classic'?state.lastRealm:state.mode;
  let catalog={backgrounds:[],icons:[]},customURL='',customPresent=false;
  const images=new Map();
  const current=()=>({...state}),active=()=>state.mode!=='classic',dark=()=>state.mode==='orthanc',profile=()=>PROFILES[state.overseer];
  const room=kind=>{const p=Object.prototype.hasOwnProperty.call(ROOMS,kind)?ROOMS[kind]:ROOMS.hab;return {...p,label:dark()?p.orthanc:p.village,description:dark()?p.darkDetail:p.detail};};
  function isLead(body){
    const id=body&&(body.agentId||body.id);
    if(!id)return false;
    // World bodies and portraits share stable roster ids. Never infer an agent
    // from their name, current COMMS focus or saved skin, and never change it.
    try{
      if(typeof App!=='undefined'&&typeof App.agents==='function'){
        const roster=App.agents();
        const lead=roster.find(a=>a.role==='orchestrator')||roster.find(a=>a.id==='agent');
        if(lead)return id===lead.id;
      }
    }catch(_){ /* App may still be initialising its skin picker. */ }
    return id==='agent';
  }
  function announce(reason){
    if(typeof document==='undefined')return;
    document.documentElement.dataset.skin=state.mode==='classic'?'classic':dark()?'orthanc':'hearthstead';
    document.documentElement.dataset.overseer=state.overseer;
    document.dispatchEvent(new CustomEvent('hearthstead:realm',{detail:{...state,reason}}));
  }
  function update(patch,reason='setting'){
    state=normalise({...state,...patch});if(state.mode!=='classic')lastMode=state.mode;state.lastRealm=lastMode;
    try{localStorage.setItem(KEY,JSON.stringify(state));localStorage.setItem('hearthstead.appearance',state.mode==='classic'?'classic':'hearthstead');}catch(_){}
    announce(reason);return current();
  }
  const setMode=mode=>update({mode,...(mode==='orthanc'?{overseer:'sauron'}:state.mode==='orthanc'&&mode==='village'?{overseer:'gandalf'}:{})},'mode');
  const toggleClassic=()=>update({mode:state.mode==='classic'?lastMode:'classic'},'comparison');
  function image(url){
    if(!url||typeof Image==='undefined')return null;
    if(!images.has(url)){
      const im=new Image();images.set(url,im);
      im.onload=()=>{if(typeof document!=='undefined')document.dispatchEvent(new Event('hearthstead:art-ready'));};
      im.onerror=()=>{im.failed=true;};im.src=url;
    }
    const im=images.get(url);return im.complete&&im.naturalWidth&&!im.failed?im:null;
  }
  const background=()=>dark()?state.orthancBackground:state.villageBackground;
  const backgroundURL=id=>id==='ash'?'assets/hearthstead/orthanc.png':id==='custom'?customURL:(catalog.backgrounds.find(x=>x.id===id)||{}).url||'';
  const iconURL=id=>(catalog.icons.find(x=>x.id===id)||{}).url||'';
  const getCatalog=()=>({backgrounds:catalog.backgrounds.slice(),icons:catalog.icons.slice(),custom:customPresent});
  function database(){return new Promise((resolve,reject)=>{
    if(typeof indexedDB==='undefined')return reject(new Error('Your browser cannot store a custom background here.'));
    const r=indexedDB.open('hearthstead-art',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });}
  async function customBlob(blob,write){
    const db=await database();
    try{
      const value=await new Promise((resolve,reject)=>{
        const tx=db.transaction('images',write?'readwrite':'readonly'),s=tx.objectStore('images'),r=write?s.put(blob,'background'):s.get('background');let value;
        r.onsuccess=()=>{value=write?blob:r.result;};
        tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Background storage was interrupted.'));
      });
      if(value instanceof Blob){if(customURL){images.delete(customURL);URL.revokeObjectURL(customURL);}customURL=URL.createObjectURL(value);customPresent=true;}
      return value;
    }finally{db.close();}
  }
  async function importBackground(file){
    if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('Choose a PNG, JPEG or WebP image.');
    if(file.size>20*1024*1024)throw new Error('Choose an image smaller than 20 MB.');
    const bitmap=await createImageBitmap(file);
    try{
      if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>64000000)throw new Error('That image is too large to use as a background.');
      const k=Math.min(1,2560/Math.max(bitmap.width,bitmap.height)),cv=document.createElement('canvas');
      cv.width=Math.round(bitmap.width*k);cv.height=Math.round(bitmap.height*k);cv.getContext('2d').drawImage(bitmap,0,0,cv.width,cv.height);
      const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/webp',.9));if(!blob)throw new Error('This browser could not prepare that image.');
      await customBlob(blob,true);update(dark()?{orthancBackground:'custom'}:{villageBackground:'custom'},'background');
    }finally{bitmap.close();}
  }
  async function initArt(){
    try{await customBlob(null,false);}catch(_){}
    if(typeof window!=='undefined'){
      try{
        const prefix=window.__HEARTHSTEAD_VISUAL_PREVIEW__?'/__hearthstead-art__/':'assets/hearthstead-local/';
        const r=await fetch(prefix+'catalog.json');
        if(r.ok){const value=await r.json();const clean=rows=>(Array.isArray(rows)?rows:[]).filter(x=>x&&/^[\w-]+$/.test(x.id)&&typeof x.label==='string'&&typeof x.url==='string'&&x.url.startsWith(prefix)&&/^[\w.-]+\.(png|jpe?g|webp)$/i.test(x.url.slice(prefix.length))).map(x=>({id:x.id,label:x.label.slice(0,60),url:x.url}));catalog={backgrounds:clean(value.backgrounds),icons:clean(value.icons)};}
      }catch(_){}
    }
    announce('art');
  }
  if(typeof document!=='undefined'){document.documentElement.dataset.skin=state.mode==='classic'?'classic':dark()?'orthanc':'hearthstead';document.documentElement.dataset.overseer=state.overseer;}
  let worldSize={width:900,height:520};
  const setWorldSize=(width,height)=>{if(width>0&&height>0)worldSize={width,height};};
  return {current,active,dark,profile,room,isLead,update,setMode,toggleClassic,background,backgroundURL,iconURL,image,getCatalog,importBackground,initArt,PROFILES,ROOMS,normalise,setWorldSize,worldSize:()=>worldSize};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=HearthsteadRealm;
