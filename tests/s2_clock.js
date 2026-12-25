// Run: node tests/s2_clock.js. Simulated times, not human or device measurements.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const engine=JSON.parse(read('manifest.json')).worker_parts.map(read).join('\n');
const scripts=[engine,read('src/audio/s3-sample.js'),read('src/audio/third-heart.js'),read('src/audio/respiratory-s2.js'),read('src/audio/phonocardiogram.js')];
const run=vm.runInNewContext(scripts.join('\n')+'\n('+verify.toString()+')()',{
  atob,self:{},state:{},tm:null,document:{hidden:false,querySelector:()=>null}
});
console.log(JSON.stringify(run,null,2));
function verify(){
 const check=(v,why)=>{if(!v)throw Error(why)};
 const tag=['mv','tv','av','pv'],report={beats:0,eventChecks:0,pcgSampleChecks:0,schedulerChecks:0,s3Schedules:0,profiles:[]};
 const ref=processSolution(simulate(conduction(restDrive)),0),rv=bodyValues(ref);
 function checkPCM(m,site){
   const pcg=pcgSample(m,0,site),want=new Float32Array(pcg.length);
   for(const [part,z] of [[-1,m.prev],[0,m]]){
     const h=z.beats[z.cycles-1];
     for(const event of heartSounds(z,z.cycles-1,site)){
       const off=event.id===4?h.s3.off:h[tag[event.id]].off,origin=Math.round((off+(part===-1?-z.rr:0))*2);
       const wave=soundPcm[event.id];
       for(let k=Math.max(0,origin);k<Math.min(want.length,origin+Math.ceil(wave.length/12));k++)
         want[k]+=wave[12*(k-origin)]*event.amp;
     }
   }
   for(let i=0;i<pcg.length;i++){check(Object.is(want[i],pcg[i]),'PCG is not aligned to mechanical events');report.pcgSampleChecks++}
 }
 // Observe the scheduler's requested times without playing or recording sound.
 function checkScheduler(m){
   tm=m;state.run=true;state.loop=-1;sound.enabled=true;sound.site=0;
   for(const speed of [.25,1,2]){
     // Each mock starts a new zero-time audio device. Release the preceding
     // mock's queued-event ordering just as native play/seek/reset does.
     stopSounds();
     const calls=[],ctx={state:'running',currentTime:0,
       createBufferSource:()=>({connect(){},start(time){calls.push({id:this.buffer.id,time})}}),
       createGain:()=>({gain:{},connect(){}})};
     sound.ctx=ctx;sound.master={};sound.nodes.clear();sound.buffers=[0,1,2,3,4].map(id=>({id}));
     sound.origin=1;sound.next=0;state.speed=speed;
     for(let t=0;t<m.rr;t+=31*speed){
       state.clock=t/m.rr;ctx.currentTime=sound.syncTime=t/(1000*speed);scheduleSounds();
     }
     const h=m.beats[0],expected=tag.filter(k=>h[k].hasClose);
     if(s3UI.mode&&!h.s3.reason&&(s3UI.mode===2||h.s3.audible)){
       const third=calls.find(v=>v.id===4);
       check(third&&Math.abs((third.time-1)*1000*speed-h.s3.off)<1e-8,'S3 drift');
       calls.splice(calls.indexOf(third),1);report.s3Schedules++
     }
     check(calls.length===expected.length,'unexpected scheduled event count');
     for(const k of expected){
       const row=calls.find(v=>v.id===tag.indexOf(k));check(row&&Math.abs((row.time-1)*1000*speed-h[k].off)<1e-8,'audio schedule drift');report.schedulerChecks++;
     }
   }
 }
 const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
 for(const [scene,breathsPerMin,vent,auto] of [['rest',12,true,true],['rest',14,true,true],['rest',20,true,true],['deep',6,true,true],['rest',14,true,false],['rest',14,false,true],['strain',14,true,true]]){
   let start={z:ref.endZ,prev:keepBeat(ref,true),seq:0,sec:0,phase:0,hemo:rv,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1};
   const rec=[];
   for(let i=0;i<96;i++){
     const m=solveBeat({start,auto,hand:{...handDefaults,bpm:80,lock:true},ref:rv,effort:55,onset:0,scene,vent,respRate:breathsPerMin},0,true);
     const h=m.beats[0],pair=s2Observation(m);
     for(let site=0;site<5;site++){
       const events=heartSounds(m,0,site);
       // S3 Auto became the release default; distinguish optional filling
       // events from valve closures rather than treating a real S3 as a fake S2.
       const valves=events.filter(e=>e.id<4),third=events.filter(e=>e.id===4);
       const expectThird=!!(s3UI.mode&&h.s3&&!h.s3.reason&&(s3UI.mode===2||h.s3.audible));
       check(events.length===valves.length+third.length&&third.length===Number(expectThird),'wrong filling-event count');
       if(expectThird)check(third[0].off===h.s3.off&&Number.isFinite(third[0].amp)&&third[0].amp>=0,'invalid filling event');
       check(valves.every(e=>tag[e.id])&&valves.length===tag.filter(k=>h[k].hasClose).length,'extra or missing closure');
       for(const e of valves){
         const v=h[tag[e.id]];
         check(v.events.some(x=>!x.open&&x.local===e.off)&&e.off===v.off,'onset not a real closing edge');
         check(Number.isFinite(e.amp)&&e.amp>=0,'invalid component gain');report.eventChecks++
       }
       if(i===20||i===45)checkPCM(m,site)
     }
     if(pair.stage!=='missing'){
       check(pair.spread===h.s2&&pair.a===h.av.off&&pair.p===h.pv.off,'incorrect measured split');
       check(pair.at===Math.max(pair.a,pair.p),'measurement too early');
       if(!vent)check(pair.stage==='off','disabled breath got a phase');
       if(scene==='strain'&&m.resp.strain)check(pair.stage==='strain','strain mislabeled as spontaneous breath')
     }
     if(i===45){
       for(const mode of [0,1,2]){s3UI.mode=mode;checkScheduler(m);if(mode)for(let site=0;site<5;site++)checkPCM(m,site)}
       s3UI.mode=0
     }
     if(i>=16&&m.resp.amp&&!m.resp.strain&&pair.spread!==null){
       const p=s2BreathPhase(m,0,pair.a);
       rec.push({p,v:pair.spread});
     }
     start=m.nextBody;report.beats++;
   }
   const band=(l,h)=>rec.filter(r=>r.p>=l&&r.p<h).map(r=>r.v);
   const endIn=avg(band(.25,.42)),endEx=avg(band(.83,1));
   // This is an internal timing check, not a physiological acceptance test.
   // Report, do not censor, when the direction does not match teaching physiology.
   if(scene==='rest'&&vent&&auto)check(endIn!==null&&endEx!==null,'a respiratory sampling window was empty');
   const round=x=>x===null?null:+x.toFixed(2);
   report.profiles.push({scene,breathsPerMin,vent,auto,n:rec.length,meanAtA2InMs:round(avg(band(0,.42))),meanAtA2ExMs:round(avg(band(.42,1))),
     lateInN:band(.25,.42).length,lateInMs:round(endIn),lateExN:band(.83,1).length,lateExMs:round(endEx)})
 }
 const fixture=(a,p,r,patch={})=>({seq:77,cycles:1,rr:1000,resp:r,beats:[{av:{paired:true,hasClose:true,off:a,...patch},pv:{paired:true,hasClose:true,off:p}}]});
 let r={amp:1,strain:false,phase:.40,hz:1};
 check(s2Observation(fixture(10,35,r)).stage==='cross','crossing at end inspiration');
 check(s2Observation(fixture(10,35,{...r,phase:.98})).stage==='cross','crossing phase wrap');
 check(s2Observation(fixture(35,20,{...r,phase:.2})).spread===-15,'signed split lost');
 check(s2Observation(fixture(35,35,r)).spread===0,'coincident closures shown as missing');
 for(const e of [{paired:false},{hasClose:false},{off:NaN},{off:1000}])check(s2Observation(fixture(35,40,r,e)).stage==='missing','fabricated pair');
 const steps={amp:1,phase:0,hz:.1,steps:[{sec:0,phase:0,hz:.1},{sec:.1,phase:.01,hz:1}]};
 check(s2Observation(fixture(539,550,steps)).stage==='exp','mid-beat rate change ignored');
 report.markers='real flow edges; missing/nonunique/NaN, overlap, signed order, respiratory boundaries and mid-beat rate edit checked';
 check(report.s3Schedules>=6,'S3 timing untested');
 return report
}
