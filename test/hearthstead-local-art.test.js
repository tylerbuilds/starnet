'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
async function check(preview){
  const prefix=preview?'/__hearthstead-art__/':'assets/hearthstead-local/';
  const requests=[];
  const sandbox=vm.createContext({Map,Set,Blob,URL,
    window:preview?{__HEARTHSTEAD_VISUAL_PREVIEW__:true}:{},
    fetch:async url=>{requests.push(url);return {ok:true,json:async()=>({backgrounds:[
      {id:'village',label:'My village',url:prefix+'village.jpeg'},
      {id:'remote',label:'Unexpected remote',url:'https://example.org/map.png'},
      {id:'traversal',label:'Unexpected path',url:prefix+'../private.png'},
      {id:'svg',label:'Unexpected format',url:prefix+'map.svg'},
      {id:'cross-prefix',label:'Different art mount',url:(preview?'assets/hearthstead-local/':'/__hearthstead-art__/')+'map.png'}
    ],icons:[{id:'cottage',label:'A cottage',url:prefix+'cottage.png'}]})};}
  });
  vm.runInContext(fs.readFileSync('frontend/app/hearthstead-realm.js','utf8')+';globalThis.realm=HearthsteadRealm;',sandbox);
  await sandbox.realm.initArt();
  assert.deepEqual(requests,[prefix+'catalog.json']);
  const catalog=sandbox.realm.getCatalog();
  assert.equal(catalog.backgrounds.length,1);assert.equal(catalog.icons.length,1);
  assert.equal(catalog.backgrounds[0].id,'village');
  assert.equal(catalog.icons[0].url,prefix+'cottage.png');
}
(async()=>{await check(false);await check(true);console.log('hearthstead-local-art: working-app and preview catalogues, same-origin image allowlist and path rejection passed');})().catch(e=>{console.error(e);process.exitCode=1;});
