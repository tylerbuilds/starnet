'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('frontend/app/spacebg.js', 'utf8');

function harness(withImages) {
  const requests = [], calls = [];
  class Image {
    constructor() { this.complete = true; this.naturalWidth = 1024; }
    set src(value) { requests.push(value); }
  }
  const context = {
    URL, console, Image: withImages ? Image : undefined,
    document: { baseURI: 'http://127.0.0.1:8087/' },
    window: { devicePixelRatio: 1 }, matchMedia: () => ({ matches: true })
  };
  vm.createContext(context);
  vm.runInContext(source + ';globalThis.api=SpaceBG;', context);
  const ctx = {
    fillRect: (...v) => calls.push(['fill', ...v]),
    save() {}, restore() {},
    translate: (...v) => calls.push(['translate', ...v]),
    scale: (...v) => calls.push(['scale', ...v]),
    createPattern: (image, mode) => { calls.push(['pattern', mode]); return {}; }
  };
  return { api: context.api, ctx, calls, requests };
}

const h = harness(true);
assert.ok(h.api.list().some(x => x.id === 'meadow'), 'meadow is an available real backdrop');
assert.equal(h.api.setBackdrop('meadow'), 'meadow');
const bake = h.api.bake('meadow', 800, 600);
assert.ok(bake.width > 0 && bake.height > 0, 'the fixed-tile contract produces a valid bake');
h.api.draw(h.ctx, 800, 600, 0, { scale: 2, panX: 35, panY: -20 });
assert.equal(h.api._dbgBakeState().ready, true, 'the first real draw finishes the backdrop state');
assert.deepEqual(h.requests, ['http://127.0.0.1:8087/assets/hearthstead/meadow.png']);
assert.ok(h.calls.some(x => x[0] === 'pattern' && x[1] === 'repeat'), 'the meadow is rendered, not only its flat fallback');
assert.ok(h.calls.some(x => x[0] === 'translate' && x[1] === 35 && x[2] === -20), 'the ground follows the world camera');
h.api.draw(h.ctx, 900, 650, 50, { scale: 1, panX: 80, panY: 5 });
assert.equal(h.requests.length, 1, 'camera movement and resizing reuse the image');
assert.equal(h.calls.filter(x => x[0] === 'pattern').length, 1, 'frames reuse the context pattern');
h.api.invalidate();
h.api.draw(h.ctx, 800, 600, 100, { scale: 1 });
assert.equal(h.api._dbgBakeState().ready, true, 'canvas invalidation recovers the backdrop');

const fallback = harness(false);
fallback.api.setBackdrop('meadow');
assert.doesNotThrow(() => fallback.api.draw(fallback.ctx, 800, 600, 0, null),
  'workers and environments without Image can draw the safe ground colour');
assert.ok(fallback.calls.some(x => x[0] === 'fill'));
console.log('hearthstead-backdrop: real bake, textured draw, local asset, camera, reuse, recovery and image-free fallback passed');
