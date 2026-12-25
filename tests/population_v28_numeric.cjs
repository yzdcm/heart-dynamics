'use strict';
// Pure-kernel reproducibility: node tests/population_v27_numeric.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const current=JSON.parse(read('manifest.json')).worker_parts.slice(0,-1).map(read).join('\n');
const old=JSON.parse(read('心脏动力学-V2.7.html').match(/const beatWorkerSource=("(?:\\.|[^"\\])*");/)[1]);
const ext=['src/physiology/rest-reference.js','src/physiology/experiment-state.js','src/physiology/commit-body.js','src/charts/reference-and-steady-state.js','src/layout/adult-variants.js'].map(read).join('\n');
function opts(key,mode=3){return {adultVariant:key,mechanicsMode:mode,scene:'rest',effort:65,auto:true,vent:false,hand:{...handDefaults},coronaryMode:'relative'}}
function total(z){return z.slice(0,8).reduce((a,b)=>a+b,0)+(z[12]??0)+(z[13]??0)}
function digest(m){
 const d=crypto.createHash('sha256'),arr=x=>{if(ArrayBuffer.isView(x))d.update(Buffer.from(x.buffer,x.byteOffset,x.byteLength));else if(x&&typeof x==='object')for(const y of Object.values(x))arr(y)};
 for(const x of [m.data,m.aperture,m.progress,m.drives,m.tension,m.ec,m.ecCarry])arr(x);
 d.update(JSON.stringify([m.endZ,m.beats,m.hemo,m.residual,m.syst,m.resistance]));
 return d.digest('hex')
}
function legacy(){
 const stats={};for(const key of ['reference','olderSedentary','olderEndurance'])for(const mode of [0,3]){
  const a=opts(key,mode),r=conduction({...restDrive});applyAdultVariant(r,key);if(mode)r.mechanicsMode=mode;
  const m=processSolution(simulate(r),0);a.ref=bodyValues(m);
  a.start={z:m.endZ,prev:keepBeat(m,true),seq:0,sec:0,phase:0,hemo:a.ref,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1};
  a.onset=0;const rows=[digest(m)];
  for(let i=0;i<8;i++){
   a.vent=i>0;if(i===3){a.scene='stand';a.onset=a.start.sec}
   if(i===4){a.coronaryMode='auto';a.start.rx=[{...rxEmpty('iso'),ce:.2,fast:.1,slow:.1,rate:.005}]}
   const beat=solveBeat(a,0);rows.push(digest(beat));a.start=beat.nextBody
  }stats[key+'/'+mode]=rows
 }return JSON.stringify(stats)
}
function measure(){
 const results={},nom={schoolChild:[84,18,.84,81.10,33.93,47.17,3.96],adolescent:[73,14,.92,115.57,45.72,69.86,5.10],
  smallerAdult:[80,14,1,111.48,46.28,65.20,5.22],tallerAdult:[80,14,1,148.68,61.73,86.96,6.96]};
 const near=(x,y,t,msg)=>assert.ok(Math.abs(x-y)<t,msg+' '+x+' vs '+y);
 let conservation=0,accounting=0,beats=0,comparisons=0;
 for(const [key,v] of Object.entries(nom)){
  const a=opts(key);startExperiment(false,a);
  const p=populationExample(key),h=a.ref,bsa=Math.sqrt(p.stature*p.weight/3600);
  assert.ok(a.rest.referenceStatus.converged);assert.equal(h.hr,v[0]);assert.equal(respiratoryHz(a)*60,v[1]);assert.equal(p.pressure,v[2]);
  near(h.edv,v[3],.02,'edv');near(h.esv,v[4],.02,'esv');near(h.sv,v[5],.02,'sv');near(h.co,v[6],.02,'co');
  const q=a.rest.beats[0];results[key]={bsa,hr:h.hr,breaths:v[1],LVEDV:h.edv,LVESV:h.esv,LVSV:h.sv,LVEF:h.ef,
   RVEDV:q.vrvMax,RVESV:q.vrvMin,RVSV:h.rvsv,CO:h.co,CI:h.co/bsa,SVI:h.sv/bsa,SBP:h.sbp,DBP:h.dbp,MAP:h.map};
  near(h.edv-h.esv,h.sv,1e-8,'sv');near(h.sv,h.rvsv,.001,'matched sides at steady rest');
  const stock=total(a.start.z),maps=[];
  for(let i=0;i<38;i++){
   if(i===1)a.vent=true;
   if(i===6){a.scene='stand';a.onset=a.start.sec}
   if(i===11){a.scene='exercise';a.effort=60;a.onset=a.start.sec}
   if(i===19){a.scene='rest';a.onset=a.start.sec;a.coronaryMode='auto'}
   if(i===27){a.mechanicsMode=0;setMechanicalReference(a);a.coronaryMode='fixed'}
   if(i===31){a.coronaryMode='relative';a.auto=false;a.hand={...handDefaults,bpm:v[0],recruit:20}}
   if(i===3&&p.age!=null)a.start.rx=[{...rxEmpty('iso'),ce:4,fast:1,slow:.4,rate:.1}];
   const m=solveBeat(a,i>=23?1:0);beats++;
   assert.ok(m.endZ.every(Number.isFinite));assert.ok(Number.isFinite(m.hemo.map));
   if(p.age!=null)assert.ok(!m.rx&&!m.coronarySummary&&!m.nextBody.rx);
   else if(i===23){const r=corReserve(m);assert.ok(r.total>1&&r.basal.every(x=>x>0));comparisons++}
   conservation=Math.max(conservation,Math.abs(total(m.endZ)-stock));maps.push(m.hemo.map);
   if(m.beats[0].comparable)accounting=Math.max(accounting,Math.abs(m.hemo.sv-(m.hemo.edv-m.hemo.esv)));
   a.start=m.nextBody
  }
  assert.ok(Math.max(...maps)-Math.min(...maps)>3,'must respond dynamically');
  const fresh=opts(key);startExperiment(false,fresh);
  if(p.age!=null){
   fresh.start.rx=[{...rxEmpty('iso'),rate:.001}];assert.equal(steadyTrial(fresh),null);
   delete fresh.start.rx;fresh.coronaryMode='fixed';assert.equal(steadyTrial(fresh),null)
  }
 }
 near(results.smallerAdult.CI,results.tallerAdult.CI,1e-10,'size-only CI invariance');
 assert.ok(results.schoolChild.LVEDV<results.adolescent.LVEDV&&results.tallerAdult.LVEDV>results.smallerAdult.LVEDV);
 assert.ok(conservation<1e-7&&accounting<1e-7);
 return JSON.stringify({results,beats,coronaryAdultReplays:comparisons,maxClosedVolumeError:conservation,
  maxSVAccountingError:accounting,unchangedV27BeatFingerprints:54})
}
const common=[opts,total,digest,legacy].map(f=>f.toString()).join('\n');
function context(s){const c=vm.createContext({self:{},crypto,Buffer,assert,state:{dominance:0}});vm.runInContext(s+'\n'+common,c);return c}
const baseline=context(old),live=context(current);
assert.equal(vm.runInContext('legacy()',live),vm.runInContext('legacy()',baseline),'V2.7 adult numerical path changed');
vm.runInContext(ext+'\n'+measure.toString(),live);
console.log(vm.runInContext('measure()',live));
