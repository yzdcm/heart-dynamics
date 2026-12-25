// Read-only-mode-independent initial conditions and default dynamics checks.
const assert=require('node:assert/strict'),state={dominance:0};
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<=t,[a,b].join(' != '));
const make=(mechanicsMode,scene='rest',auto=true,vent=false,coronaryMode='relative')=>{
 const a={mechanicsMode,scene,auto,vent,respRate:null,effort:65,coronaryMode,hand:{...handDefaults}};
 startExperiment(false,a);return a
};
const periodic=timing({...restDrive,dominance:0});
assert.equal(periodic,timing({...restDrive,dominance:0,mechanicsMode:0}));
assert.equal(bodySim.mechanicsMode,3);
let refs=[];
for(const k of [0,1,2,3]){
 const a=make(k),r=a.rest;
 assert.equal(r.mechanicsMode??0,k);assert.deepEqual(a.ref,bodyValues(r));
 assert.deepEqual(a.start.z,r.endZ);assert.ok(r.residual<=.0003,'reference convergence '+k+': '+r.residual);
 assert.equal(!!r.data.pericardial,!!k);
 const m=solveBeat(a,0);
 near(m.control.arterial,0);near(m.control.filling,0);near(m.control.s,0);near(m.control.v,0);
 const dz=Math.max(...m.endZ.map((x,i)=>Math.abs(x-r.endZ[i])));assert.ok(dz<=.0003);
 const {hr,map,sv,co,edv,ef,tmRA,cvp}=a.ref;
 refs.push({k,residual:r.residual,loops:r.loops,hr,map,sv,co,edv,ef,tmRA,cvp,firstDelta:dz});
}
startExperiment(false,bodySim);assert.equal(bodySim.rest.mechanicsMode,3);
bodySim.mechanicsMode=0;startExperiment(true,bodySim);assert.equal(bodySim.mechanicsMode,3);
const phase=make(3,'rest',true,true);
phase.start.rx=[rxPlateau({...rxEmpty('pin'),rate:rxConstants('pin').cl*.5})];
phase.rxSession={revision:1};
let physical=solveBeat(phase,0);
phase.start=physical.nextBody;
phase.history.push({...physical.hemo,sec:phase.start.sec});
const old=phase.start,oldHistory=phase.history,oldRx=phase.rxSession,oldRef=phase.ref;
const z=old.z.slice(),drugs=structuredClone(old.rx),sec=old.sec,oldPhase=old.phase,prev=old.prev;
for(const k of [2,0,1,3]){
 assert.ok(setMechanicalMode(phase,k));
 assert.equal(phase.start,old);assert.equal(phase.history,oldHistory);assert.equal(phase.rxSession,oldRx);
 assert.deepEqual(phase.start.z,z);assert.deepEqual(phase.start.rx,drugs);assert.equal(phase.start.sec,sec);
 assert.equal(phase.start.phase,oldPhase);assert.equal(phase.start.prev,prev);
 assert.equal(phase.rest.mechanicsMode??0,k);assert.deepEqual(phase.ref,bodyValues(phase.rest));
 const m=solveBeat(phase,0);
 assert.equal(m.startMs,sec*1000);assert.equal(m.seq,old.seq);assert.equal(m.mechanicsMode??0,k);
 near(m.resp.phase,oldPhase);assert.ok(m.rx.sites[0].activation.pin>0)
}
assert.deepEqual(phase.ref,oldRef);
function total(z){return z.slice(0,8).reduce((a,b)=>a+b,0)+(z.length===14?z[12]+z[13]:0)}
let beats=0,err=0,svErr=0,extrap=0,nonComparable=0;
for(const mode of [0,1,2,3])for(const [scene,auto,vent] of [['rest',true,false],['exercise',true,true],['raise',true,true],['deep',false,true],['strain',true,true]])for(const cor of ['relative','auto']){
 const a=make(mode,scene,auto,vent,cor);
 a.start.rx=[rxPlateau({...rxEmpty('pin'),rate:.2*rxConstants('pin').cl})];
 const base=total(a.start.z);
 let end=0;
 for(let i=0;i<26;i++){
   if(i===13)a.start.rx.push(rxPlateau({...rxEmpty('iso'),rate:.3*rxConstants('iso').cl}));
   const m=solveBeat(a,0,true);
   for(const v of Object.values(m.data))assert.ok(v.every(Number.isFinite));
   const e=Math.abs(total(m.endZ)-base);err=Math.max(err,e);assert.ok(e<1e-7);
   if(m.beats[0].comparable){svErr=Math.max(svErr,Math.abs(m.beats[0].volumeError));assert.ok(Math.abs(m.beats[0].volumeError)<1e-6)}
   else nonComparable++;
   if(m.extrapolated)extrap++;
   if(m.data.cExternal)for(let j=0;j<m.n;j+=29)near(m.data.cExternal[j],m.data.thor[j]+(m.data.pericardial?.[j]??0));
   a.start=m.nextBody;beats++
 }
}
console.log(JSON.stringify({refs,beats,maxTotalDrift:err,svErr,extrap,nonComparable}));
