'use strict';
// Real Canvas and native projection: test the rendering boundary, not a second
// model implementation. No runtime, workspace, provider or saved user state.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const {createCanvas}=require('@napi-rs/canvas');
let mode='village';
const U={clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
  hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;},
  shade(hex,f){const n=parseInt(String(hex).slice(1),16);return '#'+[(n>>>16)&255,(n>>>8)&255,n&255].map(c=>Math.max(0,Math.min(255,Math.round(f<0?c*(1+f):c+(255-c)*f))).toString(16).padStart(2,'0')).join('');}};
const sandbox=vm.createContext({console,U,document:{createElement:()=>createCanvas(1,1)},
  HearthsteadRealm:{active:()=>mode!=='classic',dark:()=>mode==='orthanc'},
  IndustrialTextures:{detailContext(g){throw Error('Themed base must bypass industrial detail plates');}}});
const load=(file,name)=>{vm.runInContext(fs.readFileSync(file,'utf8')+';globalThis.'+name+'='+name+';',sandbox);return sandbox[name];};
const Arch=load('frontend/app/middlework-architecture.js','MiddleworkArchitecture');
const Model=load('frontend/app/worldmodel.js','WorldModel');
const Bake=load('frontend/app/stationbake.js','StationBake');
const hash=cv=>crypto.createHash('sha256').update(cv.toBuffer('image/png')).digest('hex');
const make=()=>{
  const doc=Model.defaultDoc(1);doc.rooms={};doc.order=[];doc.props=[];doc.belts={};doc.edges=[];
  doc.meta.spawnRoomId='study';doc.meta.trunkRoomId='study';
  for(const [id,kind,rects]of [
    ['study','hab',[{x1:0,y1:0,x2:17,y2:10}]],
    ['tavern','quarters',[{x1:0,y1:17,x2:17,y2:28}]],
    ['walk','corridor',[{x1:7,y1:11,x2:9,y2:16}]],
    ['irregular','lab',[{x1:24,y1:1,x2:35,y2:6},{x1:24,y1:7,x2:28,y2:13}]]
  ]){doc.rooms[id]={id,name:id,kind,rects,floorPaint:{},floorStyle:'hull',floorMat:'alloy',wallStyle:'hull',wallMat:'bulkhead'};doc.order.push(id);}
  return Model.create(doc);
};
const model=make(),geo=model.projectGeometry(),docBefore=JSON.stringify(model.serialize());
const topology=()=>JSON.stringify({grid:geo.zoneGrid,doors:geo.doorDefs,blocked:[...geo.blockedTiles],
  navigation:Array.from({length:geo.ROWS},(_,y)=>Array.from({length:geo.COLS},(_,x)=>[geo.walkable(x,y),geo.canStep(x,y,x+1,y),geo.canStep(x,y,x,y+1)]))});
const navigationBefore=topology();
let assertions=0;const check=(value,label)=>{assert.ok(value,label);assertions++;};
const texHashes=[];
for(const theme of ['village','orthanc']) {
  mode=theme;
  const baked=Bake.bake(geo),again=Bake.bake(geo);
  check(baked.architecture.realm===theme,theme+' owns the actual base pass');
  check(hash(baked.baseCv)===hash(again.baseCv),theme+' static architecture is deterministic');
  check(baked.architecture.openings.length===2,theme+' paints precisely the two real room/corridor openings');
  check(baked.doorOccluders.length===1,theme+' keeps the one raised north doorway in native depth ordering');
  for(const opening of baked.architecture.openings) {
    const x=Math.floor((opening.x0+opening.x1)/24),y=opening.y/12;
    check(geo.canStep(x,y-1,x,y),theme+' visible opening is genuinely passable');
  }
  const g=baked.baseCv.getContext('2d');
  for(const z of ['study','tavern','irregular']) {
    const r=geo.allRects.find(q=>q.z===z),x=(r.x1+3)*12+6,y=(r.y1+3)*12+6;
    check(g.getImageData(x,y,1,1).data[3]===255,theme+' '+z+' base material is opaque');
  }
  const z=geo.zones.irregular;
  check(g.getImageData((z.x2-1)*12,(z.y2-1)*12,1,1).data[3]===0,theme+' preserves the L-shaped room notch');
  const occ=baked.doorOccluders[0],pixels=occ.image.getContext('2d').getImageData(0,0,occ.w,occ.h).data;
  const bottom=((occ.h-3)*occ.w+Math.floor(occ.w/2))*4+3;
  check(pixels[bottom]===0,theme+' doorway ring does not copy floor through the open throat');
  check(baked.navLights.length===0,theme+' burrow/stone construction contains no spacecraft navigation hardware');
  check(JSON.stringify(model.serialize())===docBefore,theme+' leaves the document untouched');
  check(topology()===navigationBefore,theme+' preserves all navigation, door and ownership answers');
  const kinds=['hab','quarters','bridge','lab','factory','storage','corridor'];
  const surfaces=kinds.map(k=>hash(Arch.floorTexture(k)));
  check(new Set(surfaces).size===7,theme+' gives all seven room materials distinct artwork');texHashes.push(...surfaces);
  // All masks must be subsets of genuinely painted construction, including
  // the former tall corridor-wall area: no ambient rectangle can hang in void.
  const base=g.getImageData(0,0,geo.W,geo.H).data,light=baked.lightCv.getContext('2d').getImageData(0,0,geo.W,geo.H).data;
  let leaks=0;for(let i=3;i<base.length;i+=4)if(base[i]===0&&light[i]>0)leaks++;
  check(leaks===0,theme+' lighting stays on actual painted surfaces');
}
check(new Set(texHashes).size===14,'both realms have their own complete material vocabulary');
// A sealed room must never acquire an inviting fake entrance from the art.
const sealedDoc=model.serialize();sealedDoc.props.push({id:'seal',t:'airlock',x:1,y:19,w:1,h:1,block:false,door:'closed'});
mode='village';const sealed=Bake.bake(Model.create(sealedDoc).projectGeometry());
check(sealed.architecture.openings.length===1&&!sealed.architecture.openings.some(o=>o.z==='tavern'),'sealed native connection stays visually closed while the other room remains open');
// Original view is byte-for-byte the native painter, even when the module is
// loaded. Compare against the exact baseline source in an isolated VM.
mode='classic';sandbox.IndustrialTextures=undefined;
const current=Bake.bake(geo);
const baselineSource=fs.readFileSync('frontend/app/stationbake.js','utf8');
const reference=vm.createContext({console,U,document:sandbox.document});
vm.runInContext(baselineSource+';globalThis.Bake=StationBake;',reference);
const original=reference.Bake.bake(geo);
check(hash(current.baseCv)===hash(original.baseCv),'Original view keeps native base bytes');
check(hash(current.lightCv)===hash(original.lightCv),'Original view keeps native lightmap bytes');
check(!current.architecture,'Original view has no themed architecture');
console.log('middlework-architecture: '+assertions+' real Canvas checks passed (opaque surfaces, native openings, masks, both realms, unchanged document/navigation and Original parity)');
