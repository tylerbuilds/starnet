#!/usr/bin/env node
// Read-only preparation check. Never starts a sidecar, changes a ref or deploys.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2),base=args.find(a=>a.startsWith('--base='))?.slice(7);
if(!base||args.length!==1){
  console.error('Usage: node scripts/check-visual-integration.mjs --base=<commit-before-visual-merge>');
  process.exit(2);
}
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
try{
  const baseline=git('rev-parse','--verify','--end-of-options',base+'^{commit}');
  const protectedPaths=['sidecar','shared','src-tauri','bin','.github','frontend/app/worldmodel.js','frontend/app/stationui.js'];
  const changedProtected=git('diff','--name-only',baseline,'--',...protectedPaths).split('\n').filter(Boolean);
  const before=git('show',baseline+':frontend/index.html');
  const after=readFileSync(path.join(root,'frontend/index.html'),'utf8');
  const tags=text=>[...text.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"[^>]*>/g)].map(m=>m[1]);
  const present=new Set(tags(after)),missingIncludes=tags(before).filter(src=>!present.has(src));
  const ok=changedProtected.length===0&&missingIncludes.length===0;
  console.log(JSON.stringify({ok,baseline,head:git('rev-parse','HEAD'),
    checked:'current working tree',protectedPaths,changedProtected,missingIncludes,
    liveIntegration:'not tested by this read-only source check'},null,2));
  process.exitCode=ok?0:1;
}catch(error){console.error('Visual integration check failed: '+error.message);process.exitCode=1;}
