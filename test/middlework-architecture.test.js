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
mode='village';
const materialStats=kind=>{
  const cv=Arch.floorTexture(kind),pixels=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
  let r=0,g=0,b=0,opaque=true;
  for(let i=0;i<pixels.length;i+=4){r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2];opaque=opaque&&pixels[i+3]===255;}
  const count=pixels.length/4;return {r:r/count,g:g/count,b:b/count,opaque};
};
for(const kind of ['hab','quarters','storage','bridge','lab','factory']) {
  const p=materialStats(kind),luma=.2126*p.r+.7152*p.g+.0722*p.b;
  check(p.opaque,'Village '+kind+' material is opaque across its complete cached texture');
  check(luma>170,'Village '+kind+' base retains readable mid/light values before local lighting');
  check(Arch.floorTexture(kind)===Arch.floorTexture(kind),'Village '+kind+' reuses its static material cache');
}
const oak=materialStats('hab'),herb=materialStats('lab');
check(oak.r-oak.b>45,'study oak has a warm timber colour rather than a grey deck');
check(herb.g-herb.b>15&&herb.r-herb.b<35,'apothecary keeps a restrained sage-stone identity');
// Observe the native bake's classified edges. Tests never rebuild their own
// topology to decide which walls, openings or architectural details may exist.
let nativeEdges,finished;const nativePaint=Arch.paint;
Arch.paint=(g,geometry,options)=>{nativeEdges=options.edges;return nativePaint(g,geometry,options);};
try{finished=Bake.bake(geo);}finally{Arch.paint=nativePaint;}
const fg=finished.baseCv.getContext('2d'),study=geo.allRects.find(q=>q.z==='study');
const edgeX=study.x1*geo.TILE,limits=[];
for(let y=(study.y1+3)*geo.TILE;y<(study.y2-2)*geo.TILE;y+=3) {
  let outer=0;
  for(let d=5;d<=20;d++)if(fg.getImageData(edgeX-d,y,1,1).data[3]>1)outer=d;
  limits.push(outer);
}
check(limits.every(d=>d>=8&&d<=16),'foundation transition stays narrow and attached to the actual outside wall');
check(new Set(limits).size>1,'foundation soil and turf silhouette varies deterministically along an exterior');
const walk=geo.allRects.find(q=>q.z==='walk'),wx=Math.floor((walk.x1+walk.x2+1)*geo.TILE/2);
const wp=fg.getImageData(wx,(walk.y1+3)*geo.TILE,1,1).data;
check(wp[3]===255&&wp[0]>wp[1]+15,'foundation planting never replaces the centre of an actual connecting route');
const north=Arch.groupedEdges(nativeEdges).find(r=>r.z==='study'&&r.side==='n'&&r.exterior&&!r.door);
const nx=north.start*geo.TILE,nw=(north.end-north.start+1)*geo.TILE,ny=north.y*geo.TILE,top=ny-Bake.WALL.up;
const windowX=nx+nw/3,windowY=top+Bake.WALL.up*.49;
const pixel=(x,y)=>[...fg.getImageData(Math.floor(x),Math.floor(y),1,1).data];
const reveal=pixel(windowX+6.3,windowY),timber=pixel(windowX-7.5,windowY),glass=pixel(windowX+3,windowY-2);
check(reveal[0]<timber[0]&&reveal[1]<timber[1],'round window retains a visibly darker inset behind its thick timber frame');
check(glass[1]>glass[0]&&glass[2]>glass[0]*.85&&glass[3]===255,'window glass is a distinct opaque reflected material, not an additive glow');
const moss=fg.getImageData(nx,Math.floor(top-5),Math.floor(nw),4).data,greens=new Set();
for(let i=0;i<moss.length;i+=4)if(moss[i+1]>moss[i]+8&&moss[i+1]>moss[i+2]*1.2&&moss[i+3]>240)
  greens.add(moss[i]+','+moss[i+1]+','+moss[i+2]);
check(greens.size>5,'moss crowns have coherent clumped tonal variation within their existing cap');
const northDoor=finished.architecture.openings.find(o=>o.side==='n'),door=finished.doorOccluders[0];
for(const dy of [2,5,8]) {
  const x=Math.floor((northDoor.x0+northDoor.x1)/2-door.x),y=Math.floor(northDoor.foot-dy-door.y);
  check(door.image.getContext('2d').getImageData(x,y,1,1).data[3]===0,'carved entry leaves the actual raised doorway throat clear at foot level '+dy);
}
const occupiedHearth=model.serialize();occupiedHearth.props.push({id:'existing-hearth',t:'hs_hearth',x:2,y:2,w:1,h:1});
const noDuplicate=Bake.bake(Model.create(occupiedHearth).projectGeometry());
const hearthBox={x:Math.floor(nx+nw/2-12),y:Math.floor(ny+8-24),w:24,h:24};
check(!Buffer.from(fg.getImageData(hearthBox.x,hearthBox.y,hearthBox.w,hearthBox.h).data)
  .equals(Buffer.from(noDuplicate.baseCv.getContext('2d').getImageData(hearthBox.x,hearthBox.y,hearthBox.w,hearthBox.h).data)),
  'an existing saved hearth suppresses the fitted architectural hearth instead of duplicating it');
const stateCv=createCanvas(geo.W,geo.H),stateCtx=stateCv.getContext('2d');
stateCtx.globalAlpha=.3;stateCtx.globalCompositeOperation='multiply';stateCtx.translate(2,3);
const transform=stateCtx.getTransform(),incomingAlpha=stateCtx.globalAlpha;Arch.paint(stateCtx,geo,{edges:nativeEdges,wallUp:Bake.WALL.up});
check(stateCtx.globalAlpha===incomingAlpha&&stateCtx.globalCompositeOperation==='multiply','wall, glass and hearth painters restore caller opacity and composition');
check(stateCtx.getTransform().e===transform.e&&stateCtx.getTransform().f===transform.f,'rounded construction restores the caller projection transform');
check(JSON.stringify(model.serialize())===docBefore&&topology()===navigationBefore,'richer construction leaves the native document and complete navigation topology untouched');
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
