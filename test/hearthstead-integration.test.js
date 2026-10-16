'use strict';
// Exercise the real appearance controls against a crew with deliberately
// unrelated names, skins and runtime settings. No sidecar or native state.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createCanvas } = require('@napi-rs/canvas');
const crew = [
  { id:'lead-42', role:'orchestrator', name:'Zeus', skin:'robot', personaId:'composed',
    voiceTraits:{warmth:13,humor:2}, customVoice:'Keep my chosen voice.',
    approvalMode:'ask', provider:'fixture', model:'existing-route',
    systemPrompt:'Existing instructions.', toolsets:['fs.read'], nativeBinding:'unchanged' },
  { id:'agent', role:'specialist', name:'Specialist', skin:'robot', personaId:'dry', approvalMode:'full' }
];
const savedCrew = JSON.stringify(crew), storage = new Map([['starnet.save','native-save']]);
const settings = { roomLighting:'low', backdrop:'void', sound:false };
const station = { schema:'starnet.station', rooms:{ r:{kind:'hab',name:'MY ROOM'} }, props:[] };
const originalSettings = JSON.stringify(settings), originalStation = JSON.stringify(station);
let calls = 0;
const forbidden = () => { calls++; throw Error('Appearance must not write runtime configuration'); };
const sandbox = vm.createContext({ console, Map, Set, Blob, URL,
  localStorage:{ getItem:k=>storage.get(k)||null, setItem:(k,v)=>storage.set(k,v) },
  document:{documentElement:{dataset:{}},dispatchEvent(){},addEventListener(){},getElementById:()=>null,createElement:()=>createCanvas(1,1)},
  CustomEvent:class { constructor(type,options){this.type=type;this.detail=options.detail;} },
  matchMedia:()=>({matches:false}),
  App:{agents:()=>crew,station:()=>station,agentConfig:{setName:forbidden,setSkin:forbidden,setPersona:forbidden},persist:forbidden},
  fetch:forbidden
});
function load(file,name){vm.runInContext(fs.readFileSync('frontend/app/'+file,'utf8')+';globalThis.'+name+'='+name+';',sandbox);return sandbox[name];}
const realm=load('hearthstead-realm.js','HearthsteadRealm');
const controls=load('hearthstead-controls.js','HearthsteadControls');
load('hearthstead-people.js','HearthsteadPeople');
const rig=load('hearthstead-overseers.js','HearthsteadOverseers');
assert.ok(realm.isLead({agentId:'lead-42'}),'use the orchestrator id, not the current focus or name');
assert.ok(!realm.isLead(crew[1]),'an agent named by the fallback id is not the orchestrator');
assert.ok(rig.matches(crew[0]),'the existing custom skin needs no persisted replacement');
assert.ok(!rig.matches(crew[1]),'the other chosen character keeps their appearance');
const cv=createCanvas(180,180),g=cv.getContext('2d'),hashes=new Set();
for(const id of ['gandalf','elrond','sauron']){
  controls.chooseProfile(id);
  assert.equal(rig.profile(crew[0]).id,id);
  g.clearRect(0,0,180,180);
  rig.draw(g,{...crew[0],px:90,py:150,dir:'south',state:'idle'},100,{reducedMotion:true});
  hashes.add(cv.toBuffer('image/png').toString('base64'));
}
assert.equal(hashes.size,3,'all three visual choices reach the actual renderer');
controls.chooseMode('orthanc');assert.equal(rig.profile(crew[0]).id,'sauron');
realm.toggleClassic();assert.ok(!rig.matches(crew[0]));
// Return from Original view after a reload must restore Orthanc, not the village.
const reloaded=vm.createContext({localStorage:sandbox.localStorage,Map,Set,Blob,URL});
vm.runInContext(fs.readFileSync('frontend/app/hearthstead-realm.js','utf8')+';globalThis.realm=HearthsteadRealm;',reloaded);
reloaded.realm.toggleClassic();assert.equal(reloaded.realm.current().mode,'orthanc');
realm.toggleClassic();assert.equal(realm.current().mode,'orthanc');
controls.chooseMode('village');assert.equal(rig.profile(crew[0]).id,'gandalf');
assert.equal(JSON.stringify(crew),savedCrew,'name, skin, persona, prompt, voice, model and approvals remain intact');
assert.equal(JSON.stringify(settings),originalSettings);assert.equal(JSON.stringify(station),originalStation);
assert.equal(storage.get('starnet.save'),'native-save');
assert.ok([...storage.keys()].every(k=>k==='starnet.save'||k.startsWith('hearthstead.')));
assert.equal(calls,0,'no agent setters, runtime persistence or network requests');
console.log('hearthstead-integration: cosmetic switches, stable lead identity, crew/settings isolation and reload return passed');
