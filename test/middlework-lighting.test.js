'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createCanvas, Path2D } = require('@napi-rs/canvas');
const Light = require('../frontend/app/worldlight.js');
const W = 96, H = 60, T = 12, grid = new Array(8 * 5).fill(null);
for (let y = 1; y < 4; y++) for (let x = 1; x < 7; x++) grid[y * 8 + x] = 'room';
const geo = { COLS: 8, ROWS: 5, TILE: T, W, H, zoneGrid: grid,
  allRects: [{ x1: 1, y1: 1, x2: 6, y2: 3 }],
  canStep: (x,y,nx,ny) => grid[y*8+x] === 'room' && grid[ny*8+nx] === 'room' };
const base = createCanvas(W,H), mask = createCanvas(W,H), interior = new Path2D();
interior.rect(12,12,72,36);
base.getContext('2d').fillStyle = '#d8c3a0'; base.getContext('2d').fillRect(12,12,72,36);
mask.getContext('2d').fillStyle = '#fff'; mask.getContext('2d').fillRect(12,12,72,36);
const cache = { W,H,baseCv:base,interiorCv:mask,interiorPath:interior,lamps:[],wallFixtures:[] };
const industrial = Object.freeze({ fixtureTint:.14, propTint:.65, propLift:.85, ambientLift:.10,
  cut:1, key:0, keyReach:.5, keyProps:1, keyPropReach:1.5, shadeCool:0 });
let mode = 'classic', time = 0;
const scope = { module:{exports:{}},
  HearthsteadRealm:{active:()=>mode!=='classic',dark:()=>mode==='orthanc'},
  IndustrialTextures:{enabled:()=>true,lighting:industrial,drawBase:()=>false},
  WorldLight:{ create: opts => Light.create({...opts,canvasFactory:createCanvas}) } };
vm.runInNewContext(fs.readFileSync(require.resolve('../frontend/app/worldrenderer.js'),'utf8'),scope);
const make = () => scope.module.exports.create();
function draw(renderer,nextMode,ambient=.82,lights=[]) {
  mode = nextMode;
  const cv=createCanvas(W,H),g=cv.getContext('2d');g.fillStyle='#5d7442';g.fillRect(0,0,W,H);
  const params=Object.freeze({ambient,emission:1});
  renderer.begin({now:++time,geo,cache});renderer.drawBase(g);
  renderer.prepareLight(lights,params);renderer.drawLight(g,lights,params);renderer.finish();
  assert.equal(params.ambient,ambient,'native lighting preference is never modified');
  return {cv,inside:[...g.getImageData(30,30,1,1).data],outside:[...g.getImageData(3,3,1,1).data],stats:renderer.stats()};
}
const r=make(),native=draw(r,'classic'),dark=draw(r,'orthanc'),village=draw(r,'village');
assert.deepEqual(dark.inside,native.inside,'Orthanc retains the native darker receiver');
assert.ok(village.inside[0]>native.inside[0]+15,'Village interiors receive a visible lift in the actual composite');
assert.ok(village.inside[0]<220,'a pale material retains shading rather than washing out');
assert.deepEqual(village.outside,native.outside,'the illustrated background receives no light/contrast/filter change');
assert.deepEqual(village.outside,[93,116,66,255]);
const medium=draw(r,'village',.72),high=draw(r,'village',.62);
assert.ok(village.inside[0]<medium.inside[0]&&medium.inside[0]<high.inside[0],
  'all native room-light levels remain distinct and correctly ordered');
const lit=draw(r,'village',.82,[{x:30,y:30,r:28,a:.7,c:[255,204,145]}]);
assert.ok(lit.inside[0]>village.inside[0],'a real working source still changes its receiver');
const stopped=draw(r,'village');
assert.deepEqual(stopped.inside,village.inside,'stopped work removes its light immediately, leaving no trail');
const returned=draw(r,'classic');
assert.deepEqual(returned.inside,native.inside,'Original restores exact native receiver pixels after a Village round trip');
assert.deepEqual(returned.outside,native.outside);
draw(r,'village');
assert.deepEqual(draw(r,'orthanc').inside,dark.inside,'Orthanc restores its exact darker receiver after Village');
function omitted(nextMode) {
  mode=nextMode;const cv=createCanvas(W,H),g=cv.getContext('2d');g.fillStyle='#5d7442';g.fillRect(0,0,W,H);
  r.begin({now:++time,geo,cache});r.drawBase(g);r.prepareLight([],{});r.drawLight(g,[],{});r.finish();
  return [...g.getImageData(30,30,1,1).data];
}
const noParams=omitted('classic');omitted('village');
assert.deepEqual(omitted('classic'),noParams,'omitting optional ambient cannot retain Village receiver state in Original');
omitted('village');assert.deepEqual(omitted('orthanc'),noParams,'omitted-ambient Orthanc round trip also restores its native receiver');
assert.equal(JSON.stringify(industrial),JSON.stringify(scope.IndustrialTextures.lighting),'native lighting profile remains read-only');
r.dispose();
console.log('middlework-lighting: real Canvas receivers, background isolation, native lighting levels, live sources and Original restoration passed');
