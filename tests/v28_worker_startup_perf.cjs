'use strict';
// Targeted repeat of fresh-Worker first-round-trip latency. No new model code in the worker.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),A=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const [old,final,exe,luid,renderer,out]=process.argv.slice(2);A(old&&final&&exe&&luid&&renderer&&out&&!fs.existsSync(out));
const median=x=>{const a=[...x].sort((a,b)=>a-b);return (a[(a.length-1)>>1]+a[a.length>>1])/2};
const cpus=()=>os.cpus().reduce((a,b)=>[a[0]+Object.values(b.times).reduce((s,v)=>s+v,0),a[1]+b.times.idle],[0,0]);
const report={protocol:'Four balanced pairs, new offline Edge profile for each arm, D3D11 renderer verified. Default adult at identical 4th beat and phase; demand policy. Six distinct Blob URLs and fresh Workers per process; first and immediate second round-trip are timed separately after creating each Worker (includes queue/compile/solve/transfer). The first Worker of a fresh process is recorded separately. Driver/OS caches are not flushed. No clinical data, sound, networking or substitute messages.',orders:['BA','AB','AB','BA'],rows:[]};
const arms={A:old,B:final};report.sha256=Object.fromEntries(Object.entries(arms).map(([k,v])=>[k,createHash('sha256').update(fs.readFileSync(v)).digest('hex')]));
async function trial(tag){
 const c0=cpus();await new Promise(r=>setTimeout(r,1000));const c1=cpus(),cpu=100*(1-(c1[1]-c0[1])/(c1[0]-c0[0]));
 const file=arms[tag],src=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),i=src.indexOf('function inputs(start,a){'),j=src.indexOf('\n function schedule(',i);A(i>=0&&j>i);
 const b=await chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--mute-audio','--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11','--use-adapter-luid='+luid,renderer==='AMD'?'--force_low_power_gpu':'--force_high_performance_gpu']});
 try{
  const page=await b.newPage({offline:true,viewport:{width:1280,height:850},deviceScaleFactor:1});const errors=[],protocols=new Set();page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>protocols.add(new URL(r.url()).protocol));
  await page.addInitScript(()=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand';localStorage.setItem('hd.v1.modelDetail','high');const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='playloop'?0:raf(f)});
  await page.goto(pathToFileURL(path.resolve(file)).href,{waitUntil:'load',timeout:120000});
  const row=await page.evaluate(async code=>{
    if($('wtSkip')?.offsetParent)$('wtSkip').click();setRunning(false);startExperiment(true);state.clock=0;recalc();
    for(let k=0;k<4;k++)advanceBodyClock(tm.rr);seekAt(.375);const a=bodySim,input=new Function(code+'\nreturn inputs')()(a.start,a),dom=state.dominance;
    const ref=solveBeat(a,dom),gl=webgl.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info'),timings=[];
    for(let k=0;k<6;k++){
     const url=URL.createObjectURL(new Blob([beatWorkerSource],{type:'text/javascript'})),w=new Worker(url),seq=[];
     try{for(let n=0;n<2;n++){
      const t=performance.now();
      const data=await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('worker timeout')),15000);w.onmessage=e=>{clearTimeout(t);resolve(e.data)};w.onerror=e=>{clearTimeout(t);reject(Error(e.message))};w.postMessage({stamp:n,input,dominance:dom})});
      seq.push(performance.now()-t);if(data.unavailable||data.stamp!==n||data.beat.seq!==ref.seq||!data.beat.endZ.every((v,i)=>Object.is(v,ref.endZ[i]))||!data.beat.ec.end.every((v,i)=>Object.is(v,ref.ec.end[i])))throw Error('worker/main drift');
     }}finally{w.terminate();URL.revokeObjectURL(url)}
     timings.push(seq);
    }
    return {anchor:{seq:ref.seq,ms:ref.startMs,z:ref.endZ,ec:Array.from(ref.ec.end)},renderer:gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),timings,seed:restReferenceCacheStats(),sound:sound.enabled}
  },src.slice(i,j));
  Object.assign(row,{tag,cpu,browser:b.version(),errors,protocols:[...protocols]});A(!row.sound&&row.renderer.includes(renderer)&&itemOK(row));A.deepEqual(errors,[]);A(row.protocols.every(x=>['file:','blob:','data:'].includes(x)));
  const med=which=>median(row.timings.map(x=>x[which]));row.firstProcessWorker=row.timings[0][0];row.freshWorkerMedian=med(0);row.secondRequestMedian=med(1);report.rows.push(row);console.log(tag,row.firstProcessWorker,row.freshWorkerMedian,row.secondRequestMedian)
 }finally{await b.close()}
}
function itemOK(row){return row.timings.length===6&&row.seed.hits===1&&row.seed.failed===0&&row.timings.every(x=>x.every(v=>v>0&&Number.isFinite(v)))}
(async()=>{try{
 for(const order of report.orders)for(const t of order)await trial(t);
 const f=report.rows[0];for(const r of report.rows){A.deepEqual(r.anchor,f.anchor);A.equal(r.browser,f.browser);A.equal(r.renderer,f.renderer)}
 report.summary={};for(const k of ['firstProcessWorker','freshWorkerMedian','secondRequestMedian']){
  const a=report.rows.filter(r=>r.tag==='A').map(r=>r[k]),b=report.rows.filter(r=>r.tag==='B').map(r=>r[k]);report.summary[k]={A:median(a),B:median(b),paired:b.map((v,i)=>v-a[i]),armsA:a,armsB:b}
 }
 report.status='complete';
}catch(e){report.status='failed';report.error=String(e.stack||e);console.error(e);process.exitCode=1}finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(report.status)}})();