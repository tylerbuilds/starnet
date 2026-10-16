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
  const workshop = accept(station.addRoom({ name: 'THE WORKSHOP', kind: 'lab',
    rect: { x1: 22, y1: 0, x2: 37, y2: 10 }, floorStyle: 'walnut', floorMat: 'parquet' }));
  const common = accept(station.addRoom({ name: 'THE COMMON ROOM', kind: 'quarters',
    rect: { x1: 5, y1: 15, x2: 30, y2: 24 }, floorStyle: 'oak', floorMat: 'plank' }));
  for (const id of [workshop, common]) {
    accept(station.setWalls(id, { style: 'walnut', mat: 'wainscot' }));
    accept(station.setHull(id, { style: 'walnut', mat: 'timber' }));
  }
  for (const [name, rect] of [
    ['THE GARDEN WALK', { x1: 18, y1: 4, x2: 21, y2: 6 }],
    ['WEST PASSAGE', { x1: 7, y1: 11, x2: 9, y2: 14 }],
    ['EAST PASSAGE', { x1: 25, y1: 11, x2: 27, y2: 14 }]
  ]) accept(station.placeHallway({ name, rect, floorStyle: 'oak', floorMat: 'plank' }));
  function put(t, x, y, agentId) {
    const spec = PropSprites.spec(t);
    const id = accept(station.addProp({ t, x, y, w: spec.w, h: spec.h, block: !!spec.blocks }));
    if (agentId) accept(station.assignPropAgent(id, agentId));
  }
  put('bookshelf', 2, 0); put('bookshelf', 10, 0);
  put('desk', 4, 3, 'agent'); put('desklamp', 6, 3); put('plant', 15, 8);
  put('rug', 8, 5); put('coffee', 1, 8); put('monstera', 16, 0);
  put('desk', 25, 3, 'moss'); put('desklamp', 27, 3); put('workbench', 31, 1);
  put('bookshelf', 23, 0); put('plant', 36, 8); put('crate', 33, 6);
  put('couch', 7, 16); put('bookshelf', 21, 15); put('bar', 14, 16);
  put('rug', 17, 20); put('coffee', 19, 16); put('plant', 29, 23);
  put('desk', 25, 19, 'wren'); put('desklamp', 27, 19); put('monstera', 6, 23);
  function agent(id, name, colour) {
    const a = JSON.parse(JSON.stringify(save.agent));
    Object.assign(a, { id, name, color: colour, provider: 'codex', model: 'visual-preview', onboarded: true,
      purpose: 'Synthetic companion for the Hearthstead visual preview. No agent runtime is connected.', createdAt: now });
    a.docs = { identity: 'Visual preview placeholder: ' + name, purpose: a.purpose, manual: 'Visual fixture only.', context: 'No real work, provider or credentials.' };
    return a;
  }
  save.version = 6; save.updatedAt = now; save.prov = 'codex';
  save.agent = agent('agent', 'Rowan', '#3f5c3c');
  save.agents = [agent('moss', 'Moss', '#805f38'), agent('wren', 'Wren', '#56694d')];
  save.station = station.serialize();
  return { save, roster: [save.agent, ...save.agents].map(a => ({ agentId: a.id, name: a.name, provider: a.provider, model: '', role: 'visual preview placeholder' })) };
};
