'use strict';
// The room lookup crosses an existing native API whose return is an ID, not a
// room record. Exercise the helper against the real model, including voids.
const assert=require('node:assert/strict'),fs=require('node:fs');
const Model=require('../frontend/app/worldmodel.js');
const station=Model.create(Model.defaultDoc(0));
const source=fs.readFileSync(require.resolve('../frontend/app/world.js'),'utf8');
const start=source.indexOf('  function roomInspectionAt('),end=source.indexOf('  // the nearest PLACED body',start);
assert.ok(start>=0&&end>start);
const room=Object.values(station.serialize().rooms)[0],rect=room.rects[0],before=JSON.stringify(station.serialize());
const geo={origin:{tx:rect.x1-2,ty:rect.y1-2}},cv={getBoundingClientRect:()=>({left:100,top:50,right:300,bottom:250,width:200,height:200})};
let worldPoint={x:30,y:30};
const inspect=new Function('cv','geo','station','toWorld','tileOf','roomOfLocalTile',source.slice(start,end)+';return roomInspectionAt;')(
  cv,geo,station,()=>worldPoint,(x,y)=>({x:Math.floor(x/12),y:Math.floor(y/12)}),
  (x,y)=>station.roomAt(x+geo.origin.tx,y+geo.origin.ty));
assert.equal(typeof station.roomAt(rect.x1,rect.y1),'string','the actual model returns an ID string');
assert.deepEqual(inspect(150,100),{id:room.id,name:room.name,kind:room.kind},'inspection resolves the existing native room record');
for(const [x,y]of [[99,100],[301,100],[150,49],[150,251],[NaN,100],[150,Infinity]])assert.equal(inspect(x,y),null,'outside or malformed pointers produce no label');
worldPoint={x:-12000,y:-12000};assert.equal(inspect(150,100),null,'real model void has no invented room');
assert.equal(JSON.stringify(station.serialize()),before,'inspection never mutates native layout or ownership');
console.log('middlework-inspection: real native room IDs, origin mapping, bounds, voids and unchanged document passed');

// Exercise the event controller through a replacement canvas just as the native
// watchdog does: copied theme attributes must not become Original's defaults.
const vm=require('node:vm');
class Element extends EventTarget {
  constructor(){super();this.attrs=new Map();this.children=[];this.hidden=false;}
  get id(){return this.attrs.get('id');} set id(v){this.attrs.set('id',v);}
  getAttribute(k){return this.attrs.has(k)?this.attrs.get(k):null;}
  setAttribute(k,v){this.attrs.set(k,String(v));} removeAttribute(k){this.attrs.delete(k);}
  set tabIndex(v){this.setAttribute('tabindex',v);} get tabIndex(){return +(this.getAttribute('tabindex')||-1);}
  append(...nodes){this.children.push(...nodes);} appendChild(n){this.children.push(n);return n;}
}
const wrap=new Element();wrap.id='stage-wrap';let canvas=new Element();canvas.id='stage';
canvas.setAttribute('aria-label','Native station');canvas.setAttribute('aria-describedby','native-help');wrap.appendChild(canvas);
const find=(n,id)=>n.id===id?n:n.children.map(c=>find(c,id)).find(Boolean);
const doc=new EventTarget();doc.getElementById=id=>find(wrap,id);doc.createElement=()=>new Element();
let enabled=true,observe;const frames=[];
const sandbox={document:doc,AbortController,
  MutationObserver:class{constructor(fn){observe=fn;}observe(){}},
  HearthsteadRealm:{active:()=>enabled,room:()=>({label:'The study',description:'A place to think.'})},
  App:{station:()=>station},World:{roomInspectionAt:()=>({id:room.id,name:room.name,kind:room.kind}),frameReviewRoom:id=>frames.push(id)}};
vm.runInNewContext(fs.readFileSync(require.resolve('../frontend/app/middlework-inspection.js'),'utf8'),sandbox);
doc.dispatchEvent(new Event('DOMContentLoaded'));
const reveal=doc.getElementById('mw-room-reveal');assert.ok(reveal.hidden);
const fire=(node,type,properties={})=>{const event=new Event(type,{cancelable:true});Object.assign(event,properties);node.dispatchEvent(event);return event;};
fire(canvas,'focus');assert.equal(reveal.hidden,false);assert.equal(reveal.children[0].textContent,room.name);
fire(canvas,'keydown',{key:'Enter'});assert.deepEqual(frames,[room.id],'keyboard inspection reframes only the real native room');
fire(canvas,'mousedown',{clientX:150,clientY:100});
const old=canvas;canvas=new Element();canvas.attrs=new Map(old.attrs);wrap.children[0]=canvas;observe();
assert.equal(canvas.getAttribute('aria-describedby'),'native-help mw-room-help','native recovery cannot duplicate inspection descriptions');
fire(canvas,'keydown',{key:'Escape'});assert.ok(reveal.hidden);
fire(old,'focus');assert.ok(reveal.hidden,'replaced canvases have no retained inspection handlers');
fire(canvas,'mousemove',{clientX:150,clientY:100});assert.equal(reveal.hidden,false,'replacement releases any held pointer from the old canvas');
enabled=false;doc.dispatchEvent(new Event('hearthstead:realm'));
assert.ok(reveal.hidden);assert.equal(canvas.getAttribute('aria-label'),'Native station');
assert.equal(canvas.getAttribute('aria-describedby'),'native-help');assert.equal(canvas.getAttribute('tabindex'),null);
assert.equal(canvas.getAttribute('aria-keyshortcuts'),null,'Original regains its exact native attributes after recovery');
assert.equal(JSON.stringify(station.serialize()),before);
console.log('middlework-inspection: keyboard selection, native recovery, handler cleanup and Original attributes passed');
