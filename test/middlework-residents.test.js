'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), crypto = require('node:crypto');
const { createCanvas } = require('@napi-rs/canvas');

const source = fs.readFileSync('frontend/app/middlework-residents.js','utf8');
const state = { mode:'village', residents:'low', motion:'subtle' }, media = { matches:false };
const document = { hidden:false, documentElement:{dataset:{get skin(){return state.mode==='village'?'hearthstead':state.mode;}}} };
let forbiddenCalls = 0;
const forbidden = () => { forbiddenCalls++; throw new Error('Ambient residents have no operational authority.'); };
const sandbox = { console, document, matchMedia:()=>media,
  HearthsteadRealm:{ current:()=>({...state}), active:()=>state.mode!=='classic', dark:()=>state.mode==='orthanc' },
  fetch:forbidden, WebSocket:forbidden, setTimeout:forbidden, setInterval:forbidden,
  localStorage:{ getItem:forbidden, setItem:forbidden }, indexedDB:{open:forbidden} };
Object.defineProperty(sandbox,'App',{get:forbidden});
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('frontend/app/hearthstead-people.js','utf8')+';globalThis.People=HearthsteadPeople;',sandbox);
const bodyDraw=sandbox.People.draw, drawnBodies=[];
sandbox.People.draw=(g,body,now,appearance)=>{
  assert.ok(body.id.startsWith('middlework-resident:'),'the shared rig receives only an exclusively owned ambient body');
  assert.equal(body.skin,'blank');assert.equal(body.state,'idle');
  drawnBodies.push(body.id);
  return bodyDraw(g,body,now,appearance);
};
vm.runInContext(source+';globalThis.Residents=MiddleworkResidents;',sandbox);
const R = sandbox.Residents;
assert.equal(R.descriptors().length,2,'the accessible cast is available before the first world frame');
assert.ok(R.descriptors().every(d=>d.present===false),'unplaced descriptions are explicit');
const kinds = { pub:'quarters', walk:'corridor', store:'storage' };
function geometry() {
  const geo = { TILE:12,
    allRects:[{z:'pub',x1:2,y1:2,x2:19,y2:15},{z:'walk',x1:20,y1:8,x2:34,y2:10},{z:'store',x1:35,y1:2,x2:49,y2:15}],
    props:[{id:'bar-1',t:'bar',x:9,y:5,w:4,h:1},{id:'real-agent-desk',agentId:'real-agent',t:'desk',x:5,y:9,w:3,h:2}],
    doorDefs:[[19,9,20,9],[34,9,35,9]],belts:[],kindOf:id=>kinds[id],
    footPoint:(x,y)=>({x:x*12+6,y:y*12+11}) };
  geo.walkable=(x,y)=>geo.allRects.some(r=>x>=r.x1&&x<=r.x2&&y>=r.y1&&y<=r.y2) &&
    !geo.props.some(p=>x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.h);
  return geo;
}
function deepFreeze(value) {
  if (value && typeof value==='object') { Object.values(value).forEach(deepFreeze); Object.freeze(value); }
  return value;
}
const geo = deepFreeze(geometry()), before = JSON.stringify(geo);
let entries = R.items(geo,100);
assert.equal(entries.length,2,'the default demonstration contains only two residents');
assert.deepEqual(Array.from(entries,e=>e.role),['innkeeper','gardener']);
assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
for (const item of entries) {
  assert.ok(item.id.startsWith('middlework-resident:'));
  assert.equal(item.ambient,true);assert.match(item.label,/ambient villager/);
  assert.equal(item.id==='real-agent',false);
  const x=Math.floor(item.x/12),y=Math.floor(item.y/12);
  assert.ok(geo.walkable(x,y),'residents stand on existing free floor');
  for(const d of geo.doorDefs) {
    assert.ok(Math.hypot(x-d[0],y-d[1])>=2);assert.ok(Math.hypot(x-d[2],y-d[3])>=2);
  }
  const desk=geo.props[1];
  assert.ok(x<desk.x-2||x>=desk.x+desk.w+2||y<desk.y-2||y>=desk.y+desk.h+2,'native workstations keep their approach space');
  assert.equal(item.y%12,11,'the depth key is the stable native foot anchor');
}
assert.equal(JSON.stringify(geo),before,'native room, prop and door data are unchanged');

// Native figures retain their visual priority as well as their existing hit
// targets. Ambient culling consumes a read-only snapshot, never a live actor.
const overlapAnchor = entries[0];
const blockers = Object.freeze([Object.freeze({x:overlapAnchor.x,y:overlapAnchor.y})]);
const blockerBefore = JSON.stringify(blockers);
assert.ok(!R.items(geo,100,blockers).some(e=>e.id===overlapAnchor.id),'a real actor at the same foot position suppresses the resident');
assert.ok(!R.items(geo,100,[{x:overlapAnchor.x+8,y:overlapAnchor.y-18}]).some(e=>e.id===overlapAnchor.id),'overlapping head and clothing bounds also keep the real actor clear');
assert.ok(R.items(geo,100,[{x:overlapAnchor.x+40,y:overlapAnchor.y}]).some(e=>e.id===overlapAnchor.id),'distant figures do not hide ambience');
assert.ok(R.items(geo,100,[{x:NaN,y:overlapAnchor.y},null]).some(e=>e.id===overlapAnchor.id),'invalid optional snapshots cannot hide residents');
assert.ok(R.items(geo,100,[]).some(e=>e.id===overlapAnchor.id),'the resident returns at its original anchor when the space clears');
assert.equal(JSON.stringify(blockers),blockerBefore,'no real position is changed or reserved');

const cv=createCanvas(680,250),g=cv.getContext('2d');
const hash=()=>crypto.createHash('sha256').update(cv.toBuffer('image/png')).digest('hex');
function paint(time=100,options) {
  g.clearRect(0,0,cv.width,cv.height);
  const items=R.items(geo,time);
  for (const item of items) item.draw(g,options);
  return hash();
}
state.residents='standard';entries=R.items(geo,100);
assert.equal(entries.length,4,'Standard adds the musician and provision trader');
assert.equal(new Set(entries.map(e=>e.role)).size,4);
assert.equal(R.descriptors().length,4,'HTML controls can expose the actual ambient population');
const first=entries[0];g.clearRect(0,0,cv.width,cv.height);g.globalAlpha=.31;g.globalCompositeOperation='multiply';const incomingAlpha=g.globalAlpha;first.draw(g);
assert.equal(g.globalAlpha,incomingAlpha,'drawing restores incoming opacity');
assert.equal(g.globalCompositeOperation,'multiply','drawing restores incoming composition');
g.globalAlpha=1;g.globalCompositeOperation='source-over';
for(const [dx,dy] of [[0,-13],[0,-22],[-2,-5]]) {
  assert.equal(g.getImageData(first.x+dx,first.y+dy,1,1).data[3],255,'ordinary body interiors are opaque independently of the scene background');
}
assert.equal(drawnBodies.at(-1),first.id,'resident body, hair, silhouette and scale are painted by the actual agent rig');

state.motion='off';assert.equal(paint(100),paint(11000),'motion Off keeps a completely static authored pose');
state.motion='full';assert.notEqual(paint(100),paint(11000),'Full animates local tasks');
const positions=R.items(geo,100).map(e=>[e.x,e.y]);
assert.equal(JSON.stringify(R.items(geo,11000).map(e=>[e.x,e.y])),JSON.stringify(positions),'local actions do not create a moving location or new path');
media.matches=true;assert.equal(paint(100),paint(11000),'reduced motion stops all nonessential resident motion');media.matches=false;
state.motion='subtle';const village=paint(100);
state.mode='orthanc';assert.notEqual(paint(100),village,'Orthanc has deliberately different resident clothing and instruments');
assert.match(R.descriptors()[0].label,/Mess keeper · ambient resident/);
assert.notEqual(paint(100,{label:true}),paint(100),'an optional explicit label identifies ambience without work badges');

document.hidden=true;assert.equal(R.items(geo,200).length,0,'hidden tabs do no resident drawing');assert.equal(R.stats().count,0);document.hidden=false;
state.residents='off';assert.equal(R.items(geo,200).length,0);assert.equal(R.stats().cachedLayouts,0,'Off releases geometry references');
state.residents='standard';state.mode='classic';assert.equal(R.items(geo,200).length,0,'Original view remains the original scene');
state.mode='village';assert.equal(R.items({allRects:[]},200).length,0,'there is no invented floor when a home area is missing');
assert.equal(R.items({allRects:[{z:'pub',x1:0,y1:0,x2:1,y2:1}],kindOf:()=> 'quarters'},200).length,0,'tiny rooms safely omit residents');
for(let i=0;i<50;i++){R.items(geometry(),i*100);assert.equal(R.stats().cachedLayouts,1);assert.ok(R.stats().cachedAnchors<=4);}
const descriptors=R.descriptors();descriptors[0].label='mutated externally';assert.notEqual(R.descriptors()[0].label,descriptors[0].label,'inspection returns copies');
R.dispose();assert.equal(R.stats().cachedLayouts,0);assert.ok(R.descriptors().every(d=>d.present===false));
delete state.residents;R.items(geo,100);assert.equal(R.stats().limit,2,'older appearance preferences default to Low');
assert.equal(forbiddenCalls,0,'no App, network, storage, providers or independent timers were accessed');
assert.equal(JSON.stringify(geo),before);

// Exercise the real synthetic station projection, not only the hand-built test
// geometry. Its operational state and navigation remain owned by WorldModel.
const WorldModel=require('../frontend/app/worldmodel.js');
const fixture=require('../dev/hearthstead-preview.cjs')();
const station=WorldModel.create(fixture.save.station);
const projected=station.projectGeometry(), projectedBefore=JSON.stringify(projected);
state.residents='standard';const actual=R.items(projected,100);
assert.equal(actual.length,4,'the complete real preview geometry has safe homes for all four roles');
assert.equal(JSON.stringify(projected),projectedBefore,'real projected room, navigation and prop geometry is read-only');
assert.equal(forbiddenCalls,0);
console.log('middlework-residents: bounded ambient population, safe native anchors, opaque bodies, local actions, Original/Orthanc, motion preferences, hidden tabs, cleanup and zero operational authority PASS');
