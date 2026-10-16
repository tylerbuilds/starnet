'use strict';
// Synthetic visual fixture. Never read a native workspace, credential or run ledger.
const WorldModel = require('../frontend/app/worldmodel.js');
const PropSprites = require('../frontend/app/propsprites.js');
const template = require('./fixtures/seed-workspace/agent.save.json');

module.exports = function createPreview() {
  const now = Date.now();
  const save = JSON.parse(JSON.stringify(template.doc));
  const doc = WorldModel.defaultDoc(now);
  WorldModel.setPropRules(PropSprites.spec);
  const station = WorldModel.create(doc);
  function accept(result) {
    if (!result || !result.ok) throw new Error('Invalid visual fixture: ' + JSON.stringify(result));
    return result.id;
  }
  const rooms = [
    ['THE COUNCIL HALL','bridge',23,0,42,10,'marble','tile'],
    ['THE APOTHECARY','lab',48,0,65,10,'sage','tile'],
    ['THE COMMON ROOM','quarters',0,17,17,28,'oak','plank'],
    ['THE FORGE','factory',23,17,42,28,'walnut','stone'],
    ['THE PANTRY','storage',48,17,65,28,'oak','plank']
  ];
  for (const [name,kind,x1,y1,x2,y2,floorStyle,floorMat] of rooms) {
    const id=accept(station.addRoom({name,kind,rect:{x1,y1,x2,y2},floorStyle,floorMat}));
    accept(station.setWalls(id, { style: 'walnut', mat: 'wainscot' }));
    accept(station.setHull(id, { style: 'walnut', mat: 'timber' }));
  }
  for (const [name, rect] of [
    ['THE GARDEN WALK', { x1: 18, y1: 4, x2: 22, y2: 6 }],
    ['THE HERB WALK', { x1: 43, y1: 4, x2: 47, y2: 6 }],
    ['THE LANTERN WALK', { x1: 18, y1: 21, x2: 22, y2: 23 }],
    ['THE MARKET WALK', { x1: 43, y1: 21, x2: 47, y2: 23 }],
    ['WEST PASSAGE', { x1: 7, y1: 11, x2: 9, y2: 16 }],
    ['COUNCIL PASSAGE', { x1: 31, y1: 11, x2: 33, y2: 16 }],
    ['EAST PASSAGE', { x1: 55, y1: 11, x2: 57, y2: 16 }]
  ]) accept(station.placeHallway({ name, rect, floorStyle: 'oak', floorMat: 'plank' }));
  function put(t, x, y, agentId) {
    const spec = PropSprites.spec(t);
    const id = accept(station.addProp({ t, x, y, w: spec.w, h: spec.h, block: !!spec.blocks }));
    if (agentId) accept(station.assignPropAgent(id, agentId));
  }
  put('bookshelf', 2, 0); put('bookshelf', 10, 0);
  put('desk', 4, 3, 'rowan'); put('desklamp', 6, 3); put('plant', 15, 8);
  put('rug', 8, 5); put('coffee', 1, 8); put('monstera', 16, 0);
  put('desk', 27, 2, 'agent'); put('desklamp', 29, 2);
  put('bridge_tacticaltable', 29, 5); put('bookshelf', 24, 0); put('plant', 40, 1);
  put('desk', 51, 3, 'moss'); put('desklamp', 53, 3); put('workbench', 59, 1);
  put('bookshelf', 49, 0); put('monstera', 64, 8); put('crate', 60, 6);
  put('hs_herbs', 62, 1);
  put('couch', 1, 18); put('bookshelf', 12, 17); put('bar', 8, 18);
  put('rug', 7, 23); put('coffee', 13, 18); put('plant', 16, 27);
  put('desk', 2, 23, 'wren'); put('desklamp', 4, 23); put('monstera', 1, 27); put('hs_hearth', 14, 18);
  put('desk', 26, 19, 'bryn'); put('desklamp', 28, 19); put('workbench', 36, 18);
  put('hs_hearth', 39, 18); put('hs_anvil', 35, 22); put('industrial_locker', 24, 17);
  put('crate', 39, 25); put('crate', 36, 25); put('industrial_cabletray', 29, 26);
  put('desk', 51, 20, 'fern'); put('desklamp', 53, 20);
  for(const x of [49,54,59,63]) { put('bookshelf',x,17);put('crate',x,25); }
  put('hs_market',60,20);
  function agent(id, name, colour, personaId='warm', skin='blank') {
    const a = JSON.parse(JSON.stringify(save.agent));
    Object.assign(a, { id, name, color: colour, provider: 'codex', model: 'visual-preview', onboarded: true,
      skin, personaId, role:id==='agent'?'orchestrator':'worker',
      purpose: 'Synthetic companion for the Hearthstead visual preview. No agent runtime is connected.', createdAt: now });
    a.docs = { identity: 'Visual preview placeholder: ' + name, purpose: a.purpose, manual: 'Visual fixture only.', context: 'No real work, provider or credentials.' };
    return a;
  }
  save.version = 6; save.updatedAt = now; save.prov = 'codex';
  save.agent = agent('agent', 'Gandalf', '#899780','gandalf','hs_gandalf');
  save.agents = [agent('rowan','Rowan','#3f5c3c'),agent('moss', 'Moss', '#805f38','composed'), agent('wren', 'Wren', '#56694d','dry'),agent('bryn','Bryn','#9a6d43','blunt'),agent('fern','Fern','#71854c','upbeat')];
  save.station = station.serialize();
  return { save, roster: [save.agent, ...save.agents].map(a => ({ agentId: a.id, name: a.name, provider: a.provider, model: '', role: 'visual preview placeholder' })) };
};
