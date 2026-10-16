'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const {createCanvas}=require('@napi-rs/canvas');
const root={dataset:{skin:'hearthstead'}},motion={matches:false};
const realm={isLead:()=>false,active:()=>root.dataset.skin!=='classic',dark:()=>root.dataset.skin==='orthanc',
  profile:()=>({id:'gandalf'}),PROFILES:Object.fromEntries(['gandalf','elrond','sauron'].map(id=>[id,{id}])),
  current:()=>({cottages:true}),iconURL:()=>{throw new Error('World scenery must not load an icon pack.');}};
const s=vm.createContext({console,HearthsteadRealm:realm,matchMedia:()=>motion,
  document:{documentElement:root,createElement:()=>createCanvas(1,1)},
  DATA:{DEFAULT_SKIN:'blank',SKINS:{blank:{set:'approved_android',scale:.25}}}});
function load(path,name){vm.runInContext(fs.readFileSync(path,'utf8')+';globalThis.'+name+'='+name+';',s);return s[name];}
load('frontend/app/hearthstead-people.js','HearthsteadPeople');
const H=load('frontend/app/hearthstead-overseers.js','HearthsteadOverseers');
const S=load('frontend/js/assets.js','SPRITES');
const Scenery=load('frontend/app/hearthstead-scenery.js','HearthsteadScenery');
const cv=createCanvas(200,220),g=cv.getContext('2d');
const hash=()=>crypto.createHash('sha256').update(cv.toBuffer('image/png')).digest('hex');
function paint(body,time=100,appearance={}){g.clearRect(0,0,200,220);S.drawBody(g,body,time,appearance);return hash();}
for(const id of ['gandalf','elrond','sauron']){
  const base={id:'lead',skin:'hs_'+id,px:90.25,py:150.75,dir:'east',state:'walk',aph:0};
  const pixels=[0,H.cycle/4,H.cycle/2,H.cycle*.75].map(odo=>paint({...base,odo}));
  assert.equal(new Set(pixels).size,4,id+' has a visible articulated gait');
  for(const [dir,angle]of [['east',0],['south-east',Math.PI/4],['south',Math.PI/2],['south-west',Math.PI*.75],['west',Math.PI],['north-west',-Math.PI*.75],['north',-Math.PI/2],['north-east',-Math.PI/4]]){
    let contact;
    for(const distance of [1,2.5,4,6,8,9.5]){
      const b={...base,dir,odo:distance,px:base.px+Math.cos(angle)*distance,py:base.py+Math.sin(angle)*distance};
      paint(b);const foot=b._hearthsteadFooting[0];assert.equal(foot.planted,true);
      assert.equal(foot.lift,0,'stance foot touches the ground');
      if(contact){assert.ok(Math.abs(foot.x-contact.x)<1e-8,dir+' foot remains planted in world X');assert.ok(Math.abs(foot.y-contact.y)<1e-8,dir+' foot remains planted in world Y');}
      contact=foot;assert.ok(b._poseLast.key.endsWith('.walk'));assert.equal(b.px,base.px+Math.cos(angle)*distance,'art cannot move the simulation');
    }
  }
  const idle={...base,state:'idle',odo:3};
  assert.equal(paint({...idle},100),paint({...idle},10000),'idle root does not bob, rotate or stretch');
  const blocked={...base,_strideBlocked:true,odo:3};
  assert.equal(paint({...blocked},100),paint({...blocked},10000),'blocked actor cannot walk or hover on the spot');
  assert.equal(paint({...base,odo:1},100,{reducedMotion:true}),paint({...base,odo:9},10000,{reducedMotion:true}),'reduced motion holds a grounded pose');
  assert.ok(H.preview({skin:base.skin},0).startsWith('data:image/png'));
  assert.notEqual(H.preview({skin:base.skin},0),H.preview({skin:base.skin},H.cycle/4),'picker uses the actual animated rig');
}
const seated={id:'lead',skin:'hs_gandalf',px:90,py:150,dir:'south',state:'idle',sitting:true,seatLift:7};
paint(seated);assert.equal(seated._renderGroundGap,7,'seating keeps the existing furniture lift');
const types=['cottage','timber-frame-house','forge-house','granary-house','guard-tower','market-stand-fruits'];
const hashes=[];
for(const type of types){g.clearRect(0,0,200,220);Scenery.drawBuilding(g,type,30,60,36,24,100);hashes.push(hash());assert.ok(g.getImageData(30,83,36,4).data.some(v=>v),'building meets its ground footprint');}
assert.equal(new Set(hashes).size,6,'each native building retains its own appearance');
const geo={allRects:[{x1:3,y1:3,x2:17,y2:10}]};
g.clearRect(0,0,200,220);Scenery.drawGround(g,geo,100);const garden=hash();
assert.ok(g.getImageData(0,0,200,220).data.some(v=>v));
root.dataset.skin='orthanc';g.clearRect(0,0,200,220);Scenery.drawGround(g,geo,100);assert.notEqual(hash(),garden,'garden and dark realm use appropriate scenery');
root.dataset.skin='classic';assert.equal(H.matches({skin:'hs_gandalf'}),false,'comparison returns to the existing renderer');
console.log('hearthstead-grounding: all three rigs, eight directions, planted contacts, blocked/idle/reduced motion, seats, native buildings and garden scenery PASS');
