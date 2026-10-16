'use strict';
// Run the real native display handoffs. They must retain their original task,
// notification, back-link and focus behaviour while announcing the panel view.
const assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../frontend/app/stationui.js'),'utf8');
const slice=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const conversation=slice('  function workConversation(from) {','  // the sidecar');
assert.ok(conversation.includes('starnet:conversation-view'));
const trace=[],nodes=[],open={tasks:true,notifs:false};let revealed=false;
const nav={hidden:true,replaceChildren(){nodes.length=0;},appendChild(n){nodes.push(n);}};
const input={focus(){assert.ok(revealed,'sheet is announced before the existing native composer focus');trace.push('focus');}};
const document={dispatchEvent(e){assert.equal(e.type,'starnet:conversation-view');revealed=true;trace.push('view');}};
const CustomEvent=class {constructor(type){this.type=type;}};
const workConversation=new Function('open','minimizeTerm','document','CustomEvent','$','mkEl','WORK_LABELS','openTerm',conversation+';return workConversation;')(
  open,name=>trace.push('minimize:'+name),document,CustomEvent,id=>id==='#comms-workpath'?nav:id==='#chat-input'?input:null,
  (tag,cls,text)=>({tag,cls,text,setAttribute(k,v){this[k]=v;}}),{tasks:'WORK',notifs:'NOTIFICATIONS'},name=>trace.push('reopen:'+name));
workConversation('tasks');
assert.deepEqual(trace,['minimize:tasks','view','focus']);assert.equal(nav.hidden,false);
assert.equal(nodes[0].text,'‹ BACK TO WORK');nodes[0].onclick();assert.equal(trace.at(-1),'reopen:tasks');assert.equal(nav.hidden,true,'native return control remains functional');
nodes[1].onclick();assert.equal(nav.hidden,true,'native dismiss control remains functional');
trace.length=0;workConversation('notifs');assert.equal(trace.length,0,'absent native surfaces do not open unsolicited conversations');
const notification=slice('  function goToNotif(go) {','  function openNotif(');
assert.ok(notification.includes('starnet:conversation-view'));
const goToNotif=new Function('Workstreams','toast','App','open','workConversation','document','CustomEvent','openTerm',notification+';return goToNotif;')(
  {get:id=>id==='kept-session'},text=>trace.push('toast:'+text),{openWorkstream:id=>trace.push('session:'+id)},open,
  from=>trace.push('native-back-link:'+from),document,CustomEvent,name=>trace.push('term:'+name));
trace.length=0;assert.equal(goToNotif({ws:'kept-session'}),true);assert.deepEqual(trace,['session:kept-session','view'],'a toast routes the real selected transcript into the phone view');
open.notifs=true;trace.length=0;assert.equal(goToNotif({ws:'kept-session'}),true);assert.deepEqual(trace,['session:kept-session','native-back-link:notifs'],'an open notification window keeps its original return route');
trace.length=0;assert.equal(goToNotif({ws:'deleted-session'}),false);assert.ok(trace[0].startsWith('toast:'));assert.equal(trace.length,1,'missing sessions retain native rejection without revealing an invented transcript');
trace.length=0;assert.equal(goToNotif({term:'automation'}),true);assert.deepEqual(trace,['term:automation'],'nonconversation notifications retain their native target');
console.log('middlework-conversation-handoff: native task/notification routing, return controls, missing-session guards and focus order PASS');
