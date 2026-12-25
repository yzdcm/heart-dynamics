#!/usr/bin/env node
'use strict';
/* Stop on mismatched settings, nonfinite samples, changed fixed-state output, software GL
   or errors. Only reports display-loop callback intervals, not display-present/clinical data.
   Node 20+, playwright, an existing desktop Edge/Chrome binary. No browser/account profile reused. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createHash}=require('node:crypto'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const flags=Object.fromEntries(process.argv.slice(2).map(s=>{const i=s.indexOf('=');return i<0?[s,true]:[s.slice(0,i),s.slice(i+1)]}));
const files={A:flags['--baseline'],B:flags['--candidate']},edge=flags['--browser'],order=String(flags['--order']||(files.B?'ABBA':'A'));
if(!edge||!files.A||!/^[AB]{1,12}$/.test(order)||(order.includes('B')&&!files.B)||!flags['--out'])
  throw Error('node tests/device_gate.cjs --browser=... --baseline=... [--candidate=...] --out=unique.json [--order=ABBA] [--width=1200 --height=800 --dpr=1 --frames=90 --gpu=integrated|high|default]');
const out=path.resolve(flags['--out']),viewport={width:Number(flags['--width']||1200),height:Number(flags['--height']||800)},dpr=Number(flags['--dpr']||1);
const frames=Number(flags['--frames']||90),gpu=flags['--gpu']||'default';
assert(!fs.existsSync(out),'choose a new report path');assert(frames>=24&&frames<=400);
const report={schema:1,utc:new Date().toISOString(),platform:process.platform,osRelease:os.release(),cpu:os.cpus()[0]?.model,
 viewport,dpr,gpuPreference:gpu,order,frames,arms:{},runs:[],failures:[],signals:[],
 protocol:'New headless Chromium process and disposable profile per arm. OS disk and driver caches not purged. Offline file://, full detail, demand preparation. Cold = navigation start to first real application draw with bound controls. First switch = real click to completed app drawing callback; not display presentation. Alternate echo/conduction first. Fixed phase/camera/DPR and pixel checks before rAF. Fresh healthy rest seed and high detail. Isolated browser audio process muted; OS volume unchanged. No mobile or Safari device inference.'};
for(const [key,f] of Object.entries(files))if(f){const b=fs.readFileSync(f);report.arms[key]={file:path.basename(f),bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')}}
const med=a=>{a=[...a].sort((x,y)=>x-y);let i=a.length>>1;return a.length%2?a[i]:(a[i-1]+a[i])/2};
const p95=a=>[...a].sort((x,y)=>x-y)[Math.ceil(.95*a.length)-1];
function instrument(){
 try{localStorage.cardiacLanguage='zh';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand';localStorage.setItem('hd.v1.modelDetail','high')}catch{}
 const q=window.__deviceQA={first:null,mark:null,hit:null,rows:[]};
 document.addEventListener('click',e=>{
   if(!e.isTrusted||!q.mark)return;
   const b=e.target.closest?.(q.mark.selector);
   if(b&&!q.mark.at)q.mark.at=e.timeStamp
 },true);
 const native=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn.name!=='playloop'?native(fn):native(stamp=>{
   const before=typeof lastF==='undefined'?null:lastF;
   const begin=performance.now();fn(stamp);const end=performance.now();
   if(lastF&&lastF!==before){
     const mode=state.mode;
     if(q.first===null&&document.querySelector('#play')?.onclick&&webgl.info.render.calls>0&&!webgl.getContext().isContextLost())q.first=end;
     if(q.mark?.at&&q.mark.mode===mode&&(mode!==4||(us.ready&&beam.hit))){q.hit=end-q.mark.at;q.mark=null}
     if(q.record)q.rows.push({stamp,submit:end-begin,phase:lastF.t/tm.rr});
   }
 });
}
async function one(tag,idx,firstPair){
 const args=['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--mute-audio','--enable-gpu','--ignore-gpu-blocklist'];
 if(process.platform==='win32')args.push('--use-angle=d3d11');
 if(flags['--adapter-luid']){assert(process.platform==='win32'&&/^-?\d+,\d+$/.test(flags['--adapter-luid']),'bad Windows adapter LUID');args.push('--use-adapter-luid='+flags['--adapter-luid'])}
 if(gpu==='high')args.push('--force_high_performance_gpu');else if(gpu==='integrated')args.push('--force_low_power_gpu');else assert.equal(gpu,'default');
 const b=await chromium.launch({executablePath:path.resolve(edge),headless:true,args});
 const row={tag,orderIndex:idx,browser:b.version(),requests:{},errors:[],firstSwitchMs:{},fingerprints:{}}; report.runs.push(row);
 let c;
 try{
   c=await b.newContext({viewport,deviceScaleFactor:dpr,offline:true,locale:'zh-CN',serviceWorkers:'block'});
   await c.addInitScript(instrument);const page=await c.newPage();page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(90000);
   c.on('request',req=>{let u=new URL(req.url()).protocol;row.requests[u]=(row.requests[u]||0)+1});
   c.on('websocket',()=>row.errors.push('unexpected websocket'));
   page.on('websocket',()=>row.errors.push('unexpected websocket'));page.on('pageerror',e=>row.errors.push(String(e)));
   page.on('crash',()=>row.errors.push('page crashed'));
   await page.goto(pathToFileURL(path.resolve(files[tag])).href,{waitUntil:'load'});
   await page.waitForFunction(()=>window.__deviceQA?.first!=null);
   row.coldMs=await page.evaluate(()=>__deviceQA.first);
   if(await page.locator('#wtSkip').isVisible())await page.locator('#wtSkip').click();
   if(await page.evaluate(()=>state.run))await page.locator('#play').click();
   row.device=await page.evaluate(()=>{
     const g=webgl.getContext(),e=g.getExtension('WEBGL_debug_renderer_info'),q=HDModelQuality.getState();
     return {renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),
       viewport:[innerWidth,innerHeight,devicePixelRatio],glBuffer:[g.drawingBufferWidth,g.drawingBufferHeight],detail:q.effective,pref:q.preference,
       prep:document.querySelector('#prepPolicy')?.value,version:g.getParameter(g.VERSION)}
   });
   assert.equal(row.device.pref,'high');assert.equal(row.device.detail,'high');assert.equal(row.device.prep,'demand');assert.deepEqual(row.device.viewport,[viewport.width,viewport.height,dpr]);
   assert(!/swiftshader|llvmpipe|microsoft basic render|software rasterizer|warp/i.test(row.device.renderer),'real GPU route not verified: '+row.device.renderer);
   if(process.platform==='win32')assert(/direct3d11|d3d11/i.test(row.device.renderer),'not a verified D3D11 renderer: '+row.device.renderer);
   if(flags['--renderer'])assert(row.device.renderer.toLowerCase().includes(String(flags['--renderer']).toLowerCase()),'requested adapter not in use: '+row.device.renderer);
   const reset=()=>page.evaluate(()=>{document.querySelector('#resetAll').click();seekAt(.375);draw()});
   await page.evaluate(()=>{seekAt(.375);draw()});
   const select=async n=>{
     const selector='[data-mode="'+n+'"]';
     await page.evaluate(({selector,n})=>{__deviceQA.hit=null;__deviceQA.mark={selector,mode:n,at:null}},{selector,n});
     await page.locator(selector).click();
     await page.waitForFunction(()=>__deviceQA.hit!==null);
     const v=await page.evaluate(()=>__deviceQA.hit);assert(Number.isFinite(v)&&v>=0);
     return v
   };
   for(const n of firstPair){row.firstSwitchMs[n===4?'echo':'conduction']=await select(n)}
   // Exact same baseline state, byte hashes of *live* uncovered render buffers, not generated thumbnails.
   await reset(); await select(2);
   const image=async key=>page.evaluate(async key=>{
      const render=()=>{seekAt(.375);draw()};render();
      const g=key==='A4'?document.querySelector('#scan').getContext('webgl2'):webgl.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight;
      const p=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,p);
      let varied=0;for(let i=0;i<p.length;i+=16)if(p[i]!==p[0]||p[i+1]!==p[1])varied++;
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',p)),x=>x.toString(16).padStart(2,'0')).join('');
      return {w,h,hash,vary:varied>25,glError:g.getError(),lost:g.isContextLost(),phase:lastF.t/tm.rr,seq:tm.seq,rr:tm.rr,
        pose:[cameraState.yaw,cameraState.pitch,cameraState.x,cameraState.y,state.zoom],view:state.view,mode:state.mode,
        detail:HDModelQuality.getState().effective,plane:key==='A4'?us.slice:null,values:[tm.hr,tm.hemo.sv,tm.hemo.map]}
   },key);
   row.fingerprints.conduction=await image('conduction');
   await select(4);await page.locator('#openAtlas').click();await page.locator('[data-plane="a4"]').click();
   await page.waitForFunction(()=>state.mode===4&&us.slice==='a4'&&us.ready&&beam.hit);
   row.fingerprints.A4=await image('A4');
   row.echoPresetCount=await page.locator('[data-plane]').count();assert.equal(row.echoPresetCount,36);
   assert.deepEqual([row.fingerprints.A4.w,row.fingerprints.A4.h],[924,652]);
   for(const snap of Object.values(row.fingerprints)){
     assert(snap.w>0&&snap.h>0&&snap.vary&&snap.glError===0&&!snap.lost&&Math.abs(snap.phase-.375)<1e-9&&snap.detail==='high',
       'invalid fixed-state image: '+JSON.stringify(snap))
   }
   row.missingPW=await page.evaluate(()=>{
     const old=[us.gate,us.wave];let misses=0,goodZero=0,positive=0,gappedOutputs=0,flowGaps=0;
     try{
       us.wave=0;const f=frame(state.clock,tm);
       for(let gate=0;gate<4;gate++){
         us.gate=gate;const d=spectrumData(f);
         // Only compare current beat; preceding samples have a different reference frame.
         let outGap=false,id=probeKeys[gate],s=f.h[id].main;
         for(let i=0;i<tm.n;i++){
           const k=d.lead+i,observed=!!recordedGate(tm,i,gate).point,v=d.v[k],flow=tm.data[id][i];
           if(!observed){
             if(Number.isFinite(v))throw Error('missing PW was filled');misses++;if(flow>0){flowGaps++;if(s&&i>=s.begin&&i<s.end)outGap=true}
           }else if(flow===0){if(v!==0)throw Error('valid zero confused with dropout');goodZero++}
           else if(Number.isFinite(v)&&Math.abs(v)>0)positive++;
         }
         if((gate===0||gate===3)&&outGap){
           if(d.vti!=null)throw Error('gapped ejection VTI reported');gappedOutputs++
         }
       }
     }finally{us.gate=old[0];us.wave=old[1]}
     return {misses,goodZero,positive,gappedOutputs,flowGaps}
   });
   assert(row.missingPW.misses>0&&row.missingPW.goodZero>0&&row.missingPW.positive>0&&row.missingPW.flowGaps>0&&row.missingPW.gappedOutputs>0,'PW gap/zero fixture had insufficient coverage: '+JSON.stringify(row.missingPW));
   // Real input path: orbit drag on canvas, document playback button, and frame-clock advance.
   await select(5);await page.locator('#heart').scrollIntoViewIfNeeded();const orbit=()=>page.evaluate(()=>[cameraState.yaw,cameraState.pitch]);
   const rect=await page.locator('#heart').boundingBox();assert(rect&&rect.width>50);
   const x=rect.x+rect.width*.43,y=rect.y+rect.height*.42;const was=await orbit();
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+42,y+11,{steps:6});await page.mouse.up();
   row.drag={before:was,after:await orbit()};assert.notDeepEqual(row.drag.before,row.drag.after,'orbit ignored drag');
   // Same replay and camera for the timing block. Natural playback is not phase locked between draws.
   await reset();await select(5);await page.evaluate(()=>{seekAt(.375);draw();__deviceQA.rows=[];__deviceQA.record=true});
   await page.locator('#play').click();await page.waitForFunction(n=>__deviceQA.rows.length>=n,nframes());
   await page.locator('#play').click();
   const raw=await page.evaluate(()=>{__deviceQA.record=false;return __deviceQA.rows.slice()});
   const rr=raw.slice(6,frames+6),D=rr.slice(1).map((z,i)=>z.stamp-rr[i].stamp);
   assert(D.length===frames-1&&D.every(x=>Number.isFinite(x)&&x>0));assert(new Set(rr.map(x=>x.phase)).size>4);
   row.steady={ms:D,p50:med(D),p95:p95(D),drawSubmitP95:p95(rr.map(x=>x.submit)),samples:D.length};
   // Audio switch/context scheduling only; --mute-audio isolates this process.
   await page.locator('#sound').click();await page.waitForFunction(()=>sound.enabled&&sound.ctx?.state==='running');
   await page.locator('#play').click();await page.waitForFunction(()=>state.run&&sound.enabled&&Number.isFinite(sound.next));
   await page.locator('#play').click();await page.locator('#sound').click();
   row.audio=await page.evaluate(()=>({off:!sound.enabled,paused:!state.run,context:sound.ctx.state,level:sound.volume}));
   assert(row.audio.off&&row.audio.paused);
   row.sixModes=[];
   for(const mode of [0,1,2,3,5,4]){
     await select(mode);const snap=await page.evaluate(()=>{const gl=webgl.getContext();return {mode:state.mode,
       width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,calls:webgl.info.render.calls,glOK:!gl.isContextLost()&&gl.getError()===0}});
     assert(snap.mode===mode&&snap.width>0&&snap.height>0&&snap.calls>0&&snap.glOK,'six-mode regression: '+JSON.stringify(snap));row.sixModes.push(snap);
   }
   assert.deepEqual(row.errors,[]);
   assert(!Object.keys(row.requests).some(k=>['http:','https:','wss:','ws:'].includes(k)),'offline remote request attempted');
   console.log(tag,'cold',Math.round(row.coldMs),'echo',Math.round(row.firstSwitchMs.echo),'conduction',Math.round(row.firstSwitchMs.conduction),
      'p95',row.steady.p95,'gpu',row.device.renderer);
 }finally{if(c)await c.close();await b.close()}
 function nframes(){return frames+7}
}
(async()=>{
 try{
   for(let i=0;i<order.length;i++)await one(order[i],i,Math.floor(i/2)%2?[2,4]:[4,2]);
   const ref=report.runs[0];
   for(const t of report.runs.slice(1)){
     assert.deepEqual(t.device,ref.device,'unmatched GPU/DPR/detail/layout');
     assert.deepEqual(t.fingerprints,ref.fingerprints,'changed fixed-state render, pose or physiology');
   }
   report.summary={};
   for(const tag of new Set(order)){
     const arms=report.runs.filter(r=>r.tag===tag);
     report.summary[tag]=Object.fromEntries([['coldMs',r=>r.coldMs],['firstEchoMs',r=>r.firstSwitchMs.echo],['firstConductionMs',r=>r.firstSwitchMs.conduction],['frameP95Ms',r=>r.steady.p95],['drawSubmitP95Ms',r=>r.steady.drawSubmitP95]].map(([k,get])=>[k,med(arms.map(get))]))
   }
   if(report.summary.A&&report.summary.B){
     const A=report.summary.A,B=report.summary.B;
     for(const [key,abs] of [['coldMs',100],['firstEchoMs',60],['firstConductionMs',60],['frameP95Ms',2.5],['drawSubmitP95Ms',2.5]])
       if(B[key]>A[key]*1.15&&B[key]-A[key]>abs)report.signals.push({metric:key,A:A[key],B:B[key],absoluteFloor:abs,relativeFloor:.15});
   }
   const complete=/^(?:ABBA|BAAB)+$/.test(order);
   report.status=report.signals.length&&complete?'needs_perf_retest':complete?'paired_checks_passed':'smoke_only';
   if(report.status==='needs_perf_retest')process.exitCode=2;
 }catch(e){report.failures.push(String(e.stack||e));report.status='failed';process.exitCode=1}
 finally{fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{encoding:'utf8',flag:'wx'});
   console.log(report.status,JSON.stringify(report.summary||{}),JSON.stringify(report.signals));if(report.failures.length)console.error(report.failures.join('\n'))}
})()
