/* Event-only regression for V2.5 sound/echo corrections.
 * No PCM, sound sample extraction, browser, media or Web Audio: mocks only
 * return opaque IDs and collect requested timestamps. Run from any directory.
 */
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const h=require('node:child_process').execFileSync('git',['-c','safe.directory='+root.split(path.sep).join('/'),'-C',root,'show','cd8fce4:心脏动力学-V2.5.html'],{encoding:'utf8',maxBuffer:12*1024*1024}).replace(/\r\n/g,'\n'),T=require(path.join(root,'src/vendor/three-r160.js'));
function segment(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return s.slice(i,j)}
function one(s,a){return s.match(a)[0]}
const oldWorker=JSON.parse(h.match(/^const beatWorkerSource=(.*);$/m)[1]);
const newWorker=JSON.parse(read('manifest.json')).worker_parts.map(read).join('\n');
const oldAudio=segment(h,'// Four band-limited mechanical transients.','function monitorFrame(f){');
const oldDoppler=segment(h,'// Optional teaching projections.','const person=');
const oldThird=segment(h,'// S3 is a soft, low-frequency teaching sample','function s3DopplerMark(');
const base=[segment(h,'function offset(x,y,z,right=0,','function deformed('),segment(h,'const valves=[','\n];')+'\n];',
 segment(h,'function annulusAt(val,angle)','// A column owns'),segment(h,'const atlasPoses={','const quickKeys='),
 one(h,/^function inSector\([^\n]+$/m),one(h,/^const probeKeys=\[[^\n]+$/m).split(';')[0]+';',
 segment(h,'function spectrumData(f){','// Some canvas engines'),
 'const V=(...x)=>new T.Vector3(...x),beam={},us={gate:1,wave:1},inFlow=()=>us.gate===1||us.gate===2,sampleArea=i=>[Math.PI*(22/20)**2,5.4,6.4,4.3][i];let side=0;'
].join('\n');
function init(){
 const ref=conduction(restDrive);ref.mechanicsMode=3;processSolution(simulate(ref),0,true);
 const hemo=bodyValues(ref);return {ref:hemo,start:{z:ref.endZ,prev:keepBeat(ref,true),seq:0,sec:0,phase:0,hemo,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1}}
}
async function verify(isNew){
 const z=init(),frozen=z.start;
 const test=(opts={},n=30)=>{const a={...z,start:{...frozen},hand:{...handDefaults,...opts.hand},auto:false,vent:false,mechanicsMode:3,scene:'rest',effort:65,onset:0,...opts};let m;for(let i=0;i<n;i++){m=solveBeat(a,0,true);a.start=m.nextBody}return m};
 const m=test(),eventList=heartSounds(m,0,0).map(({id,off})=>[id,off]);
 const tri=[];
 function beamPose(p,depth,dz){
  const [o,target,right]=atlasPoses[p],d=V(...target).sub(V(...o)).normalize(),n=V().crossVectors(V(...right),d).normalize(),u=V().crossVectors(d,n).normalize();
  Object.assign(beam,{o:V(...o).addScaledVector(V(0,0,dz),1/2.4),d,n,u,depth,unit:2.4,scale:455*2.4/depth,angle:.792})
 }
 for(const [p,dz,depth] of [['a4',0,17],['a4',12,17],['ivc',0,14],['a4',12,8],['a4',12,18]]){
   beamPose(p,depth,dz);const hits=[];
   for(side=0;side<2;side++){const q=tdiData(m);hits.push({hits:q.v[0].slice(q.lead).filter(Number.isFinite).length,peaks:q.peaks.map(p=>[p.tag,p.value])})}
   tri.push({p,dz,depth,hits});
   if(isNew){
     if(dz||p==='ivc')assert(hits.every(x=>x.hits===0&&!x.peaks.length),'off-plane sampling');
     else {assert(hits.every(x=>x.hits===m.n&&x.peaks.length===3),'native A4C regressed')}
   }
 }
 const filling=[];
 for(const bpm of [40,80,88,90,100,120,160]){
   const q=test({hand:{...handDefaults,bpm}}),b=q.beats[0],s=b.s3;
   const old=q.prev.beats[0];const data=spectrumData({tm:q,h:b});
   filling.push({bpm,s,pair:data.pair,label:(s3Refresh(b),texts.s3Reading),previousCandidate:old.s3});
   if(isNew&&bpm===90){assert(s.reason==='pWindow');assert(data.pair&&data.status==='separate');assert(texts.s3Reading.includes('near/across'))}
 }
 const sceneChecks=[];
 for(const cfg of [
 {auto:true,vent:true,scene:'rest'},{auto:true,vent:true,scene:'deep'},
 {auto:true,vent:true,scene:'exercise'},{auto:true,vent:false,scene:'raise'},
 {adultVariant:'olderSedentary'},{adultVariant:'olderEndurance'}]){
  const a={...z,start:{...frozen},hand:{...handDefaults},effort:65,onset:0,scene:'rest',mechanicsMode:3,auto:false,vent:false,...cfg};
  const out=[];
  for(let k=0;k<30;k++){
   const q=solveBeat(a,0,true),b=q.beats[0];a.start=q.nextBody;
   const ids=heartSounds(q,0,0);for(const e of ids)if(e.id<4)assert.equal(e.off,b[['mv','tv','av','pv'][e.id]].off);
   out.push({s:b.s3.reason?null:b.s3.off,eligible:!b.s3.reason,audible:!!b.s3.audible,hr:q.hr,split:b.s2})
  }
  sceneChecks.push(out)
 }
 function hook(){
    const calls=[],gain={cancelScheduledValues(){},setTargetAtTime(){},value:1};
    const ctx={state:'running',currentTime:0,createGain:()=>({gain,connect(){},disconnect(){}}),
      createBufferSource:()=>({connect(){},disconnect(){},stop(){},start(when){calls.push({id:this.buffer,wallMs:when*1000})}})};
    sound={enabled:true,ctx,next:null,nodes:new Set(),site:0,buffers:[0,1,2,3,4],volume:.5};
    return {calls,ctx}
 }
 function advance(ctx,dt,nextBeat){
   ctx.currentTime+=dt/1000;
   let t=(isNew?state.clock-Math.floor(state.clock):mod(state.clock))*tm.rr+pacingMs(dt)*state.speed;
   while(t>=tm.rr-(isNew?1e-8:0)){
     t=isNew?Math.max(0,t-tm.rr):t-tm.rr;
     if(isNew)soundBeatBoundary(t);
     else {sound.next=null;sound.loopLast=null}
     if(nextBeat)tm=nextBeat(tm);
     state.clock=Math.floor(state.clock)+1
   }
   state.clock=Math.floor(state.clock)+t/tm.rr;
   scheduleSounds()
 }
 const boundary=[];
 for(const dt of [16,111]){
   tm=m;const {calls,ctx}=hook();Object.assign(state,{run:true,clock:735/m.rr,speed:2,loop:-1});scheduleSounds();
   advance(ctx,dt);const got=calls.map(x=>x.id);
   boundary.push({dt,got,events:calls,newLocal:mod(state.clock)*tm.rr});
   if(isNew){assert(got.includes(0)&&got.includes(1));let a=calls.find(x=>x.id===0),b=calls.find(x=>x.id===1);assert(Math.abs((b.wallMs-a.wallMs)-(m.beats[0].s1/2))<1e-7)}
 }
 const long=[];
 for(const speed of [.25,1,2])for(const fps of [60,30,20,12,10,8]){
   tm=m;const {calls,ctx}=hook();Object.assign(state,{run:true,clock:0,speed,loop:-1});scheduleSounds();
   for(let k=0;k<Math.ceil(16*m.rr*fps/(1000*speed));k++)advance(ctx,1000/fps);
   // An eligible event may already be queued in the next beat. Compare the
   // invariant circular order in stable state, not a fixed queued length.
   const exp=eventList.map(x=>x[0]),wrong=calls.reduce((a,c,i)=>a+Number(c.id!==exp[i%exp.length]),0);
   long.push({speed,fps,events:calls.length,wrong});
   if(isNew){assert.equal(wrong,0);assert(calls.length>=15*exp.length,JSON.stringify({speed,fps,n:calls.length,clock:state.clock,expected:exp.length}))}
 }
 // Cross two beats of unequal RR in one eligible frame. The current model's
 // event clock changes with its RR; no reuse of the old local fractions.
 tm=m;const fast=test({hand:{...handDefaults,bpm:160}}),slow=test({hand:{...handDefaults,bpm:100}});
 const {calls,ctx}=hook();Object.assign(state,{run:true,clock:735/m.rr,speed:2,loop:-1});scheduleSounds();
 let k=0;advance(ctx,320,()=>k++===0?fast:slow);
 const mixed={events:calls,beats:Math.floor(state.clock),local:mod(state.clock)*tm.rr};
 if(isNew){const expected=heartSounds(fast,0,0).map(x=>x.id).concat(heartSounds(slow,0,0).filter(e=>e.off<mod(state.clock)*tm.rr+.52*1000).map(x=>x.id));assert.deepEqual(calls.map(x=>x.id),expected)}
 // Async toggle with an existing suspended fake clock, no sound buffers.
 let resumes=[];sound={enabled:false,ctx:{state:'suspended',currentTime:0,resume:()=>new Promise((resolve,reject)=>resumes.push({resolve,reject}))},nodes:new Set(),volume:.5};
 state.run=false;const first=toggleSound(),second=toggleSound();const requests=resumes.length;
 for(const r of resumes)r.resolve();await Promise.all([first,second]);const canceled=!sound.enabled;
 if(isNew)assert(requests===1&&canceled);
 // Cancel then restart, finish stale promise after newest.
 sound.enabled=false;sound.pending=null;resumes=[];const a=toggleSound(),b=toggleSound(),c=toggleSound();
 if(isNew){assert.equal(resumes.length,2);resumes[1].resolve();await c;resumes[0].reject(new Error('stale'));await a;await b;assert.equal(sound.enabled,true)}
 else {for(const r of resumes)r.resolve();await Promise.all([a,b,c])}
 return {tri,filling,sceneChecks,boundary,long,mixed,toggle:{requests,canceled}}
}
async function run(version){
 const newer=version==='candidate',worker=newer?newWorker:oldWorker;
 const audio=newer?read('src/audio/phonocardiogram.js'):oldAudio;
 const echo=newer?read('src/echo/doppler-lab.js'):oldDoppler;
 const third=newer?read('src/audio/third-heart.js'):oldThird;
 const src=[worker,base,'const texts={},epLang=(zh,en)=>en,read=(k,v)=>{texts[k]=v},$=k=>({value:side,style:{setProperty(){}},classList:{toggle(){}},setAttribute(){}}), invalidate=()=>{},showPcg=()=>{},showSoundMenu=()=>{};let sound,tm;const document={hidden:false,querySelector:()=>null},state={};',
   segment(echo,'const dopplerLab=','const foldIndex='),segment(echo,'function dopplerPose(m,i)','function cwRay('),segment(echo,'function tdiBasis()','function advancedDopplerOverlay('),
   segment(third,'const s3UI=','function s3Language('),segment(third,'function s3Refresh(h)','function s3Set('),one(audio,/^const sites=\[.*$/m),segment(audio,'function heartSounds(m,j,site=0)','function pcgSample('),
   segment(audio,'function stopSounds(){','function pacingMs('),segment(audio,'function pacingMs(fallback)','function applySoundView('),segment(audio,'function applySoundView(){','function showPcg(){').replace(/const c=sound\.ctx=new[^\n]+[\s\S]*?hi\.connect\(c\.destination\);/,'throw Error("audio instantiation must never be called in this test")'),
   's3UI.mode=1;',init.toString(),'return ('+verify.toString()+')(isNew)'].join('\n');
 return await new Function('T','self','assert','isNew',src)(T,{},assert,newer)
}
(async()=>{
 const old=await run('baseline'),next=await run('candidate');
 for(let i=0;i<old.sceneChecks.length;i++)assert.deepEqual(next.sceneChecks[i],old.sceneChecks[i],'S3 eligibility/valve motion changed');
 for(let i=0;i<old.filling.length;i++){
  assert.equal(!!next.filling[i].s.reason,!!old.filling[i].s.reason,'gating changed');
  if(!old.filling[i].s.reason)assert.deepEqual(next.filling[i].s,old.filling[i].s,'candidate changed')
 }
 const out={baseline:old,candidate:next};console.log(JSON.stringify(out,null,2));console.error('PASS event-only and echo geometry regressions');
})().catch(e=>{console.error(e);process.exitCode=1})
