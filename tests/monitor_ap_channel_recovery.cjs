'use strict';
// Historical paired AP/channel laboratory regression, versus ventricular E–C.
// Real controls, muted/offline, no physiological or product code injection.
const A=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright'),{resolve,basename}=require('node:path'),{pathToFileURL}=require('node:url');
const [file,out,...args]=process.argv.slice(2),expanded=args.includes('--expanded'),both=args.includes('--both');
A.ok(file&&out);
(async()=>{const b=await chromium.launch({executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader','--disable-gpu']});const rows=[];
try{for(const lang of (both?['zh','en']:['zh'])){
 const p=await b.newPage({offline:true,viewport:{width:1430,height:900}});p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(lang=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage=lang;localStorage.cardiacPrepPolicy='demand';window.AudioContext=window.webkitAudioContext=undefined},lang);
 await p.goto(pathToFileURL(resolve(file)).href,{waitUntil:'load',timeout:120000});const l=id=>p.locator('#'+id),click=id=>l(id).click(),refresh=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 if(await l('wtSkip').isVisible())await click('wtSkip');await p.waitForFunction(()=>typeof tm!=='undefined'&&tm&&$('apToggle').onclick);if(await p.evaluate(()=>state.run))await click('play');
 const menu=async(id)=>{if(!await l(id).isVisible()){const more=l('monitorMoreToggle');A.ok(await more.count(),'No monitor menu');await more.click()}await click(id);await refresh()};
 const apStats=()=>p.evaluate(()=>({panel:state.panel,ion:ionUI.on,pins:!$('apPins').hidden,phase:mod(state.clock),samples:apState.keys.slice(),kinds:apState.cells.map(x=>x.kind),probes:[...$('apSites').querySelectorAll('select')].map(x=>x.options.length),pairs:$('apPairs').children.length,metrics:$('apTable').querySelectorAll('button').length,channels:ionUI.sim.map(s=>Object.keys(s.rows)),units:$('ionScale').textContent,gate:$('gateOpen').title}));
 async function visibleChart(id){const x=await l(id).evaluate(e=>{const r=e.getBoundingClientRect(),g=e.getContext('2d');if(!r.width||!r.height)return {visible:false,colors:0};const pix=g.getImageData(0,0,e.width,e.height).data;const colors=new Set();for(let i=0;i<pix.length;i+=4*11){colors.add(pix[i]+','+pix[i+1]+','+pix[i+2]+','+pix[i+3]);if(colors.size>16)break}return {visible:!!r.width&&!!r.height,colors:colors.size}});A.ok(x.visible&&x.colors>=3,JSON.stringify({id,x}));return x}
 for(const mode of (expanded?[0,1,2,3,4,5]:[2,3,5])){
  await p.locator('[data-mode="'+mode+'"]').click();if(await p.evaluate(()=>state.run))await click('play');
  await menu('apToggle');await p.waitForFunction(()=>state.panel===7&&ionUI.on&&ionUI.sim.length===2);
  let s=await apStats();A.equal(s.panel,7);A.ok(s.ion&&s.pins);A.deepEqual(s.probes,[17,17]);A.equal(s.pairs,7);A.equal(s.metrics,10);await visibleChart('apTrace');await visibleChart('ionPlot');await visibleChart('ionPore');
  // All original site options still work, including conduction, nodal and working cells.
  const seen=new Set(),kinds=new Set();if(mode===2 || mode===0 && expanded){
   const first=l('apSites').locator('select').first(),second=l('apSites').locator('select').nth(1);
   const ks=await first.locator('option').evaluateAll(o=>o.map(x=>x.value));
   for(const k of ks){await first.selectOption(k);await refresh();const a=await apStats();A.equal(a.samples[0],k); seen.add(k);kinds.add(a.kinds[0]);A.ok(a.channels[0]?.length,k)}
   A.equal(seen.size,17);await first.selectOption('sa');await second.selectOption('le');await refresh();
   const a=await apStats();A.ok(a.channels[0].includes('f'));A.ok(a.channels[1].includes('na'));
   await click('ionPerm');A.equal(await p.evaluate(()=>ionUI.permeability),true);await click('ionCurr');A.equal(await p.evaluate(()=>ionUI.permeability),false);await click('ionAlign');A.equal(typeof(await p.evaluate(()=>ionUI.aligned)),'boolean');
   await click('gateOpen');A.ok(await l('gateDetail').evaluate(e=>e.open));const gt=await l('gateLimits').textContent();A.match(gt,lang==='zh'?/动作电位钳教学模型/:/AP-clamp teaching model/);A.ok(await l('gateCurrent').innerText());await p.locator('[data-dismiss="gateDetail"]').click();
   await click('ionGloss');A.ok(await l('ionHelp').evaluate(e=>e.open));await p.keyboard.press('Escape');
   await click('ionZoom');A.ok(await p.evaluate(()=>!!ionUI.zoom));await click('ionZoom');A.ok(!(await p.evaluate(()=>!!ionUI.zoom)));
  }
  // Original AP-only in-place view, then restore the paired channel laboratory.
  if(expanded)await menu('apOnlyToggle');else await click('soloAP');
  A.equal(await p.evaluate(()=>state.panel===7&&!ionUI.on),true);await visibleChart('apTrace');A.equal(await l('ionPanel').isVisible(),false);await click('ionOpen');await refresh();A.equal(await p.evaluate(()=>state.panel===7&&ionUI.on),true);
  const ec=await l('ecToggle').count();
  if(ec){await menu('ecToggle');A.equal(await p.evaluate(()=>state.panel),8);A.ok(await l('ecLab').isVisible());A.ok(!await l('apPanel').isVisible());A.equal(await l('ecSummary').locator('button').count(),5);A.equal(await p.locator('[data-ec]').count(),4);await p.locator('[data-ec="1"]').click();await refresh();A.equal(await l('ecCurrent').locator('option').count(),12);await visibleChart('ecReadout');A.match(await l('ecNote').textContent(),/I_ion/);await menu('apToggle');A.ok(await p.evaluate(()=>state.panel===7&&ionUI.on));A.ok(await l('ionPanel').isVisible())}
  rows.push({lang,mode,first:s,allSites:[...seen],tissueKinds:[...kinds],ec:!!ec});console.log(basename(file),lang,mode,'OK');
 }
 A.deepEqual(errors,[]);await p.close()
}fs.writeFileSync(out,JSON.stringify({file:basename(file),browser:await b.version(),rows},null,2)+'\n');console.log('PASS',rows.length)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
