'use strict';
// Assert the input contract at the real native mouse/wheel seam. Browser proof
// additionally exercises these events against the running world and selection.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
class InputEvent extends Event {
  constructor(type, options = {}) { super(type, options); Object.assign(this, Object.fromEntries(Object.entries(options).filter(([k]) => !['bubbles','cancelable'].includes(k)))); }
}
class Canvas extends EventTarget {
  constructor() { super(); this.style = {}; this.captures = []; this.focuses = 0; }
  setPointerCapture(id) { this.captures.push(id); }
  focus() { this.focuses++; }
}
const wrap = {}, doc = new EventTarget(), win = new EventTarget();
let canvas = new Canvas(), observe;
doc.getElementById = id => id === 'stage-wrap' ? wrap : id === 'stage' ? canvas : null;
const all = [], releases = [];
function record(node) {
  for (const type of ['mousedown','mousemove','mouseup','mouseleave','wheel']) node.addEventListener(type, e => all.push({ node, type, x:e.clientX, y:e.clientY, delta:e.deltaY, buttons:e.buttons }));
}
record(canvas); win.addEventListener('mouseup', () => releases.push('release'));
vm.runInNewContext(fs.readFileSync(require.resolve('../frontend/app/middlework-touch.js'),'utf8'), {
  document: doc, window: win, PointerEvent: InputEvent, MouseEvent: InputEvent, WheelEvent: InputEvent, AbortController,
  MutationObserver: class { constructor(fn) { observe=fn; } observe() {} }
});
doc.dispatchEvent(new Event('DOMContentLoaded'));
const fire = (node, type, id, x, y, pointerType='touch') => {
  const e = new InputEvent(type,{cancelable:true,pointerId:id,clientX:x,clientY:y,pointerType});node.dispatchEvent(e);return e;
};
assert.equal(canvas.style.touchAction,'none','the world is a direct manipulation surface');
assert.equal(fire(canvas,'pointerdown',1,70,90).defaultPrevented,true,'suppress compatibility mouse double picks');
fire(canvas,'pointerup',1,75,93);
assert.equal(all.filter(e=>e.type==='mouseup').length,1,'a natural fingertip tap selects exactly once');
assert.deepEqual(all.find(e=>e.type==='mouseup'&&e.node===canvas), { node:canvas,type:'mouseup',x:75,y:93,delta:undefined,buttons:0 },'native picking receives the actual final CSS coordinates');
assert.equal(canvas.focuses,1,'keyboard inspection and accessible canvas focus remain available');
all.length=0;
fire(canvas,'pointerdown',2,100,100); fire(canvas,'pointermove',2,140,125);fire(canvas,'pointerup',2,140,125);
assert.ok(all.some(e=>e.type==='mousemove'&&e.x===140&&e.buttons===1),'one finger forwards native drag input');
assert.equal(all.filter(e=>e.type==='mouseup').length,0,'a pan cannot become a canvas pick');
assert.ok(releases.length,'a pan releases the native window drag');
all.length=0;
fire(canvas,'pointerdown',3,100,100);fire(canvas,'pointerdown',4,200,100);
fire(canvas,'pointermove',4,250,100);
const zoom=all.find(e=>e.type==='wheel');
assert.ok(zoom,'two fingers enter the existing wheel camera seam');
assert.ok(Math.abs(Math.exp(-zoom.delta*.0015)-1.5)<1e-10,'pinch distance has the same anchored scale ratio as native wheel zoom');
assert.equal(zoom.x,150);assert.equal(zoom.y,100);
// Apply the native wheel+drag algebra to an existing camera. The world point
// between the fingers must remain under their moving midpoint, not drift.
const initialScale=2,initialPan=40,oldMidpoint=150,newMidpoint=175;
const worldBetweenFingers=(oldMidpoint-initialPan)/initialScale;
const nextScale=initialScale*Math.exp(-zoom.delta*.0015);
const nextPan=zoom.x-((zoom.x-initialPan)/initialScale)*nextScale+(newMidpoint-oldMidpoint);
assert.ok(Math.abs((newMidpoint-nextPan)/nextScale-worldBetweenFingers)<1e-10,'pinching preserves the native world point under the moving finger midpoint');
fire(canvas,'pointerup',4,250,100);fire(canvas,'pointerup',3,100,100);
assert.equal(all.filter(e=>e.type==='mouseup').length,0,'lifting either pinch finger cannot pick an object');
all.length=0;
fire(canvas,'pointerdown',5,100,100);fire(canvas,'pointercancel',5,100,100);
assert.equal(all.filter(e=>e.type==='mouseup').length,0,'OS cancellation cannot activate equipment');
fire(canvas,'pointerdown',6,100,100);doc.dispatchEvent(new Event('middlework:sheet'));fire(canvas,'pointerup',6,100,100);
assert.equal(all.filter(e=>e.type==='mouseup').length,0,'opening a sheet cancels an in-flight world gesture');
const old=canvas;canvas=new Canvas();record(canvas);observe();
all.length=0;fire(old,'pointerdown',7,100,100);fire(old,'pointerup',7,100,100);
assert.equal(all.length,0,'recovered canvases do not retain old touch listeners');
fire(canvas,'pointerdown',8,100,100);fire(canvas,'pointerup',8,100,100);
assert.equal(all.filter(e=>e.type==='mouseup').length,1,'native canvas recovery reconnects touch picking once');
all.length=0;
for (const pointerType of ['mouse','pen']) {
  const e=fire(canvas,'pointerdown',9,100,100,pointerType);fire(canvas,'pointerup',9,100,100,pointerType);
  assert.equal(e.defaultPrevented,false,'native desktop pointer behaviour is left alone');
}
assert.equal(all.length,0,'desktop input cannot produce duplicate synthetic clicks');
assert.equal(fs.readFileSync(require.resolve('../frontend/app/middlework-touch.js'),'utf8').includes('localStorage'),false,'touch input stores no preference or operational data');
console.log('middlework-touch: single native picks, jitter, pan/pinch ratios, cancellation, sheet interruption, recovery and desktop isolation passed');
