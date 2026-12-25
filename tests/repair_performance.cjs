'use strict';
// Serial, offline A/B performance experiment. No audio, no user profile, no foreground.
// node tests/repair_performance.cjs --baseline=... --candidate=... --out=...
//   --browser=... --pairs=4 --frames=120 --seed=251225 --gpu=default
// NODE_PATH may point to the existing Playwright dependency.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const flags=Object.fromEntries(process.argv.slice(2).map(s=>{const i=s.indexOf('=');return [s.slice(0,i),s.slice(i+1)]}));
const { '--baseline':baseline,'--candidate':candidate,'--out':outfile,'--browser':exe}=flags;
assert(baseline&&candidate&&outfile&&exe,'baseline, candidate, out and browser are required');
assert(!fs.existsSync(outfile),'Choose a new report path');
const matchedKernel=flags['--matched-kernel']==='1';
const pairs=Number(flags['--pairs']||4),frames=Number(flags['--frames']||120),gpu=flags['--gpu']||'default',seed=Number(flags['--seed']||251225);
assert(Number.isInteger(pairs)&&pairs>=1&&pairs<=10&&frames>=24&&frames<=300&&['default','high','integrated'].includes(gpu));
let x=seed>>>0;
function rand(){x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}
const arms={A:baseline,B:candidate},pairOrders=Array.from({length:pairs},(_,i)=>i%2?'BA':'AB');
for(let i=pairOrders.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[pairOrders[i],pairOrders[j]]=[pairOrders[j],pairOrders[i]]}
const modes=[1,2,3,4,5,0];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const plan=pairOrders.map(order=>({order,modes:[...shuffle(modes.slice(0,-1)),0],raf:shuffle(['combo','echo','ec'])}));
const viewport={width:Number(flags['--width']||1280),height:Number(flags['--height']||850)},dpr=Number(flags['--dpr']||1);
const report={schema:1,utc:new Date().toISOString(),os:os.release(),cpu:os.cpus()[0]?.model,
  viewport,dpr,seed,pairs,frames,gpu,matchedKernel,plan,runs:[],errors:[],signals:[],
  protocol:'Fresh headless Edge process/profile for each arm, no disk/driver flush; offline file://. Pair positions balanced and randomized; identical module/RAF order within each pair. Detail high, preparation demand for cold/first/frame phases. Natural playback 1x at healthy rest, phase initially .375, no audio. Callback timing (not actual display-present FPS). first.ec is the trusted E–C selection click through the first completed application draw. first.ecMenu is the separate trusted More click through the first verified menu paint opportunity (second rAF); null on builds with a direct E–C button. Not a human reaction-time measure. Browser Worker round trips include transfer/queue time; main kernel calls from identical controls within each arm. Renderer identity must match across arms. Heap estimates are JS only, not GPU/process RSS. Nonidentical corrected physics are expected; finite data and actual playback/safe model-state progression required, not pixel equality.'};
if(matchedKernel)report.protocol+=' Matched numerical microbench: replay exactly four reference-adult beats before timing, assert identical full end volumes and cell endpoints across all arms, and clear the bounded reference memo before the cold-rate trials. Untimed replay does not affect the earlier rendering phases.';
for(const [tag,file] of Object.entries(arms)){
 const data=fs.readFileSync(file);report[tag]={file:path.basename(file),bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')}
}
function quantile(a,p){assert(a.length);const b=[...a].sort((x,y)=>x-y);if(p===.5)return b.length%2?b[b.length>>1]:(b[b.length/2]+b[b.length/2-1])/2;return b[Math.max(0,Math.ceil(p*b.length)-1)]}
function summary(a){assert(a.length&&a.every(Number.isFinite));return {p50:quantile(a,.5),p95:quantile(a,.95),max:Math.max(...a),samples:a.length}}
function init(){
 try{
  localStorage.cardiacLanguage='zh';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand';
  localStorage.setItem('hd.v1.modelDetail','high')
 }catch(_){}
 const q=window.__repairPerf={first:null,firstMark:null,firstHit:null,record:null,rows:[]};
 document.addEventListener('click',e=>{
  const m=q.firstMark;if(!m||m.at!==null||!e.isTrusted)return;
  if(e.target.closest?.(m.selector))m.at=performance.now()
 },true);
 const native=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn.name!=='playloop'?native(fn):native(stamp=>{
  const before=typeof lastF==='undefined'?null:lastF;
  const at=performance.now();fn(stamp);const end=performance.now(),newF=before!==lastF;
  if(newF&&lastF){
   if(q.first===null&&document.querySelector('#play')?.onclick&&webgl.info.render.calls>0&&!webgl.getContext().isContextLost())q.first=end;
   const m=q.firstMark;
   if(m?.at!=null&&(m.mode==null||state.mode===m.mode)&&(m.panel==null||state.panel===m.panel)&&
      (m.mode!==4||(us.ready&&beam.hit))){
      q.firstHit=end-m.at;q.firstMark=null
   }
  }
  if(q.record)q.rows.push({stamp,submit:end-at,newF,seq:tm.seq,phase:mod(state.clock),sec:bodySim.start.sec+mod(state.clock)*tm.rr/1e3});
 });
}
async function idleProbe(){
 const total=()=>os.cpus().reduce((a,c)=>[a[0]+Object.values(c.times).reduce((s,v)=>s+v,0),a[1]+c.times.idle],[0,0]);
 const samples=[];
 for(let i=0;i<3;i++){
  const a=total();await new Promise(r=>setTimeout(r,1000));const b=total(),v=100*(1-(b[1]-a[1])/Math.max(1,b[0]-a[0]));samples.push(v);
  if(v<=20)break;
  await new Promise(r=>setTimeout(r,2200))
 }
 return {samples,busy:samples.at(-1)>20}
}
async function run(tag,pair,index){
 const idle=await idleProbe();
 const args=['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--mute-audio','--enable-gpu','--ignore-gpu-blocklist'];
 if(process.platform==='win32')args.push('--use-angle=d3d11');
 if(gpu==='high')args.push('--force_high_performance_gpu');
 if(gpu==='integrated')args.push('--force_low_power_gpu');
 if(flags['--adapter-luid']){
  assert(/^-?\d+,\d+$/.test(flags['--adapter-luid']));args.push('--use-adapter-luid='+flags['--adapter-luid'])
 }
 const browser=await chromium.launch({headless:true,executablePath:exe,args});
 const row={tag,index,idle,browser:browser.version(),first:{},raf:{},errors:[],requests:{}};report.runs.push(row);
 try{
  const context=await browser.newContext({viewport,deviceScaleFactor:dpr,offline:true,locale:'zh-CN',serviceWorkers:'block'});
  await context.addInitScript(init);
  const page=await context.newPage();page.setDefaultTimeout(45000);page.setDefaultNavigationTimeout(120000);
  page.on('pageerror',e=>row.errors.push(String(e)));page.on('crash',()=>row.errors.push('page crashed'));
  page.on('console',m=>{if(m.type()==='error')row.errors.push(m.text())});
  context.on('request',r=>{const p=new URL(r.url()).protocol;row.requests[p]=(row.requests[p]||0)+1});
  const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');
  const memory=async()=>{const stat=await cdp.send('Performance.getMetrics');const m=Object.fromEntries(stat.metrics.map(o=>[o.name,o.value]));return {usedJS:m.JSHeapUsedSize,totalJS:m.JSHeapTotalSize,documents:m.Documents,nodes:m.Nodes}};
  await page.goto(pathToFileURL(path.resolve(arms[tag])).href,{waitUntil:'load'});
  await page.waitForFunction(()=>__repairPerf.first!==null);
  row.coldMs=await page.evaluate(()=>__repairPerf.first);
  if(await page.locator('#wtSkip').isVisible())await page.locator('#wtSkip').click();
  await page.evaluate(()=>setRunning(false));
  row.initial=await page.evaluate(()=>{
   const gl=webgl.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),q=HDModelQuality.getState();
   return {renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
    version:gl.getParameter(gl.VERSION),viewport:[innerWidth,innerHeight,devicePixelRatio],glBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],detail:q.effective,pref:q.preference,
    prep:$('prepPolicy').value,sound:sound.enabled,seed:restReferenceCacheStats(),hr:tm.hr,mode:tm.mechanicsMode}
  });
  assert.deepEqual(row.initial.viewport,[viewport.width,viewport.height,dpr]);assert.equal(row.initial.detail,'high');assert.equal(row.initial.pref,'high');
  assert.equal(row.initial.prep,'demand');assert(!row.initial.sound);assert(!/swiftshader|llvmpipe|microsoft basic render|software rasterizer|warp/i.test(row.initial.renderer),row.initial.renderer);
  if(process.platform==='win32')assert(/direct3d11|d3d11/i.test(row.initial.renderer),'D3D11 expected: '+row.initial.renderer);
  if(flags['--renderer'])assert(row.initial.renderer.toLowerCase().includes(flags['--renderer'].toLowerCase()),row.initial.renderer);
  row.memoryStart=await memory();
  async function first(selector,mode=null,panel=null){
   await page.evaluate(({selector,mode,panel})=>{__repairPerf.firstHit=null;__repairPerf.firstMark={selector,mode,panel,at:null}},{selector,mode,panel});
   await page.locator(selector).first().click();
   await page.waitForFunction(()=>__repairPerf.firstHit!==null);
   return page.evaluate(()=>__repairPerf.firstHit)
  }
  async function integrity(){
   const status=await page.evaluate(()=>{
    const finite=Object.values(tm.data).every(a=>a.every(Number.isFinite))&&Object.values(tm.ec).filter(ArrayBuffer.isView).every(a=>a.every(Number.isFinite));
    const gl=webgl.getContext(),q=HDModelQuality.getState();
    return {mode:state.mode,panel:state.panel,hr:tm.hr,finite,seq:tm.seq,glOK:!gl.isContextLost()&&gl.getError()===0,draws:webgl.info.render.calls,
      detail:q.effective,glBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],echo:state.mode!==4||!!(us.ready&&beam.hit)}
   });
   assert(status.finite&&status.glOK&&status.draws>0&&status.echo&&status.detail==='high',JSON.stringify(status));return status
  }
  for(const mode of pair.modes){
   await page.evaluate(()=>seekAt(.375));
   row.first['mode'+mode]=await first('[data-mode="'+mode+'"]',mode);
   row.first['check'+mode]=await integrity()
  }
  row.first.ecMenu=null;
  const more=page.locator('#monitorMoreToggle');
  if(await more.count() && !(await page.locator('#ecToggle').isVisible())){
   await more.evaluate(el=>{
    __repairPerf.menuHit=null;
    el.addEventListener('click',e=>{
     if(!e.isTrusted)return;
     const at=performance.now();
     requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(document.querySelector('#moreMonitors').open && document.querySelector('#ecToggle').getBoundingClientRect().height>0)
       __repairPerf.menuHit=performance.now()-at;
     }));
    },{capture:true,once:true});
   });
   await more.click();
   await page.waitForFunction(()=>Number.isFinite(__repairPerf.menuHit));
   row.first.ecMenu=await page.evaluate(()=>__repairPerf.menuHit);
  }
  row.first.ec=await first('#ecToggle',0,8);
  row.first.ecCheck=await integrity();
  async function setup(name){
   await page.evaluate(name=>{
    setRunning(false);switchMode(name==='combo'?5:name==='echo'?4:0);
    if(name==='ec')setPanel(8);
    seekAt(.375);state.speed=1;
    draw()
   },name);
   if(name==='echo')await page.waitForFunction(()=>state.mode===4&&us.ready&&beam.hit);
   await integrity()
  }
  for(const name of pair.raf){
   await setup(name);
   await page.evaluate(()=>{__repairPerf.rows=[];__repairPerf.record=true;setRunning(true)});
   await page.waitForFunction(n=>__repairPerf.rows.length>=n,frames+9,{timeout:90000,polling:100});
   const raw=await page.evaluate(()=>{__repairPerf.record=null;setRunning(false);return __repairPerf.rows});
   const rows=raw.slice(8,frames+8),intervals=rows.slice(1).map((r,i)=>r.stamp-rows[i].stamp);
   assert(intervals.length===frames-1&&intervals.every(x=>Number.isFinite(x)&&x>0));assert(rows.every(r=>r.newF));
   const realMs=rows.at(-1).stamp-rows[0].stamp,simMs=(rows.at(-1).sec-rows[0].sec)*1e3;
   assert(simMs>0,'simulation did not advance');
   row.raf[name]={intervals,submit:rows.map(r=>r.submit),...summary(intervals),submitP95:quantile(rows.map(r=>r.submit),.95),
     slow33:intervals.filter(x=>x>33.333).length/intervals.length,slow50:intervals.filter(x=>x>50).length/intervals.length,slow100:intervals.filter(x=>x>100).length/intervals.length,
     realMs,simMs,simulationRatio:simMs/realMs,committedBeats:rows.at(-1).seq-rows[0].seq};
   row.raf[name].display=await integrity()
  }
  // Quantify the renderer-independent cost using one cloned pending model/input.
  // The same source solves a real successor both locally and in a fresh Blob
  // worker; don't include equilibrium convergence in the warm beat measure.
  // Exercise exactly the production payload builder, including any newly added
  // beat-carry fields. Extract only the bounded function from this local release.
  const html=fs.readFileSync(arms[tag],'utf8').replace(/\r\n/g,'\n');
  const begin=html.indexOf('function inputs(start,a){'),finish=html.indexOf('\n function schedule(',begin);
  assert(begin>=0&&finish>begin,'production worker input function not found');
  row.kernel=await page.evaluate(async({source,matched})=>{
   setRunning(false);
   if(matched){
    startExperiment(true);state.clock=0;recalc();for(let k=0;k<4;k++)advanceBodyClock(tm.rr);seekAt(.375);
   }
   const a=bodySim,pack=new Function(source+'\nreturn inputs')(),input=pack(a.start,a);
   const dom=state.dominance;
   const call=()=>{const m=solveBeat(a,dom);profiles(m);return m};
   const measures=[];
   const reference=call();for(let i=0;i<12;i++){const t=performance.now(),m=call();measures.push(performance.now()-t);if(!m.ec.capture)throw Error('resting kernel capture lost')}
   const anchor=matched?{seq:tm.seq,sec:bodySim.start.sec,hr:tm.hr,rr:tm.rr,z:tm.endZ,ec:Array.from(tm.ec.end)}:null;
   const refs=[];if(matched)memo.clear();
   for(const bpm of [61,79,103]){const t=performance.now();const m=timing({...restDrive,bpm,lock:true,dominance:dom,mechanicsMode:a.mechanicsMode,adultVariant:a.adultVariant});refs.push({bpm,ms:performance.now()-t,loops:m.loops,paced:m.ec?.paced??null,residual:m.residual})}
   const url=URL.createObjectURL(new Blob([beatWorkerSource],{type:'text/javascript'}));const w=new Worker(url),roundTrips=[];
   try{
    for(let i=0;i<13;i++){
     const t=performance.now();
     await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('worker timeout')),20000);
      w.onerror=e=>{clearTimeout(timer);reject(Error(e.message||'worker failed'))};
      w.onmessage=({data})=>{clearTimeout(timer);if(data.unavailable||!data.beat?.ec?.capture||data.stamp!==i)reject(Error('worker unable to solve ordinary rest'));else if(!data.beat.ec.end.every((v,j)=>Object.is(v,reference.ec.end[j])))reject(Error('worker/main EC endpoint drift'));else resolve()};
      w.postMessage({stamp:i,input,dominance:dom});
     });
     roundTrips.push(performance.now()-t)
    }
   }finally{w.terminate();URL.revokeObjectURL(url)}
   return {anchor,mainMs:measures,workerStartupMs:roundTrips[0],workerRoundTripMs:roundTrips.slice(1),refs}
  },{source:html.slice(begin,finish),matched:matchedKernel});
  row.memoryEnd=await memory();await cdp.send('HeapProfiler.collectGarbage');row.memoryAfterGC=await memory();
  // The real application scheduler is also checked under the default
  // background-preparation policy; no benchmark claim from acceptance alone.
  await setup('combo');
  row.policyBefore=await page.evaluate(()=>beatPreparation.stats());
  await page.evaluate(()=>{$('prepPolicy').value='early';$('prepPolicy').dispatchEvent(new Event('change'));setRunning(true)});
  await page.waitForTimeout(4000);
  row.policyAfter=await page.evaluate(()=>{setRunning(false);return beatPreparation.stats()});
  await integrity();
  assert(!Object.keys(row.requests).some(k=>['http:','https:','ws:','wss:'].includes(k)),JSON.stringify(row.requests));
  assert.deepEqual(row.errors,[]);
  console.log(tag,index,JSON.stringify({cold:row.coldMs,raf:Object.fromEntries(pair.raf.map(k=>[k,row.raf[k].p95])),kernel:summary(row.kernel.mainMs),worker:summary(row.kernel.workerRoundTripMs),renderer:row.initial.renderer}),new Date().toISOString());
 }finally{await browser.close()}
}
function makeSummary(){
 const metrics={coldMs:r=>r.coldMs,firstECMs:r=>r.first.ec,workerStartupMs:r=>r.kernel.workerStartupMs,
   mainP50Ms:r=>quantile(r.kernel.mainMs,.5),mainP95Ms:r=>quantile(r.kernel.mainMs,.95),
   workerP50Ms:r=>quantile(r.kernel.workerRoundTripMs,.5),workerP95Ms:r=>quantile(r.kernel.workerRoundTripMs,.95),
   heapStartMiB:r=>r.memoryStart.usedJS/1048576,heapEndMiB:r=>r.memoryEnd.usedJS/1048576,retainedHeapMiB:r=>r.memoryAfterGC.usedJS/1048576};
 for(const mode of modes)metrics['firstMode'+mode+'Ms']=r=>r.first['mode'+mode];
 for(const name of ['combo','echo','ec']){
  for(const k of ['p50','p95','submitP95','slow33','slow50','slow100','simulationRatio'])metrics[name+'.'+k]=r=>r.raf[name][k];
 }
 for(let i=0;i<3;i++)metrics['ref'+[61,79,103][i]+'Ms']=r=>r.kernel.refs[i].ms;
 // An absent disclosure is not a zero-time interaction. Keep separate per-arm samples.
 report.menuOpenMs={};
 for(const tag of ['A','B']){
  const vals=report.runs.filter(r=>r.tag===tag).map(r=>r.first.ecMenu).filter(Number.isFinite);
  report.menuOpenMs[tag]=vals.length?summary(vals):null;
 }
 report.summary={};
 for(const [k,get] of Object.entries(metrics)){
  const A=report.runs.filter(r=>r.tag==='A').map(get),B=report.runs.filter(r=>r.tag==='B').map(get);
  const a=quantile(A,.5),b=quantile(B,.5),delta=B.map((v,i)=>v-A[i]);
  const relative=a?100*(b-a)/a:null;
  report.summary[k]={A:a,B:b,delta:b-a,percent:relative,pairedDelta:delta,Avals:A,Bvals:B};
  const floor=k.includes('slow')?.1:k.includes('heap')?8:k==='coldMs'?100:k.startsWith('first')?50:k.startsWith('ref')?40:k.includes('simulationRatio')?0:2;
  if(k.includes('simulationRatio')){
   if(b<a*.85&&delta.filter(x=>x<0).length>pairs/2)report.signals.push(k)
  }else if(b>a*1.15&&b-a>floor&&delta.filter(x=>x>0).length>pairs/2)report.signals.push(k);
 }
}
(async()=>{
 try{
  let index=0;
  for(let i=0;i<plan.length;i++)for(const tag of plan[i].order)await run(tag,plan[i],index++);
  const ref=report.runs[0].initial;
  for(const r of report.runs){
   if(matchedKernel)assert.deepEqual(r.kernel.anchor,report.runs[0].kernel.anchor,'different numerical microbenchmark input');
   assert.equal(r.browser,report.runs[0].browser);assert.equal(r.initial.renderer,ref.renderer);assert.equal(r.initial.version,ref.version);
   assert.equal(r.initial.mode,ref.mode);assert.equal(r.initial.detail,ref.detail);assert.equal(r.initial.prep,ref.prep);
   assert.deepEqual(r.initial.glBuffer,ref.glBuffer,'Cold drawing buffer not matched');
  }
  makeSummary();report.status=pairs<3?'smoke_only':report.runs.some(r=>r.idle.busy)?'concurrent_load_detected':report.signals.length?'repeat_regression_signals':'paired_benchmark_complete';
 }catch(e){report.errors.push(String(e.stack||e));report.status='failed';process.exitCode=1;console.error(e)}
 finally{report.finishedUtc=new Date().toISOString();fs.mkdirSync(path.dirname(path.resolve(outfile)),{recursive:true});fs.writeFileSync(outfile,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(report.status,JSON.stringify(report.signals))}
})();
