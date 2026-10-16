'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { fnBody } = require('./_assert');

// Exercise the real world dispatcher: a rig's own opacity test cannot prove that
// native arrival state reaches it, especially when the light engine is absent.
const source = fs.readFileSync(require.resolve('../frontend/app/world.js'), 'utf8');
const draw = fnBody(source, 'function drawAgent(');
assert.ok(draw.length > 1000 && draw.length < 16000, 'extract exactly the body dispatcher');
const execute = new Function('ctx', 'SPRITES', 'agent', 'input', `
  const bornAt=input.bornAt||0, arrivalScene=input.arrivalScene||null;
  const Arrival={frame:()=>({body:input.arrivalOpacity})};
  const sceneRenderer={sampleLight:()=>input.light||null};
  const reduceMotion=()=>true, drawFallback=()=>{}, overlaysOn=false;
  const wakeAt=0, levelUpAt=0;
  ${draw}
  return drawAgent(input.now||2000,agent);
`);
function paint(input = {}) {
  const actor = { id: 'agent', px: 24, py: 48, ...input.actor };
  const ctx = { globalAlpha: input.alpha ?? .23 };
  const calls = [];
  const SPRITES = { ready: true, loading: false, drawBody(g, body, now, appearance) {
    calls.push({ alpha: g.globalAlpha, appearance, x: body.px, y: body.py });
    if (input.throw) { g.globalAlpha = .01; throw new Error('paint failed'); }
    return { top: body.py - 20 };
  } };
  let error;
  try { execute(ctx, SPRITES, actor, input); } catch (e) { error = e; }
  return { ctx, actor, calls, error };
}
const ordinary = paint();
assert.equal(ordinary.calls[0].appearance.opacity, 1, 'ordinary theme bodies are explicitly opaque');
assert.equal(ordinary.calls[0].alpha, .23, 'native skin path retains its inherited drawing semantics');
assert.equal(ordinary.calls[0].appearance.reducedMotion, true, 'motion preference reaches an unlit rig');
assert.equal(ordinary.calls[0].appearance.skipGroundShadow, false, 'unlit rigs retain their contact shadow');
assert.equal(ordinary.ctx.globalAlpha, .23, 'caller alpha survives body drawing');

const arriving = paint({ arrivalScene: { at: 1950 }, arrivalOpacity: .37 });
assert.equal(arriving.calls[0].appearance.opacity, .37, 'arrival uses explicit whole-actor opacity');
assert.equal(arriving.calls[0].alpha, .23 * .37, 'native sprites retain their original arrival multiplication');
assert.equal(arriving.ctx.globalAlpha, .23);

const birth = paint({ bornAt: 1900 });
assert.ok(Math.abs(birth.calls[0].appearance.opacity - .244) < 1e-9, 'first-breath fade remains intentional');
const light = { color: [200, 180, 140], strength: .5 };
assert.equal(paint({ light }).calls[0].appearance.light, light, 'actual lighting sample passes through');
assert.equal(paint({ light }).calls[0].appearance.skipGroundShadow, true, 'lit standing actors use the compositor contact shadow');
const seated = paint({ light, actor: { seated: true, seatPx: 33, seatPy: 55 } });
assert.equal(seated.calls[0].appearance.skipGroundShadow, false, 'seated rigs keep their pose-specific shadow');
assert.deepEqual([seated.calls[0].x, seated.calls[0].y], [33, 55]);
assert.deepEqual([seated.actor.px, seated.actor.py], [24, 48], 'drawing never relocates the logical actor');
const broken = paint({ throw: true, actor: { seated: true, seatPx: 33, seatPy: 55 } });
assert.equal(broken.error.message, 'paint failed');
assert.equal(broken.ctx.globalAlpha, .23, 'failed paint does not leak alpha into subsequent entities');
assert.deepEqual([broken.actor.px, broken.actor.py], [24, 48], 'failed paint restores logical coordinates');
console.log('world-presentation-alpha: opacity, arrival, lighting and restoration passed');
