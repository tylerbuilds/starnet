'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createCanvas } = require('@napi-rs/canvas');

const root = { dataset: { skin: 'hearthstead' } };
const realm = {
  active: () => root.dataset.skin !== 'classic',
  dark: () => root.dataset.skin === 'orthanc',
  isLead: () => false,
  profile: () => ({ id: 'gandalf' }),
  PROFILES: Object.fromEntries(['gandalf', 'elrond', 'sauron'].map(id => [id, { id }]))
};
const sandbox = vm.createContext({ console, HearthsteadRealm: realm,
  document: { documentElement: root, createElement: () => createCanvas(1, 1) },
  matchMedia: () => ({ matches: false }),
  DATA: { DEFAULT_SKIN: 'blank', SKINS: { blank: { set: 'approved_android', scale: .25 } } }
});
for (const [file, name] of [
  ['frontend/app/hearthstead-people.js', 'HearthsteadPeople'],
  ['frontend/app/hearthstead-overseers.js', 'HearthsteadOverseers'],
  ['frontend/js/assets.js', 'SPRITES']
]) vm.runInContext(fs.readFileSync(file, 'utf8') + ';globalThis.' + name + '=' + name + ';', sandbox);

const SIZE = 400, SCALE = 4;
function draw(body, { background, incoming = 1, composition = 'source-over', opacity } = {}) {
  const canvas = createCanvas(SIZE, SIZE), ctx = canvas.getContext('2d');
  if (background != null) {
    for (let y = 0; y < SIZE; y += 5) for (let x = 0; x < SIZE; x += 5) {
      ctx.fillStyle = ((x / 5 + y / 5 + background) % 2) ? '#f5e7c3' : '#152d46';
      ctx.fillRect(x, y, 5, 5);
    }
  }
  ctx.scale(SCALE, SCALE);
  ctx.globalAlpha = incoming; ctx.globalCompositeOperation = composition;
  const beforeAlpha = ctx.globalAlpha, beforeTransform = ctx.getTransform();
  const original = { px: body.px, py: body.py, skin: body.skin, state: body.state, odo: body.odo };
  const geom = sandbox.SPRITES.drawBody(ctx, body, 100, {
    reducedMotion: false, skipGroundShadow: true,
    ...(opacity === undefined ? {} : { opacity })
  });
  assert.ok(geom && geom.top < body.py, 'the themed renderer draws a body');
  assert.equal(ctx.globalAlpha, beforeAlpha, 'body painting restores incoming alpha');
  assert.equal(ctx.globalCompositeOperation, composition, 'body painting restores incoming blend mode');
  assert.deepEqual(ctx.getTransform(), beforeTransform, 'body painting preserves the native camera transform');
  assert.deepEqual({ px: body.px, py: body.py, skin: body.skin, state: body.state, odo: body.odo }, original,
    'rendering cannot move, reconfigure or advance the real actor');
  assert.equal(body._poseFade, null, 'procedural bodies cannot leave a native bitmap dissolve behind');
  return ctx.getImageData(0, 0, SIZE, SIZE).data;
}
function interiors(pixels) {
  const result = [];
  for (let y = 1; y < SIZE - 1; y++) for (let x = 1; x < SIZE - 1; x++) {
    // Exclude antialiased outlines, tiny face details and the silhouette edge.
    let solid = true;
    for (let dy = -1; solid && dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (pixels[((y + dy) * SIZE + x + dx) * 4 + 3] !== 255) { solid = false; break; }
    }
    if (solid) result.push((y * SIZE + x) * 4);
  }
  assert.ok(result.length > 900, 'the rig has a substantial opaque body interior');
  return result;
}
let poses = 0, checkedPixels = 0;
for (const mode of ['hearthstead', 'orthanc']) {
  root.dataset.skin = mode;
  for (const skin of ['blank', 'hs_gandalf', 'hs_elrond', 'hs_sauron']) {
    for (const dir of ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']) {
      for (const pose of [{ state: 'idle' }, { state: 'walk', odo: 5.5 }, { state: 'idle', sitting: true, seatLift: 7 }]) {
        const body = { id: 'solid-actor', skin, px: 50, py: 85, dir, noShadow: true, odo: 0, ...pose };
        const clean = draw({ ...body }), core = interiors(clean);
        const dirty = draw({ ...body }, { incoming: .35, composition: 'multiply' });
        assert.deepEqual(dirty, clean,
          `${mode}/${skin}/${dir}/${pose.state}: a previous effect cannot make the ordinary rig translucent`);
        const patternA = draw({ ...body }, { background: 0, incoming: .35, composition: 'multiply' });
        const patternB = draw({ ...body }, { background: 1, incoming: .7, composition: 'screen' });
        for (const index of core) {
          for (let channel = 0; channel < 4; channel++) {
            // A subpixel edge may quantise to alpha 255 while retaining <1/255
            // coverage error. Permit that single colour unit, never floor detail.
            assert.ok(Math.abs(patternA[index + channel] - clean[index + channel]) <= 1, 'floor pattern cannot show through clothing');
            assert.ok(Math.abs(patternB[index + channel] - clean[index + channel]) <= 1, 'changing the floor cannot change a solid body');
          }
        }
        poses++; checkedPixels += core.length;
      }
    }
  }
}

for (const skin of ['blank', 'hs_gandalf', 'hs_elrond', 'hs_sauron']) {
  const body = { id: 'arrival-actor', skin, px: 50, py: 85, dir: 'south', state: 'idle', noShadow: true };
  const hidden = draw({ ...body }, { incoming: .8, opacity: 0 });
  assert.ok(hidden.every(channel => channel === 0), 'an explicit zero-opacity arrival remains invisible');
  const partialA = draw({ ...body }, { incoming: .1, opacity: .3 });
  const partialB = draw({ ...body }, { incoming: .9, opacity: .3 });
  assert.deepEqual(partialA, partialB, 'intentional arrival/preview opacity has one explicit owner');
  const torsoIndex = ((skin === 'blank' ? 295 : 266) * SIZE + 200) * 4 + 3;
  assert.ok(partialA[torsoIndex] > 0 && partialA[torsoIndex] < 255,
    'intentional arrival/preview fading is retained instead of forcing all bodies opaque');
  assert.deepEqual(draw({ ...body }, { opacity: -1 }), hidden, 'negative opacity is clamped safely');
  assert.deepEqual(draw({ ...body }, { opacity: 2 }), draw({ ...body }), 'opacity cannot exceed a solid body');
}
console.log(`hearthstead-solidity: ${poses} actor poses and ${checkedPixels} interior pixels: opaque rigs, no patterned-floor bleed, isolated draw state, preserved arrival/preview opacity PASS`);
