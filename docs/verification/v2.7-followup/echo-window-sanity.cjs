'use strict';
// Sanity only, two balanced pairs per actual hardware adapter. Offline, muted.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto'),{chromium}=require('playwright');
const flags=Object.fromEntries(process.argv.slice(2).map(s=>{const i=s.indexOf('=');return [s.slice(0,i),s.slice(i+1)]}));
const { '--baseline':base,'--candidate':candidate,'--out':out,'--browser':exe,'--renderer':renderer,'--adapter-luid':luid}=flags;
assert(base&&candidate&&out&&exe&&renderer&&luid&&!fs.existsSync(out));const gpu=flags['--gpu'],frames=Number(flags['--frames']||90);
const order=flags['--order']||'AB';assert(['AB','BA'].includes(order));
const plan=[order,order==='AB'?'BA':'AB'];
const arms={A:base,B:candidate},report={plan,frames,gpu,viewport:[1280,850,1],runs:[],errors:[],protocol:'Two balanced pairs per GPU, each arm fresh process/profile. High detail, demand, offline. Combined then first echo with product default followed by a repeated echo block with manually disabled window on BOTH builds (baseline already off; identical settings visit). Same A4C and PW selection, quality, view dimensions and renderer. rAF callback timing, not physical display FPS. Simulated state can differ slightly by real playback progress. Default comparisons include the intentionally different acoustic workload; matched OFF comparison measures same acquisition path. Not a regression equivalence test.'};
for(const [tag,file] of Object.entries(arms))report[tag]={file:path.basename(file),sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
function init(){
 try{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='zh';localStorage.cardiacPrepPolicy='demand';localStorage.setItem('hd.v1.modelDetail','high')}catch(_){}
 const q=window.__echoPerf={first:null,mark:null,hit:null,record:false,rows:[]};
 document.addEventListener('click',e=>{if(q.mark&&e.isTrusted&&q.mark.at===null&&e.target.closest?.(q.mark.selector))q.mark.at=performance.now()},true);
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn.name!=='playloop'?raf(fn):raf(stamp=>{
   const prev=typeof lastF==='undefined'?null:lastF,t=performance.now();fn(stamp);const end=performance.now(),newF=prev!==lastF;
   if(newF&&lastF){
     if(q.first===null&&document.querySelector('#play')?.onclick&&webgl.info.render.calls>0)q.first=end;
     if(q.mark?.at!==null&&q.mark&&state.mode===q.mark.mode&&(state.mode!==4||us.ready&&beam.hit)){q.hit=end-q.mark.at;q.mark=null}
   }
   if(q.record)q.rows.push({stamp,submit:end-t,newF,sec:bodySim.start.sec+mod(state.clock)*tm.rr/1000})
 })
}
function stats(v){assert(v.length&&v.every(Number.isFinite));const x=[...v].sort((a,b)=>a-b),n=x.length;return {p50:n%2?x[n>>1]:(x[n/2-1]+x[n/2])/2,p95:x[Math.ceil(n*.95)-1],max:x.at(-1),n}}
async function idle(){
 const sum=()=>os.cpus().reduce((a,c)=>[a[0]+Object.values(c.times).reduce((s,v)=>s+v,0),a[1]+c.times.idle],[0,0]);
 let samples=[];
 for(let i=0;i<3;i++){const a=sum();await new Promise(r=>setTimeout(r,1000));const b=sum();const v=100*(1-(b[1]-a[1])/Math.max(1,b[0]-a[0]));samples.push(v);if(v<=20)break;await new Promise(r=>setTimeout(r,1500))}
 return {samples,busy:samples.at(-1)>20}
}
async function run(tag,index){
 const busy=await idle(),args=['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--use-adapter-luid='+luid,gpu==='high'?'--force_high_performance_gpu':'--force_low_power_gpu'];
 const browser=await chromium.launch({headless:true,executablePath:exe,args}),row={tag,index,idle:busy,browser:browser.version(),first:{},blocks:{},errors:[],requests:[]};report.runs.push(row);
 try{
 const ctx=await browser.newContext({viewport:{width:1280,height:850},deviceScaleFactor:1,offline:true,serviceWorkers:'block'});await ctx.addInitScript(init);
 const p=await ctx.newPage();p.on('pageerror',e=>row.errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')row.errors.push(m.text())});p.on('request',r=>row.requests.push(new URL(r.url()).protocol));p.setDefaultTimeout(30000);
 await p.goto(pathToFileURL(path.resolve(arms[tag])).href,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>__echoPerf.first!==null);
 row.cold=await p.evaluate(()=>__echoPerf.first);
 if(await p.locator('#wtSkip').isVisible())await p.locator('#wtSkip').click();
 await p.evaluate(()=>setRunning(false));
 const snapshot=()=>p.evaluate(()=>{
   const gl=webgl.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info'),quality=HDModelQuality.getState(),sg=$('scan').getContext('webgl2');
   const finite=Object.values(tm.data).every(x=>x.every(Number.isFinite));
   return {renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),mode:state.mode,panel:state.panel,viewport:[innerWidth,innerHeight,devicePixelRatio],quality:quality.effective,pref:quality.preference,prep:$('prepPolicy').value,window:acousticWindow.enabled,windowMHz:acousticWindow.mhz,beam:state.mode===4?{slice:us.slice,depth:beam.depth,gate:us.gate,wave:us.wave,color:!!us.color,hit:beam.hit}:null,
   glBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],scan:state.mode===4?[sg?.drawingBufferWidth,sg?.drawingBufferHeight]:null,glOK:!gl.isContextLost()&&gl.getError()===0&&(!sg||!sg.isContextLost()&&sg.getError()===0),finite,sound:sound.enabled,hr:tm.hr,cache:restReferenceCacheStats()}
 });
 function valid(x,expected){assert(x.renderer.includes(renderer)&&/D3D11/i.test(x.renderer)&&!/swiftshader|llvmpipe|software rasterizer|microsoft basic/i.test(x.renderer));assert.deepEqual(x.viewport,[1280,850,1]);assert(x.quality==='high'&&x.pref==='high'&&x.prep==='demand'&&x.finite&&x.glOK&&!x.sound);assert.equal(x.window,expected);if(x.beam)assert(x.beam.hit)}
 row.initial=await snapshot();valid(row.initial,tag==='B');
 async function first(mode){await p.evaluate(mode=>{__echoPerf.hit=null;__echoPerf.mark={mode,selector:'[data-mode="'+mode+'"]',at:null}},mode);await p.locator('[data-mode="'+mode+'"]').first().click();await p.waitForFunction(()=>__echoPerf.hit!==null);return p.evaluate(()=>__echoPerf.hit)}
 async function block(name,expected){
  await p.evaluate(()=>{setRunning(false);seekAt(.375);state.speed=1;draw()});
  const begin=await snapshot();valid(begin,expected);
  await p.evaluate(()=>{__echoPerf.rows=[];__echoPerf.record=true;setRunning(true)});
  await p.waitForFunction(n=>__echoPerf.rows.length>=n,frames+9,{timeout:60000,polling:100});
  const raw=await p.evaluate(()=>{__echoPerf.record=false;setRunning(false);return __echoPerf.rows});
  const rows=raw.slice(8,frames+8);assert(rows.length===frames&&rows.every(r=>r.newF));const ints=rows.slice(1).map((r,i)=>r.stamp-rows[i].stamp),submit=rows.map(r=>r.submit),real=rows.at(-1).stamp-rows[0].stamp,sim=(rows.at(-1).sec-rows[0].sec)*1000;assert(sim>0);
  const finish=await snapshot();valid(finish,expected);row.blocks[name]={begin,finish,intervals:ints,submit,raf:stats(ints),submitStats:stats(submit),slow33:ints.filter(x=>x>33.333).length/ints.length,simulationRatio:sim/real};
 }
 row.first.combo=await first(5);await block('comboDefault',tag==='B');
 row.first.echo=await first(4);await block('echoDefault',tag==='B');
 // Settings path is real and identical in both arms; no model changes.
 await p.locator('#hdEchoShortcut').click();assert(await p.locator('#hdPreferences').isVisible());await p.locator('#hdWindowEnabled').setChecked(false);await p.locator('#hdCloseSettings').click();await p.waitForFunction(()=>!acousticWindow.enabled);
 await block('echoOff',false);
 assert.deepEqual(row.errors,[]);assert(!row.requests.some(x=>['http:','https:','ws:','wss:'].includes(x)));
 console.log(tag,index,'cold',row.cold.toFixed(1),'first',JSON.stringify(row.first),'rAF',Object.fromEntries(Object.entries(row.blocks).map(([k,v])=>[k,v.raf.p95])),'render',row.initial.renderer);
 }finally{await browser.close()}
}
(async()=>{try{
 let i=0;for(const o of plan)for(const tag of o)await run(tag,i++);
 const ref=report.runs[0].initial;for(const r of report.runs){assert.equal(r.browser,report.runs[0].browser);assert.equal(r.initial.renderer,ref.renderer);assert.deepEqual(r.initial.glBuffer,ref.glBuffer)}
 for(const name of ['comboDefault','echoDefault','echoOff']){
  const x=report.runs[0].blocks[name].begin;for(const r of report.runs){const y=r.blocks[name].begin;assert.deepEqual(y.glBuffer,x.glBuffer);assert.deepEqual(y.scan,x.scan);assert.deepEqual(y.beam,x.beam)}
 }
 report.status='sanity_complete';
}catch(e){report.status='failed';report.errors.push(String(e.stack||e));console.error(e);process.exitCode=1}
finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(report.status)}})();
