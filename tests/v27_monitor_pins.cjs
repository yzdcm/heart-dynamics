'use strict';
// Monitor pin persistence and disclosure behavior through real settings inputs.
// node tests/v27_monitor_pins.cjs ENTRY.html
const A=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:390,height:844},deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage??='zh';localStorage.cardiacPrepPolicy='demand';window.AudioContext=window.webkitAudioContext=undefined});
  const url=pathToFileURL(path.resolve(process.argv[2])).href;
  const v=s=>p.evaluate(s),l=id=>p.locator('#'+id),click=id=>l(id).click(),main=()=>v("Array.from($('monitorNav').querySelectorAll(':scope>button'),e=>e.dataset.monitorKey)"),other=()=>v("Array.from($('monitorChoices').children,e=>e.dataset.monitorKey)"),
   pins=()=>v("Array.from($('monitorPinsList').querySelectorAll('input:checked'),e=>e.dataset.monitorPin)");
  p.setDefaultTimeout(30000);await p.goto(url,{waitUntil:'load',timeout:120000});
  if(await v('state.run'))await click('play');
  const defaults=['wiggers','ecg','pv','flow'],all=['wiggers','ecg','pv','flow','timing','body','coronary','ap','ion','ec'];
  A.deepEqual(await main(),defaults);A.deepEqual(await other(),all.slice(4));
  const select=async key=>{const x=p.locator('[data-monitor-key="'+key+'"]');if(!await x.isVisible())await click('monitorMoreToggle');await x.click();A.equal(await v('currentMonitorKey()'),key)};
  const snapshot=()=>v("JSON.stringify([state.clock,bodySim.start.sec,tm.endZ,tm.hr,rxList()])");
  await select('ion');const before=await snapshot(),curve=await v("JSON.stringify(apState.keys)");
  const settings=async()=>{await click('hdOpenSettings');await click('hdTabGeneral')};
  const close=()=>click('hdCloseSettings');
  async function pin(keys){
   for(const k of all){const c=l('monitorPin_'+k);if(await c.isChecked()!==keys.includes(k))await c.setChecked(keys.includes(k))}
   A.deepEqual(await pins(),keys);A.deepEqual(await main(),keys);A.deepEqual(await other(),all.filter(k=>!keys.includes(k)))
  }
  await settings();await pin(['wiggers','pv','ion','ec']);await close();
  A.equal(await v('currentMonitorKey()'),'ion');A.equal(await snapshot(),before);A.equal(await v("JSON.stringify(apState.keys)"),curve);
  A.equal(await l('apToggle').getAttribute('aria-pressed'),'true');
  await settings();await pin(['pv','ap','ion']);
  await click('langChoice');
  A.match(await l('monitorPinsTitle').innerText(),/Pinned monitors/);await close();
  await p.reload({waitUntil:'load',timeout:120000});
  if(await v('state.run'))await click('play');
  A.deepEqual(await main(),['pv','ap','ion']);
  A.deepEqual(await other(),all.filter(k=>!['pv','ap','ion'].includes(k)));
  A.match(await l('apToggle').innerText(),/Membrane currents/);
  await select('ap');A.ok(await l('apTrace').isVisible());A.ok(!await l('ionPanel').isVisible());
  await select('ion');A.ok(await l('ionPlot').isVisible());A.ok(await l('ionPore').isVisible());
  await select('ec');A.ok(await l('ecReadout').isVisible());A.ok(!await l('ionPanel').isVisible());
  await settings();await pin([]);await close();
  A.deepEqual(await main(),[]);A.deepEqual(await other(),all);A.ok(await l('monitorMoreToggle').isVisible());
  await select('flow');A.ok(await l('flowplot').isVisible());A.ok((await l('n_co').innerText()).includes('L/min'));
  await settings();await pin(all);await close();
  A.deepEqual(await other(),[]);A.ok(!await l('monitorMoreToggle').isVisible());
  for(const width of [320,390,1366]){
   await p.setViewportSize({width,height:844});
   const rects=await v("Array.from($('monitorNav').querySelectorAll(':scope>button'),e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]})");
   A.ok(rects.every(r=>r[0]>=-1&&r[1]<=width+1&&r[1]>r[0]&&r[3]>r[2]),JSON.stringify(rects));
  }
  await click('resetAll');if(await v('state.run'))await click('play');A.deepEqual(await main(),all);
  await settings();await click('monitorPinsReset');A.deepEqual(await pins(),defaults);await close();A.deepEqual(await main(),defaults);
  await p.reload({waitUntil:'load',timeout:120000});A.deepEqual(await main(),defaults);
  A.deepEqual(errors,[]);console.log(JSON.stringify({browser:b.version(),defaultPins:defaults,tenEntries:all.length,realReload:true,
   allPinned:true,nonePinned:true,threeWidths:true,english:true,unchangedExperiment:true,errors}))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
