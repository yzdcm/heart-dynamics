'use strict';
// Test the actual packed candidate worker against the immutable previous educational
// candidate and verify model units/competitive binding. This is not a clinical fit.
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),A=require('node:assert/strict');
const [baseline,candidate]=process.argv.slice(2);
if(!baseline||!candidate)throw Error('node tests/rx_extension_gate.cjs PREVIOUS.html CANDIDATE.html');
const expected='5ae416fcda84d28b6bcf36f8170e91b8a6bcc8111b8d90a13a6c5e3e6cb9112c';
const program=`
(()=>{
 const ref=processSolution(simulate(conduction(restDrive)),0),value=bodyValues(ref);
 function make(scene,dom,auto,mech,cor){
  const base=processSolution(simulate(conduction(restDrive)),dom);
  return {scene,auto,mechanicsMode:mech,coronaryMode:cor,vent:true,onset:0,
   hand:{...handDefaults,sym:.14,vagus:.22},effort:65,ref:bodyValues(base),start:
   {z:base.endZ.slice(),prev:keepBeat(base,true),seq:0,sec:0,phase:.2,hemo:bodyValues(base),
   s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1}}
 }
 function infusion(id,dose){return rxPlateau({...rxEmpty(id),rate:dose*rxConstants(id).cl})}
 function bolus(id,dose){const {f}=rxConstants(id);return {...rxEmpty(id),fast:dose*f,slow:dose*(1-f)}}
 function step(a,d,i){
  let response;
  self.postMessage=x=>{response=x};self.onmessage({data:{stamp:i,input:a,dominance:d}});
  if(response?.unavailable||!response?.beat||response.stamp!==i)throw Error('worker unavailable');
  return response
 }
 return {make,infusion,bolus,advance:rxAdvance,pd:rxPD,k:rxConstants,agents:rxAgents,step,solve:solveBeat,profiles,bounds:typeof rxDoseBounds==='function'?rxDoseBounds:null,action:typeof rxDoseAction==='function'?rxDoseAction:null,envelope:typeof rxExposureEnvelope==='function'?rxExposureEnvelope:null,equilibrated:rxEquilibrated}
})()
`;
function open(f){
 const bytes=fs.readFileSync(f),m=bytes.toString('utf8').match(/const beatWorkerSource\s*=\s*("(?:[^"\\]|\\.)*");/);
 A.ok(m,'packed worker absent');
 return {sha:crypto.createHash('sha256').update(bytes).digest('hex'),r:vm.runInNewContext(JSON.parse(m[1])+'\n'+program,{self:{}})};
}
const frozen=open(baseline),compiled=open(candidate);A.equal(frozen.sha,expected,'wrong prior candidate');
const r=compiled.r,old=frozen.r;
const legacy=['epi','ne','iso','phe','atr','pro'],newAgents=['met','esm','car','pin','ace','ici'],ids=[...legacy,...newAgents];
A.deepEqual(Object.keys(r.agents).sort(),ids.sort());
let comparisons=0,bytes=0,beats=0,normalizedChecks=0,allAgentsChecks=0,pairedChecks=0,workerBytes=0,comboBeats=0,extrapolated=0,maxDrift=0;
const close=(actual,want,tol=1e-10,msg='')=>{A.ok(Number.isFinite(actual)&&Number.isFinite(want)&&Math.abs(actual-want)<=tol,msg+' '+actual+' != '+want);normalizedChecks++};
function compare(a,b,tag,full=false){
 if(ArrayBuffer.isView(a)){
  A.equal(a.constructor.name,b?.constructor?.name,tag);A.equal(a.length,b.length,tag);
  const x=Buffer.from(a.buffer,a.byteOffset,a.byteLength),y=Buffer.from(b.buffer,b.byteOffset,b.byteLength);
  A.ok(x.equals(y),tag);
  if(full)workerBytes+=x.length;else bytes+=x.length;return;
 }
 if(a!==null&&typeof a==='object'){
  A.ok(b!==null&&typeof b==='object',tag);
  if(Array.isArray(a))A.equal(a.length,b.length,tag);
  if(full)A.equal(Object.keys(a).length,Object.keys(b).length,tag);
  for(const k of Object.keys(a)){A.ok(Object.hasOwn(b,k),tag+'.'+k);compare(a[k],b[k],tag+'.'+k,full)}
  return
 }
 A.ok(Object.is(a,b),tag+' '+a+' != '+b);comparisons++;
}
function select(x){const m=x.beat;return Object.fromEntries(['hr','rr','pr','qr','qt','hemo','control','driveInput','lvStrength','rvStrength','rx','beats','endZ','data','tension','drives','aperture','progress','coronarySummary','coronaryTone','mechanicsMode','nextBody','extrapolated'].map(k=>[k,m[k]]).concat([['ecg',x.trace]]))}
const scenes=['rest','exercise','stand','raise'];
const cModes=['relative','auto','hyperemic','fixed'];
for(const id of legacy)for(let c=0;c<4;c++){
 const d=c%3,tag=id+'/'+c,a=old.make(scenes[c],d,c%2===0,c,cModes[c]),b=r.make(scenes[c],d,c%2===0,c,cModes[c]);
 const pair=!old.agents[id].block?(c%2?'atr':'pro'):null;
 for(let i=0;i<9;i++){
  // Old inputs include .1, 1 and 4 model units. Exposure changes cannot be hidden
  // by presets/reset or by only testing drug-free beats.
  for(const [api,x] of [[old,a],[r,b]]){
   if(i===1)x.start.rx=[api.bolus(id,.1)];
   if(i===3)x.start.rx=[api.infusion(id,1),...(pair?[api.infusion(pair,.5)]:[])];
   if(i===6)x.start.rx=[api.infusion(id,4)];
   if(i===8)delete x.start.rx;
  }
  const p=old.step(a,d,i),q=r.step(b,d,i);
  compare(select(p),select(q),tag+'/'+i);a.start=p.beat.nextBody;b.start=q.beat.nextBody;beats++;
 }
}
A.equal(beats,216);A.ok(bytes>1000000);
const epsilon=(id,j)=>r.agents[id].k[j]?(r.agents[id].eff?.[j]??(r.agents[id].block?0:1)):0;
function binding(list,s,v){
 const got=r.pd(list,s,v),base=[.23+.40*s,.18+.16*s,.06,.33+.32*v];
 got.sites.forEach((site,j)=>{
  const nat=base[j]/(1-base[j]),w=list.map(x=>r.agents[x.id].k[j]?x.ce/r.agents[x.id].k[j]:0);
  const den=1+nat+w.reduce((x,y)=>x+y,0),endo=nat/den;
  let external=0,stim=0,block=0;
  list.forEach((x,i)=>{
   const frac=w[i]/den,eff=epsilon(x.id,j);
   close(site.share[x.id],frac);close(site.eff[x.id],eff);close(site.activation[x.id],frac*eff);
   external+=frac*eff;
   if(r.agents[x.id].block)block+=frac;else stim+=frac;
  });
  close(site.endo,endo);close(site.free,1/den);close(site.stim,stim);close(site.block,block);
  close(site.free+site.endo+site.stim+site.block,1);
  close(site.external,external);close(site.active,endo+external);close(site.delta,endo+external-base[j]);
  A.ok(site.active>=-1e-12&&site.active<=1+1e-12);
 });
 return got
}
for(const id of ids){
 const v=r.agents[id],{ka,kb,k10,k12,k21,cl}=r.k(id);
 A.ok([ka,kb,k10,k12,k21,cl].every(x=>Number.isFinite(x)&&x>0));
 for(const dose of [.001,.01,.1,1,4,10,20,100]){
  // Internal scale stress. This is NOT a permitted UI dose or recommended dose.
  const x=r.bolus(id,dose),y=r.infusion(id,dose);
  close(x.fast+x.slow,dose,1e-9);close(y.ce,dose,1e-9);close(y.fast+y.slow,dose,1e-9);
  for(const dt of [.001,.6,5,60,180,v.t[1]*55]){
   const z={...x,rate:y.rate,ce:dose*.3},one=r.advance(z,dt),two=r.advance(r.advance(z,dt*.2),dt*.8);
   for(const key of ['fast','slow','ce']){
    A.ok(one[key]>=0);close(one[key],two[key],1e-8)
   }
   binding([one],-.35,.4);binding([one],1.2,-.8);allAgentsChecks++;
  }
 }
}
for(const id of ids.filter(id=>!r.agents[id].block))for(const b of ids.filter(id=>r.agents[id].block))
 for(const dose of [.01,.1,1,4,10])for(const s of [-.35,0,.6,1.2]){binding([r.infusion(id,dose),r.infusion(b,dose/2)],s,.2);pairedChecks++}
for(const id of ['pin','ace']){
 const x=r.infusion(id,1),lo=binding([x],-.35,0).sites[0],hi=binding([x],1.2,0).sites[0];
 A.ok(lo.delta>0&&hi.delta<0&&lo.activation[id]>0&&hi.activation[id]>0,id+' ISA tone crossover');
 const a=binding([r.infusion('iso',1)],.6,0).sites[0],b=binding([r.infusion('iso',1),x],.6,0).sites[0];
 A.ok(b.active<a.active&&b.share.iso<a.share.iso,id+' full agonist competition');
}
for(const id of ['met','esm','ace']){
 const m=binding([r.infusion(id,.2)],0,0).sites;A.ok(m[0].share[id]>m[2].share[id],id+' β1 preference');
 for(const dose of [.2,1,10]){
  const m=binding([r.infusion(id,dose)],0,0).sites;A.ok(m[2].share[id]>0,id+' not absolutely β1-selective');
 }
}
const iciLo=binding([r.infusion('ici',.1)],0,0).sites,iciHi=binding([r.infusion('ici',4)],0,0).sites;
A.ok(iciLo[2].share.ici>iciLo[0].share.ici&&iciHi[0].share.ici>iciLo[0].share.ici&&iciHi[2].share.ici>iciLo[2].share.ici,'ICI beta2 preference not absolute');
const short=r.advance(r.bolus('esm',1),200),long=r.advance(r.bolus('met',1),200);
A.ok(short.fast+short.slow<long.fast+long.slow,'esmolol example must decay faster');
const carvedilol=binding([r.infusion('car',1)],0,0),propranolol=binding([r.infusion('pro',1)],0,0);
A.ok(carvedilol.sites[1].delta<0&&propranolol.sites[1].delta===0);
A.ok(carvedilol.resistance<propranolol.resistance,'combined a1/beta block alters vascular drive');
// Input-domain and accumulated exposure checks use the public page/worker dose function.
let doseCases=0,extremeSamples=0;
const limits=Object.create(null);
for(const id of ids){
 const {min,max,bolusPeak}=r.bounds(id);
 A.ok(min>0&&min<.1&&max>4&&bolusPeak>0&&bolusPeak<1,id+' expanded range');
 const target=r.agents[id],ks=target.k.filter(k=>k>0);
 A.ok(min/Math.min(...ks)<=.000100001&&max*bolusPeak/Math.max(...ks)>=99.99,'near-null and near-saturation example scale');
 limits[id]={min,max};
 const tested=[min,min*1.1,.1,1,4,max/3,max];
 const apply=(list,kind,level,error=null,agent=id)=>{
  const before=JSON.stringify(list),result=r.action(list,agent,kind,level);doseCases++;
  A.equal(JSON.stringify(list),before,'dose planner mutated its input');
  if(error){A.equal(result.error,error,agent+'/'+kind+'/'+String(level));A.ok(!result.items);return}
  A.ok(!result.error&&Array.isArray(result.items),agent+'/'+kind+'/'+String(level)+' '+result.error);
  A.ok(result.items.length<=2);return result.items
 };
 for(const val of [0,-1,-Infinity,Infinity,NaN,min*.9,max*1.001,'0.5',null,undefined]){
  apply([],'inject',val,'invalid');apply([],'pump',val,'invalid')
 }
 apply([],'stop',NaN,'inactive');
  const fake=r.bolus(id,min);apply([fake,{...fake}],'inject',min,'invalid');
  apply([{...fake,ce:NaN}],'inject',min,'invalid');
 const mix=apply([],'pump',min)[0];A.ok(!r.equilibrated([mix]),'tiny initial pumps not at equilibrium');
 A.ok(r.equilibrated([r.infusion(id,min)]));
 for(const scale of tested){
  const shot=apply([],'inject',scale),pump=apply([],'pump',scale);
  close(shot[0].fast+shot[0].slow,scale,1e-8);close(shot[0].ce,0);
  close(pump[0].rate,scale*r.k(id).cl,1e-8);
  const z=r.advance(pump[0],delta(t=>t,target.t)),stopped=apply([z],'stop',NaN)[0];
  close(stopped.rate,0);close(stopped.ce,z.ce);close(stopped.fast,z.fast);close(stopped.slow,z.slow);
  if(scale===max){
   apply(shot,'inject',min,'limit');
   apply(shot,'pump',max,'limit'); // if mixed transient envelope exceeds max
  }
  for(const x of [shot[0],pump[0],stopped])for(const dt of [.1,5,120,target.t[1]*20]){
   const y=r.advance(x,dt);A.ok(r.envelope(y)<=max*(1+1e-12));A.ok(y.ce>=0&&y.fast>=0&&y.slow>=0);extremeSamples++
  }
 }
 const same=ids.find(q=>q!==id&&!!r.agents[q].block===!!target.block),opposite=ids.find(q=>!!r.agents[q].block!==!!target.block);
 const trace=apply([],'inject',min),opp=r.bounds(opposite).min;
 apply(trace,'inject',r.bounds(same).min,'blocked',same);apply(trace,'pump',r.bounds(same).min,'blocked',same);
 const both=apply(trace,'inject',opp,null,opposite);A.equal(both.length,2);
}
// This delay probes a genuine partially distributed infusion, without patient units.
function delta(fn,t){return fn(Math.min(t[0],t[3])*.8)}
const total=z=>z.slice(0,8).reduce((a,b)=>a+b,0)+(z.length===14?z[12]+z[13]:0);
for(const id of ids)for(let k=0;k<4;k++){
 const d=k%3,a=r.make(scenes[k],d,k%2===0,k,'relative');
 for(let i=0;i<8;i++){
  a.coronaryMode=cModes[(i+k)%4];
  const startVol=total(a.start.z);
  if(i===1)a.start.rx=[r.bolus(id,1)];
  if(i===2)a.start.rx=[r.infusion(id,4),...(r.agents[id].block?[r.infusion('iso',.5)]:[r.infusion('pin',.4)])];
  if(i===4)a.start.rx=a.start.rx.map(x=>({...x,rate:0}));
  if(i===6)delete a.start.rx;
  const q=r.step(a,d,i),m=q.beat,sync=r.solve(a,d);
  compare(select({beat:sync,trace:r.profiles(sync)}),select(q),id+'/sync/'+i,true);
  A.equal(m.mechanicsMode||0,k);A.equal(m.coronaryMode||'relative',a.coronaryMode);
  A.ok(m.endZ.every(Number.isFinite));
  A.ok([m.hemo.map,m.hr,m.pr,m.hemo.co,m.hemo.svr].every(Number.isFinite));
  A.equal(!!a.start.rx?.length,!!m.rx);
  maxDrift=Math.max(maxDrift,Math.abs(total(m.endZ)-startVol));
  if(a.start.rx?.length)for(let j=0;j<a.start.rx.length;j++){
   const expect=r.advance(a.start.rx[j],m.rr/1000),actual=m.nextBody.rx[j];compare(expect,actual,id+'/carry',true);
  }
  if(m.extrapolated)extrapolated++;
  a.start=m.nextBody;comboBeats++;
 }
}
A.equal(comboBeats,384);A.ok(workerBytes>1000000);A.ok(maxDrift<1e-8,'whole-volume drift');
console.log(JSON.stringify({previousCandidateSha256:frozen.sha,candidateSha256:compiled.sha,oldBeats:beats,oldArrayBytes:bytes,limits,doseCases,extremeSamples,allAgents:ids,allAgentsChecks,pairedChecks,normalizedChecks,workerComparisonBytes:workerBytes,comboBeats,matchedScalars:comparisons,maxDriftMl:maxDrift,extrapolated},null,2));
