'use strict';
// Actual offline Blob Worker parity and neutral cache on the integrated release.
// node tests/final_worker_cache_browser.cjs candidate.html msedge.exe
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,exe]=process.argv.slice(2);assert(file&&exe);
(async()=>{
 const browser=await chromium.launch({executablePath:exe,headless:true,args:['--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11','--mute-audio','--disable-background-networking']});
 try{
  const context=await browser.newContext({offline:true,viewport:{width:1280,height:850},deviceScaleFactor:1});
  await context.addInitScript(()=>{localStorage.cardiacLanguage='zh';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='early'});
  const p=await context.newPage(),errors=[],protocols=new Set();p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>protocols.add(new URL(r.url()).protocol));p.setDefaultTimeout(45000);
  await p.goto(pathToFileURL(path.resolve(file)).href,{waitUntil:'load',timeout:120000});
  if(await p.locator('#wtSkip').isVisible())await p.locator('#wtSkip').click();
  const initial=await p.evaluate(()=>{setRunning(false);return {cache:restReferenceCacheStats(),ref:bodySim.rest.residual,loops:bodySim.rest.loops,seed:!!neutralMode3Seed,worker:beatPreparation.stats(),audio:sound.enabled}});
  assert(initial.seed&&!initial.audio&&!initial.worker.blocked,JSON.stringify(initial));
  assert.equal(initial.cache.hits,1);assert.equal(initial.cache.failed,0);
  console.log('initial',JSON.stringify(initial));
  async function compare(label){
   const before=await p.evaluate(()=>{seekAt(.16);setRunning(true);return beatPreparation.stats().accepted});
   const h=await p.waitForFunction(prev=>{
    const stats=beatPreparation.stats();if(stats.accepted<=prev)return false;
    const actual=tm,other=solveBeat(bodySim,state.dominance);let bytes=0,arrays=0,scalars=0;
    const seen=new WeakMap();
    function raw(a,b,key){
     if(Object.is(a,b)){scalars++;return}
     if(a==null||b==null||typeof a!=='object'||typeof b!=='object')throw Error(key+' differs: '+a+' <> '+b);
     if(seen.has(a)){if(seen.get(a)!==b)throw Error(key+' alias mismatch');return}seen.set(a,b);
     if(ArrayBuffer.isView(a)){
      if(!ArrayBuffer.isView(b)||a.constructor!==b.constructor||a.byteLength!==b.byteLength)throw Error(key+' array shape');
      const x=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),y=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);
      for(let i=0;i<x.length;i++)if(x[i]!==y[i])throw Error(key+' byte '+i);bytes+=x.length;arrays++;return;
     }
     if(JSON.stringify(Object.keys(a).sort())!==JSON.stringify(Object.keys(b).sort()))throw Error(key+' fields differ');
     for(const k of Object.keys(a))raw(a[k],b[k],key+'.'+k)
    }
    for(const key of ['seq','startMs','hr','rr','pr','hemo','control','data','tension','drives','aperture','progress','endZ','rx','coronarySummary','mechanicsMode','coronaryMode','ec','ecCarry','nextBody'])raw(actual[key],other[key],key);
    raw(trace,profiles(other),'ECG');
    setRunning(false);return {accepted:stats.accepted,bytes,arrays,scalars,seq:actual.seq,scene:bodySim.scene,coronary:actual.coronaryMode||'relative',rx:!!actual.rx};
   },before,{polling:'raf',timeout:60000});
   const r=await h.jsonValue();assert(r.bytes>500000);console.log(label,JSON.stringify(r));return r
  }
  await compare('healthy rest');await compare('healthy successive beat');
  await p.evaluate(()=>{switchScenario('stand');bodySim.coronaryMode='auto';bodySim.start.rx=[rxPlateau({...rxEmpty('ne'),rate:rxConstants('ne').cl})];recalc()});
  await compare('stand + coronary demand + synthetic NE');await compare('same simultaneous next beat');
  const result=await p.evaluate(()=>{setRunning(false);$('prepPolicy').value='demand';$('prepPolicy').dispatchEvent(new Event('change'));const x=beatPreparation.stats();advanceBodyClock(tm.rr);const y=beatPreparation.stats();return {before:x,after:y,sound:sound.enabled,cache:restReferenceCacheStats()}});
  assert(result.after.sync>result.before.sync&&!result.sound);assert.deepEqual(errors,[]);assert(![...protocols].some(k=>['http:','https:','ws:','wss:'].includes(k)));
  console.log('demand fallback',JSON.stringify(result));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
