'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {createCanvas}=require('@napi-rs/canvas');
const storage=new Map(),events=[],root={dataset:{}};
const sandbox=vm.createContext({console,Map,Set,Blob,URL,
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  document:{documentElement:root,dispatchEvent:e=>events.push(e),createElement:()=>createCanvas(1,1)},
  CustomEvent:class{constructor(type,o){this.type=type;this.detail=o.detail;}},
  matchMedia:()=>({matches:true})});
function load(file,name){vm.runInContext(fs.readFileSync(file,'utf8')+';globalThis.'+name+'='+name+';',sandbox);return sandbox[name];}
const R=load('frontend/app/hearthstead-realm.js','HearthsteadRealm');
assert.equal(R.current().mode,'village');
assert.equal(R.profile().id,'gandalf');
for(const value of [null,[],42,{mode:'garbage',overseer:'constructor',volume:NaN,mapSize:-20},{overseer:'__proto__'}]){
  const r=R.normalise(value);assert.ok(['village','orthanc','classic'].includes(r.mode));
  assert.ok(Object.hasOwn(R.PROFILES,r.overseer));assert.ok(r.mapSize>=800&&r.mapSize<=2400);assert.ok(r.volume>=0&&r.volume<=.4);
}
assert.equal(R.room('constructor').label,R.room('hab').label);
assert.equal(R.normalise({villageBackground:'https://example.org/private.png'}).villageBackground,'map-1313','settings cannot become a remote image URL');
const village=Object.keys(R.ROOMS).map(k=>R.room(k).label);assert.equal(new Set(village).size,7);
R.setMode('orthanc');assert.equal(R.profile().id,'sauron');assert.equal(root.dataset.skin,'orthanc');
assert.ok(Object.keys(R.ROOMS).every((k,i)=>R.room(k).label!==village[i]));
assert.equal(new Set(Object.keys(R.ROOMS).map(k=>R.room(k).darkColor)).size,7);
R.toggleClassic();assert.equal(R.active(),false);R.toggleClassic();assert.equal(R.current().mode,'orthanc');
R.setMode('village');assert.equal(R.profile().id,'gandalf');
assert.equal(JSON.parse(storage.get('hearthstead.realm.v1')).mode,'village');
assert.ok([...storage.keys()].every(k=>k.startsWith('hearthstead.')),'appearance settings cannot write runtime save or permission keys');
assert.equal(R.backgroundURL('ash'),'assets/hearthstead/orthanc.png');

const S=load('frontend/app/hearthstead-scenery.js','HearthsteadScenery');
const hash=cv=>require('node:crypto').createHash('sha256').update(cv.toBuffer('image/png')).digest('hex');
const cv=createCanvas(180,150),g=cv.getContext('2d');
function floor(kind){g.clearRect(0,0,180,150);S.drawFloors(g,{zones:{r:{x1:1,y1:1,x2:12,y2:10}},kindOf:()=>kind,allRects:[{z:'r',x1:1,y1:1,x2:5,y2:10},{z:'r',x1:6,y1:7,x2:12,y2:10}]});return hash(cv);}
const warm=Object.keys(R.ROOMS).map(floor);assert.equal(new Set(warm).size,7,'all seven room types produce different floor pixels');
assert.equal(g.getImageData(100,40,1,1).data[3],0,'an L-shaped room keeps its empty corner');
R.setMode('orthanc');const dark=Object.keys(R.ROOMS).map(floor);
assert.ok(dark.every((h,i)=>h!==warm[i]),'Orthanc changes every room material');
for(const mode of ['village','orthanc']){
  R.setMode(mode);
  for(const id of S.functional){
    g.clearRect(0,0,180,150);assert.equal(S.drawFunctional(id,g,30,60,84,48,{},1000),true);
    assert.ok(g.getImageData(0,0,180,150).data.some((v,i)=>i%4===3&&v),'actual '+id+' art has visible pixels');
  }
}
R.setMode('classic');g.clearRect(0,0,180,150);assert.equal(S.drawFunctional('desk',g,30,60,24,12,{},1000),false);
assert.ok(g.getImageData(0,0,180,150).data.every(v=>v===0),'classic hands painting back without touching the canvas');
const P=require('../frontend/app/propsprites.js');
for(const c of P.CATALOG.filter(p=>p.id.startsWith('hs_'))){assert.equal(c.tier,'cosmetic');assert.ok(c.w>0&&c.h>0);assert.equal(c.seat,undefined);assert.ok(P.has(c.id));}
const fixture=require('../dev/hearthstead-preview.cjs')();
assert.equal(new Set(Object.values(fixture.save.station.rooms).map(r=>r.kind)).size,7);
assert.equal(fixture.save.agent.personaId,'gandalf');
assert.equal(new Set(fixture.save.agents.map(a=>a.personaId)).size,5,'companions have distinct existing personalities');
assert.equal(fixture.save.agents.length,5);
console.log('hearthstead-realms: settings, isolation, mode recovery, distinct room pixels, L-shaped clips, props and complete fixture PASS');
