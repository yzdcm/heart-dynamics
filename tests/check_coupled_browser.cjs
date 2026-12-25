'use strict';
// Exercise independent controls through a real offline UI. No app patches, no
// signed-in browser, no personal records or network. Optional Page/Worker source
// checking here is a software identity test, not an assessment of human physiology.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const [file,exe]=process.argv.slice(2);if(!file||!fs.existsSync(file)||!exe||!fs.existsSync(exe))throw Error('node tests/check_coupled_browser.cjs CANDIDATE.html BROWSER.exe');
(async()=>{
 const b=await chromium.launch({executablePath:exe,headless:true,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{
  const ctx=await b.newContext({offline:true,viewport:{width:1280,height:850},deviceScaleFactor:1});
  const p=await ctx.newPage(),errors=[],requests=new Set();p.setDefaultTimeout(45000);
  p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>requests.add(new URL(r.url()).protocol));
  await p.addInitScript(()=>{localStorage.setItem('cardiacQuickTourSeen','1');localStorage.setItem('cardiacLanguage','en');localStorage.setItem('cardiacPrepPolicy','early')});
  await p.goto(pathToFileURL(path.resolve(file)).href,{waitUntil:'load',timeout:120000});
  if(await p.locator('#wtSkip').isVisible())await p.locator('#wtSkip').click();
  if(await p.evaluate(()=>state.run))await p.locator('#play').click();
  const click=x=>p.locator(x).first().click(), select=(x,v)=>p.locator(x).selectOption(v);
  async function mechanics(){await click('#hdOpenSettings');if(await p.locator('#hdTabPhys').count())await click('#hdTabPhys');await click('#mechanicsOpen');if(!await p.locator('#mechanicsPanel').evaluate(e=>e.open))await click('#mechanicsPanel>summary')}
  async function workerOn(label){
   const before=await p.evaluate(()=>beatPreparation.stats());
   assert.equal(before.blocked,false,'No real worker on this environment');
   if(!await p.evaluate(()=>state.run))await click('#play');
   // Poll with rAF, while the beat accepted from the real preparer is still current.
   const h=await p.waitForFunction(prev=>{
     const s=beatPreparation.stats();if(s.accepted<=prev)return false;
     const actual=tm,other=solveBeat(bodySim,state.dominance);
     let n=0,count=0;
     const raw=(x,y,k)=>{
       if(Object.is(x,y))return;
       if(x&&y&&typeof x==='object'&&typeof y==='object'){
         if(ArrayBuffer.isView(x)){
          if(x.constructor!==y.constructor||x.length!==y.length)throw Error(k+' shape');
          const a=new Uint8Array(x.buffer,x.byteOffset,x.byteLength),b=new Uint8Array(y.buffer,y.byteOffset,y.byteLength);
          if(!a.every((v,i)=>v===b[i]))throw Error(k+' bytes');n+=a.length;return
         }
         const keys=Object.keys(x);
         if(keys.length!==Object.keys(y).length)throw Error(k+' keys');
         for(const id of keys)raw(x[id],y[id],k+'.'+id);
         return
       }
       throw Error(k+': '+x+' vs '+y)
     };
     // Original previous-beat reference is rebound on acceptance; don't traverse UI history.
     for(const id of ['seq','hr','pr','hemo','control','data','tension','drives','aperture','progress','endZ','rx','coronarySummary','mechanicsMode','coronaryMode']){
       raw(actual[id],other[id],id);count++;
     }
     raw(trace,profiles(other),'ECG');
     return {accepted:s.accepted,fields:count,comparedBytes:n,mechanics:actual.mechanicsMode??0,coronary:actual.coronaryMode||'relative',drug:!!actual.rx};
   },before.accepted,{polling:'raf',timeout:70000});
   const out=await h.jsonValue();
   if(await p.evaluate(()=>state.run))await click('#play');
   assert(out.comparedBytes>0,label);return {label,...out};
  }
  const snap=()=>p.evaluate(()=>({seq:tm.seq,t:state.clock,hr:tm.hr,mechanics:tm.mechanicsMode??0,cor:tm.coronaryMode||'relative',z:tm.endZ,rx:bodySim.start.rx??[],hemo:tm.hemo}));
  const first=await snap();assert.equal(first.mechanics,0);assert.equal(first.cor,'relative');
  assert.match(await p.title(),/^Cardiac Dynamics V2 · (Improvement|Pharmacology) candidate$/);
  assert.match(await p.locator('.eyebrow').first().innerText(),/CANDIDATE/i);
  await mechanics();await click('#periToggle');await click('#septalToggle');await p.keyboard.press('Escape');
  await click('[data-mode="1"]');await select('#corMode','auto');
  await click('#rxOpen');await click('#rxGive');await click('#rxAdvance');await click('#rxClose');
  await select('#scenario','raise');
  const on=await workerOn('both mechanics + coronary auto + drug');assert.equal(on.mechanics,3);assert.equal(on.coronary,'auto');assert.equal(on.drug,true);
  const before=await snap();
  await click('[data-mode="4"]');await click('#openAtlas');await click('[data-plane="a4"]');
  await p.waitForFunction(()=>us.ready&&beam.hit&&us.slice==='a4');
  await click('#dopplerLabOpen');await select('#pwPRF','500');await select('#colorPRF','2000');
  await click('[data-dlab="3"]');await p.waitForFunction(()=>us.wave===3);
  if(!await p.locator('#dopplerLab').evaluate(e=>e.open))await click('#dopplerLabOpen');
  await click('[data-dlab="4"]');await p.waitForFunction(()=>us.wave===4);
  if(await p.locator('#dopplerLab').evaluate(e=>e.open))await click('#dopplerLabClose');
  await click('#siteToggle');if(!await p.locator('#s2Lesson').evaluate(e=>e.open))await click('#s2LessonName');
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
  await p.keyboard.press('Escape');
  const after=await snap();assert.deepEqual(after,before,'Display-only echo/S2 options must not mutate live physiology or exposure while paused');
  await click('[data-mode="1"]');await select('#corMode','relative');
  const saved=await snap();assert.equal(saved.mechanics,3);assert.equal(saved.z.length,12);assert(saved.rx.length>0);
  const next=await workerOn('coronary off; mechanics & drug retained');assert.equal(next.mechanics,3);assert.equal(next.coronary,'relative');assert.equal(next.drug,true);
  await mechanics();await click('#periToggle');await click('#septalToggle');await p.keyboard.press('Escape');
  const off=await snap();assert.equal(off.mechanics,0);assert(off.rx.length>0);
  await click('#resetAll');
  const reset=await snap();assert.equal(reset.mechanics,0);assert.equal(reset.cor,'relative');assert.equal(reset.rx.length,0);assert.equal(reset.z.length,12);
  assert.ok(await p.evaluate(()=>+$('pwPRF').value===0&&+$('colorPRF').value===0&&dopplerLab.angle===0&&us.wave===0&&!$('s2Lesson').open));
  assert.deepEqual(errors,[]);assert(!['http:','https:','ws:','wss:'].some(s=>requests.has(s)));
  console.log(JSON.stringify({browser:b.version(),observations:[on,next],pausedDisplayReadOnly:true,independentToggles:true,reset:true,pageErrors:errors,protocols:[...requests]}));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
