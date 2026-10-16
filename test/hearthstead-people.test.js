'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const root = { dataset: { skin: 'hearthstead' } }, motion = { matches: false };
const sandbox = vm.createContext({ console, document: { documentElement: root }, matchMedia: () => motion,
  DATA: { DEFAULT_SKIN: 'blank', SKINS: { blank: { set: 'approved_android', scale: 0.25 }, robot: { set: 'approved_robot', scale: 0.25 } } } });
vm.runInContext(fs.readFileSync('frontend/app/hearthstead-people.js', 'utf8') + ';globalThis.people=HearthsteadPeople;', sandbox);
vm.runInContext(fs.readFileSync('frontend/js/assets.js', 'utf8') + ';globalThis.sprites=SPRITES;', sandbox);
const H = sandbox.people, S = sandbox.sprites;

assert.ok(H.matches({ id: 'rowan', skin: 'blank' }));
assert.ok(H.matches({ id: 'moss', skin: 'blank_green' }));
assert.ok(!H.matches({ id: 'rowan', skin: 'robot' }), 'a deliberately chosen character keeps its art');
assert.ok(!H.matches({ id: 'ULTRON', skin: 'blank' }), 'the special leader is not silently recast');
assert.equal(new Set(['agent', 'moss', 'wren'].map(id => H.variant({ id, skin: 'blank' }))).size, 3, 'the sample neighbours have distinct appearances');
assert.equal(H.variant({ id: 'moss', skin: 'blank' }), H.variant({ agentId: 'moss', id: 'crew-2', skin: 'blank' }), 'portraits and floor bodies share an identity');

const b = { id: 'rowan', skin: 'blank', px: 12.125, py: 80.375, dir: 'east', state: 'walk', odo: 0, aph: 0 };
const start = H.pose(b, 100, {}), step = H.pose({ ...b, odo: H.cycle / 4 }, 100, {});
assert.equal(start.stride, 0); assert.ok(step.stride > 0.99, 'travelling advances the legs');
assert.equal(H.pose({ ...b, odo: H.cycle / 4 }, 100, {}).stride,
  H.pose({ ...b, odo: H.cycle / 4 }, 10000, {}).stride, 'time alone cannot make a blocked foot skate');
assert.equal(H.pose({ ...b, odo: H.cycle / 4, _strideBlocked: true }, 100, {}).stride, 0, 'collision resolution stops the gait');
for (let i = 0; i < 100; i++) {
  const a = H.pose({ ...b, odo: i / 100 }, 100, {}), next = H.pose({ ...b, odo: (i + 1) / 100 }, 116, {});
  assert.ok(Math.abs(next.stride - a.stride) < 0.005, 'subpixel steps stay continuous between frames');
}
const turn = H.pose({ ...b, _resolvedTravelHeading: -3.1, _hearthsteadPose: { at: 100, angle: 3.1 } }, 116, {});
assert.ok(Math.abs(turn.angle - 3.1) < 0.05, 'turning across north/west takes the short arc');
const reduced = H.pose({ ...b, odo: H.cycle / 4, speaking: true }, 5390, { reducedMotion: true });
assert.deepEqual([reduced.stride, reduced.stepLift, reduced.breath, reduced.blink, reduced.talk], [0, 0, 0, false, 0]);
motion.matches = true;
assert.equal(H.pose({ ...b, odo: H.cycle / 4 }, 200, {}).stride, 0, 'the system motion preference is honoured');
motion.matches = false;

// Exercise the actual SPRITES entrypoint, before its asynchronous manifest loads.
// Record path coordinates to catch NaN geometry and whole-world-pixel snapping.
const calls = [], stack = [];
const g = { globalAlpha: 0.7,
  save() { stack.push(this.globalAlpha); }, restore() { this.globalAlpha = stack.pop(); },
  createLinearGradient() { return { addColorStop() {} }; } };
for (const method of ['beginPath', 'closePath', 'fill', 'stroke', 'ellipse', 'translate', 'scale', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo']) {
  g[method] = (...args) => { assert.ok(args.filter(v => typeof v === 'number').every(Number.isFinite), method + ' has finite coordinates'); calls.push([method, ...args]); };
}
assert.equal(S.ready, true, 'the local villagers need no sprite downloads for first paint');
assert.equal(S.isSkinReady('blank'), true);
const original = { px: b.px, py: b.py, odo: b.odo, skin: b.skin, state: b.state };
for (const dir of ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']) {
  const body = { ...b, dir };
  const geom = S.drawBody(g, body, 100, {});
  assert.ok(geom.top < body.py && geom.h > 20 && geom.w > 0);
  assert.ok(body._poseLast.key.startsWith('hearthstead.'), 'renderer diagnostics identify the visible art');
}
S.drawBody(g, b, 116, {});
assert.ok(calls.some(c => c[0] === 'translate' && c[1] === b.px && c[2] === b.py), 'drawing preserves fractional world positions');
assert.deepEqual({ px: b.px, py: b.py, odo: b.odo, skin: b.skin, state: b.state }, original, 'the renderer cannot move or reconfigure an agent');
assert.equal(g.globalAlpha, 0.7, 'the canvas alpha is restored'); assert.equal(stack.length, 0, 'all canvas saves are balanced');
const seated = { ...b, sitting: true, seatLift: 7, state: 'idle' };
assert.ok(S.drawBody(g, seated, 200, {}).top < b.py - 30, 'the body honours the furniture seat lift');
assert.equal(S.drawBody(g, { ...b, skin: 'robot' }, 200, {}), null, 'other skins still use the regular sprite loader');
root.dataset.skin = 'classic';
assert.ok(!H.matches(b));
assert.equal(S.drawBody(g, b, 200, {}), null, 'Original view restores the original sprite path');
root.dataset.skin = 'hearthstead';
assert.ok(S.drawBody(g, b, 216, {}), 'returning to Countryside view works without reloading');
const html = fs.readFileSync('frontend/index.html', 'utf8');
assert.ok(html.indexOf('src="app/hearthstead-people.js"') < html.indexOf('src="js/assets.js"'), 'the shared renderer is loaded before the sprite engine');
// Warm the real native loader, then switch from a geometry-only villager pose
// while it is still inside the native renderer's dissolve window. A bitmap
// dissolve must never try to draw that pose's absent image.
(async () => {
  sandbox.SpriteLoadPlan = require('../frontend/js/sprite-load-plan.js');
  sandbox.fetch = async () => ({ ok: true, json: async () => ({ sprites: {
    'approved_android.rot.south': ['approved_android/rot_south.png']
  } }) });
  sandbox.Image = class {
    constructor() { this.width = 92; this.height = 92; }
    set src(value) { this.source = value; this.onload(); }
  };
  sandbox.document.createElement = () => ({ width: 0, height: 0, getContext: () => ({
    drawImage() {}, getImageData() { throw new Error('measurement unavailable in this harness'); }
  }) });
  g.drawImage = image => assert.ok(image && image.width > 0, 'every native bitmap draw has a real frame');
  await S.init();
  const switcher = { ...b, dir: 'south', state: 'idle' };
  S.drawBody(g, switcher, 300, {});
  assert.ok(switcher._poseLast.key.startsWith('hearthstead.'));
  root.dataset.skin = 'classic';
  assert.ok(S.drawBody(g, switcher, 316, {}), 'a warm native renderer resumes immediately after the theme change');
  assert.ok(switcher._poseLast.f, 'the restored native pose contains its bitmap');
  assert.equal(switcher._poseFade, null, 'a geometry-only predecessor does not enter a bitmap dissolve');
  assert.equal(stack.length, 0);
  console.log('hearthstead-people: real sprite entrypoint, identities, continuous gait, turning, collisions, motion preferences, geometry, seating and warm classic transition passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
