'use strict';
// Equivalent Edge front end for the canonical Python neutral-reference generator.
// Run with NODE_PATH pointing to existing Playwright:
// node tests/generate_neutral_reference_edge.cjs --root=... --write
// Same capture/TEST/source hashes are imported from generate_neutral_reference.py.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const args=process.argv.slice(2),root=path.resolve(args.find(s=>s.startsWith('--root='))?.slice(7)||path.resolve(__dirname,'..'));
const write=args.includes('--write'),check=args.includes('--check');assert(!write||!check);
const exe=args.find(s=>s.startsWith('--browser='))?.slice(10)||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const source=String.raw`
from pathlib import Path
import json, sys
root=Path.cwd()
sys.path.insert(0,str(root/'tests'))
import generate_neutral_reference as canonical
worker=canonical.render_worker()
anchor=canonical.CAPTURE
if worker.count(anchor)!=1:
    raise ValueError('numerical integration marker changed; review generator')
code=worker.replace(anchor,' globalThis.__neutralPreSave=z.slice();'+anchor)
code+='\n'+(root/'src/physiology/rest-reference.js').read_text(encoding='utf-8')+'\n'+canonical.TEST
print(json.dumps(dict(code=code,workerSha256=canonical.neutral_source_hash(worker),referenceSha256=canonical.neutral_reference_hash(),file=str(canonical.NEUTRAL_CACHE)),ensure_ascii=True))
`;
const packet=JSON.parse(execFileSync('py',['-3','-c',source],{cwd:root,encoding:'utf8',maxBuffer:10*1024*1024}));
(async()=>{
 const browser=await chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--disable-gpu','--mute-audio']});
 let result;
 try{
  const page=await browser.newPage({offline:true});
  const data=await page.evaluate(code=>new Function(code)(),packet.code+'\nreturn captureNeutralReference()');
  const ua=await page.evaluate(()=>navigator.userAgent);
  result={schema:1,workerSha256:packet.workerSha256,referenceSha256:packet.referenceSha256,engine:'edge',engineVersion:browser.version()+' | '+ua,...data};
  for(const key of ['seed','endZ','mathProbe','fingerprint'])assert(result[key].every(x=>Number.isFinite(x)&&!Object.is(x,-0)),key+' serialization must be exact');
  assert(Number.isFinite(result.residual)&&result.residual>=0&&result.residual<=.0003);
 }finally{await browser.close()}
 if(write)fs.writeFileSync(packet.file,JSON.stringify(result,null,2)+'\n','utf8');
 if(check){
  const saved=JSON.parse(fs.readFileSync(packet.file,'utf8'));
  for(const key of Object.keys(result))if(key!=='engineVersion')assert.deepEqual(result[key],saved[key],'cache differs at '+key)
 }
 console.log(JSON.stringify(result))
})().catch(e=>{console.error(e);process.exitCode=1});
