const fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path'),{chromium}=require('playwright');
const [f,mode='assert',lang='zh']=process.argv.slice(2);assert.ok(f,'node tests/v28_pk_arm_ui.cjs FILE [assert|observe] [zh|en]');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--disable-background-networking','--disable-gpu','--enable-unsafe-swiftshader']});
 try{
  const c=await b.newContext({offline:true,viewport:{width:1366,height:850}}),p=await c.newPage();p.setDefaultTimeout(30000);const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));p.on('dialog',g=>g.accept());
  await p.addInitScript(x=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage=x;localStorage.cardiacPrepPolicy='demand';
   // Keep time deterministic, leaving input handling and real standalone charts untouched.
   const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='playloop'?0:raf(f)
  },lang);
  await p.goto(pathToFileURL(resolve(f)).href,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>typeof tm!=='undefined'&&tm&&$('rxGive'));
  const db=await p.evaluate(()=>{if(state.run)$('play').click();return document.documentElement.lang});if(!db.startsWith(lang)){await p.evaluate(v=>changeLanguage(v),'en'===lang)}
  const sel=(id,v)=>p.selectOption('#'+id,v),choose=k=>sel('scenario','pop:'+k),click=id=>p.locator('#'+id).click(),txt=id=>p.locator('#'+id).innerText();
  const lab=()=>p.evaluate(()=>{if(!rxShown())$('rxOpen').click()});
  const exact=async n=>{await click('rxDose');await p.locator('#rxExactValue').fill(String(n));await click('rxExactApply')};
  const redraw=()=>p.evaluate(()=>{resize();draw();const e=$('rxPlot'),r=e.getBoundingClientRect();e.dispatchEvent(new PointerEvent('pointermove',{clientX:r.left+60}));rxDrawPlot(0,rxList().find(x=>x.id===rxUI.key)||rxEmpty(rxUI.key));const a=e.getContext('2d').getImageData(0,0,e.width,e.height).data;let ink=0;for(let i=3;i<a.length;i+=4)if(a[i])ink++;return {giveDisabled:$('rxGive').disabled,zoomDisabled:$('rxZoom').disabled,probeHidden:$('rxProbe').hidden,pred:$('rxPred').textContent,ink}});
  await choose('smallerAdult');await lab();await sel('rxDrug','ne');await click('rxBolus');let max=await p.evaluate(()=>rxDoseBounds('ne').max);await exact(max);
  const blocked=await redraw();await click('rxMatchCp');const valid=await redraw();
  if(await p.locator('#rxMatchCp').getAttribute('aria-pressed')==='true')await click('rxMatchCp');
  await exact(.25);await click('rxGive');await exact(max);const history=await redraw();await click('rxClear');
  // Use native controls, including the A/B selectors. This is not a mocked solver.
  await choose('tallerAdult');await lab();await sel('rxDrug','pro');await click('rxBolus');await exact(.1);await click('rxGive');
  await sel('rxDrug','ne');await click('rxPump');await exact(4);await click('rxGive');
  const snap=()=>p.evaluate(()=>JSON.stringify([bodySim.start,bodySim.history,bodySim.rxSession,bodySim.hand,state.clock]));
  const before=await snap();await p.evaluate(()=>steadyCompare());await sel('steadyB','rest');await sel('adultArmB','smallerAdult');await sel('rxMatchMethod','rate');
  const view=()=>p.evaluate(()=>({headers:[...$('steadyRows').querySelectorAll('tr:first-child th')].map(x=>x.innerText),context:$('steadyContext').innerText,missing:$('steadyMissing').innerText,hr:[...$('steadyRows').querySelectorAll('tr')[1].children].map(x=>x.innerText)}));
  const ext=await view();await p.evaluate(()=>$('steadyDialog').close());const unchanged=before===await snap();
  await exact(max);await click('rxGive');const beforeHigh=await snap();
  await p.evaluate(()=>steadyCompare());await sel('steadyB','rest');await sel('adultArmB','smallerAdult');await sel('rxMatchMethod','rate');
  const overflow=await view();await sel('adultArmA','schoolChild');const mixed=await view();
  // Keeping Cp∞ (not the pump rate) removes the PK cap for B. The circulation
  // can still independently withhold the high-exposure result.
  await sel('rxMatchMethod','cp');const matched=await view();await p.evaluate(()=>$('steadyDialog').close());const unchangedHigh=beforeHigh===await snap();
  // Near-P edge: the last representable phase below 1 must commit the beat
  // before intervention; modulo used to alias this instant to P onset.
  await choose('reference');await lab();await sel('rxDrug','ne');await click('rxPump');await exact(.25);
  const boundary=await p.evaluate(()=>{if(bodySim.vent)toggleVent();state.clock=1-Number.EPSILON/2;const t=bodySim.start.sec,rr=tm.rr,priorHr=tm.hr;$('rxGive').click();return {clock:state.clock,elapsed:bodySim.start.sec-t,expected:rr/1000,priorHr,storedHr:bodySim.rxSession?.base?.hr}});
  // Use model values from the *same real conditions* to verify all 15 table deltas.
  await p.evaluate(()=>steadyCompare());await sel('steadyB','rest');await sel('adultArmB','smallerAdult');await sel('rxMatchMethod','rate');
  const deltas=await p.evaluate(()=>{
   const rs=['reference','smallerAdult'].map(adultVariant=>steadyTrial({...bodySim,adultVariant,scene:'rest',pkFixedRate:true,start:{...bodySim.start,rx:rxList()}}));
   if(!rs.every(Boolean))return {settled:false};
   const surface=['reference','smallerAdult'].map(k=>Math.sqrt(170*65/3600)*(populationExample(k)?.volume??1));
   const raw=rs.map((r,i)=>[...steadKeys.map(k=>r[k]),surface[i],r.co/surface[i],r.sv/surface[i]]),rr=[...$('steadyRows').querySelectorAll('tr')].slice(1);
   const rows=rr.map((tr,j)=>{const n=j===5||j===12||j===13?2:1,x=raw[0][j],y=raw[1][j];return {name:tr.children[0].innerText,got:tr.children[3].innerText,exact:signed(y-x,n),old:signed(Number(y.toFixed(n))-Number(x.toFixed(n)),n)}});
   return {settled:true,rows}
  });await p.evaluate(()=>$('steadyDialog').close());
  const results={lang,edge:await b.version(),blocked,valid,history,ext,overflow,mixed,matched,unchanged,unchangedHigh,boundary,deltas,errors};console.log(JSON.stringify(results));
  if(mode!=='observe'){
   assert.ok(blocked.giveDisabled&&blocked.zoomDisabled&&blocked.probeHidden&&blocked.ink===0,/outside|超出/i.test(blocked.pred)?JSON.stringify(blocked):blocked.pred);
   assert.ok(!valid.giveDisabled&&valid.ink>0&&!valid.probeHidden&&!valid.zoomDisabled);assert.ok(history.giveDisabled&&history.ink>0&&!history.probeHidden&&!history.zoomDisabled);
   assert.match(ext.context,/washout: PRO|洗脱后比较：PRO/i);assert.doesNotMatch(ext.headers[1],/extended|扩展/i);assert.match(ext.headers[2],/extended|扩展/i);assert.match(ext.headers[2],/5.53/);
   assert.match(overflow.missing,/B · NE/);assert.match(overflow.headers[2],/above model limit|超出上限/i);assert.equal(overflow.hr[2],'—');assert.equal(overflow.hr[3],'—');
   assert.match(mixed.missing,/B · NE/);assert.match(mixed.missing,/A：儿童|A: pediatric/i);assert.doesNotMatch(matched.missing,/B · NE/);assert.ok(unchanged&&unchangedHigh);assert.deepEqual(errors,[]);assert.equal(boundary.clock,1);assert.equal(boundary.elapsed,boundary.expected);assert.equal(boundary.storedHr,boundary.priorHr);assert.ok(deltas.settled&&deltas.rows.length===15);for(const r of deltas.rows)assert.equal(r.got,r.exact,r.name);assert.ok(deltas.rows.some(r=>r.old!==r.exact),'Exercise actual rounding mismatch');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
