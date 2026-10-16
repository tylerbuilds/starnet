'use strict';
// Exercise the real prop painter and its native interaction contract. No saved
// layouts, agents, capability bindings or operational persistence are involved.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const {createCanvas}=require('@napi-rs/canvas');
const PropAnchor=require('../frontend/app/propanchor.js');
const WorldModel=require('../frontend/app/worldmodel.js');
const util=fs.readFileSync('frontend/js/util.js','utf8');
const scenery=fs.readFileSync('frontend/app/hearthstead-scenery.js','utf8');
const props=fs.readFileSync('frontend/app/propsprites.js','utf8');
function harness(themed){
  const root={dataset:{skin:'classic'}};
  const realm={active:()=>root.dataset.skin!=='classic',dark:()=>root.dataset.skin==='orthanc',current:()=>({motion:'off'})};
  const document={documentElement:root,createElement:()=>createCanvas(1,1)};
  const sandbox=vm.createContext({console,document,matchMedia:()=>({matches:false}),HearthsteadRealm:realm,
    IndustrialTextures:{isRemaster:()=>true,enabled:()=>false,ready:{then(){}},chair:()=>false,workstation:()=>false,furniture:()=>false},
    module:{exports:{}}});
  vm.runInContext(util+';globalThis.U=U;',sandbox);
  if(themed)vm.runInContext(scenery+';globalThis.HearthsteadScenery=HearthsteadScenery;',sandbox);
  vm.runInContext(props,sandbox);
  return{root,ps:sandbox.module.exports,scenery:sandbox.HearthsteadScenery};
}
const native=harness(false),theme=harness(true),SIZE=240,RES=3;
const hash=cv=>crypto.createHash('sha256').update(cv.toBuffer('image/png')).digest('hex');
function draw(h,prop,{front=false,work=false,live,normalize=false}={}){
  const cv=createCanvas(SIZE,SIZE),g=cv.getContext('2d');g.scale(RES,RES);
  if(normalize)g.translate(24-prop.x*12,36-prop.y*12);
  const before=g.getTransform(),json=JSON.stringify(prop);
  h.ps.setCtx(g);h.ps.setNow(1000);
  // Resolve the existing dominant-ink cache before measuring ordinary frames.
  h.ps.draw(prop,work,live);g.clearRect(0,0,SIZE,SIZE);
  h.ps.draw(prop,work,live);
  if(front){g.clearRect(0,0,SIZE,SIZE);h.ps.drawSeatFront(prop);}
  assert.equal(JSON.stringify(prop),json,'art cannot change the saved prop');
  assert.deepEqual(g.getTransform(),before,'painting restores the native transform');
  return{cv,g,data:g.getImageData(0,0,SIZE,SIZE).data};
}
const types=['desk','desk2','console','consoleL','pixelrig','bench','workbench','bookshelf','chair','seatchair','stool','dinerchair',
  'rack','rackV','shelf','war_intelcab','industrial_locker','industrial_drawerbank','industrial_servicecab','quarters_lockerbank',
  'bridge_equipmentbay','crate','goldcrate','boxes','safe','vault'];
let pictures=0;
for(const t of types){
  const spec=theme.ps.spec(t)||{w:1,h:1};
  for(const r of theme.ps.facings(t)){
    const fp=theme.ps.footprintAt(t,r)||{w:1,h:1};
    const p=Object.freeze({t,x:2,y:3,w:fp.w,h:fp.h,r,id:'kept-'+t,agentId:'native-owner'});
    const shape=JSON.stringify({spec:theme.ps.spec(t),footprint:fp,selection:theme.ps.selectionBounds(p)});
    const anchor=PropAnchor.deriveAnchor(p,{walkable:()=>true},{approach:'front',sit:true});
    theme.root.dataset.skin='classic';native.root.dataset.skin='classic';
    const original=draw(native,p),fallback=draw(theme,p);
    assert.equal(hash(fallback.cv),hash(original.cv),t+'/'+r+': Original view retains exact native pixels');
    const modes=[];
    for(const mode of ['hearthstead','orthanc']){
      theme.root.dataset.skin=mode;
      const rendered=draw(theme,p);modes.push(hash(rendered.cv));pictures++;
      assert.ok(rendered.data.some((v,i)=>i%4===3&&v>0),t+'/'+r+': theme paints actual pixels');
      assert.notEqual(hash(rendered.cv),hash(original.cv),t+'/'+r+': modern housing is actually replaced');
      assert.equal(JSON.stringify({spec:theme.ps.spec(t),footprint:theme.ps.footprintAt(t,r)||{w:1,h:1},selection:theme.ps.selectionBounds(p)}),shape,
        t+'/'+r+': footprints, IDs, capability descriptions and selection geometry stay native');
      assert.deepEqual(PropAnchor.deriveAnchor(p,{walkable:()=>true},{approach:'front',sit:true}),anchor,t+': approach and seating anchor remain exact');
      assert.equal(theme.ps.hitTest(p,2*12+fp.w*6,3*12+fp.h*6),native.ps.hitTest(p,2*12+fp.w*6,3*12+fp.h*6),t+': native hit test is retained');
    }
    assert.notEqual(modes[0],modes[1],t+'/'+r+': Orthanc keeps a distinct iron/soot material');
    theme.root.dataset.skin='classic';assert.equal(hash(draw(theme,p).cv),hash(original.cv),t+': returning to Original does not retain themed art');
  }
}
theme.root.dataset.skin='hearthstead';
for(const t of ['chair','seatchair']){
  const views=theme.ps.facings(t).map(r=>hash(draw(theme,{t,x:2,y:3,w:1,h:1,r}).cv));
  assert.equal(new Set(views).size,views.length,t+': every offered facing has its own honest timber projection');
}
for(const t of ['chair','stool']){
  const p={t,x:2,y:3,w:1,h:1},whole=draw(theme,p),front=draw(theme,p,{front:true});
  const start=(3*12+(t==='stool'?3:6))*RES,end=start+3*RES;
  let covered=0,solid=0;
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const i=(y*SIZE+x)*4;
    if(y<start||y>=end)assert.equal(front.data[i+3],0,t+': foreground cannot cover a sitter outside its native rim');
    else if(front.data[i+3]){
      covered++;
      // Clipping can alter subpixel coverage at the boundary. Solid interiors
      // must retain the exact same pigment; no copied office-seat colours.
      if(y>=start+RES&&y<end-RES&&front.data[i+3]===255&&whole.data[i+3]===255){
        solid++;for(let c=0;c<3;c++)assert.ok(Math.abs(front.data[i+c]-whole.data[i+c])<=1,t+': foreground uses the identical wooden seat pigment');
      }
    }
  }
  assert.ok(covered>20,t+': the seated figure has a real foreground rim');
  assert.ok(solid>20,t+': the foreground has a substantial opaque seat interior');
}
// Progress and working lights still come from published native state. Ordinary
// theme art must not turn decoration into an operational activity indicator.
for(const t of ['desk','desk2','workbench']){
  const p={t,x:2,y:3,w:2,h:1},a=theme.ps.lightOf(p,false,true),b=theme.ps.lightOf(p,true,true,{occupied:true});
  assert.equal(a,null,t+': idle state emits no invented work light');
  assert.ok(b&&b.a>0,t+': real work still has its native light');
  const idle=draw(theme,p),working=draw(theme,p,{work:true,live:{prog:.5,heat:0,occupied:true}});
  assert.notEqual(hash(idle.cv),hash(working.cv),t+': published progress remains visible over the timber housing');
}
// Domestic contents derive from the real native room-kind projection, not from
// agent identity, a guessed colour or a replacement saved object.
const roomPictures=new Map();
for(const kind of ['hab','bridge','lab','factory','quarters','storage']){
  const doc=WorldModel.defaultDoc(10),room=Object.values(doc.rooms)[0];room.kind=kind;
  const model=WorldModel.create(doc),geo=model.projectGeometry(),before=JSON.stringify(model.serialize());
  const world={t:'desk',id:'kept-desk',x:2,y:3,w:2,h:1},local={...world,x:world.x-geo.origin.tx,y:world.y-geo.origin.ty};
  const nativeAnchor=PropAnchor.deriveAnchor(local,{walkable:()=>true},{approach:'front',sit:true});
  theme.root.dataset.skin='hearthstead';theme.ps.setRoomGeometry(geo);
  const dressed=draw(theme,local,{normalize:true});roomPictures.set(kind,hash(dressed.cv));
  assert.deepEqual(PropAnchor.deriveAnchor(local,{walkable:()=>true},{approach:'front',sit:true}),nativeAnchor,kind+': domestic dressing cannot move seating');
  const stats=theme.scenery.dressingStats();
  for(let i=0;i<12;i++){theme.ps.setRoomGeometry(geo);draw(theme,local,{normalize:true});}
  assert.equal(theme.scenery.dressingStats().builds,stats.builds,kind+': repeated geometry and frames reuse static dressing art');
  theme.ps.setRoomGeometry(geo,true);
  assert.equal(hash(draw(theme,world,{normalize:true}).cv),hash(dressed.cv),kind+': BUILD MODE world coordinates match live local coordinates exactly');
  // The same ID remains untouched as real work/progress starts.
  const working=draw(theme,world,{normalize:true,work:true,live:{prog:.6,heat:0,occupied:true}});
  assert.notEqual(hash(working.cv),hash(dressed.cv),kind+': native published progress remains visible above room dressing');
  for(const mode of ['classic','orthanc']){
    theme.root.dataset.skin=mode;theme.ps.setRoomGeometry(null);
    const original=hash(draw(theme,local,{normalize:true}).cv);
    theme.ps.setRoomGeometry(geo);
    assert.equal(hash(draw(theme,local,{normalize:true}).cv),original,mode+'/'+kind+': room dressing is completely inactive');
  }
  assert.equal(JSON.stringify(model.serialize()),before,kind+': native rooms, props, IDs and ownership remain unchanged');
}
assert.equal(new Set(roomPictures.values()).size,6,'all six room functions give the same writing desk purposeful, distinct contents');
for(const [kind,t]of [['lab','bookshelf'],['factory','workbench'],['quarters','bar'],['quarters','couch'],['quarters','rug'],['storage','bookshelf'],['bridge','missionboard']]){
  const doc=WorldModel.defaultDoc(10);Object.values(doc.rooms)[0].kind=kind;
  const geo=WorldModel.create(doc).projectGeometry(),s=theme.ps.spec(t),f={t,id:'native-'+t,x:4,y:5,w:s.w,h:s.h};
  theme.root.dataset.skin='hearthstead';theme.ps.setRoomGeometry(null);
  const generic=hash(draw(theme,f,{normalize:true}).cv);theme.ps.setRoomGeometry(geo);
  assert.notEqual(hash(draw(theme,f,{normalize:true}).cv),generic,kind+'/'+t+': actual prop contains its intended room dressing');
}
{
  const doc=WorldModel.defaultDoc(10);Object.values(doc.rooms)[0].kind='bridge';
  theme.ps.setRoomGeometry(WorldModel.create(doc).projectGeometry());
  const p={t:'missionboard',id:'native-council-board',x:4,y:5,w:3,h:1};
  theme.ps.setMissionPins(0,false,false,0);const empty=hash(draw(theme,p,{normalize:true}).cv);
  theme.ps.setMissionPins(3,true,true,2);const published=hash(draw(theme,p,{normalize:true}).cv);
  assert.notEqual(published,empty,'oak noticeboard retains real quest pins, warnings and proposal changes');
}
// The actual complete village, including all 50 native fixture props, must fit
// after warmup. A smaller budget previously churned its 18 variants every frame.
theme.ps.userArtChanged();
{
  const fixture=require('../dev/hearthstead-preview.cjs')();
  const model=WorldModel.create(fixture.save.station),before=JSON.stringify(model.serialize()),geo=model.projectGeometry();
  assert.ok(geo.props.length>=50,'the steady-state test uses the complete native all-room fixture');
  theme.root.dataset.skin='hearthstead';theme.ps.setRoomGeometry(geo);
  const cv=createCanvas(geo.W,geo.H),g=cv.getContext('2d');theme.ps.setCtx(g);
  const frame=()=>{g.clearRect(0,0,cv.width,cv.height);for(const f of geo.props)theme.ps.draw(f,false);};
  theme.ps.setNow(1000);frame();
  for(const f of geo.props)theme.ps.drawShadow(f);
  const warm=theme.scenery.dressingStats();
  assert.ok(warm.entries>=18&&warm.pixels>=295056,'the actual domestic working set was warmed, not skipped');
  for(let i=0;i<30;i++){theme.ps.setNow(1100+i*16);theme.ps.setRoomGeometry(geo);frame();}
  const steady=theme.scenery.dressingStats();
  assert.equal(steady.builds,warm.builds,'30 ordinary full-fixture frames allocate zero further dressing canvases');
  assert.equal(steady.entries,warm.entries);assert.equal(steady.pixels,warm.pixels);
  assert.equal(JSON.stringify(model.serialize()),before,'steady rendering cannot edit the native fixture');
}
// A larger-than-budget custom palette must also stop allocating. Additional
// variants fall back to direct vector art while admitted static images remain.
theme.ps.userArtChanged();
theme.root.dataset.skin='hearthstead';
const paletteCanvas=createCanvas(120,120),paletteCtx=paletteCanvas.getContext('2d');
const paletteFrame=now=>{for(const kind of ['hab','bridge','lab','factory','quarters','storage'])for(let w=20;w<=84;w+=4){
  theme.scenery.drawFunctional('desk',paletteCtx,10,30,w,12,{roomKind:kind},now);
  const stats=theme.scenery.dressingStats();assert.ok(stats.pixels<=stats.maxPixels&&stats.entries<=stats.maxEntries,'static dressing cache respects both pixel and entry budgets');
}};
paletteFrame(1000);const saturated=theme.scenery.dressingStats();
for(let i=0;i<3;i++)paletteFrame(2000+i*16);
assert.equal(theme.scenery.dressingStats().builds,saturated.builds,'oversubscribed palettes cannot create continuous eviction/allocation churn');
theme.ps.userArtChanged();assert.equal(theme.scenery.dressingStats().entries,0,'appearance/art refresh releases room dressing cache');
console.log(`middlework-furnishings: ${pictures} real Canvas views, native pixels/anchors/hits, six room identities, origin mapping, bounded static caches and truthful work indicators PASS`);
