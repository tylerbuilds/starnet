/* Original Hearthstead villagers. Canvas artwork and continuous joint motion;
   no external character pack, frame downloads, timers or simulation writes. */
'use strict';
const HearthsteadPeople = (() => {
  const TAU = Math.PI * 2, SCALE = 0.25, CYCLE = 15;
  const motionPreference = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const FACING = { east: 0, 'south-east': Math.PI / 4, south: Math.PI / 2,
    'south-west': Math.PI * 3 / 4, west: Math.PI, 'north-west': -Math.PI * 3 / 4,
    north: -Math.PI / 2, 'north-east': -Math.PI / 4 };
  const palettes = [
    // Stronger cloth values separate each small silhouette from warm timber
    // and pale stone. Character scale, pose and native foot anchors are held.
    { coat: '#315b46', shade: '#203d31', hair: '#583a27', curl: '#a06a3a', skin: '#edc394', cheek: '#c88063', scarf: '#dfbe78', pants: '#65503b' },
    { coat: '#a04f3c', shade: '#67382e', hair: '#352920', curl: '#775139', skin: '#ca986f', cheek: '#a96550', scarf: '#c5c69b', pants: '#424d43' },
    { coat: '#3c6d78', shade: '#294952', hair: '#8b4e2b', curl: '#d2954c', skin: '#f0c6a1', cheek: '#d18d73', scarf: '#dbb476', pants: '#61513f' },
    { coat: '#75633a', shade: '#4d412d', hair: '#302b27', curl: '#76675a', skin: '#ad7958', cheek: '#995d4a', scarf: '#d6d8b7', pants: '#3e463d' },
    { coat: '#79495e', shade: '#4e3345', hair: '#75472b', curl: '#b99055', skin: '#e4bc95', cheek: '#be7d65', scarf: '#dbca94', pants: '#414c43' },
    { coat: '#4b657e', shade: '#314453', hair: '#665f52', curl: '#bbb39e', skin: '#e8c29b', cheek: '#be8568', scarf: '#d2ad6e', pants: '#5a4736' }
  ];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const enabled = () => typeof document !== 'undefined' && ['hearthstead','orthanc'].includes(document.documentElement.dataset.skin);
  const dark = () => typeof document !== 'undefined' && document.documentElement.dataset.skin === 'orthanc';
  const handlesSkin = skin => enabled() && (!skin || /^(blank(?:_(?:blue|green|red|amber))?|station_minion|minionchar)$/.test(skin));
  const matches = b => !!b && b.id !== 'ULTRON' && handlesSkin(b.skin);
  function variant(b) {
    const identity = String(b.agentId || b.id || '') + '|' + String(b.skin || 'blank');
    let h = 0;
    for (let i = 0; i < identity.length; i++) h = ((h * 31) + identity.charCodeAt(i)) >>> 0;
    return h % palettes.length;
  }
  const identityKey = b => (dark() ? 'orthanc-' : 'hearthstead-') + variant(b);
  function palette(b) {
    const c=palettes[variant(b)];
    return dark()?{...c,orc:true,coat:['#514b3c','#4a5141','#5c493b'][variant(b)%3],shade:'#272e27',hair:'#302c25',curl:'#544c37',skin:['#87915d','#727d50','#8e8b58'][variant(b)%3],cheek:'#686c44',scarf:'#8e5e39',pants:'#3f4134'}:c;
  }
  const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function pose(b, now, appearance) {
    const reduced = !!(appearance && appearance.reducedMotion) || !!(motionPreference && motionPreference.matches);
    const walking = b.state === 'walk' && !b._strideBlocked && !b.sitting && !b.seated;
    const glancing = !walking && b.glance && b.glance.until > now;
    const facing = FACING[glancing ? b.glance.dir : b.dir] ?? Math.PI / 2;
    const want = walking ? (b._resolvedTravelHeading ?? b.faceA ?? facing) : facing;
    const previous = b._hearthsteadPose;
    const dt = previous ? clamp(now - previous.at, 0, 100) : 0;
    const angle = !previous || reduced ? want : previous.angle + angleDelta(want, previous.angle) * (1 - Math.exp(-dt / 90));
    const phase = Number(b.aph ?? b.phase) || 0;
    // The odometer is updated by the existing movement engine. A stopped or
    // obstructed agent never walks on the spot, even while time keeps passing.
    const cycle = (Number(b.odo) || 0) / CYCLE * TAU + phase;
    const stride = walking && !reduced ? Math.sin(cycle) : 0;
    const stepLift = walking && !reduced ? Math.cos(cycle) : 0;
    return { at: now, angle, walking, reduced, stride, stepLift,
      seated: !!(b.sitting || b.seated),
      breath: reduced || walking ? 0 : Math.sin(now / 1200 + phase) * 0.6,
      blink: !reduced && (now + phase * 850) % 5400 > 5230,
      talk: !reduced && b.speaking ? Math.max(0, Math.sin(now / 180 + phase)) : 0 };
  }
  function ellipse(g, x, y, rx, ry, fill, line, width) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.strokeStyle = line; g.lineWidth = width || 1; g.stroke(); }
  }
  function path(g, fill, stroke, draw, width) {
    g.beginPath(); draw(g); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width || 1; g.stroke(); }
  }
  function line(g, color, width, draw) {
    g.beginPath(); draw(g); g.strokeStyle = color; g.lineWidth = width; g.stroke();
  }
  function gradient(g, x1, y1, x2, y2, a, b) {
    const paint = g.createLinearGradient(x1, y1, x2, y2);
    paint.addColorStop(0, a); paint.addColorStop(1, b); return paint;
  }
  function leg(g, p, c, side) {
    const swing = side * p.stride;
    const lift = Math.max(0, side * p.stepLift) * 5;
    const fx = side * 8 + Math.cos(p.angle) * swing * 13;
    const fy = Math.sin(p.angle) * swing * 5 - lift;
    const knee = p.seated ? -11 : -17;
    path(g, c.pants, '#403a2c', q => {
      q.moveTo(side * 8 - 5, -37); q.quadraticCurveTo(side * 9 - 5, knee, fx - 4, fy - 7);
      q.quadraticCurveTo(fx, fy - 5, fx + 4, fy - 8);
      q.quadraticCurveTo(side * 9 + 6, knee, side * 8 + 6, -37);
    }, 1.2);
    // Rolled breeches and broad bare feet, including the little hair tufts.
    line(g, '#b8a183', 3.8, q => { q.moveTo(fx - 4, fy - 10); q.lineTo(fx + 4, fy - 10); });
    ellipse(g, fx + Math.cos(p.angle) * 2.6, fy - 3.5, 7.2, c.orc?4.4:3.5, c.orc?'#4b4032':c.skin, '#8f6848', 0.8);
    line(g, '#aa7e54', 0.65, q => {
      for (let j = 0; j < 3; j++) { const x = fx - 1 + j * 1.7; q.moveTo(x, fy - 5); q.lineTo(x + 0.8, fy - 6.8); }
    });
  }
  function arm(g, p, c, side, rear) {
    const swing = side * p.stride;
    const ax = side * 18, handX = side * (20 + (rear ? 1 : 0)) - Math.cos(p.angle) * swing * 8;
    const handY = -32 - Math.max(0, -swing) * 4 + (p.seated ? -4 : 0);
    path(g, c.orc?'#e9ddbd':'#f0e5ca', c.orc?'#998a6a':'#77664b', q => {
      q.moveTo(ax - 5, -65); q.quadraticCurveTo(ax + side * 4, -55, handX + 4, handY - 4);
      q.lineTo(handX - 3, handY - 2); q.quadraticCurveTo(ax - side * 4, -49, ax - 9, -60);
    }, 1);
    line(g, '#cfc0a1', 2, q => { q.moveTo(handX - 3, handY - 5); q.lineTo(handX + 4, handY - 6); });
    ellipse(g, handX, handY - 1, 4, 5.1, c.skin, c.orc?'#9b7557':'#825e44', 0.8);
  }
  function head(g, p, c, face) {
    const side = Math.cos(p.angle), front = Math.sin(p.angle), hx = side * 3;
    ellipse(g, hx, -89, 24, 24, c.hair, '#473326', 1.2);
    // A soft point on the ears reads as a halfling without an exaggerated elf silhouette.
    for (const s of [-1, 1]) path(g, c.skin, '#aa805c', q => {
      q.moveTo(hx + s * 16, -96); q.quadraticCurveTo(hx + s * 29, -101, hx + s * 23, -88);
      q.quadraticCurveTo(hx + s * 20, -82, hx + s * 16, -88);
    }, 0.8);
    ellipse(g, hx, -87, 18.5, 21, gradient(g, -13, -104, 16, -72, '#f4d2a8', c.skin), '#a77954', 1);
    if (face > 0) {
      const a = g.globalAlpha; g.globalAlpha *= face;
      const eyeY = -89, offset = side * 5;
      for (const s of [-1, 1]) {
        const ex = hx + s * 7.7 + offset;
        ellipse(g, ex, -81, 4.2, 2.2, c.cheek);
        line(g, c.hair, 1.5, q => { q.moveTo(ex - 3.3, eyeY - 4); q.quadraticCurveTo(ex, eyeY - 5.4, ex + 2.4, eyeY - 3.8); });
        if (p.blink) line(g, '#513f31', 1.4, q => { q.moveTo(ex - 2, eyeY); q.quadraticCurveTo(ex, eyeY + 1, ex + 2, eyeY); });
        else { ellipse(g, ex, eyeY, 1.8, 2.5, '#3b392b'); ellipse(g, ex - 0.5, eyeY - 0.9, 0.55, 0.75, '#fff3d5'); }
      }
      ellipse(g, hx + offset + 1.2, -83, 3.3, 2.4, '#d99f72');
      line(g, '#9f6f4f', 0.8, q => { q.moveTo(hx + offset, -85.5); q.quadraticCurveTo(hx + offset + 4, -82, hx + offset, -81); });
      if (p.talk > 0.3) ellipse(g, hx + offset, -75.2, 2.7, 1 + p.talk * 1.2, '#96654d');
      else line(g, '#855b43', 1, q => { q.moveTo(hx + offset - 4, -76.5); q.quadraticCurveTo(hx + offset, -72.6, hx + offset + 4, -76.5); });
      g.globalAlpha = a;
    }
    if (front < 0) ellipse(g, hx - side, -91, 20.5, 23, c.hair);
    // Individually shaded, irregular curls. The fringe follows the face round;
    // the crown remains a single silhouette while the head turns continuously.
    for (let i = 0; i < 13; i++) {
      const a = Math.PI + i / 12 * Math.PI;
      const x = hx + Math.cos(a) * 21, y = -94 + Math.sin(a) * 17;
      ellipse(g, x, y + Math.sin(i * 2.1) * 1.5, 5.6, 5.4, c.hair, c.curl, 1.1);
      line(g, c.curl, 0.8, q => { q.moveTo(x - 2.5, y + 1); q.bezierCurveTo(x - 4, y - 4, x + 4, y - 4, x + 2, y); });
    }
    if (front > -0.5) for (let i = 0; i < 5; i++) {
      const x = hx - 13 + i * 6 + side * 3, y = -101 + Math.sin(i * 1.4) * 2;
      ellipse(g, x, y, 6, 5.5, c.hair, c.curl, 0.8);
    }
    if(c.orc){
      path(g,'#55584a','#242b23',q=>{q.moveTo(hx-24,-100);q.quadraticCurveTo(hx,-123,hx+24,-100);q.lineTo(hx+20,-94);q.quadraticCurveTo(hx,-102,hx-20,-94);},1.5);
      line(g,'#a59366',1.2,q=>{q.moveTo(hx-20,-98);q.quadraticCurveTo(hx,-108,hx+20,-98);});
      if(face>.2){
        for(const s of [-1,1])path(g,'#e5d5ab','#6e714c',q=>{q.moveTo(hx+s*5,-75);q.lineTo(hx+s*8,-69);q.lineTo(hx+s*9,-77);},.6);
        line(g,'#393f2b',2.2,q=>{q.moveTo(hx-13+side*5,-94);q.lineTo(hx-5+side*5,-92);q.moveTo(hx+5+side*5,-92);q.lineTo(hx+13+side*5,-94);});
      }
    }
  }
  function drawArt(g, p, c) {
    const side = Math.cos(p.angle), front = Math.sin(p.angle), rear = side > 0 ? -1 : 1;
    const face = clamp((front + 0.35) * 2, 0, 1);
    g.lineCap = 'round'; g.lineJoin = 'round';
    leg(g, p, c, rear); leg(g, p, c, -rear);
    g.save();
    g.translate(p.stride * 0.7, p.breath - Math.abs(p.stride) * 0.6 - (p.seated ? 7 : 0));
    arm(g, p, c, rear, true);
    // Linen shirt and a rounded, lined waistcoat, with a collar and brass buttons.
    path(g, c.orc?'#e8dcbd':'#f0e5ca', '#8b7a59', q => {
      q.moveTo(-13, -66); q.quadraticCurveTo(0, -72, 13, -66);
      q.quadraticCurveTo(24, -52, 18, -29); q.quadraticCurveTo(0, -22, -18, -29); q.quadraticCurveTo(-24, -52, -13, -66);
    }, 1.2);
    path(g, gradient(g, -18, -60, 21, -34, c.coat, c.shade), '#3e4630', q => {
      q.moveTo(-12, -66); q.lineTo(-3 + side * 3, -48); q.lineTo(0, -65); q.lineTo(12, -66);
      q.quadraticCurveTo(23, -55, 19, -30); q.lineTo(4, -26); q.lineTo(0, -31); q.lineTo(-4, -26);
      q.lineTo(-19, -30); q.quadraticCurveTo(-23, -55, -12, -66);
    }, 1.2);
    line(g, '#b5ab77', 0.85, q => {
      q.moveTo(-13, -61); q.quadraticCurveTo(-17, -49, -15, -35);
      q.moveTo(13, -61); q.quadraticCurveTo(17, -49, 15, -35);
      q.moveTo(0, -47); q.lineTo(0, -32); q.moveTo(6, -39); q.lineTo(13, -40);
    });
    if (face > 0) for (let i = 0; i < 4; i++) {
      ellipse(g, 1 + side * 2, -48 + i * 4.5, 1.25, 1.25, '#d7b366', '#7a6336', 0.5);
    }
    path(g, c.scarf, '#9c8556', q => {
      q.moveTo(-8, -69); q.quadraticCurveTo(0, -73, 9, -69); q.lineTo(6, -62);
      q.lineTo(0, -63); q.lineTo(-5, -57); q.lineTo(-9, -61);
    }, 0.8);
    arm(g, p, c, -rear, false);
    if(c.orc)for(const s of [-1,1]){
      path(g,'#73715b','#30372e',q=>{q.moveTo(s*14,-66);q.lineTo(s*25,-62);q.lineTo(s*27,-52);q.lineTo(s*15,-55);},1.2);
      ellipse(g,s*20,-60,1.5,1.5,'#b2a174');
    }
    head(g, p, c, face);
    g.restore();
  }
  function draw(g, b, now, appearance) {
    const p = pose(b, now, appearance), c = palette(b);
    b._hearthsteadPose = p; // renderer bookkeeping only, never persisted
    const lift = p.seated ? Math.max(0, Number(b.seatLift) || 0) : 0;
    g.save();
    try {
      if (!b.noShadow && !(appearance && appearance.skipGroundShadow)) {
        const a = g.globalAlpha; g.globalAlpha *= 0.19;
        ellipse(g, b.px, b.py, 6.8, 2, '#383421'); g.globalAlpha = a;
      }
      g.translate(b.px, b.py - lift); g.scale(SCALE, SCALE);
      drawArt(g, p, c);
    } finally { g.restore(); }
    const top = b.py - lift - 29.5 - (p.seated ? 1.75 : 0);
    b._renderStandingHeight = 29.5; b._renderGroundGap = lift;
    b._renderCycleUnits = CYCLE;
    b._renderFrame = 0;
    b._poseFade = null;
    b._poseLast = { key: (dark()?'orthanc.':'hearthstead.') + variant(b) + '.' + (p.walking ? 'walk' : p.seated ? 'sit' : 'idle'),
      x: b.px - 8, y: top, w: 16, h: b.py - top, px: b.px, py: b.py, at: now };
    return { top, w: 16, h: b.py - top };
  }
  const previews = new Map();
  function portrait(b, walkingPhase) {
    const key = identityKey(b) + ':' + (walkingPhase == null ? 'idle' : walkingPhase);
    if (previews.has(key)) return previews.get(key);
    const cv = document.createElement('canvas'); cv.width = 112; cv.height = 136;
    const g = cv.getContext('2d'); g.translate(56, 128);
    const p = pose({ dir: 'south', state: walkingPhase == null ? 'idle' : 'walk', odo: walkingPhase || 0 }, 0, { reducedMotion: false });
    // These are still preview images. Build all poses even when the browser
    // currently requests reduced motion; the stage itself pauses playback.
    if (walkingPhase != null) {
      const cycle = walkingPhase / CYCLE * TAU;
      p.stride = Math.sin(cycle); p.stepLift = Math.cos(cycle);
    }
    drawArt(g, p, palette(b));
    const url = cv.toDataURL(); previews.set(key, url); return url;
  }
  return { enabled, handlesSkin, matches, variant, identityKey, pose, draw, portrait, scale: SCALE, cycle: CYCLE };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = HearthsteadPeople;
