'use strict';
// Cross-feature test: older chronotropic preference, live smaller-adult infusion and A/B.
// node tests/v28_senior_ab_ui.cjs ENTRY.html [result.json]
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]),out=process.argv[3],r={entry:path.basename(file),sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),runs:[],errors:[]};
(async()=>{let browser;try{
 browser=await chromium.launch({headless:true,executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--disable-background-networking','--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']});
 r.edge=browser.version();const page=await browser.newPage({offline:true,viewport:{width:1366,height:864},deviceScaleFactor:1});
 page.on('pageerror',e=>r.errors.push(String(e)));page.setDefaultTimeout(45000);
 await page.addInitScript(()=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='en';localStorage.cardiacPrepPolicy='demand'});
 const q=id=>page.locator('#'+id),c=id=>q(id).click(),ev=fn=>page.evaluate(fn),
 wait=()=>ev(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))),
 choose=k=>q('scenario').selectOption('pop:'+k),
 live=()=>ev(()=>JSON.stringify([bodySim.start,bodySim.rxSession,bodySim.history,bodySim.track,bodySim.ghost,tm.endZ,state.clock]));
 await page.goto(pathToFileURL(file).href,{waitUntil:'load',timeout:120000});if(await ev(()=>state.run))await c('play');await choose('smallerAdult');
 const pump=async()=>{await c('rxOpen');await q('rxDrug').selectOption('iso');await c('rxPump');await c('rxGive');await c('rxClose');await wait();A.ok(await ev(()=>rxList().some(x=>x.id==='iso'&&x.rate>0)))};
 await pump();const before=await live();
 for(const reduced of [true,false,true]){
  await c('hdOpenSettings');await c('hdTabPhys');await q('cohortBeta').setChecked(reduced);await c('hdCloseSettings');await wait();A.equal(await live(),before);
  await c('steadyBtn');await q('steadyB').selectOption('rest');await q('adultArmB').selectOption('olderSedentary');await wait();
  const read=()=>ev(()=>{const tab=$('steadyRows');
   const row=tab.querySelector('tbody tr'),td=[...row.cells].map(x=>x.innerText);
   return {hr:td.slice(1,3).map(Number),header:[...tab.querySelectorAll('thead th')].slice(1,3).map(x=>x.innerText),note:$('steadyBetaNote').innerText,missing:$('steadyMissing').innerText}});
  const cp=await read();A.ok(cp.hr.every(x=>Number.isFinite(x)&&x>0),JSON.stringify(cp));A.match(cp.note,reduced?/0\.80/:/1\.00/);A.match(cp.header.join('/'),/ISO/);
  await q('rxMatchMethod').selectOption('rate');await wait();const rate=await read();A.ok(rate.hr.every(x=>x>0));A.notDeepEqual(cp.header,rate.header);
  await page.keyboard.press('Escape');A.equal(await live(),before);r.runs.push({reduced,cp,rate});console.log(reduced,cp.hr,rate.hr);
 }
 const [on,off,again]=r.runs;A.deepEqual(on,again);A.equal(on.cp.hr[0],off.cp.hr[0]);A.equal(on.rate.hr[0],off.rate.hr[0]);
 A.ok(on.cp.hr[1]<off.cp.hr[1]&&on.rate.hr[1]<off.rate.hr[1],'Only the older arm should show the reduced positive response here.');
 // Size-changing switch clears the small adult; the original three adult presets
 // are then a same-size loading/compliance contrast and must keep actual exposure.
 page.once('dialog',d=>d.accept());await choose('reference');A.equal(await ev(()=>rxList().length),0);await pump();
 const kept=()=>ev(()=>JSON.stringify([bodySim.start.rx,bodySim.rxSession,bodySim.history,state.clock]));
 const same=await kept();await choose('olderSedentary');A.equal(await ev(()=>bodySim.adultVariant),'olderSedentary');A.equal(await kept(),same);
 r.sameSizeRetained=true;A.deepEqual(r.errors,[]);r.status='pass';
 }catch(e){r.status='fail';r.failure=String(e.stack||e);console.error(r.failure);process.exitCode=1}
 finally{if(browser)await browser.close();if(out)fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(r.status)}
})();
