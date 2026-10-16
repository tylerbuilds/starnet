'use strict';
// Exercise the actual divider/controller against DOM event targets. Canvas size,
// text wrapping and hit testing are checked separately in the rendered preview.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('frontend/app/chatresize.js', 'utf8');

function fixture({ skin = 'hearthstead', width = 1600, stored = {}, blocked = false, phone = false } = {}) {
  const writes = [], storage = new Map(Object.entries(stored)), raf = [];
  class Node {
    constructor(id) {
      this.id = id; this.listeners = new Map(); this.attrs = new Map(); this.children = [];
      this.hidden = false; this.styleValues = new Map(); this.scrollTop = 170;
      this.scrollHeight = 1000; this.clientHeight = 400; this.offsetWidth = width;
      const classes = new Set(); this.classList = {
        add: k => classes.add(k), remove: k => classes.delete(k), contains: k => classes.has(k),
        toggle(k, value) { const next = value == null ? !classes.has(k) : !!value; if (next) classes.add(k); else classes.delete(k); return next; }
      };
      this.style = { setProperty: (k, v) => this.styleValues.set(k, String(v)), getPropertyValue: k => this.styleValues.get(k) || '', removeProperty: k => this.styleValues.delete(k) };
    }
    addEventListener(k, fn) { if (!this.listeners.has(k)) this.listeners.set(k, []); this.listeners.get(k).push(fn); }
    emit(type, props = {}) { const event = { type, button: 0, pointerId: 1, preventDefault() { this.defaultPrevented = true; }, ...props }; for (const fn of this.listeners.get(type) || []) fn(event); return event; }
    appendChild(n) { this.children.push(n); }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    removeAttribute(k) { this.attrs.delete(k); }
    getAttribute(k) { return this.attrs.get(k) || null; }
    getBoundingClientRect() { return this.id === 'stage-wrap' ? { left: width > 1120 ? 260 : 228 } : { left: 0, right: width, width }; }
    querySelector() { return this.header; }
    setPointerCapture() {}
    releasePointerCapture() {}
  }
  const ids = new Map(['comms-resizer', 'screen-game', 'chat-panel', 'stage-wrap', 'chat-log'].map(id => [id, new Node(id)]));
  const header = new Node('header'); ids.get('chat-panel').header = header;
  const doc = new Node('document'); doc.documentElement = new Node('html'); doc.documentElement.dataset = { skin }; doc.body = new Node('body');
  doc.getElementById = id => ids.get(id) || null; doc.createElement = () => new Node('button');
  const win = new Node('window'); win.innerWidth = width; win.dispatchEvent = e => win.emit(e.type);
  win.matchMedia = () => ({ matches: phone });
  const context = vm.createContext({ document: doc, window: win, Event: class { constructor(type) { this.type = type; } },
    getComputedStyle: n => ({ paddingRight: '16px', columnGap: '12px', getPropertyValue: k => n.style.getPropertyValue(k) }),
    localStorage: { getItem(k) { if (blocked) throw Error('blocked'); return storage.get(k) || null; },
      setItem(k, v) { if (blocked) throw Error('blocked'); writes.push(k); storage.set(k, String(v)); },
      removeItem(k) { if (blocked) throw Error('blocked'); writes.push(k); storage.delete(k); } },
    requestAnimationFrame: fn => { raf.push(fn); return raf.length; }, cancelAnimationFrame() {} });
  vm.runInContext(source, context);
  const seam = ids.get('comms-resizer'), game = ids.get('screen-game'), log = ids.get('chat-log'), button = header.children[0];
  return { storage, writes, seam, game, log, button, panel: ids.get('chat-panel'),
    width: () => Number.parseInt(game.style.getPropertyValue('--chat-w'), 10),
    tick() { while (raf.length) raf.shift()(); },
    realm(next) { doc.documentElement.dataset.skin = next; doc.emit('hearthstead:realm'); },
    mobile(next) { phone = next; doc.documentElement.classList.toggle('mw-phone', next); doc.emit('middlework:mobile'); },
    resize(next) { width = next; win.innerWidth = next; game.offsetWidth = next; win.emit('resize'); }
  };
}

const f = fixture({ stored: { 'starnet.chatw': '420', 'starnet.save': 'untouched', 'starnet.settings': 'native' } });
assert.equal(f.width(), 420, 'first theme visit honours an existing native divider width');
assert.equal(f.seam.tabIndex, 0);
assert.equal(f.button.getAttribute('aria-expanded'), 'true');
const samePanel = f.panel, sameLog = f.log;
f.log.scrollTop = 175; f.panel.unsentDraft = 'Keep this unsent draft';
f.button.emit('click');
assert.ok(f.game.classList.contains('mw-comms-collapsed'));
assert.equal(f.button.getAttribute('aria-expanded'), 'false');
f.button.emit('click'); f.tick();
assert.equal(f.panel, samePanel); assert.equal(f.log, sameLog);
assert.equal(f.log.scrollTop, 175, 'collapse restores a reader away from the bottom');
assert.equal(f.panel.unsentDraft, 'Keep this unsent draft');

f.seam.emit('keydown', { key: 'ArrowLeft' }); assert.equal(f.width(), 436);
f.seam.emit('keydown', { key: 'End' }); assert.equal(f.width(), 560, 'normal resize cannot swallow the stage');
assert.equal(f.seam.getAttribute('aria-valuenow'), '560');
f.seam.emit('keydown', { key: 'Home' }); assert.equal(f.width(), 300);
f.log.scrollTop = 600;
f.seam.emit('keydown', { key: 'ArrowLeft', shiftKey: true }); assert.equal(f.width(), 348);
assert.equal(f.log.scrollTop, 1000, 'a transcript pinned at the bottom follows width changes');
assert.equal(f.storage.get('starnet.chatw'), '420', 'theme resize does not rewrite Original width');

f.button.emit('click');
f.realm('classic'); f.tick();
assert.equal(f.width(), 420, 'Original restores the native divider width');
assert.equal(f.seam.tabIndex, -1); assert.ok(f.button.hidden);
assert.ok(!f.game.classList.contains('mw-comms-collapsed'));
f.seam.emit('keydown', { key: 'End' }); assert.equal(f.width(), 420, 'Original keyboard behaviour is unchanged');
f.seam.emit('pointerdown'); f.seam.emit('pointermove', { clientX: 500 }); f.seam.emit('pointerup');
assert.equal(f.width(), 1089, 'Original preserves its native full-width drag range');
assert.equal(f.storage.get('starnet.chatw'), '1089');
f.realm('orthanc');
assert.equal(f.width(), 348); assert.ok(f.game.classList.contains('mw-comms-collapsed'));
f.button.emit('click'); f.seam.emit('keydown', { key: 'Enter' });
assert.equal(f.width(), 380, 'theme reset returns to a comfortable desktop reading width');
assert.equal(f.storage.get('starnet.chatw'), '1089', 'theme reset preserves the native preference');
const reloaded = fixture({ stored: Object.fromEntries(f.storage) });
assert.equal(reloaded.width(), 380, 'reset remains the default after reload, independent of native width');
assert.equal(f.storage.get('starnet.save'), 'untouched'); assert.equal(f.storage.get('starnet.settings'), 'native');
assert.ok(f.writes.every(k => ['hearthstead.comms.v1', 'starnet.chatw'].includes(k)), 'only local presentation keys are written');

assert.equal(fixture().width(), 380); assert.equal(fixture({ width: 1100 }).width(), 340);
assert.equal(fixture({ stored: { 'hearthstead.comms.v1': '{invalid' } }).width(), 380);
assert.equal(fixture({ stored: { 'hearthstead.comms.v1': '{"width":-999,"collapsed":"false"}' } }).width(), 380);
const denied = fixture({ blocked: true }); denied.button.emit('click'); denied.seam.emit('keydown', { key: 'End' });
assert.equal(denied.writes.length, 0, 'blocked storage remains a usable transient presentation');
const narrow = fixture({ width: 1100, stored: { 'hearthstead.comms.v1': '{"width":560,"collapsed":false}' } });
assert.ok(narrow.width() <= 524); narrow.resize(1600); assert.equal(narrow.width(), 560, 'a temporary narrow window does not lose the requested width');
const mobile = fixture({ width: 390, phone: true, stored: { 'starnet.chatw':'800', 'hearthstead.comms.v1':'{"width":480,"collapsed":true}' } });
assert.ok(mobile.button.hidden, 'phone sheets do not expose the desktop collapse control');
assert.ok(!mobile.game.classList.contains('mw-comms-collapsed'), 'phone visibility is independent of desktop collapsed preference');
mobile.resize(430); assert.equal(mobile.storage.get('starnet.chatw'), '800');
mobile.resize(1600); mobile.mobile(false); assert.equal(mobile.width(), 480);
assert.ok(mobile.game.classList.contains('mw-comms-collapsed'), 'returning to desktop restores its collapsed preference');
mobile.realm('classic'); assert.equal(mobile.width(), 800, 'Original retains its independent native width after phone startup');
assert.equal(mobile.storage.get('hearthstead.comms.v1'), '{"width":480,"collapsed":true}');
assert.equal(mobile.writes.length, 0, 'viewport and phone transitions never persist a preference');

console.log('middlework-interface: keyboard/drag bounds, native restoration, reload, collapse/draft/log continuity and presentation-only storage PASS');
