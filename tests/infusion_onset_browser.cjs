'use strict';
// Usage: node tests/infusion_onset_browser.cjs single-file.html results.json [expected-sha256]
// Requires Playwright and Edge (set EDGE_EXECUTABLE for a different browser path).
// Offline, muted, temporary browser profile; this does not modify product source.
// 使用公开版单HTML；关闭联网、静音，仅通过真实控件给药。模型内变量仅读取核验。
const A=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out,expectedSha]=process.argv.slice(2); A.ok(file&&out); const sha=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
if(expectedSha) A.equal(sha,expectedSha);
const near=(a,b,e=1e-11)=>A.ok(Math.abs(a-b)<=e,JSON.stringify({a,b,e}));
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader','--disable-gpu']});
 try{
  const ctx=await b.newContext({offline:true,viewport:{width:1366,height:850},deviceScaleFactor:1});
  await ctx.addInitScript(()=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='zh';localStorage.cardiacPrepPolicy='demand'});
  const pg=await ctx.newPage(),errs=[],protocols=new Set();pg.on('pageerror',e=>errs.push(String(e))); pg.on('request',r=>protocols.add(new URL(r.url()).protocol)); pg.setDefaultTimeout(30000);
  await pg.goto(pathToFileURL(path.resolve(file)).href,{waitUntil:'load',timeout:120000});if(await pg.locator('#wtSkip').isVisible())await pg.locator('#wtSkip').click();
  await pg.waitForFunction(()=>typeof tm!=='undefined'&&tm&&typeof rxUI!=='undefined'&&$('rxGive'));
  const click=id=>pg.locator('#'+id).click(); const settleFrame=()=>pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  if(await pg.evaluate(()=>state.run))await click('play');
  await click('rxOpen');await pg.locator('#rxDrug').selectOption('ne');await click('rxPump'); await click('rxDose'); await pg.locator('#rxExactValue').fill('1');await click('rxExactApply');
  async function snap(){await settleFrame();return pg.evaluate(()=>{const x=rxList().find(q=>q.id===rxUI.key)||rxEmpty(rxUI.key);const rr=rxSession=>rxSession===null?0:bodySim.start.sec-rxSession.origin;return {id:x.id,t:rr(bodySim.rxSession),sec:bodySim.start.sec,cp:x.fast+x.slow,ce:x.ce,rate:x.rate,occAlpha1:tm.rx?.sites[1].share[x.id]||0,display:{cp:$('rxCp').innerText,ce:$('rxCe').innerText,clock:$('rxTime').textContent,setting:$('rxUnits').textContent,pump:$('rxDose').textContent,start:$('rxGive').textContent,skip:$('rxLimit').textContent,pred:$('rxPred').textContent},actors:rxList().length,atLimit:!!bodySim.rxSession?.atLimit,paused:!state.run,audioEnabled:sound.enabled}})}
  let report={htmlSHA256:sha,browser:await b.version(),preset:'Default adult neutral rest, no drug at start; default ventilation and closed loop',units:'model U/min pump; U/L* exogenous Cp, Ce',input:'constant pump; target Cp∞ 1 U/L*, not a human dose',rows:[]};
  report.preview=await snap();A.equal(report.preview.actors,0);A.equal(report.preview.cp,0);A.equal(report.preview.ce,0);
  await click('rxGive');report.rows.push(await snap());let x=report.rows[0];
  A.equal(x.t,0);A.equal(x.cp,0);A.equal(x.ce,0);A.equal(x.occAlpha1,0);A.ok(x.rate>0);A.ok(!x.atLimit);A.equal(x.display.cp,'0');A.equal(x.display.ce,'0');
  const worker=await pg.evaluate(async()=>{
   // Real product worker source in a real dedicated browser Worker, not VM/mock. Also solve in the page to detect packaging differences.
   const u=URL.createObjectURL(new Blob([beatWorkerSource],{type:'text/javascript'})),w=new Worker(u);const rows=[];let max=0;
   const {auto,hand,scene,effort,vent,respRate,onset,ref,mechanicsMode,adultVariant,coronaryMode,start}=bodySim;
   const a=structuredClone({auto,hand,scene,effort,vent,respRate,onset,ref,mechanicsMode,adultVariant,coronaryMode,start});
   let base=start.sec;
   try {
    for(let j=0;j<18;j++){
     const m=solveBeat(a,state.dominance);const d=await new Promise((res,rej)=>{let t=setTimeout(()=>rej(Error('worker timeout')),10000);w.onmessage=e=>{clearTimeout(t);res(e.data)};w.onerror=e=>{clearTimeout(t);rej(Error(e.message))}; w.postMessage({stamp:j,input:a,dominance:state.dominance})});
     if(!d.beat||d.stamp!==j)throw Error('invalid worker beat');
     const actual=d.beat,loc=m.nextBody.rx[0],rem=actual.nextBody.rx[0];for(const k of ['fast','slow','ce','rate'])max=Math.max(max,Math.abs(loc[k]-rem[k]));
     for(let k=0;k<4;k++)max=Math.max(max,Math.abs(m.rx.sites[k].share.ne-actual.rx.sites[k].share.ne));
     for(const k of ['hr','rr'])max=Math.max(max,Math.abs(m[k]-actual[k]));
     rows.push({t:actual.nextBody.sec-base,cp:rem.fast+rem.slow,ce:rem.ce,occAlpha1_at_beat_start:actual.rx.sites[1].share.ne});a.start=actual.nextBody
    }
   } finally {w.terminate();URL.revokeObjectURL(u)}
   return {count:rows.length,maxAbsoluteWorkerVsPageDifference:max,first:rows[0],last:rows.at(-1)}
  });A.equal(worker.maxAbsoluteWorkerVsPageDifference,0);report.worker=worker;
  for(let j=1;j<=6;j++){await click('rxAdvance');const v=await snap();const prev=report.rows.at(-1);A.ok(v.t>prev.t&&v.cp>prev.cp&&v.ce>prev.ce&&v.cp>v.ce&&v.cp<1&&!v.atLimit);report.rows.push(v)}
  // Independently integrate the physical central/peripheral microconstant equations using RK4; fast+slow are exponential modes, not the two amounts.
  const K=await pg.evaluate(()=>rxConstants('ne'));const u=x.rate/60,cl=K.cl;near(cl*x.display.setting.match(/\d+(?:\.\d*)?/)[0],x.rate,1e-10);
  const rhs=(y,rate)=>[rate-(K.k10+K.k12)*y[0]+K.k21*y[1],K.k12*y[0]-K.k21*y[1],K.ke*(y[0]-y[2])];
  const add=(a,b,h)=>a.map((v,i)=>v+h*b[i]); function advance(y,rate,t){let n=Math.ceil(t/.02);if(n===0)return y;const h=t/n;
   for(let j=0;j<n;j++){let k1=rhs(y,rate),k2=rhs(add(y,k1,h/2),rate),k3=rhs(add(y,k2,h/2),rate),k4=rhs(add(y,k3,h),rate);y=y.map((v,i)=>v+h*(k1[i]+2*k2[i]+2*k3[i]+k4[i])/6)}return y}
  report.parameters=K;report.rk4={maxCpDiff:0,maxCeDiff:0,stepSecondsAtMost:.02};for(const v of report.rows){let y=advance([0,0,0],u,v.t);report.rk4.maxCpDiff=Math.max(report.rk4.maxCpDiff,Math.abs(y[0]-v.cp));report.rk4.maxCeDiff=Math.max(report.rk4.maxCeDiff,Math.abs(y[2]-v.ce));near(y[0],v.cp,3e-10);near(y[2],v.ce,3e-10)}
  report.exactIllustration=[0,1,10,60,300,600,1800].map(t=>{const q=advance([0,0,0],u,t);return {timeSeconds:t,centralPlasma:q[0],effectSite:q[2],peripheralAmountModelU:q[1]}});
  await click('rxStop');report.stop=await snap();near(report.stop.cp,report.rows.at(-1).cp);near(report.stop.ce,report.rows.at(-1).ce);A.equal(report.stop.rate,0);await click('rxAdvance');report.afterStop=await snap();A.ok(report.afterStop.cp<report.stop.cp&&report.afterStop.ce>0);
  await click('rxGive');report.restart=await snap();near(report.restart.cp,report.afterStop.cp);near(report.restart.ce,report.afterStop.ce);
  // A proposed rate is not the active rate until Update is pressed. Keep the P-boundary clock fixed.
  const setTarget=async value=>{await click('rxDose');await pg.locator('#rxExactValue').fill(String(value));await click('rxExactApply')};
  await setTarget(.5);const pending=await snap();near(pending.rate,report.restart.rate);near(pending.cp,report.restart.cp);near(pending.ce,report.restart.ce);
  await click('rxGive');const changed=await snap();near(changed.rate,report.restart.rate/2);near(changed.cp,pending.cp);near(changed.ce,pending.ce);
  await setTarget(1);await click('rxGive');const restored=await snap();near(restored.rate,report.restart.rate);near(restored.cp,pending.cp);near(restored.ce,pending.ce);
  report.rateChange={oldRate:report.restart.rate,pendingRate:pending.rate,appliedRate:changed.rate,restoredRate:restored.rate,pendingLabel:pending.display.setting,cpUnchangedAtApplication:changed.cp,ceUnchangedAtApplication:changed.ce};
  await click('rxLimit');report.shortcut=await snap();near(report.shortcut.cp,1);near(report.shortcut.ce,1);A.ok(report.shortcut.atLimit);
  await click('rxClear');await click('rxBolus');await click('rxGive');report.singleInjection=await snap();near(report.singleInjection.cp,1);near(report.singleInjection.ce,0);A.ok(!report.singleInjection.atLimit);
  report.allTwelve=await pg.evaluate(()=>Object.keys(rxAgents).map(id=>{
   const zero=rxDoseAction([],id,'pump',1).items[0],one=rxAdvance(zero,1),ten=rxAdvance(zero,10),lim=rxPlateau(zero);
   return {id,startCp:zero.fast+zero.slow,startCe:zero.ce,oneCp:one.fast+one.slow,oneCe:one.ce,tenCp:ten.fast+ten.slow,tenCe:ten.ce,limitCp:lim.fast+lim.slow,limitCe:lim.ce}
  }));A.equal(report.allTwelve.length,12);for(const q of report.allTwelve){A.equal(q.startCp,0);A.equal(q.startCe,0);A.ok(q.oneCp>q.oneCe&&q.oneCe>0&&q.tenCp>q.oneCp&&q.tenCe>q.oneCe&&q.tenCp>q.tenCe);near(q.limitCp,1);near(q.limitCe,1)}
  A.deepEqual(errs,[]);A.ok(![...protocols].some(k=>['https:','http:','ws:','wss:'].includes(k)));A.ok([...report.rows,report.stop,report.afterStop,report.shortcut,report.singleInjection].every(r=>r.paused&&!r.audioEnabled));
  report.pageErrors=errs;report.requestProtocols=[...protocols];fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({rows:report.rows.map(q=>[q.t,q.cp,q.ce,q.occAlpha1]),worker,rk4:report.rk4,exact:report.exactIllustration,afterStop:report.afterStop,shortcut:report.shortcut,bolus:report.singleInjection,allAgents:report.allTwelve.length,errors:errs.length,protocols:[...protocols]},null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
