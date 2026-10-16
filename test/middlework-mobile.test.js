'use strict';
const assert = require('node:assert/strict');
const { createMobile, QUERY } = require('../frontend/app/middlework-mobile.js');

// The real controller and event handlers run against a small DOM/event surface.
// Rendering, actual focus traversal and touch are covered in the browser fixture.
function fixture({ small = true, hud = false } = {}) {
  const events = [], writes = [], queue = [], all = [];
  let doc, activeSession = 'general';
  class Node {
    constructor(tag = 'div', id = '') {
      this.tagName = tag.toUpperCase(); this.id = id; this.children = []; this.attrs = new Map(); this.listeners = new Map();
      this.hidden = false; this.inert = false; this.offsetWidth = 200; this.offsetHeight = 46; this.isConnected = true;
      this.dataset = {}; const classes = new Set();
      this.classList = { add: k => classes.add(k), remove: k => classes.delete(k), contains: k => classes.has(k),
        toggle(k, value) { const v = value == null ? !classes.has(k) : !!value; if (v) classes.add(k); else classes.delete(k); return v; } };
      const styles = new Map(); this.style = { setProperty: (k, v) => styles.set(k, String(v)), removeProperty: k => styles.delete(k), getPropertyValue: k => styles.get(k) || '' };
      all.push(this);
    }
    set className(value) { for (const v of String(value).split(/\s+/)) if (v) this.classList.add(v); }
    get tabIndex() { return this.attrs.has('tabindex') ? Number(this.attrs.get('tabindex')) : /^(BUTTON|INPUT|TEXTAREA|SELECT|SUMMARY)$/.test(this.tagName) ? 0 : -1; }
    set tabIndex(value) { this.attrs.set('tabindex', String(value)); }
    get parentNode() { return this.parentElement || null; }
    get nextSibling() { return this.parentElement ? this.parentElement.children[this.parentElement.children.indexOf(this) + 1] || null : null; }
    appendChild(n) { if (n.parentElement) n.parentElement.children.splice(n.parentElement.children.indexOf(n), 1); n.parentElement = this; this.children.push(n); return n; }
    insertBefore(n, before) { if (n.parentElement) n.parentElement.children.splice(n.parentElement.children.indexOf(n), 1); n.parentElement = this; const i = this.children.indexOf(before); if (i < 0) this.children.push(n); else this.children.splice(i, 0, n); }
    append(...ns) { for (const n of ns) this.appendChild(n); }
    prepend(n) { n.parentElement = this; this.children.unshift(n); }
    contains(n) { return n === this || this.children.some(child => child.contains(n)); }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    removeAttribute(k) { this.attrs.delete(k); }
    addEventListener(k, fn, options) {
      if (!this.listeners.has(k)) this.listeners.set(k, []);
      this.listeners.get(k).push({ fn, capture: options === true || !!(options && options.capture) });
    }
    dispatchEvent(event) { return this.emit(event.type, event); }
    emit(type, details = {}) {
      const event = { type, target: this, defaultPrevented: false, stopped: false,
        preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; }, ...details };
      for (const { fn } of this.listeners.get(type) || []) fn(event);
      return event;
    }
    focus() { doc.activeElement = this; doc.emit('focusin', { target: this }); }
    querySelector() { return this.head || null; }
    querySelectorAll() { const result = []; const visit = n => { for (const child of n.children) { if (['BUTTON','INPUT','TEXTAREA','SELECT'].includes(child.tagName) || child.getAttribute('tabindex') === '0') result.push(child); visit(child); } }; visit(this); return result; }
    closest(selector) {
      if (selector === '[inert]') return this.inert ? this : this.parentElement && this.parentElement.closest(selector);
      if (this.dataset.id && this.classList.contains('ws-row') && selector.includes('.ws-row[data-id]')) return this;
      if (this.nativeWindow && /\.term|role="dialog"/.test(selector)) return this;
      if (['menu','listbox'].includes(this.getAttribute('role')) && selector.includes('[role="' + this.getAttribute('role') + '"]')) return this;
      if (this.classList.contains('ws-rename') && selector.includes('.ws-rename')) return this;
      return this.parentElement ? this.parentElement.closest(selector) : null;
    }
  }
  doc = new Node('document'); doc.readyState = 'complete'; doc.documentElement = new Node('html'); doc.body = new Node('body');
  doc.getElementById = id => all.find(n => n.id === id) || null;
  doc.createElement = tag => new Node(tag);
  doc.querySelectorAll = selector => selector.startsWith('#crew ') ? Array(6).fill({}) : [];
  doc.dispatchEvent = event => { events.push({ type: event.type, detail: event.detail }); return doc.emit(event.type, event); };
  if (hud) doc.body.classList.add('hud-mode');
  const game = new Node('section', 'screen-game'); game.classList.add('active'); doc.body.appendChild(game);
  const panels = {};
  for (const id of ['topbar','stage-wrap','left','chat-panel','bottombar','crew-resizer']) {
    const n = new Node('aside', id); game.appendChild(n); panels[id] = n;
    if (id === 'left' || id === 'chat-panel') { n.head = new Node('h3'); n.appendChild(n.head); }
  }
  const roster = new Node('ul', 'crew'); panels.left.appendChild(roster);
  const recovery = new Node('button', 'automation-resume'); recovery.textContent = 'CHECK AUTOMATION'; panels.topbar.appendChild(recovery);
  const footerAction = new Node('button', 'native-dock-action'); panels.bottombar.appendChild(footerAction);
  const logo = new Node('div', 'logo'); doc.body.appendChild(logo);
  const input = new Node('textarea', 'chat-input'); input.value = 'Do not replace my draft'; panels['chat-panel'].appendChild(input);
  const transcript = new Node('div', 'chat-log'); transcript.textContent = 'Existing native conversation'; transcript.scrollTop = 120; panels['chat-panel'].appendChild(transcript);
  const existingFocus = new Node('button', 'prior-control'); doc.body.appendChild(existingFocus); doc.activeElement = existingFocus;
  const media = new Node('media'); media.matches = small;
  const win = new Node('window'); win.document = doc; win.innerHeight = 844;
  win.matchMedia = value => { assert.equal(value, QUERY); return media; };
  win.Workstreams = { activeId: () => activeSession };
  win.CustomEvent = class { constructor(type, args) { this.type = type; this.detail = args.detail; } };
  win.Event = class { constructor(type) { this.type = type; } };
  win.MutationObserver = class { observe() {} };
  win.requestAnimationFrame = fn => { queue.push(fn); return queue.length; };
  win.localStorage = { getItem() { throw Error('Mobile sheets must not read storage'); }, setItem() { writes.push(1); throw Error('Mobile sheets must not persist state'); } };
  win.visualViewport = new Node('viewport'); win.visualViewport.height = 844; win.visualViewport.offsetTop = 0;
  const api = createMobile(win, doc);
  const $ = id => doc.getElementById(id);
  return { api, $, doc, win, media, events, writes, panels, input, transcript, footerAction, Node,
    session(id) { activeSession = id; },
    flush() { while (queue.length) queue.shift()(); },
    viewport(h, y = 0) { win.visualViewport.height = h; win.visualViewport.offsetTop = y; win.visualViewport.emit('resize'); while (queue.length) queue.shift()(); },
    key(key, target, shiftKey = false) {
      // Model capture -> target -> bubble. An accidental bubble registration
      // would execute the native textarea's Escape/stop handler first.
      const event = { type:'keydown', key, target:target || doc.activeElement, shiftKey, defaultPrevented:false, stopped:false,
        preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; } };
      const handlers = doc.listeners.get('keydown') || [];
      for (const h of handlers.filter(x => x.capture)) h.fn(event);
      if (!event.stopped && event.target) for (const h of event.target.listeners.get('keydown') || []) h.fn(event);
      let ancestor = event.target && event.target.parentNode;
      while (ancestor && !event.stopped) { for (const h of ancestor.listeners.get('keydown') || []) if (!h.capture) h.fn(event); ancestor = ancestor.parentNode; }
      if (!event.stopped) for (const h of handlers.filter(x => !x.capture)) h.fn(event);
      return event;
    }
  };
}

const f = fixture();
assert.ok(f.api.isPhone()); assert.equal(f.api.active(), null, 'phone begins with both real panels closed');
assert.equal(f.$('mw-phone-crew').getAttribute('aria-label'), 'Open crew and sessions, 6 agents');
assert.ok(f.doc.documentElement.classList.contains('mw-phone'));
assert.equal(f.$('automation-resume').parentNode, f.panels.bottombar, 'the real recovery control remains reachable in phone Tools');
assert.equal(f.$('automation-resume').textContent, 'CHECK AUTOMATION');
f.panels.topbar.inert = true;
f.$('mw-phone-comms').focus(); f.$('mw-phone-comms').emit('click');
assert.equal(f.api.active(), 'comms'); assert.equal(f.panels['chat-panel'].getAttribute('role'), 'dialog');
assert.ok(f.panels['stage-wrap'].inert); assert.ok(f.panels.left.inert); assert.ok(f.$('mw-phone-nav').inert);
assert.equal(f.doc.activeElement, f.$('mw-phone-close-comms'));
const first = f.$('mw-phone-close-comms'), last = f.input;
const rovingAction = new f.Node('button'); rovingAction.tabIndex = -1; f.panels['chat-panel'].appendChild(rovingAction);
last.focus(); assert.ok(f.key('Tab', last).defaultPrevented); assert.equal(f.doc.activeElement, first);
first.focus(); assert.ok(f.key('Tab', first, true).defaultPrevented); assert.equal(f.doc.activeElement, last);
assert.equal(rovingAction.tabIndex, -1, 'native programmatic focus targets retain their roving index and cannot become Tab boundaries');
const crewTrap = fixture(); crewTrap.api.open('crew');
const nativeListbox = new crewTrap.Node('ul'); nativeListbox.setAttribute('role', 'listbox'); crewTrap.panels.left.appendChild(nativeListbox);
const lastSession = new crewTrap.Node('li'); lastSession.tabIndex = 0; nativeListbox.appendChild(lastSession);
const nativeAction = new crewTrap.Node('button'); nativeAction.tabIndex = -1; lastSession.appendChild(nativeAction);
lastSession.focus();
assert.ok(crewTrap.key('Tab', lastSession).defaultPrevented, 'Tab from a native in-sheet listbox reaches the enclosing modal boundary');
assert.equal(crewTrap.doc.activeElement, crewTrap.$('mw-phone-close-crew'));
assert.ok(crewTrap.key('Tab', crewTrap.$('mw-phone-close-crew'), true).defaultPrevented);
assert.equal(crewTrap.doc.activeElement, lastSession, 'reverse Tab chooses the real last session, excluding its -1 action button');
let nativeStopCalls = 0;
f.input.addEventListener('keydown', event => { if (event.key === 'Escape') nativeStopCalls++; });
f.input.focus(); const escape = f.key('Escape', f.input);
assert.ok(escape.stopped && escape.defaultPrevented); assert.equal(nativeStopCalls, 0, 'closing Comms intercepts Escape before native stopActive');
assert.equal(f.api.active(), null); assert.equal(f.doc.activeElement, f.$('mw-phone-comms'));
assert.equal(f.input.value, 'Do not replace my draft'); assert.equal(f.transcript.scrollTop, 120);
assert.equal(f.panels['chat-panel'].getAttribute('role'), null); assert.ok(f.panels.topbar.inert, 'pre-existing inert state is restored');
assert.ok(!f.panels['stage-wrap'].inert); assert.ok(f.$('mw-phone-backdrop').hidden);

f.api.open('crew'); f.api.open('comms');
assert.equal(f.api.active(), 'comms'); assert.ok(!f.panels.left.classList.contains('mw-phone-sheet'));
assert.ok(f.panels['chat-panel'].classList.contains('mw-phone-sheet'));
f.$('mw-phone-backdrop').emit('click'); assert.equal(f.api.active(), null);
f.api.open('tools');
assert.equal(f.$('mw-phone-close-tools').getAttribute('aria-label'), 'Close tools');
assert.equal(f.panels.bottombar.children[1], f.footerAction, 'tools reuse the original footer control beside the added close heading');
f.api.close();
f.api.open('comms'); f.viewport(420, 12);
assert.equal(f.doc.documentElement.style.getPropertyValue('--mw-phone-vh'), '420px');
assert.ok(f.doc.documentElement.classList.contains('mw-phone-short'), 'keyboard visual height enables compact chrome without resizing the canvas');
assert.equal(f.doc.documentElement.style.getPropertyValue('--mw-phone-vtop'), '12px');
f.viewport(844); assert.ok(!f.doc.documentElement.classList.contains('mw-phone-short'));
const native = new f.Node('div'); native.nativeWindow = true; native.focus();
assert.equal(f.api.active(), null, 'native dossiers and workflow windows take over without a competing focus trap');
assert.equal(f.doc.activeElement, native);
f.api.open('crew'); f.media.matches = false; f.api.refresh();
assert.ok(!f.api.isPhone()); assert.equal(f.api.active(), null); assert.ok(f.$('mw-phone-nav').hidden);
assert.equal(f.$('automation-resume').parentNode, f.panels.topbar, 'desktop restores the original recovery control to its original header');
assert.ok(!f.doc.documentElement.classList.contains('mw-phone')); assert.equal(f.doc.documentElement.style.getPropertyValue('--mw-phone-vh'), '');
assert.equal(f.api.open('comms'), false, 'desktop does not use phone sheets');
f.media.matches = true; f.api.refresh(); assert.equal(f.api.active(), null, 'returning to phone starts world-first');
assert.ok(f.events.some(e => e.type === 'middlework:sheet' && e.detail.open === 'comms'));
assert.ok(f.events.some(e => e.type === 'middlework:sheet' && e.detail.open === null));
assert.equal(f.writes.length, 0); assert.ok(!fixture({ hud:true }).api.isPhone(), 'native HUD layout stays independent');
const conversations = fixture();
conversations.api.open('comms'); conversations.transcript.scrollTop = 200; conversations.api.close();
conversations.session('a-different-native-session'); conversations.transcript.scrollTop = 35;
conversations.api.open('comms'); conversations.flush();
assert.equal(conversations.transcript.scrollTop, 35, 'a different conversation keeps its native scroll position');
conversations.api.close(); conversations.api.open('comms');
conversations.session('third-native-session'); conversations.transcript.scrollTop = 75; conversations.flush();
assert.equal(conversations.transcript.scrollTop, 75, 'queued restoration cannot overwrite a rapid native session switch');
const keyboard = fixture(); let nativeSelections = 0;
const session = new keyboard.Node('li'); session.classList.add('ws-row'); session.dataset.id = 'keyboard-session'; keyboard.panels.left.appendChild(session);
session.addEventListener('keydown', event => { if (event.target === session && ['Enter',' '].includes(event.key)) { nativeSelections++; keyboard.session(session.dataset.id); event.preventDefault(); } });
keyboard.api.open('crew'); session.focus(); keyboard.key('Enter', session); keyboard.flush();
assert.equal(nativeSelections, 1); assert.equal(keyboard.api.active(), 'comms', 'native Enter selection hands Crew over to the selected conversation');
keyboard.api.close(); keyboard.api.open('crew'); session.focus(); keyboard.key(' ', session); keyboard.flush();
assert.equal(nativeSelections, 2); assert.equal(keyboard.api.active(), 'comms', 'native Space selection hands Crew over even when selecting the current session');
keyboard.api.close(); keyboard.api.open('crew');
const rename = new keyboard.Node('input'); rename.classList.add('ws-rename'); session.appendChild(rename); rename.focus(); keyboard.key('Enter', rename); keyboard.flush();
assert.equal(keyboard.api.active(), 'crew', 'rename/input Enter does not steal the active sheet'); assert.equal(nativeSelections, 2);
let nativeRenameCancels = 0;
rename.addEventListener('keydown', event => { if (event.key === 'Escape') { nativeRenameCancels++; event.preventDefault(); } });
keyboard.key('Escape', rename);
assert.equal(nativeRenameCancels, 1, 'Escape reaches the native rename cancel handler instead of blurring and saving');
assert.equal(keyboard.api.active(), 'crew', 'cancelling a native edit leaves the owning Crew drawer available');
const menu = new keyboard.Node('div'); menu.setAttribute('role', 'menu'); keyboard.doc.body.appendChild(menu);
const menuItem = new keyboard.Node('button'); menu.appendChild(menuItem);
let nativeMenuEscapes = 0;
keyboard.doc.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.contains(event.target)) { nativeMenuEscapes++; event.preventDefault(); } }, true);
menuItem.focus(); keyboard.key('Escape', menuItem);
assert.equal(nativeMenuEscapes, 1, 'the native menu capture handler retains its Escape dismissal');
assert.equal(keyboard.api.active(), 'crew');
const navigation = fixture();
navigation.doc.emit('starnet:conversation-view'); assert.equal(navigation.api.active(), 'comms', 'native explicit conversation navigation opens the phone transcript');
navigation.api.close(); navigation.media.matches = false; navigation.api.refresh(); navigation.doc.emit('starnet:conversation-view');
assert.equal(navigation.api.active(), null, 'desktop native navigation does not invoke phone sheets');
const hudNavigation = fixture({ hud:true }); hudNavigation.doc.emit('starnet:conversation-view');
assert.equal(hudNavigation.api.active(), null, 'native HUD navigation keeps its own layout');
assert.ok(QUERY.includes('(pointer:coarse)'), 'a landscape phone retains its sheets');
console.log('middlework-mobile: closed phone default, real-panel reuse, single sheet, focus/inert restoration, safe Escape, viewport and native-window handoff PASS');
