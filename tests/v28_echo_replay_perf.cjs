'use strict';
// Follow-up when a natural-playback frame-tail signal warrants replaying the exact same heart/beam trajectory.
// node tests/v28_echo_replay_perf.cjs OLD.html NEW.html edge.exe ADAPTER_LUID RENDERER OUT.json
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),A=require('node:assert/strict'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [old,next,exe,luid,id,out]=process.argv.slice(2);A(old&&next&&exe&&id&&out&&/^-?\d+,\d+$/.test(luid));A(!fs.existsSync(out));
const {spawn}=require('node:child_process');
const pairs=['AB','BA','BA','AB'],frames=240,skip=20;
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const report={protocol:'Four AB/BA-balanced pairs, new isolated offline process per arm, real requested adapter/drawing buffers. Native rAF schedules a production playloop at a matched 60 Hz simulation timestamp independent of host callback latency. 20 warm-up then 240 measured callbacks (239 intervals). Reference adult, 4 prior beats, .375 phase, default four-chamber window/visibility, high detail, demand, no audio. Validate identical final numerical endpoints and geometry. Timestamps are not display-present or real-time playback rate. CPU pre-arm is an instantaneous sample; no driver-cache flush or continuous GPU thermal control.',pairs,frames,warmup:skip,artifacts:{A:sha(old),B:sha(next)},rows:[]};
function calc(v,p){const a=[...v].sort((x,y)=>x-y);return p===.5?(a[(a.length-1)>>1]+a[a.length>>1])/2:a[Math.ceil(a.length*p)-1]}
const metrics=a=>({p50:calc(a,.5),p95:calc(a,.95),p99:calc(a,.99),slow33:a.filter(x=>x>100/3).length/a.length});
const cpus=()=>os.cpus().reduce((a,b)=>[a[0]+Object.values(b.times).reduce((s,x)=>s+x,0),a[1]+b.times.idle],[0,0]);
async function idle(){const x=cpus();await new Promise(r=>setTimeout(r,1000));const y=cpus();return 100*(1-(y[1]-x[1])/(y[0]-x[0]))}
function meters(row){
 const m=row.telemetry={cpuBusyPercent:[],nvidia:[],nvidiaFields:'utilization.gpu %, graphics MHz, temperature C, performance state, power W (system-wide samples)'};let last=cpus(),pending='';
 const timer=setInterval(()=>{const x=cpus();m.cpuBusyPercent.push(100*(1-(x[1]-last[1])/Math.max(1,x[0]-last[0])));last=x},1000);
 let sampler;
 if(id==='NVIDIA'){
  sampler=spawn('nvidia-smi',['--query-gpu=utilization.gpu,clocks.current.graphics,temperature.gpu,pstate,power.draw','--format=csv,noheader,nounits','-lms','1000'],{windowsHide:true,stdio:['ignore','pipe','ignore']});
  sampler.on('error',()=>{m.unavailable=true});
  sampler.stdout.on('data',c=>{pending+=c.toString();const parts=pending.split(/\r?\n/);pending=parts.pop();for(const line of parts)if(line.trim())m.nvidia.push(line.trim())})
 }
 return ()=>{clearInterval(timer);sampler?.kill()}
}
async function run(tag){
 const row={tag,idle:await idle(),errors:[],protocols:[]};report.rows.push(row);
 const b=await chromium.launch({headless:true,executablePath:exe,args:['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--use-adapter-luid='+luid,id==='NVIDIA'?'--force_high_performance_gpu':'--force_low_power_gpu']});
 let stopMeters=()=>{};
 try{
  row.browser=b.version();const ctx=await b.newContext({offline:true,viewport:{width:1280,height:850},deviceScaleFactor:1,serviceWorkers:'block',locale:'zh-CN'});
  await ctx.addInitScript(()=>{
   localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='zh';localStorage.cardiacPrepPolicy='demand';localStorage.setItem('hd.v1.modelDetail','high');
   const native=requestAnimationFrame.bind(window);window.__native=native;
   // Capture only the app scheduler, preserving all ordinary initialization/UI rAFs.
   window.requestAnimationFrame=fn=>fn.name==='playloop'?0:native(fn)
  });
  const p=await ctx.newPage();p.on('pageerror',e=>row.errors.push(String(e)));
  const requests=new Set();p.on('request',r=>requests.add(new URL(r.url()).protocol));
  await p.goto(pathToFileURL(path.resolve(tag==='A'?old:next)).href,{waitUntil:'load',timeout:120000});
  stopMeters=meters(row);
  const r=await p.evaluate(async({frames,skip})=>{
   if($('wtSkip')?.offsetParent)$('wtSkip').click();setRunning(false);startExperiment(true);state.clock=0;recalc();
   for(let k=0;k<4;k++)advanceBodyClock(tm.rr);seekAt(.375);switchMode(4);resize();draw();
   // Some views finish their geometry setup asynchronously. Wait outside the measured window.
   const endpoint=()=>({seq:tm.seq,ms:tm.startMs,rr:tm.rr,phase:state.clock-Math.floor(state.clock),z:tm.endZ,ec:Array.from(tm.ec.end)});
   for(let i=0;(!us.ready||!beam.hit)&&i<180;i++){await new Promise(r=>__native(r));draw()}
   if(!us.ready||!beam.hit||!acousticWindow.enabled||us.slice!=='a4'||us.wave!==0||$('prepPolicy').value!=='demand'||HDModelQuality.getState().effective!=='high'||sound.enabled)throw Error('not the required matched acquisition');
   const gl=webgl.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info'),renderer=gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
   const sg=$('scan').getContext('webgl2');if(!sg)throw Error('missing scan context');
   const geometry=()=>({organ:organ.scale.toArray(),camera:camera.position.toArray(),cameraQ:camera.quaternion.toArray(),beamO:beam.o.toArray(),beamD:beam.d.toArray(),scan:[sg.drawingBufferWidth,sg.drawingBufferHeight],color:!!us.color,viewport:[innerWidth,innerHeight,devicePixelRatio],gl:[gl.drawingBufferWidth,gl.drawingBufferHeight],slice:us.slice,wave:us.wave,unit:beam.unit,depth:beam.depth,mhz:acousticWindow.mhz,gate:us.gate});
   const start=endpoint(),prelayout=geometry(),timestamps=[],submit=[],cacheBefore=restReferenceCacheStats();let view=null;
   let i=0,priorBeat=tm,priorSpectrum=us.spectral,beats=0,spectra=0;
   state.speed=1;setRunning(true);const initial=100000;previous=initial;
   await new Promise((resolve,reject)=>{
    function runFrame(stamp){try{
     i++;const at=performance.now();playloop(initial+i*(1000/60));const end=performance.now();
     if(tm!==priorBeat)beats++;if(us.spectral!==priorSpectrum)spectra++;priorBeat=tm;priorSpectrum=us.spectral;
     // The sidebar is resized by its normal observer after entering echo. Capture
     // the effective raster after warm-up, outside timed callbacks.
     if(i===skip)view=geometry();
     if(i>skip){timestamps.push(stamp);submit.push(end-at)}
     if(i===frames+skip){resolve();return}__native(runFrame)
    }catch(e){reject(e)}}
    __native(runFrame)
   });
   setRunning(false);const final=endpoint(),last=geometry();if(gl.isContextLost()||gl.getError()!==0||!webgl.info.render.calls||sound.enabled)throw Error('invalid final render');
   return {renderer,start,final,prelayout,view,last,cacheBefore,cacheAfter:restReferenceCacheStats(),beats,spectra,submit,intervals:timestamps.slice(1).map((v,i)=>v-timestamps[i])}
  },{frames,skip});
  stopMeters();stopMeters=()=>{};Object.assign(row,r);A(row.renderer.toLowerCase().includes(id.toLowerCase())&&/d3d11/i.test(row.renderer));A.deepEqual(row.view.gl,row.last.gl);A.deepEqual(row.view.scan,row.last.scan);A.deepEqual(row.view.organ,[1,1,1]);A.deepEqual(row.cacheBefore,row.cacheAfter);A(row.intervals.every(x=>x>0)&&row.submit.every(Number.isFinite));row.protocols=[...requests];A(row.protocols.every(s=>['file:','blob:','data:'].includes(s)));A.deepEqual(row.errors,[]);
  row.callbacks=metrics(row.intervals);row.submission=metrics(row.submit);console.log(tag,JSON.stringify({callbacks:row.callbacks,submit:row.submission,idle:row.idle}));
 }finally{stopMeters();await b.close()}
}
(async()=>{try{
 for(const pair of pairs)for(const tag of pair)await run(tag);
 for(const r of report.rows){const f=report.rows[0];A.deepEqual(r.start,f.start);A.deepEqual(r.final,f.final);A.deepEqual(r.view,f.view);A.deepEqual(r.last,f.last);A.equal(r.beats,f.beats);A.equal(r.spectra,f.spectra);A.equal(r.renderer,f.renderer);A.equal(r.browser,f.browser)}
 report.summary={};for(const key of ['callbacks','submission'])for(const m of ['p50','p95','p99','slow33']){
  const a=report.rows.filter(x=>x.tag==='A').map(x=>x[key][m]),b=report.rows.filter(x=>x.tag==='B').map(x=>x[key][m]);report.summary[key+'.'+m]={A:calc(a,.5),B:calc(b,.5),pairs:b.map((v,i)=>v-a[i]),armsA:a,armsB:b};
 }
 report.status='matched_replay_complete';
}catch(e){report.status='failed';report.error=String(e.stack||e);console.error(e);process.exitCode=1}finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(report.status)}})();
