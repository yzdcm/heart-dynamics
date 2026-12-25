'use strict';
// Offline, muted, disposable browser. No patient data or external requests.
// node tests/population_v27_browser.cjs artifact.html [--edge]
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const edge=process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
 const browser=await chromium.launch({headless:true,...(process.argv.includes('--edge')?{executablePath:edge}:{}),
 args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1366,height:864},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
   localStorage.setItem('cardiacLanguage','zh');localStorage.setItem('cardiacQuickTourSeen','1');
   localStorage.setItem('cardiacPrepPolicy','demand');window.AudioContext=window.webkitAudioContext=undefined
  });
  page.setDefaultTimeout(45000);
  await page.goto(pathToFileURL(path.resolve(process.argv[2])).href,{waitUntil:'load',timeout:120000});
  const v=s=>page.evaluate(s),loc=id=>page.locator('#'+id),click=id=>loc(id).click(),choose=k=>loc('scenario').selectOption('pop:'+k);
  if(await loc('wtSkip').isVisible())await click('wtSkip');
  await page.waitForFunction("typeof tm!=='undefined' && tm?.hemo?.co>0");
  if(await v('state.run'))await click('play');
  const base=await v("JSON.stringify([bodySim.rest.endZ,bodySim.rest.beats,bodySim.ref])");
  A.equal(await v("$('populationChoices').children.length"),7);
  const stats={};
  for(const key of ['schoolChild','adolescent','smallerAdult','tallerAdult']){
   await choose(key);
   stats[key]=await v("({key:bodySim.adultVariant,scene:bodySim.scene,sec:bodySim.start.sec,history:bodySim.history.length,person:{...person},bsa:bodyArea(),hr:bodySim.ref.hr,co:bodySim.ref.co,breaths:60*tm.resp.hz,beam:beam.unit,scope:$('adultVariantHint').textContent,actual:tm.hemo.edv,source:$('populationEvidence').textContent})");
   const r=stats[key];A.equal(r.key,key);A.equal(r.scene,'rest');A.equal(r.sec,0);A.equal(r.history,1);
   A.ok(r.actual>0&&r.source.includes('CMR'));A.equal(await loc('scenario').inputValue(),'rest');
   const pediatric=key==='schoolChild'||key==='adolescent';
   if(pediatric){
    A.ok(r.scope.includes('未标定'));
    // Use the actual packed Web Worker, not a reimplementation. The main
    // thread and worker must return the same subject, chest rate, all port
    // samples and next physical state after transfer.
    const workerMatch=await page.evaluate(async()=>{
     const url=URL.createObjectURL(new Blob([beatWorkerSource],{type:'text/javascript'})),w=new Worker(url);
     try{
      const a=bodySim,input={start:a.start,auto:a.auto,scene:a.scene,effort:a.effort,vent:a.vent,respRate:a.respRate,onset:a.onset,
       ref:a.ref,mechanicsMode:a.mechanicsMode,adultVariant:a.adultVariant,coronaryMode:a.coronaryMode,hand:a.hand};
      const response=new Promise((ok,bad)=>{w.onmessage=e=>ok(e.data);w.onerror=e=>bad(Error(e.message))});
      w.postMessage({stamp:1,input,dominance:state.dominance});const msg=await response,b=msg.beat;
      const ref=solveBeat(input,state.dominance);
      return !!b&&b.adultVariant===a.adultVariant&&b.resp.hz===ref.resp.hz&&
        Object.keys(ref.data).every(k=>ref.data[k].every((v,i)=>Object.is(v,b.data[k][i])))&&ref.endZ.every((v,i)=>Object.is(v,b.endZ[i]))
     }finally{w.terminate();URL.revokeObjectURL(url)}
    });A.ok(workerMatch,'real worker parity');
    await click('rxOpen');A.ok(await loc('rxGive').isDisabled());A.ok(!await loc('rxPlot').isVisible());
    A.match(await loc('rxStatus').innerText(),/儿童药代/);
    await v("rxAct('pump')");A.equal(await v('rxList().length'),0);
    await click('rxClose');await v("syncCorUI(tm)");
    A.equal(await v("Array.from($('corMode').options,o=>o.disabled).join(',')"),'false,true,true,true');
    await loc('scenario').selectOption('stand');
    A.equal(await v('bodySim.scene'),'stand');A.equal(await v('bodySim.adultVariant'),key);
   }else{
    await click('rxOpen');A.equal(await loc('rxGive').isDisabled(),false);
    A.ok(await loc('rxPlot').isVisible());await click('rxClose');
   }
  }
  await choose('smallerAdult');await click('rxOpen');await click('rxPump');await click('rxGive');
  A.ok(await v('rxList().some(x=>x.rate>0)'));await click('rxClose');
  page.once('dialog',async d=>{A.equal(d.type(),'confirm');await d.dismiss()});await choose('schoolChild');
  A.equal(await v('bodySim.adultVariant'),'smallerAdult');A.ok(await v('rxList().length>0'));
  page.once('dialog',d=>d.accept());await choose('schoolChild');
  A.deepEqual(await v('[bodySim.start.sec,rxList().length,bodySim.history.length]'),[0,0,1]);
  await v('setPanel(4)');await click('measures');A.equal(await loc('weight').inputValue(),'34');
  await v("$('weight').value=40;$('weight').dispatchEvent(new Event('input',{bubbles:true}))");
  A.equal(await v('person.weight'),40);await click('bodyDefault');A.equal(await v('person.weight'),34);
  await page.keyboard.press('Escape');
  await v('switchMode(4);setRunning(false);draw()');
  A.ok(await v('Number.isFinite(beam.D)&&beam.unit<2.4'));
  await v("(()=>{const f=frame(state.clock,tm),a=dopplerPose(tm,0)[0],b=frame(0,tm);if(Math.abs(a.x-b.rv)>1e-8||Math.abs(a.y-b.lv)>1e-8)throw Error('mismatched frame');return f.p.vlv>0})()");
  await choose('reference');A.equal(await v('beam.unit'),2.4);
  A.equal(await v("JSON.stringify([bodySim.rest.endZ,bodySim.rest.beats,bodySim.ref])"),base);
  await click('rxOpen');A.ok(!await loc('rxGive').isDisabled());await click('rxGive');
  A.ok(await v('rxList().length>0'));await click('rxClose');
  await v("setRunning(false);$('resetAll').click();setRunning(false)");
  // Small viewport: exercise the actual chooser after localization. Settings
  // may be organized into category tabs; the scenario shortcut stays direct.
  await page.setViewportSize({width:390,height:844});await choose('adolescent');
  const quick=await v("(()=>{const r=$('scenario').getBoundingClientRect();return {left:r.left,right:r.right,width:innerWidth,selected:$('scenario').selectedOptions[0].textContent}})()");
  A.ok(quick.left>=0&&quick.right<=quick.width+1&&quick.selected.includes('15岁'),JSON.stringify(quick));
  await click('hdOpenSettings');
  // A categorized implementation may initially show another tab. Choose the
  // visible physiology category if necessary, without forcing a hidden select.
  if(!await loc('adultVariantSelect').isVisible()){
   const tab=page.getByRole('button',{name:/生理|Physiolog/i}).or(page.getByRole('tab',{name:/生理|Physiolog/i})).first();
   if(await tab.count())await tab.click();
  }
  await loc('adultVariantSelect').selectOption('schoolChild');
  A.equal(await v('bodySim.adultVariant'),'schoolChild');
  const width=await v("(()=>{const r=$('adultVariantSelect').getBoundingClientRect();return {left:r.left,right:r.right,width:innerWidth}})()");
  A.ok(width.left>=-1&&width.right<=width.width+1,JSON.stringify(width));
  if(!await loc('langChoice').isVisible()&&await loc('hdTabGeneral').count())await click('hdTabGeneral');
  await click('langChoice');
  if(!await loc('adultVariantSelect').isVisible()&&await loc('hdTabPhys').count())await click('hdTabPhys');
  A.match(await loc('adultVariantSelect').locator('option:checked').textContent(),/School-age child/);
  A.ok(await v("$('adultVariantHint').textContent.includes('not a pediatric')"));
  await click('hdCloseSettings');await choose('tallerAdult');
  A.equal(await v("document.documentElement.lang.startsWith('en')&&$('populationChoices').label==='Switch population'"),true);
  A.deepEqual(errors,[]);console.log(JSON.stringify({browser:browser.version(),muted:true,stats,width,
   adultReturn:true,drugClearConfirmed:true,mobileEnglish:true,workerParity:2,quick,errors},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
