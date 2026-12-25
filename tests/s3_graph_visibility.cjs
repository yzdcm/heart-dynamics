'use strict';
// Graphical S3 probe: replace only the eager PCM bank in a temporary local copy.
// No PCM generation, audio decoding, Web Audio or playback. The model, inputs,
// event gates, graph rendering, geometry and navigation are production code.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const entry=path.resolve(process.argv[2]||path.join(__dirname,'..','心脏动力学-V2.6.html')),out=process.argv[3]&&!process.argv[3].startsWith('--')&&path.resolve(process.argv[3]),fixed=process.argv.includes('--fixed');
const data=fs.readFileSync(entry),src=data.toString('utf8'),digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const pcm='const soundPcm=[0,1,2,3].map(tonePcm).concat([s3Sample()]);';assert.equal(src.split(pcm).length,2);
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'hd-s3-vis-')),mirror=path.join(folder,'test.html');
fs.writeFileSync(mirror,src.replace(pcm,'const soundPcm=Array.from({length:5},()=>new Float32Array(0));'));
const result={entry:path.basename(entry),sha256:digest(data),pcm:'empty arrays; no sound generated or played',checks:[]};
function snapshot(){
 const f=frame(state.clock,tm),e=s3Event(f.h),r=$('wigChart').getBoundingClientRect(),lay=wigLayout(r.width,r.height),yr=r.top+lay.y(80),visible=!!r.height&&yr>0&&yr<innerHeight;
 return {mode:state.mode,panel:state.panel,model:bodySim.adultVariant??'reference',s3Mode:s3UI.mode,eligible:!!f.h.s3&&!f.h.s3.reason,reason:f.h.s3?.reason??null,audible:!!f.h.s3?.audible,S3:e?.off??null,time:f.t,running:state.run,read:$('s3Reading').textContent,jumpVisible:!$('soundBox').hidden&&!$('s3Desc').hidden&&!$('s3Jump').hidden,soundCtx:!!sound.ctx,soundEnabled:sound.enabled,active:document.activeElement?.id,wig:{top:r.top,height:r.height,width:r.width,ySound:yr,onScreen:visible},scrollY,labels:window.__drawLabels}
}
let browser;
const graphHas=(snap,id,pattern)=>Object.entries(snap.labels).some(([key,o])=>key.startsWith(id+'|')&&pattern.test(o.s));
(async()=>{
 browser=await chromium.launch({executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader','--use-angle=d3d11']});
 result.browser=browser.version();
 for(const [width,height,language] of [[1366,768,'zh'],[390,844,'zh'],[320,640,'en']]){
  const q=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true});
  q.setDefaultTimeout(10000);
  const errors=[],reqs=new Set();q.on('pageerror',e=>errors.push(e.message));q.on('request',r=>reqs.add(new URL(r.url()).protocol));
  await q.addInitScript(lang=>{
   window.AudioContext=window.webkitAudioContext=class{constructor(){throw Error('Sound must not be enabled in this probe')}};
   localStorage.cardiacLanguage=lang;localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand';
   const old=CanvasRenderingContext2D.prototype.fillText;window.__drawLabels=Object.create(null);
   CanvasRenderingContext2D.prototype.fillText=function(s,x,y,...a){if(this.canvas.id&&['wigChart','pcg','spectrum'].includes(this.canvas.id)&&(String(s).includes('S₃')||String(s).includes('S3'))){window.__drawLabels[this.canvas.id+'|'+s]={s,x,y,c:this.fillStyle};}return old.call(this,s,x,y,...a)};
  },language);
  await q.goto(pathToFileURL(mirror).href,{waitUntil:'load',timeout:90000});
  const v=s=>q.evaluate(s),click=id=>q.locator(id).first().click(),frames=()=>q.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const draw=async()=>{await v('window.__drawLabels=Object.create(null);draw()');await frames()},snap=()=>q.evaluate(snapshot);
  await v('setRunning(false);draw()');
  let start=await snap();assert.equal(start.s3Mode,Number(process.argv.find(x=>x.startsWith('--default-s3='))?.split('=')[1]??0));assert.equal(start.soundCtx,false);assert.equal(start.soundEnabled,false);if(!start.s3Mode)assert.equal(start.S3,null);else if(start.audible&&start.eligible)assert.ok(start.S3!==null);
  // Real controls, unaltered model beat, sounds kept globally muted.
  await click('#siteToggle');await click('[data-s3="1"]');await draw();let auto=await snap();
  if(!auto.jumpVisible){await click('[data-s3="2"]');await draw()}
  const menu=await snap();assert.ok(menu.jumpVisible,'no event at the reference supine baseline');assert.equal(menu.soundEnabled,false);
  await click('#s3Jump');await frames();await draw();let jumped=await snap();
  assert.equal(jumped.panel,6);assert.equal(jumped.running,false);assert.ok(jumped.S3!==null);assert.ok(Math.abs(jumped.time-jumped.S3)<1e-5);
  await q.locator('#wigChart').scrollIntoViewIfNeeded();await frames();await draw();
  const inspected=await snap();assert.ok(inspected.labels['wigChart|S₃'],'Wiggers marker absent after bringing chart into view');
  await click('#siteToggle');await click('[data-s3="0"]');await click('#siteToggle');await q.locator('#wigChart').scrollIntoViewIfNeeded();await frames();await draw();
  const disabled=await snap();assert.equal(disabled.S3,null);assert.ok(!disabled.labels['wigChart|S₃']);
  // Navigation independent of source module (including echo).
  const cross=[];
  for(const mode of width===1366?[0,1,2,3,4,5]:[0,5]){
   await click('[data-mode="'+mode+'"]');await click('#siteToggle');await click('[data-s3="2"]');await draw();
   const s=await snap();assert.ok(s.jumpVisible,'expected enhanced reference event: '+mode);
   await click('#s3Jump');await frames();await draw();const dest=await snap();assert.equal(dest.panel,6);assert.equal(dest.mode,mode);assert.ok(!dest.running&&Math.abs(dest.S3-dest.time)<1e-5);
   cross.push({mode,focus:dest.active,visible:dest.wig.onScreen});
  }
  // Switch only the underlying live panel for this isolated PCG probe; normal GUI jump was tested above.
  await v('setPanel(0)');await q.locator('#pcg').scrollIntoViewIfNeeded();await frames();await draw();
  const pcgOn=await snap();assert.ok(pcgOn.labels['pcg|S₃'],'PCG marker missing despite eligible enhanced event');
  // Native form's original change handler, independent of the V2.7 settings-tab layout.
  await v(`const sel=$('adultVariantSelect');sel.value='olderSedentary';sel.dispatchEvent(new Event('change',{bubbles:true}));`);
  await v('setRunning(false)');await q.locator('#pcg').scrollIntoViewIfNeeded();await frames();await draw();
  const pcgNotCal=await snap();assert.equal(pcgNotCal.model,'olderSedentary');assert.equal(pcgNotCal.s3Mode,2);assert.equal(pcgNotCal.reason,'age');
  assert.equal(pcgNotCal.S3,null);assert.ok(!pcgNotCal.labels['pcg|S₃']);
  await click('#siteToggle');await frames();await draw();
  const noEvent=await snap();assert.equal(noEvent.jumpVisible,false);
  await click('#siteToggle');await v('setPanel(6)');await q.locator('#wigChart').scrollIntoViewIfNeeded();await frames();await draw();const notCal=await snap();
  assert.ok(!notCal.labels['wigChart|S₃']);assert.ok(!notCal.soundEnabled&&!notCal.soundCtx);
  if(fixed){
   const uncal=/未标定|uncalibrated/i;assert.ok(graphHas(notCal,'wigChart',uncal));assert.ok(graphHas(pcgNotCal,'pcg',uncal));assert.ok(/未标定|not calibrated/i.test(noEvent.read));
   // A mode update without an explicit Find must not steal focus or move the document.
   const nav=await v(`(()=>{const y=scrollY,a=document.activeElement;s3Set(1);return {dy:scrollY-y,focus:a===document.activeElement}})()`);assert.equal(nav.dy,0);assert.ok(nav.focus);
  }
  result.checks.push({width,height,language,start,auto,menu,jumped,inspected,disabled,cross,pcgOn,pcgNotCal,notCal,noEvent,errors,network:Array.from(reqs)});
  assert.equal(errors.length,0,errors.join(';'));assert.ok(![...reqs].some(x=>/^https?:/.test(x)));
  console.log(JSON.stringify({width,height,language,auto:auto.read,jump:{panel:jumped.panel,active:jumped.active,graph:jumped.wig,t:jumped.time},inspected:inspected.labels,off:disabled.labels,cross}));
  if(fixed){assert.ok(jumped.wig.onScreen&&jumped.active==='wigChart','jump must show and focus the event');assert.ok(cross.every(o=>o.visible&&o.focus==='wigChart'));assert.ok(Object.values(disabled.labels).some(o=>/关闭|off/i.test(o.s)),'off status not drawn')}
  await q.close()
 }
 if(out)fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log('PASS S3 graphical verification')
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();fs.rmSync(mirror,{force:true});fs.rmdirSync(folder)});
