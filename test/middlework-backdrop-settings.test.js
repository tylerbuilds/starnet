'use strict';
// Run the actual native display-settings applier. Auto text-scale refreshes call
// it during panel/window resizing, even when no settings were changed.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../frontend/app/stationui.js'),'utf8');
const start=source.indexOf('  function applySettings() {'),end=source.indexOf('\n  }',start)+4;
assert.ok(start>=0&&end>start);
let mode='village',backdrop='void';
const settings=Object.freeze({theme:'amber',themeGlow:100,panelBright:0,backdrop:'void',crtGlass:'full',staticLevel:100,
  sessionRow:'compact',textScale:100,flicker:false,hints:true,sound:false,keepComputerAwake:false,roomLighting:'low'});
const scope={store:{settings},THEME_VARS:[],THEMES:[],
  document:{body:{classList:{remove(){},add(){},toggle(){}},style:{removeProperty(){},setProperty(){}}}},
  applyRoomLighting(){},clampN:(v,lo,hi,d)=>Number.isFinite(+v)?Math.max(lo,Math.min(hi,+v)):d,
  resolveGlass:v=>v,resolveSessionRow:v=>v,resolveTextScale:()=>100,
  armFlickerClock(){},armMotionRest(){},syncKeepAwake(){},
  HearthsteadRealm:{active:()=>mode!=='classic'},SpaceBG:{setBackdrop:id=>{backdrop=id;}},
};
vm.runInNewContext(source.slice(start,end)+';globalThis.apply=applySettings;',scope);
const before=JSON.stringify(settings);
for(const current of ['village','orthanc','classic','village','classic']){
  mode=current;
  for(let i=0;i<3;i++)scope.apply();
  assert.equal(backdrop,current==='classic'?'void':'realm','repeated native display updates preserve the current visual layer');
  assert.equal(JSON.stringify(settings),before,'the saved native backdrop and operational settings are never rewritten');
}
delete scope.HearthsteadRealm;scope.apply();assert.equal(backdrop,'void','native app without the optional theme keeps its own backdrop');
const controls=fs.readFileSync(require.resolve('../frontend/app/hearthstead-controls.js'),'utf8');
const getterStart=controls.indexOf('  function nativeBackdrop(){'),getterEnd=controls.indexOf('  function appearance(',getterStart);
assert.ok(getterStart>=0&&getterEnd>getterStart);
const preferences={backdrop:'void'},getterScope={baseBackdrop:null,SpaceBG:{getBackdrop:()=> 'realm'},StationUI:{lookNow:()=>({...preferences})}};
vm.runInNewContext(controls.slice(getterStart,getterEnd)+';globalThis.read=nativeBackdrop;',getterScope);
assert.equal(getterScope.read(),'void','early theme application cannot become Original\'s saved backdrop');
preferences.backdrop='galaxy';assert.equal(getterScope.read(),'galaxy','a nondefault native backdrop is preserved rather than guessed');
assert.deepEqual(preferences,{backdrop:'galaxy'},'reading the Original backdrop never writes native preferences');
console.log('middlework-backdrop-settings: real native display/resize settings, realm background retention and Original preference isolation passed');
