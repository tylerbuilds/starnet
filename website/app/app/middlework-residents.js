/* Middlework's ambient residents are presentation characters. Geometry is read
 * only; these people never join the operational roster, reserve a seat, block a
 * route, make a request or acquire a second position for a real agent.
 *
 * Append items(geo, now) to the existing depth list. Each draw receives its canvas
 * context; draw(ctx, { label: true }) optionally shows the ambient description.
 * descriptors() provides the same descriptions for the accessible HTML controls.
 */
'use strict';
const MiddleworkResidents = (() => {
  const TAU = Math.PI * 2;
  const media = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const ROLES = Object.freeze([
    { role: 'innkeeper', village: 'Innkeeper', dark: 'Mess keeper', area: 'Common room', darkArea: 'Mess hall', kinds: ['quarters'], action: 'Wiping a mug', darkAction: 'Cleaning a tankard', phase: 1.7 },
    { role: 'gardener', village: 'Gardener', dark: 'Grounds worker', area: 'Garden walk', darkArea: 'Iron passage', kinds: ['corridor'], action: 'Tending the planting', darkAction: 'Tending the passage', phase: 4.3 },
    { role: 'musician', village: 'Musician', dark: 'Drummer', area: 'Common room', darkArea: 'Mess hall', kinds: ['quarters'], action: 'Playing a lute', darkAction: 'Keeping a quiet rhythm', phase: 2.9 },
    { role: 'trader', village: 'Market trader', dark: 'Provisioner', area: 'Pantry', darkArea: 'Stores', kinds: ['storage'], action: 'Arranging provisions', darkAction: 'Sorting provisions', phase: 6.1 }
  ]);
  let cachedGeo = null, anchors = [], visible = [];
  let last = { population: 'low', motion: 'subtle', hidden: false, active: false };

  function settings() {
    const realm = typeof HearthsteadRealm !== 'undefined' ? HearthsteadRealm : null;
    const state = realm && realm.current ? realm.current() : {};
    return {
      active: !!(realm && realm.active && realm.active()),
      dark: !!(realm && realm.dark && realm.dark()),
      population: ['off', 'low', 'standard'].includes(state.residents) ? state.residents : 'low',
      motion: ['off', 'subtle', 'full'].includes(state.motion) ? state.motion : 'subtle',
      reduced: !!(media && media.matches),
      hidden: typeof document !== 'undefined' && !!document.hidden
    };
  }

  const within = (r, x, y) => x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2;
  function kind(geo, id) {
    return typeof geo.kindOf === 'function' ? geo.kindOf(id) : (geo.zones && geo.zones[id] || {}).kind;
  }
  function safe(geo, rects, x, y, chosen) {
    if (!rects.some(r => within(r, x, y))) return false;
    if (geo.walkable && !geo.walkable(x, y)) return false;
    // Door coordinates are native LOCAL tiles. Keep two complete tile lengths
    // from both sides, including wide joins represented by several definitions.
    for (const d of geo.doorDefs || []) {
      if (Math.hypot(x - d[0], y - d[1]) < 2 || Math.hypot(x - d[2], y - d[3]) < 2) return false;
    }
    // Even cosmetic bars have native approach targets. Leave those targets and
    // all prop footprints clear; workstations receive a wider two-tile margin.
    for (const p of geo.props || []) {
      if (p.t === 'rug' || p.t === 'runner') continue;
      const margin = p.agentId || /^(desk|console|pixelrig|workbench|bench)/.test(p.t || '') ? 2 : 1;
      if (x >= p.x - margin && x < p.x + (p.w || 1) + margin &&
          y >= p.y - margin && y < p.y + (p.h || 1) + margin) return false;
    }
    for (const b of geo.belts || []) if (Math.hypot(x - b.x, y - b.y) < 1.5) return false;
    return chosen.every(a => Math.hypot(x - a.tx, y - a.ty) >= 3);
  }
  function buildAnchors(geo) {
    const rects = (geo.allRects || []).filter(r => r && [r.x1, r.y1, r.x2, r.y2].every(Number.isFinite));
    const chosen = [], T = Number(geo.TILE) || 12;
    for (const role of ROLES) {
      const rooms = [...new Set(rects.filter(r => role.kinds.includes(kind(geo, r.z))).map(r => r.z))].sort();
      let best = null;
      for (const roomId of rooms) {
        const roomRects = rects.filter(r => r.z === roomId);
        const bar = role.role === 'innkeeper' && (geo.props || []).find(p => p.t === 'bar' && roomRects.some(r => within(r, p.x, p.y)));
        for (const r of roomRects) {
          const width = r.x2 - r.x1 + 1, height = r.y2 - r.y1 + 1;
          // A very narrow strip or tiny room has no safe resident anchor. Omit
          // the resident rather than inventing floor or occupying an entrance.
          if (width < 3 || height < 3) continue;
          const targetX = bar ? bar.x - 2 : role.role === 'musician' ? r.x2 - 2 : r.x1 + Math.min(2, (width - 1) / 2);
          const targetY = bar ? bar.y + (bar.h || 1) + 1 : (r.y1 + r.y2) / 2;
          for (let y = r.y1 + 1; y <= r.y2 - 1; y++) for (let x = r.x1 + 1; x <= r.x2 - 1; x++) {
            if (!safe(geo, roomRects, x, y, chosen)) continue;
            const score = Math.hypot(x - targetX, y - targetY);
            if (best && score >= best.score) continue;
            const foot = geo.footPoint ? geo.footPoint(x, y) : { x: (x + .5) * T, y: (y + 1) * T - 1 };
            if (!foot || !Number.isFinite(foot.x) || !Number.isFinite(foot.y)) continue;
            const id = 'middlework-resident:' + role.role;
            best = { ...role, id, roomId, tx: x, ty: y, x: foot.x, y: foot.y, score,
              // This is an exclusively owned presentation body. The shared
              // renderer may attach pose bookkeeping here without touching a
              // native actor, its identity, movement, seat or saved state.
              body: { id, skin: 'blank', px: foot.x, py: foot.y, state: 'idle', dir: 'south', aph: role.phase, odo: 0 } };
          }
        }
      }
      if (best) chosen.push(best);
    }
    return chosen;
  }

  function oval(g, x, y, rx, ry, color, stroke) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
    g.fillStyle = color; g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = .25; g.stroke(); }
  }
  function shape(g, color, stroke, points) {
    g.beginPath(); g.moveTo(points[0][0], points[0][1]);
    for (const p of points.slice(1)) g.lineTo(p[0], p[1]);
    g.closePath(); g.fillStyle = color; g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = .3; g.stroke(); }
  }
  function line(g, color, width, x1, y1, x2, y2) {
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = color; g.lineWidth = width; g.stroke();
  }
  function drawResident(g, a, state, now, options) {
    if (!g || typeof HearthsteadPeople === 'undefined' || !HearthsteadPeople.draw) return;
    const move = state.reduced || state.motion === 'off' ? 0 : state.motion === 'full' ? 1 : .35;
    const gesture = move * Math.sin(now / 1250 + a.phase) * .45;
    const iron = state.dark, outline = iron ? '#30372e' : '#71583d';
    g.save();
    try {
      // One body family, scale, hair detail and line weight for real agents and
      // ambient residents. Only our own four body objects receive bookkeeping.
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      HearthsteadPeople.draw(g, a.body, move ? now : 0, { reducedMotion: !move, opacity: 1 });
      g.translate(a.x, a.y); g.lineCap = 'round'; g.lineJoin = 'round';
      // The shared rig's idle movement belongs to its upper body. Match it for
      // held objects while keeping both the native foot anchor and feet steady.
      g.translate(0, (a.body._hearthsteadPose.breath || 0) * HearthsteadPeople.scale);
      if (a.role === 'innkeeper' || a.role === 'gardener') shape(g, iron ? '#827c65' : '#d7c7a3', outline,
        [[-2.7,-15.1],[2.7,-15.1],[3.2,-7.6],[-3.2,-7.6]]);
      if (a.role === 'innkeeper' || a.role === 'gardener') {
        line(g,iron?'#ada58a':'#eee0bd',.45,-2.3,-15.1,-2.7,-17);
        line(g,iron?'#ada58a':'#eee0bd',.45,2.3,-15.1,2.7,-17);
        line(g,iron?'#5a6150':'#b7a582',.3,-2.7,-9.3,2.7,-9.3);
        g.strokeStyle=iron?'#676d58':'#aa9570';g.lineWidth=.25;g.strokeRect(-1.8,-11.5,3.4,2.1);
      }
      if (a.role === 'gardener') {
        oval(g,0,-27.7,7,1.3,iron?'#62694f':'#bca56a',outline);
        shape(g,iron?'#73795b':'#cbb980',outline,[[-4.2,-27.9],[-3.4,-31.7],[2.8,-31.4],[4,-27.9]]);
        line(g,iron?'#424c37':'#7a8051',.7,-4,-28.3,3.8,-28.3);
        for(let i=0;i<3;i++)line(g,iron?'#889174':'#ddd0a0',.2,-2.8+i*2,-30.6,-3.3+i*2.3,-28.9);
      }
      if (a.role === 'innkeeper') {
        oval(g,-6.7,-9.4,1,1.3,iron?'#89917c':'#d7c8a5',outline);
        g.fillStyle=iron?'#9da28d':'#e5d9bb';g.fillRect(-6.3,-11.5,2.9,3.8);
        g.strokeStyle=outline;g.lineWidth=.3;g.strokeRect(-6.3,-11.5,2.9,3.8);
        oval(g,-4.85,-11.5,1.45,.55,iron?'#c2c4b1':'#f0e6cd',outline);
        line(g,iron?'#626d59':'#bdb492',.2,-5.7,-10.6,-5.7,-8.4);
        shape(g,iron?'#b4b09c':'#f0e5cc',outline,[[3.9+gesture,-9.5],[6.3+gesture,-9.2],[6.1+gesture,-6.8],[5+gesture,-7.7],[4.4+gesture,-6.5]]);
      } else if (a.role === 'gardener') {
        g.save();g.translate(0,gesture);
        oval(g,7.1,-7.1,2.6,2.1,iron?'#818774':'#789277',outline);
        oval(g,7,-9,1.65,.5,iron?'#a5ae99':'#a8b798',outline);
        g.beginPath();g.ellipse(5.4,-8.7,1.2,1.7,0,0,TAU);g.strokeStyle=iron?'#a4ae93':'#adbea0';g.lineWidth=.45;g.stroke();
        shape(g,iron?'#818774':'#789277',outline,[[9,-7.4],[11.5,-9.6],[12.1,-9],[9.5,-6.3]]);
        line(g,iron?'#aab39d':'#a9ba9a',.25,5.3,-6.8,8.7,-6.5);
        if (move) for (let i=0;i<3;i++) {
          const drop = (now / 390 + a.phase + i / 3) % 1;
          oval(g,12+drop*1.4,-8.8+drop*5,.25,.45,iron?'#a3aaa0':'#a1b8ab');
        }
        g.restore();
      } else if (a.role === 'musician') {
        line(g,iron?'#8d8060':'#ad8951',.65,-3.1,-16,2.4,-7.5);
        if (iron) {
          g.fillStyle='#655d45';g.fillRect(-3.7,-9.5,7.4,4.1);
          oval(g,0,-5.4,3.7,1.25,'#7d7659',outline);
          oval(g,0,-9.5,3.7,1.45,'#aba17e',outline);
          for(const x of [-2.8,0,2.8])line(g,'#b4ab89',.25,x,-8.8,x*.85,-5.6);
          line(g,'#c3b891',.45,-4.9,-9.7-gesture,-1.4,-9.3);
          line(g,'#c3b891',.45,4.9,-9.7+gesture,1.4,-9.3);
        } else {
          oval(g,-1.8,-8.3,3.7,3.5,'#b08a50',outline);
          oval(g,-2,-8.3,2.9,2.8,'#c7a46a','#d7bd84');
          oval(g,-1.4,-8.5,1.05,1.05,'#5e4930',outline);
          line(g,'#654e33',1.55,.4,-9.2,6.5,-12.3);
          line(g,'#c5a46c',.85,.3,-9.3,6.4,-12.3);
          for(let i=0;i<3;i++)line(g,'#e0d0a5',.12,-3.5,-7.9+i*.3,6.3,-12.2+i*.14);
          line(g,'#e2d3b2',.25,-2.5+gesture,-9.9,-2.1+gesture,-7.1);
          for(let i=0;i<3;i++)oval(g,5.4+i*.6,-12.1-i*.3,.35,.35,'#d7be83',outline);
        }
      } else {
        shape(g,iron?'#827051':'#b28a53',outline,[[-4.5,-8.5],[4.5,-8.5],[3.6,-4.7],[-3.6,-4.7]]);
        for(let i=0;i<5;i++)line(g,iron?'#534b39':'#795d38',.2,-3.8+i*1.8,-8.1,-3+i*1.5,-5.1);
        for(const y of [-7,-5.8])line(g,iron?'#b1a07a':'#d1b376',.2,-4,y,4,y);
        for (const [x,color] of [[-2.4,'#a46c4e'],[0,'#98a163'],[2.4,'#d2ad66']]) oval(g,x,-9+gesture*.15,1.6,1.4,color,outline);
        g.beginPath();g.ellipse(0,-9,3.3,2.7,0,Math.PI,TAU);g.strokeStyle=iron?'#b4a783':'#d5bd85';g.lineWidth=.5;g.stroke();
      }
      if (options && options.label) {
        const text = label(a, state);
        g.font = '8px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom';
        const width = g.measureText(text).width + 8;
        g.fillStyle = iron ? '#1c231df2' : '#f2e5cbf2'; g.fillRect(-width/2,-44,width,12);
        g.fillStyle = iron ? '#e2d5b9' : '#283d2c'; g.fillText(text,0,-34);
      }
    } finally { g.restore(); }
  }

  const label = (a, state) => (state.dark ? a.dark : a.village) + (state.dark ? ' · ambient resident' : ' · ambient villager');
  function describe(a, state) {
    return { id: a.id, role: a.role, label: label(a, state), area: state.dark ? a.darkArea : a.area,
      activity: state.dark ? a.darkAction : a.action, ambient: true, x: a.x, y: a.y, roomId: a.roomId };
  }
  function items(geo, now, realBodies = []) {
    const state = settings(); last = state;
    if (!state.active || state.population === 'off' || !geo) { reset(); last = state; return []; }
    if (state.hidden) { visible = []; return []; }
    if (geo !== cachedGeo) { cachedGeo = geo; anchors = buildAnchors(geo); }
    const allowed = state.population === 'standard' ? ROLES : ROLES.slice(0,2);
    // A native actor owns its screen space. Omit ambience while its silhouette
    // would overlap; do not move, reserve or block either actor's real position.
    const occupied = a => Array.isArray(realBodies) && realBodies.some(b => b &&
      Number.isFinite(b.x) && Number.isFinite(b.y) &&
      Math.abs(a.x - b.x) < 16 && Math.abs(a.y - b.y) < 30);
    visible = anchors.filter(a => allowed.some(r => r.role === a.role) && !occupied(a));
    const time = Number.isFinite(now) ? Math.max(0, now) : 0;
    return visible.map(a => ({ ...describe(a,state), draw: (g, options) => drawResident(g,a,state,time,options) }));
  }
  function reset() { cachedGeo = null; anchors = []; visible = []; }
  function descriptors() {
    // Controls can open before the first world frame. Describe the selected
    // authored cast then, and distinguish a safely placed resident from a role
    // whose home area is absent. No rendering or geometry scan is required.
    const state = settings();
    if (!state.active || state.population === 'off') return [];
    const selected = state.population === 'standard' ? ROLES : ROLES.slice(0,2);
    return selected.map(role => {
      const placed = visible.find(a => a.role === role.role);
      return { ...describe(placed || { ...role, id: 'middlework-resident:' + role.role },state), present: !!placed };
    });
  }
  const stats = () => ({ count: visible.length, limit: last.population === 'off' ? 0 : last.population === 'standard' ? 4 : 2,
    population: last.population, motion: last.reduced ? 'off' : last.motion, hidden: last.hidden,
    cachedLayouts: cachedGeo ? 1 : 0, cachedAnchors: anchors.length });
  return { items, descriptors, stats, reset, dispose: reset };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MiddleworkResidents;
