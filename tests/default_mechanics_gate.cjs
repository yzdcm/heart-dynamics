'use strict';
// Tests product initialization with real source and the worker embedded in
// the exact standalone HTML. No person-level measurements or human fitting.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process'),crypto=require('node:crypto'),A=require('node:assert/strict');
const pin='b5386ba6d6747531b7d61c06ac8e9c80a80c2642';
const [rootArg,htmlArg]=process.argv.slice(2);
if(!rootArg||!htmlArg)throw Error('node tests/default_mechanics_gate.cjs REPO CANDIDATE.html');
const root=path.resolve(rootArg),html=path.resolve(htmlArg);
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const frozen=p=>cp.execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),'-C',root,'show',pin+':'+p],{encoding:'utf8',maxBuffer:15e6});
function mainApi(reader){
 const manifest=JSON.parse(reader('manifest.json')),parts=manifest.worker_parts.filter(x=>!x.endsWith('/worker/entry.js'));
 const steady=reader('src/charts/reference-and-steady-state.js').split('function steadyLabel(){')[0];
 const measure=reader('src/charts/hemodynamic-measurements.js').split('const displayFields=')[0];
 const code=parts.map(reader).join('\n')+'\n'+['src/physiology/rest-reference.js','src/physiology/experiment-state.js','src/physiology/commit-body.js','src/audio/respiratory-s2.js','src/audio/phonocardiogram.js'].map(reader).join('\n')+'\n'+steady+'\n'+measure;
 return vm.runInNewContext(code+'\n('+expose.toString()+')()',{self:{},state:{dominance:0},tm:null,document:{hidden:false,querySelector:()=>null}})
}
function expose(){
 return {
  init:()=>{state.dominance=0;startExperiment(true);return bodySim},
  make:(mode,scene='rest',auto=true,vent=false,dom=0,cor='relative',preset=null)=>{
   state.dominance=dom;
   const a={mechanicsMode:mode,coronaryMode:cor,scene,auto,vent,respRate:null,respRateByScene:{},hand:{...handDefaults},effort:65};
   if(preset!==null)a.adultVariant=preset;
   startExperiment(false,a);return a
  },
  rest:(mode,dom=0,extra={})=>timing({...restDrive,dominance:dom,mechanicsMode:mode,...extra}),
  switchMode:typeof setMechanicalMode==='function'?setMechanicalMode:null,
  passive:passivePressure,mechanicalLoads,
  values:bodyValues,solve:solveBeat,profile:profiles,commit:(m,a)=>commitBody(m,null,a),readCycle,heartSounds,s2:s2Observation,
  reserve:corReserve,external:corExternal,flow:corFlowAt,config:corConfig,
  action:rxDoseAction,advance:rxAdvance,plateau:rxPlateau,envelope:rxExposureEnvelope,bounds:rxDoseBounds,agents:rxAgents,
 }
}
function packedApi(file){
 const bytes=fs.readFileSync(file),sha=crypto.createHash('sha256').update(bytes).digest('hex');
 const match=bytes.toString('utf8').match(/const beatWorkerSource\s*=\s*("(?:[^"\\]|\\.)*");/);
 A.ok(match,'no compiled worker');
 return {sha,step:vm.runInNewContext(JSON.parse(match[1])+'\n('+packedStep.toString()+')',{self:{}})}
}
function packedStep(a,dom,i){
 const {prev,...next}=a.start;
 const {rr,dt,n,startMs,cycles,contract,aDur,syst,lus,splitLoad,atrStrength,lvStrength,rvStrength,beats,data,region}=prev;
 const carry={rr,dt,n,startMs,cycles,contract,aDur,syst,lus,splitLoad,atrStrength,lvStrength,rvStrength,beats,region,data:{tv:data.tv,pv:data.pv,mv:data.mv,av:data.av}};
 let response;
 self.postMessage=x=>{response=x};
 self.onmessage({data:{stamp:i,input:{...a,start:{...next,prev:carry}},dominance:dom}});
 if(!response||response.unavailable||response.stamp!==i)throw Error('packed worker failure');
 return response
}
const old=mainApi(frozen),now=mainApi(read),packed=packedApi(html);
const modes=[0,1,2,3],cModes=['relative','fixed','auto','hyperemic'],scenes=['rest','sit','stand','raise','exercise','deep','sleep','strain'];
const report={baselineCommit:pin,candidateSha256:packed.sha,legacyReferenceBeats:0,sharedStateBeats:0,defaultBeats:0,scenarioBeats:0,coronaryBeats:0,drugBeats:0,workerBeats:0,extrapolated:0,incomparable:0,massErrorMl:0,portErrorMl:0,tmRAErrorMmhg:0,workErrorJ:0,vtiChecks:0,soundChecks:0,s2Pairs:0,s2Missing:0,drugCarryChecks:0,maxExposureFraction:0,rest:{},scenarios:{},drug:{},adultPresets:{},notes:[]};
const check=(x,msg)=>A.ok(x,msg),sum=x=>x.reduce((s,v)=>s+v,0);
const near=(a,b,tol,tag)=>{const e=Math.abs(a-b);check(Number.isFinite(a)&&Number.isFinite(b)&&e<=tol,tag+': '+a+' != '+b);return e};
const mass=z=>sum(z.slice(0,8))+(z.length===14?z[12]+z[13]:0);
function objHash(m,trace){
 const hash=crypto.createHash('sha256');
 hash.update(JSON.stringify([m.hr,m.rr,m.pr,m.qr,m.qt,m.hemo,m.control,m.driveInput,m.rx??null,m.beats,m.endZ,m.nextBody.rx??null,m.coronarySummary??null,m.nextBody.coronaryReg??null,m.extrapolated]));
 for(const map of [m.data,m.aperture,m.progress,m.drives,m.tension,trace]){
  if(map)for(const [k,v] of Object.entries(map)){hash.update(k);if(ArrayBuffer.isView(v))hash.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));else hash.update(JSON.stringify(v))}
 }
 return hash.digest('hex')
}
function first(a,mode,dom=0,tag='mode'+mode+'-dom'+dom){
 const r=a.rest,m=now.solve(a,dom,true);
 check((m.mechanicsMode||0)===mode&&!!m.data.pericardial===!!mode,'mode not present '+tag);
 check((r.mechanicsMode||0)===mode,'wrong resting mechanical mode '+tag);
 for(const k of ['map','tmRA','sv','edv','co','ef'])near(a.ref[k],now.values(r)[k],1e-10,'reference '+k);
 for(let i=0;i<12;i++)near(a.start.z[i],r.endZ[i],1e-10,'cold seed '+i);
 check(!!a.start.prev.data.pericardial===!!mode,'previous beat initialized from wrong mode');
 check(r.residual<.0005,'rest convergence residual '+tag);
 near(m.control.arterial,0,1e-12,'first pressure error');near(m.control.filling,0,1e-12,'first filling error');
 near(m.control.s,0,1e-12,'rest sympathetic error');near(m.control.v,0,1e-12,'rest vagal error');
 for(const k of ['map','tmRA','sv','edv','co','ef'])near(m.hemo[k],a.ref[k],.005,'first beat '+k+' '+tag);
 report.rest[tag]={ref:a.ref,first:m.hemo,residual:r.residual,seedDelta:Math.max(...m.endZ.map((v,i)=>Math.abs(v-a.start.z[i])))};
 return m
}
function validate(m,a,tag){
 const d=m.data,h=m.beats[0],dt=m.dt/1000,cor=!!m.coronarySummary,mech=m.mechanicsMode||0;
 check(m.endZ.length===(cor?14:12),tag+' state dimension');
 report.massErrorMl=Math.max(report.massErrorMl,near(mass(m.endZ),mass(a.start.z),1e-8,tag+' closed volume'));
 check(m.endZ.every(Number.isFinite),tag+' state finite');
 for(const k of Object.keys(d))check(d[k].every(Number.isFinite),tag+' sample finite '+k);
 for(const k of ['vra','vla','vrv','vlv'])check(d[k].every(v=>v>0),tag+' chamber volume '+k);
 for(const k of ['av','pv','mv','tv'])check(d[k].every(v=>v>=0),tag+' valve flow');
 report.tmRAErrorMmhg=Math.max(report.tmRAErrorMmhg,near(m.hemo.tmRA,m.hemo.cvp-m.hemo.thor-(mech?sum(d.pericardial)/m.n:0),1e-8,tag+' RA transmural'));
 if(mech){
  check(d.pericardial.every(x=>x>=0&&x<8)&&d.septalShift.every(x=>Math.abs(x)<=12),tag+' mechanics bounds');
  if(!(mech&1))check(d.pericardial.every(x=>x===0),tag+' unexpected pericardial term');
  if(!(mech&2))check(d.septalShift.every(x=>x===0),tag+' unexpected septal term');
 }
 // Recompute the authentic pressure equation at sampled timestamps.
 // Variant only scales LV passive pressure; septal terms remain separate.
 for(let i=0;i<m.n;i+=73){
  const cd=m.load?.cd??1,scale=m.load?.lvPassiveScale??1,pt=d.thor[i],peri=mech?d.pericardial[i]:0;
  const expectedL=now.passive(d.vlv[i],false,cd)*scale+2.45*m.tension[2][i]*(d.vlv[i]-7)+pt+peri+(mech?d.septalLV[i]:0);
  const expectedR=now.passive(d.vrv[i],true,cd)+.407*m.tension[3][i]*(d.vrv[i]-7)+pt+peri+(mech?d.septalRV[i]:0);
  near(d.lv[i],expectedL,1e-9,tag+' LV passive/coupling');
  near(d.rv[i],expectedR,1e-9,tag+' RV passive/coupling')
 }
 const r=now.readCycle(m,0);
 if(h.comparable){
  near(h.lvEDV-h.lvESV,h.av.sum,1e-6,tag+' LV closure');
  near(r.vti,h.av.sum/r.area,1e-9,tag+' VTI mL/cm²');
  near(r.co,h.av.sum*m.hr/1000,1e-9,tag+' CO unit');
  near(r.ef,h.av.sum/h.lvEDV*100,1e-9,tag+' EF');report.vtiChecks++;
 }else{check(r.sv===null&&r.vti===null&&r.co===null,tag+' false stroke measurement');report.incomparable++}
 for(const e of now.heartSounds(m,0)){
  const k=['mv','tv','av','pv'][e.id],v=h[k];
  check(v?.hasClose&&v.events.some(q=>!q.open&&q.local===e.off)&&e.off===v.off&&Number.isFinite(e.amp)&&e.amp>=0,tag+' fabricated sound');report.soundChecks++
 }
 const s2=now.s2(m);
 if(s2.stage==='missing'){check(s2.spread===null,tag+' false S2');report.s2Missing++}
 else{near(s2.spread,h.pv.off-h.av.off,1e-12,tag+' S2 closure');report.s2Pairs++}
 if(cor){
  for(let i=0;i<m.n;i+=29)near(d.cExternal[i],d.thor[i]+(mech?d.pericardial[i]:0),1e-10,tag+' coronary common pressure');
  for(const s of ['L','R']){
   const j=s==='L'?12:13,err=near(m.endZ[j]-d['cStore'+s][0],dt*(sum(d['cArt'+s])-sum(d['cVein'+s])),1e-8,tag+' coronary store '+s);
   report.portErrorMl=Math.max(report.portErrorMl,err);check(d['cStore'+s].every(x=>x>=-1e-10),tag+' coronary storage')
  }
  const ra=near(m.endZ[0]-d.vra[0],dt*(sum(d.rs)+sum(d.cVein)-sum(d.tv)),1e-8,tag+' RA port');
  const ao0=(d.cDriveAo[0]-d.thor[0]*(m.resp?.strain?.95:.35))*1.29*(m.load.ca??1);
  const ao=near(m.endZ[6]-ao0,dt*(sum(d.av)-sum(d.cSystemic)-sum(d.cArtL)-sum(d.cArtR)),1e-8,tag+' Ao port');
  report.portErrorMl=Math.max(report.portErrorMl,ra,ao);
  let work=[0,0];for(let i=0;i<m.n;i++){
   work[0]-=d.lv[i]*((i+1===m.n?m.endZ[5]:d.vlv[i+1])-d.vlv[i]);
   work[1]-=d.rv[i]*((i+1===m.n?m.endZ[1]:d.vrv[i+1])-d.vrv[i])
  }
  report.workErrorJ=Math.max(report.workErrorJ,near(m.coronarySummary.lvWork,work[0]*.000133322,1e-8,tag+' LV work'),near(m.coronarySummary.rvWork,work[1]*.000133322,1e-8,tag+' RV work'));
  near(m.hemo.vr,(sum(d.rs)+sum(d.cVein))*.06/m.n,1e-9,tag+' venous return');
  near(m.coronarySummary.left,60*sum(d.cArtL)/m.n,1e-9,tag+' flow unit');
  check(m.nextBody.coronaryReg.tone>=.14&&m.nextBody.coronaryReg.tone<=2.2,tag+' coronary tone')
 }
 if(a.start.rx?.length){
  check(!!m.rx&&m.nextBody.rx?.length===a.start.rx.length,tag+' drug disappeared');
  for(let i=0;i<a.start.rx.length;i++){
   const x=a.start.rx[i],expected=now.advance(x,m.rr/1000),next=m.nextBody.rx[i];
   check(JSON.stringify(expected)===JSON.stringify(next),tag+' PK carry');
   const frac=now.envelope(next)/now.bounds(x.id).max;check(frac<=1+1e-10,tag+' exposure cap');report.maxExposureFraction=Math.max(report.maxExposureFraction,frac);report.drugCarryChecks++
  }
  check(m.rx.sites.every(s=>Number.isFinite(s.active)&&s.active>=-1e-12&&s.active<=1+1e-12),tag+' receptor activation');
  for(const site of m.rx.sites){
   const expected=a.start.rx.reduce((v,x)=>v+(site.share[x.id]??0)*((site.eff[x.id]??0)-site.rest),0);
   near(site.delta,expected,1e-10,tag+' net partial/competitive direction')
  }
 }else check(!m.rx&&!m.nextBody.rx,tag+' stale drug');
 if(m.extrapolated)report.extrapolated++;
}
function step(a,dom,tag,worker=false){
 let m;
 if(worker){
  m=now.solve(a,dom);const r=packed.step(a,dom,a.start.seq);
  check(objHash(m,now.profile(m))===objHash(r.beat,r.trace),tag+' packed worker differs');report.workerBeats++
 }else m=now.solve(a,dom,true);
 validate(m,a,tag);now.commit(m,a);return m
}
// Adult presets are isolated teaching assumptions. The older sedentary example
// scales only LV passive pressure; trained/reference intentionally share that
// passive scale and must not fabricate independent lifelong physiology.
if(read('src/physiology/experiment-state.js').includes('adultVariant')||read('src/physiology/solve-next-beat.js').includes('adultVariant')){
 console.error('gate: three adult teaching presets');
 const presetIds=['reference','olderSedentary','olderEndurance'],saved=new Map();
 for(const preset of presetIds)for(const mode of [0,3]){
  const a=now.make(mode,'rest',true,false,0,'relative',preset),tag=preset+'/'+mode;
  console.error('adult: '+tag);
  first(a,mode,0,tag);
  const ref=a.ref,refObject=a.rest;
  saved.set(tag,refObject);
  const base=terminal(segment(a,0,'rest',15,'adult '+tag+' rest'));
  const exercise=terminal(segment(a,0,'exercise',25,'adult '+tag+' exercise'));
  check(exercise.hr>base.hr+8&&exercise.co>base.co+.3,'adult exercise direction '+tag);
  a.coronaryMode='auto';
  const linked=step(a,0,'adult '+tag+' coronary',true);
  check(!!linked.coronarySummary,'adult missing quantitative coronary');
  a.start.rx=now.action([], 'iso','pump',.5).items.map(now.plateau);
  a.auto=false;a.hand.sym=0;a.hand.vagus=0;a.scene='rest';
  const direct=step(a,0,'adult '+tag+' adrenergic',true);
  check(direct.rx.sites[0].delta>0&&direct.rx.sympathetic>direct.control.s,'adult direct beta1 direction '+tag);
  report.adultPresets[tag]={rest:ref,exercise,coronaryMlMin:linked.coronarySummary.left+linked.coronarySummary.right,drugHR:direct.hr,lvPassiveScale:direct.load.lvPassiveScale??1};
  const retained=a.start,savedRx=JSON.stringify(retained.rx);
  now.switchMode(a,mode===3?0:3,0);
  check(a.start===retained&&JSON.stringify(a.start.rx)===savedRx&&a.adultVariant===preset,'adult reference switch changed exposure/preset');
  now.switchMode(a,mode,0);check(JSON.stringify(a.ref)===JSON.stringify(ref),'adult mode-specific reference not restored');
  step(a,0,'adult '+tag+' return switch',true);
 }
 for(const mode of [0,3]){
  const a=saved.get('reference/'+mode),b=saved.get('olderSedentary/'+mode),c=saved.get('olderEndurance/'+mode);
  check(a!==b,'adult baseline cache crossed '+mode);
  check(Math.abs(now.values(a).edv-now.values(b).edv)>.01,'adult sedentary model had no effect '+mode);
  check(JSON.stringify(now.values(a))===JSON.stringify(now.values(c)),'equal adult scales fabricated differences '+mode);
  const again=now.make(mode,'rest',true,false,0,'relative','olderSedentary');check(JSON.stringify(again.ref)===JSON.stringify(now.values(b)),'adult ref cache unstable '+mode)
 }
 for(const mode of [0,3]){
  check(report.adultPresets['reference/'+mode].lvPassiveScale===1,'reference scale');
  check(report.adultPresets['olderSedentary/'+mode].lvPassiveScale===1.4,'sedentary scale');
  check(report.adultPresets['olderEndurance/'+mode].lvPassiveScale===1,'endurance scale')
 }
}

console.error('gate: product default and mode-zero controls');
const product=now.init();
check(product.mechanicsMode===3,'PRODUCT DEFAULT IS NOT BOTH MECHANICS');
const startDefault=now.solve(product,0,true);
check(startDefault.mechanicsMode===3&&startDefault.resp?.amp>0,'real default respiration/mechanics');
near(startDefault.control.arterial,0,1e-12,'startup arterial working point');
near(startDefault.control.filling,0,1e-12,'startup filling working point');
product.vent=false;first(product,3);
check(product.ref.hr>=60&&product.ref.hr<=100&&product.ref.map>=70&&product.ref.map<=115&&product.ref.ef>=45&&product.ref.ef<=75&&product.ref.co>=3&&product.ref.co<=9,'illustrative resting-model sanity bounds');
for(let i=0;i<54;i++){step(product,0,'default quiet '+i,i%13===0);report.defaultBeats++}
check(product.track?.ready,'cold rest failed production steady-state criterion');
for(const k of ['hr','map','sv','co','edv','ef'])near(product.start.hemo[k],product.ref[k],k==='hr'?1:.08,'cold steady '+k);
report.rest.defaultSettledAtSec=product.start.sec;
product.mechanicsMode=0;product.start.rx=[now.plateau(now.action([],'ne','pump',.5).items[0])];
const reset=now.init();check(reset.mechanicsMode===3&&(!reset.start.rx?.length)&&reset.start.sec===0,'restore defaults');
for(const mode of modes)for(const dom of [0,1,2])first(now.make(mode,'rest',true,false,dom),mode,dom);
// Explicit old mode 0 initialization and continuation must match frozen path.
for(const scene of scenes)for(const auto of [false,true]){
 if(!auto&&scene==='sleep')continue;
 const dom=scenes.indexOf(scene)%3,p=old.make(0,scene,auto,true,dom),q=now.make(0,scene,auto,true,dom);
 check(JSON.stringify(p.ref)===JSON.stringify(q.ref),'legacy resting reference '+scene);
 for(let i=0;i<9;i++){
  if(i===2){p.start.rx=old.action([],'ne','pump',.5).items;q.start.rx=now.action([],'ne','pump',.5).items}
  if(i===6){delete p.start.rx;delete q.start.rx}
  const x=old.solve(p,dom),y=now.solve(q,dom);
  check(objHash(x,old.profile(x))===objHash(y,now.profile(y)),'legacy mode0 '+scene+'/'+auto+'/'+i);
  p.start=x.nextBody;q.start=y.nextBody;report.legacyReferenceBeats++
 }
}
// Same seed, reference and mask: retain all prior optional mechanics and
// current agent behavior, rather than comparing newly biased rest states.
for(let j=0;j<Object.keys(now.agents).length;j++){
 const id=Object.keys(now.agents)[j],mode=j%4,dom=j%3,cor=cModes[(j+1)%4];
 const a=old.make(0,scenes[j%scenes.length],j%2===0,true,dom,cor),b=now.make(0,scenes[j%scenes.length],j%2===0,true,dom,cor);
 a.mechanicsMode=b.mechanicsMode=mode;
 for(let i=0;i<8;i++){
  if(i===1){a.start.rx=old.action([],id,'inject',.1).items;b.start.rx=now.action([],id,'inject',.1).items}
  if(i===3){a.start.rx=old.action(a.start.rx,id,'pump',4).items;b.start.rx=now.action(b.start.rx,id,'pump',4).items}
  if(i===7){delete a.start.rx;delete b.start.rx}
  const p=old.solve(a,dom),q=now.solve(b,dom);
  check(objHash(p,old.profile(p))===objHash(q,now.profile(q)),'same mode/seed '+id+'/'+i);a.start=p.nextBody;b.start=q.nextBody;report.sharedStateBeats++
 }
}
console.error('gate: eight scene trajectories');
function terminal(rows,t=8){
 const end=rows.at(-1).sec,start=end-t,out={},weights={};
 for(const r of rows){const w=Math.max(0,Math.min(end,r.sec)-Math.max(start,r.sec-r.dt));if(!w)continue;
  for(const k of ['hr','map','sv','co','edv','ef','pap','tmRA'])if(Number.isFinite(r[k])){out[k]=(out[k]??0)+w*r[k];weights[k]=(weights[k]??0)+w}
 }
 for(const k of Object.keys(out))out[k]/=weights[k];return out
}
function segment(a,dom,scene,duration,tag){
 a.scene=scene;a.onset=a.start.sec;a.respRate=null;const end=a.start.sec+duration,rows=[];
 for(let i=0;a.start.sec<end;i++){
  const m=step(a,dom,tag+'/'+i,i===0||i%39===0);rows.push({...m.hemo,dt:m.rr/1000,sec:m.nextBody.sec,s2:now.s2(m)});report.scenarioBeats++
 }
 return rows
}
for(const scene of scenes){
 const a=now.make(3,'rest',true,true,0),base=terminal(segment(a,0,'rest',20,scene+' warm'));
 const stimulus=segment(a,0,scene,30,scene+' stimulus'),late=terminal(stimulus);
 const back=terminal(segment(a,0,'rest',55,scene+' recovery'));
 const earlyMin=Math.min(...stimulus.filter(x=>x.sec<=stimulus[0].sec+12).map(x=>x.map));
 const split=Object.fromEntries(['insp','exp'].map(k=>{const x=stimulus.filter(r=>r.s2.stage===k).map(r=>r.s2.spread);return [k,{n:x.length,meanMs:x.length?sum(x)/x.length:null}]}));
 report.scenarios[scene]={base,late,earlyMinMap:earlyMin,recovery:back,s2SplitByPhase:split};
 if(scene==='exercise')check(late.hr>base.hr+8&&late.co>base.co+.4,'exercise direction');
 if(scene==='raise')check(late.edv>base.edv||late.sv>base.sv,'leg raise filling direction');
 if(scene==='stand')check(earlyMin<base.map&&late.map>earlyMin,'standing transient/regulation');
 if(scene==='sit')check(late.edv<base.edv,'seated filling direction');
 if(scene==='sleep')check(late.hr<base.hr&&late.map<base.map,'quiet sleep direction');
 if(scene==='strain')check(earlyMin<base.map,'strain transient direction');
 if(scene==='deep'||scene==='rest')check(split.insp.n>0&&split.exp.n>0,'both respiratory sound phases sampled');
 near(back.hr,base.hr,8,scene+' recovery HR');near(back.map,base.map,8,scene+' recovery MAP')
}
console.error('gate: three coronary dominance modes and mechanical switches');
for(const dom of [0,1,2])for(const cor of cModes){
 const a=now.make(3,'rest',true,true,dom,cor);
 for(const mode of [3,0,1,2,3]){
  const start=a.start,hist=a.history,sec=start.sec,rx=JSON.stringify(start.rx??[]),oldTrack=a.track;
  now.switchMode(a,mode,dom);
  check(a.start===start&&a.start.sec===sec&&a.history===hist&&JSON.stringify(a.start.rx??[])===rx,'mechanical switch rewrote live history');
  check((a.rest.mechanicsMode||0)===mode,'mechanical switch ref mismatch');
  for(let i=0;i<3;i++){
   const m=step(a,dom,'coupling '+dom+'/'+cor+'/'+mode+'/'+i,i===0);
   if(i===2&&cor!=='relative'){const res=now.reserve(m);check(res&&Number.isFinite(res.total)&&res.total>1,'invalid pressure replay')}
   report.coronaryBeats++
  }
 }
 a.coronaryMode='relative';step(a,dom,'coupling close',true);report.coronaryBeats++
}
console.error('gate: all 12 drugs');
for(const id of Object.keys(now.agents)){
 const counts={beats:0,extrapolated:0},b=now.bounds(id);
 for(let c=0;c<4;c++){
  const auto=c<2,scene=c===1?'exercise':'rest',dom=c%3;
  const a=now.make(3,scene,auto,c!==0,dom,c%2?'auto':'relative');
  if(!auto){a.hand.sym=c===2?-.35:1.2;a.hand.vagus=c===2?.4:-.8}
  const other=now.agents[id].block?'iso':'pin';
  const admin=(drug,kind,level,list=[])=>{const plan=now.action(list,drug,kind,level);check(!!plan.items,'planned action rejected '+id+'/'+drug+'/'+kind);return plan.items};
  for(let i=0;i<14;i++){
   if(i===6||i===7){
    const saved=a.start,history=a.history,session=a.rxSession,rx=JSON.stringify(saved.rx);
    now.switchMode(a,i===6?0:3,dom);
    check(a.start===saved&&a.history===history&&a.rxSession===session&&JSON.stringify(a.start.rx)===rx,'mechanics switch lost active drugs');
   }
   if(i===0)a.start.rx=admin(id,'inject',b.min);
   if(i===2)a.start.rx=admin(id,'pump',.1,a.start.rx);
   if(i===4)a.start.rx=admin(id,'pump',4,a.start.rx);
   if(i===5){a.start.rx=admin(other,'pump',.4,a.start.rx);a.rxSession={origin:a.start.sec,revision:1,events:[],base:a.ref}}
   if(i===7)a.start.rx=admin(id,'stop',NaN,a.start.rx);
   if(i===9){a.start.rx=a.start.rx.filter(x=>x.rate>0).map(now.plateau);check(!a.start.rx.some(x=>x.id===id),'washout stopped agent')}
   if(i===10){delete a.start.rx;a.start.rx=admin(id,'pump',b.max).map(now.plateau)}
   if(i===12)a.start.rx=admin(id,'stop',0,a.start.rx);
   if(i===13)delete a.start.rx;
   const m=step(a,dom,'drug '+id+'/'+c+'/'+i,i===0||i===10||i===12);
   counts.beats++;counts.extrapolated+=+!!m.extrapolated;report.drugBeats++
  }
 }
 report.drug[id]=counts
}

check(report.legacyReferenceBeats===135&&report.sharedStateBeats===96&&report.drugBeats===672,'coverage');
console.log(JSON.stringify(report,null,2));
