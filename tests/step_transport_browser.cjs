'use strict';
// Real offline UI transport assertions; no audio, no account profile.
// node tests/step_transport_browser.cjs candidate.html msedge.exe
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [entry,exe]=process.argv.slice(2);assert(entry&&exe);
(async()=>{
 const b=await chromium.launch({executablePath:exe,headless:true,args:['--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11','--mute-audio','--disable-background-networking']});
 try{
  const ctx=await b.newContext({offline:true,viewport:{width:1280,height:850},deviceScaleFactor:1});
  await ctx.addInitScript(()=>{localStorage.cardiacLanguage='zh';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand'});
  const p=await ctx.newPage(),errors=[],requests=new Set();p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>requests.add(new URL(r.url()).protocol));p.setDefaultTimeout(30000);
  await p.goto(pathToFileURL(path.resolve(entry)).href,{waitUntil:'load',timeout:120000});
  if(await p.locator('#wtSkip').isVisible())await p.locator('#wtSkip').click();
  await p.evaluate(()=>setRunning(false));
  await p.locator('[data-mode="2"]').click();
  const snap=()=>p.evaluate(()=>({seq:tm.seq,sec:bodySim.start.sec+mod(state.clock)*tm.rr/1000,t:mod(state.clock)*tm.rr,history:bodySim.history.length,
    curve:tm.ec.end.slice(),clock:state.clock,paused:!state.run,loop:state.loop,sound:sound.enabled}));
  const positionEnd=()=>p.evaluate(()=>{setRunning(false);seekAt((tm.rr-.4)/tm.rr);draw()});
  await p.evaluate(()=>{switchScenario('stand');advanceBodyClock(tm.rr);draw()});
  await positionEnd();const before=await snap();
  const next=await p.evaluate(()=>{const m=solveBeat({...bodySim,start:tm.nextBody},state.dominance);return {seq:m.seq,ec:Array.from(m.ec.end)}});
  await p.locator('#milliNext').click();const after=await snap();
  assert.equal(after.seq,next.seq);assert.equal(after.seq,before.seq+1);assert.equal(after.history,before.history+1);
  assert(Math.abs(after.sec-before.sec-.001)<1e-7);assert.deepEqual(Object.values(after.curve),next.ec);assert(after.paused&&!after.sound);
  await p.locator('#milliBack').click();const clipped=await snap();assert.equal(clipped.seq,after.seq);assert(clipped.t<1e-7);
  assert((await p.locator('#milliBack').getAttribute('title')).includes('不可倒退'));
  await p.evaluate(()=>changeLanguage(true));await p.waitForFunction(()=>$('milliBack').title.includes('previous beats cannot'));
  await p.locator('[data-mode="1"]').click();
  await positionEnd();const c0=await snap();await p.locator('#perfCanvas').focus();await p.locator('#perfCanvas').press('ArrowRight');const c1=await snap();
  assert.equal(c1.seq,c0.seq+1);assert(Math.abs(c1.sec-c0.sec-.001)<1e-7);
  // Full-cycle preview is intentionally periodic and cannot use live transport.
  await p.evaluate(()=>{switchMode(2);slowElectrical(5);setRunning(false);state.clock=Math.floor(state.clock)+(tm.rr-.4)/tm.rr;draw()});
  const r0=await snap();await p.locator('#milliNext').click();const r1=await snap();
  assert.equal(r1.seq,r0.seq);assert.equal(r1.history,r0.history);assert.equal(r1.loop,5);assert(Math.abs(r1.t-.6)<1e-7);
  assert.deepEqual(errors,[]);assert(![...requests].some(v=>['http:','https:','ws:','wss:'].includes(v)));
  console.log(JSON.stringify({forward:[before.seq,after.seq],deltaMs:(after.sec-before.sec)*1000,backwardClampedMs:clipped.t,coronaryKey:[c0.seq,c1.seq],preview:[r0.seq,r1.seq],errors}));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
