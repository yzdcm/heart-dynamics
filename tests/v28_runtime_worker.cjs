'use strict';
// Real offline packed Worker with production slim input and acceptance, not a full-clone twin.
// Usage: node tests/v28_runtime_worker.cjs <standalone.html> <edge executable>
const assert=require('node:assert/strict'),path=require('node:path'),{createHash}=require('node:crypto');
const fs=require('node:fs'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [entry,exe]=process.argv.slice(2);assert(entry&&exe);
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:exe,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-networking','--mute-audio']});
 try{
  const ctx=await b.newContext({offline:true,viewport:{width:1280,height:850},deviceScaleFactor:1});
  await ctx.addInitScript(()=>{
   localStorage.cardiacLanguage='zh';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='early';
   // Let actual Worker messages arrive, but advance the normal transport ourselves so a race can be reproduced.
   const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='playloop'?0:raf(f);
   const Native=Worker;window.__replies=0;
   window.Worker=class extends Native{constructor(...args){super(...args);this.addEventListener('message',()=>{window.__replies++})}};
  });
  const p=await ctx.newPage(),errors=[],protocols=new Set();p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>protocols.add(new URL(r.url()).protocol));
  p.on('dialog',d=>d.accept());p.setDefaultTimeout(30000);
  await p.goto(pathToFileURL(path.resolve(entry)).href,{waitUntil:'load',timeout:120000});
  await p.evaluate(()=>{
   if($('wtSkip')?.offsetParent)$('wtSkip').click();setRunning(false);
   window.__startPrep=()=>{
    seekAt(0);setRunning(true);const before=beatPreparation.stats(),replies=window.__replies;
    beatPreparation.schedule(tm);if(beatPreparation.stats().requested!==before.requested+1)throw Error('not scheduled: '+JSON.stringify(before));
    return {replies,stats:before}
   };
   window.__verify=()=>{
    const a=tm,b=solveBeat(bodySim,state.dominance),ecg=profiles(b);
    // Walk every solver field. View-only scratch values (lazily attached to the separate presentation object) are not required.
    let bytes=0,arrays=0,scalars=0;const seen=new WeakMap();
    function same(x,y,k){
     if(Object.is(x,y)){scalars++;return}
     if(x==null||y==null||typeof x!=='object'||typeof y!=='object')throw Error(k+' differs: '+x+' <> '+y);
     if(seen.has(x)){if(seen.get(x)!==y)throw Error(k+' inconsistent alias');return}seen.set(x,y);
     if(ArrayBuffer.isView(x)){
      if(x.constructor!==y.constructor||x.byteLength!==y.byteLength)throw Error(k+' array shape');
      const c=new Uint8Array(x.buffer,x.byteOffset,x.byteLength),d=new Uint8Array(y.buffer,y.byteOffset,y.byteLength);
      for(let i=0;i<c.length;i++)if(c[i]!==d[i])throw Error(k+' byte '+i);bytes+=c.length;arrays++;return
     }
     if(JSON.stringify(Object.keys(x).sort())!==JSON.stringify(Object.keys(y).sort()))throw Error(k+' object fields');
     for(const t of Object.keys(x))same(x[t],y[t],k+'.'+t)
    }
    for(const k of Object.keys(b))same(a[k],b[k],'beat.'+k);
    same(trace,ecg,'ECG');
    return {subject:adultVariantKey(a.adultVariant),seq:a.seq,hr:a.hr,rx:!!a.rx,bytes,arrays,fields:Object.keys(b).length,scalars};
   };
  });
  const accepted=[];
  const wait=async n=>{await p.waitForFunction(n=>window.__replies>n,n,{polling:15,timeout:15000})};
  async function advanceExact(){
   return await p.evaluate(()=>{
    const before=beatPreparation.stats(),seq=tm.seq,time=bodySim.start.sec,prev=tm;
    const elapsed=tm.rr;advanceBodyClock(elapsed);
    if(tm.seq!==seq+1||Math.abs(bodySim.start.sec-time-elapsed/1000)>1e-9)throw Error('crossed inconsistent beat boundary');
    if(prev.nextBody!==bodySim.start||tm.prev!==bodySim.start.prev)throw Error('wrong previous history');
    const exact=window.__verify();setRunning(false);
    return {exact,worker:beatPreparation.stats(),previous:before}
   })
  }
  async function check(label){
   const s=await p.evaluate(()=>window.__startPrep());await wait(s.replies);
   const q=await advanceExact();assert.equal(q.worker.accepted,s.stats.accepted+1,label);assert(!q.worker.blocked);
   assert(q.exact.bytes>450000&&q.exact.arrays>65,label);accepted.push({label,...q.exact});
  }
  const subjects=await p.evaluate(()=>Object.keys(adultVariantProfiles));assert.equal(subjects.length,7);
  for(const key of subjects){
   await p.evaluate(key=>{changePopulationFromUI(key);if(bodySim.adultVariant!==key)throw Error('wrong preset')},key);
   await check(key);await check(key+' consecutive');
  }
  await p.evaluate(()=>{
   changePopulationFromUI('smallerAdult');if(!rxShown())rxShowLab();rxSelect('iso');rxUI.level=.3;rxAct('pump');
   if(!rxList().length)throw Error('no pump');bodySim.coronaryMode='auto';recalc();
  });
  await check('smaller adult + synthetic ISO pump + demand-regulated coronary');
  await check('same adult pump after transport');
  const assertSync=q=>{assert.equal(q.worker.sync,q.previous.sync+1);assert.equal(q.worker.accepted,q.previous.accepted);assert(!q.worker.blocked)};
  // A real, valid next beat is pending for the old subject. Change subjects in the same JS task as postMessage.
  const pending=await p.evaluate(()=>{const s=window.__startPrep();changePopulationFromUI('schoolChild');return s});
  await wait(pending.replies);
  const rejectPending=await p.evaluate(()=>beatPreparation.stats());assert.equal(rejectPending.stale,pending.stats.stale+1);
  const afterPending=await advanceExact();assertSync(afterPending);assert.equal(afterPending.exact.subject,'schoolChild');assert(!afterPending.exact.rx);
  // A fully computed old-subject result is ready, but must fail identity/key checks at the commit.
  const ready=await p.evaluate(()=>window.__startPrep());await wait(ready.replies);
  await p.evaluate(()=>changePopulationFromUI('olderSedentary'));
  const afterReady=await advanceExact();assertSync(afterReady);assert.equal(afterReady.exact.subject,'olderSedentary');
  await p.evaluate(()=>{if(!rxShown())rxShowLab();rxSelect('iso');rxUI.level=.7;rxAct('pump');advanceBodyClock(tm.rr);state.clock=Math.floor(state.clock)});
  const beta=await p.evaluate(()=>{const s=window.__startPrep();const e=$('cohortBeta');e.checked=!e.checked;e.dispatchEvent(new Event('change'));return s});
  await wait(beta.replies);
  const rejectBeta=await p.evaluate(()=>beatPreparation.stats());assert.equal(rejectBeta.stale,beta.stats.stale+1);
  const afterBeta=await advanceExact();assertSync(afterBeta);assert(afterBeta.exact.rx);
  await check('older + ISO after beta change');
  // Isolate the signature guard: change only the beta control after a real, ready result,
  // leaving the model identity intact for this one deterministic interleaving.
  const keyOnly=await p.evaluate(()=>window.__startPrep());await wait(keyOnly.replies);
  await p.evaluate(()=>{bodySim.olderResponse=!bodySim.olderResponse});
  const afterKey=await advanceExact();assertSync(afterKey);
  const policy=await p.evaluate(()=>{const s=window.__startPrep();const e=$('prepPolicy');e.value='demand';e.dispatchEvent(new Event('change'));return s});
  const afterPolicy=await advanceExact();assertSync(afterPolicy);
  await p.evaluate(()=>{const e=$('prepPolicy');e.value='early';e.dispatchEvent(new Event('change'))});
  await check('fresh Worker after demand mode');
  const slowFrames=[];
  for(const target of ['schoolChild','olderSedentary']){
   const sample=await p.evaluate(target=>{
    const setting=$('prepPolicy');setting.value='demand';setting.dispatchEvent(new Event('change'));
    changePopulationFromUI(target);switchScenario(target==='schoolChild'?'stand':'exercise');
    if(target==='olderSedentary'){
     if(!rxShown())rxShowLab();rxSelect('iso');rxUI.level=.35;rxAct('pump');
     if(!rxList().length)throw Error('missing adult pump');
    }
    // Independent schedule specified once in absolute simulated milliseconds.
    // The renderer receives the same interval split into real slow/irregular frames.
    const frames=[125,31,133,250,8,359,127,190,22,125,49,166,73,230,120,89,359,7,125];
    seekAt(.97);const start=tm,ref={...bodySim,start:bodySim.start},phase=state.clock-Math.floor(state.clock);
    const elapsed=2*frames.reduce((sum,x)=>sum+x,0);let remaining=phase*tm.rr+elapsed,ex=tm,count=0;
    while(remaining>=ex.rr){remaining-=ex.rr;ref.start=ex.nextBody;ex=solveBeat(ref,state.dominance);count++}
    const nHistory=bodySim.history.length;setRunning(true);for(const delta of frames)advanceBodyClock(delta*2);setRunning(false);
    if(tm.seq!==ex.seq||count!==bodySim.history.length-nHistory||count<5)throw Error('incorrect commit count');
    const local=(state.clock-Math.floor(state.clock))*tm.rr;
    if(Math.abs(local-remaining)>1e-7||!Object.is(tm.startMs,ex.startMs)||
       !tm.ec.end.every((z,i)=>Object.is(z,ex.ec.end[i]))||!tm.endZ.every((z,i)=>Object.is(z,ex.endZ[i]))||
       JSON.stringify(tm.nextBody.rx)!==JSON.stringify(ex.nextBody.rx))throw Error('slow-frame state/transport mismatch');
    return {subject:target,frames:frames.length,elapsedMs:elapsed,commits:count,hrFrom:start.hr,hrTo:tm.hr,phaseErrorMs:local-remaining,rx:!!tm.rx}
   },target);assert.equal(sample.rx,target==='olderSedentary');slowFrames.push(sample)
  }
  const final=await p.evaluate(()=>({worker:beatPreparation.stats(),seed:restReferenceCacheStats(),sound:sound.enabled}));
  assert.deepEqual(errors,[]);assert(![...protocols].some(s=>['https:','http:','ws:','wss:'].includes(s)));
  assert.equal(final.sound,false);assert(!final.worker.blocked&&final.seed.hits>=1&&final.seed.failed===0);
  await p.close();
  const fallback=[];
  for(const capability of ['low-cpu','no-worker']){
   const page=await ctx.newPage();
   await page.addInitScript(c=>{
    if(c==='low-cpu')Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});else window.Worker=undefined;
   },capability);
   page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>protocols.add(new URL(r.url()).protocol));
   await page.goto(pathToFileURL(path.resolve(entry)).href,{waitUntil:'load',timeout:120000});
   const result=await page.evaluate(()=>{
    setRunning(false);if($('wtSkip')?.offsetParent)$('wtSkip').click();seekAt(0);setRunning(true);
    const before=beatPreparation.stats(),seq=tm.seq;beatPreparation.schedule(tm);advanceBodyClock(tm.rr);
    const other=solveBeat(bodySim,state.dominance);setRunning(false);
    if(!(tm.seq===seq+1&&tm.ec.end.every((z,i)=>Object.is(z,other.ec.end[i]))&&tm.endZ.every((z,i)=>Object.is(z,other.endZ[i]))))throw Error('unsupported-client synchronous drift');
    return {before,after:beatPreparation.stats(),sound:sound.enabled}
   });
   assert(result.after.blocked&&!result.sound&&result.after.requested===0&&result.after.sync===result.before.sync+1);
   fallback.push({capability,...result});await page.close()
  }
  assert.deepEqual(errors,[]);assert(![...protocols].some(s=>['https:','http:','ws:','wss:'].includes(s)));
  console.log(JSON.stringify({sha256:createHash('sha256').update(fs.readFileSync(entry)).digest('hex'),browser:b.version(),accepted,staleGuards:{pendingSubject:afterPending.exact,readySubject:afterReady.exact,pendingBeta:afterBeta.exact,readySignature:afterKey.exact,demandPolicy:afterPolicy.exact},slowFrames,final,fallback,protocols:[...protocols],errors},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
