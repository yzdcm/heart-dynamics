// Optional mechanical-coupling numerical assertions. Run via python tests/run_rx.py mechanics.js.
const assert=require('node:assert/strict');
const state={dominance:0},timing=o=>{const m=conduction(o);if(o.mechanicsMode)m.mechanicsMode=o.mechanicsMode;return processSolution(simulate(m),state.dominance)};
const mass=z=>z.slice(0,8).reduce((a,b)=>a+b,0);
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,a+' != '+b);
const out=new Float64Array(4);
assert.equal(pericardialLoad(250),0);
assert.ok(pericardialLoad(380)>pericardialLoad(320));
assert.ok(pericardialLoad(10000)<8);
mechanicalLoads(2,40,110,40,110,20,100,1,.5,.5,out);
assert.ok(out[1]>0&&out[2]<0&&out[3]>0);
const deltaL=out[2];
mechanicalLoads(2,40,110,40,110,40,100,1,.5,.5,out);
assert.ok(out[2]>deltaL);  // Higher RV pressure impedes LV free-wall expansion.
mechanicalLoads(2,40,110,40,110,60,60,1,.5,.5,out);
close(out[1],0);
const sceneList=['rest','stand','sit','raise','exercise','deep','strain','sleep'];
const make=(mode=0,scene='rest',auto=true,vent=true)=>{
 const a={mechanicsMode:mode,scene,auto,vent,respRate:null,hand:{...handDefaults,lock:!auto,bpm:80},effort:65};
 startExperiment(false,a);return a
};
const src=make(0);
const off=solveBeat(src,0,true);
const all=solveBeat({...src,mechanicsMode:3},0,true);
const both=all.data;
close(both.ra[0]-off.data.ra[0],both.pericardial[0]);
close(both.la[0]-off.data.la[0],both.pericardial[0]);
close(both.lv[0]-off.data.lv[0],both.pericardial[0]+both.septalLV[0]);
close(both.rv[0]-off.data.rv[0],both.pericardial[0]+both.septalRV[0]);
assert.notEqual(both.av.reduce((a,b)=>a+b,0),off.data.av.reduce((a,b)=>a+b,0));
assert.equal(off.data.pericardial,undefined);
const turnedBack=solveBeat({...src,mechanicsMode:0},0,true);
assert.deepEqual(turnedBack,off); // Same exact inputs, not a promise to rewind history.
let beats=0,maxMass=0,maxSv=0,invalid=0,nonComparable=0;
const stats={};
function run(a,seconds,key,drug=null){
 let minRA=Infinity,maxPeri=0,maxShift=0,minCO=Infinity,maxCO=0,minP=Infinity,maxMap=-Infinity,first;
 if(drug){
  a.start.rx=[{...rxEmpty(drug),rate:.5*rxConstants(drug).cl}].map(rxPlateau)
 }
 const baseMass=mass(a.start.z);
 while(a.start.sec<seconds){
   const m=solveBeat(a,state.dominance,true);const d=m.data;
   for(const key of Object.keys(d))assert.ok(d[key].every(Number.isFinite),key);
   for(const k of ['tv','mv','av','pv'])assert.ok(d[k].every(x=>x>=0),k);
   const error=Math.abs(mass(m.endZ)-baseMass);maxMass=Math.max(maxMass,error);
   assert.ok(error<1e-7,'mass: '+error);
   if(m.beats[0].comparable){maxSv=Math.max(maxSv,Math.abs(m.beats[0].volumeError));assert.ok(Math.abs(m.beats[0].volumeError)<1e-6)}
   else nonComparable++;
   if(m.extrapolated)invalid++;
   if(a.mechanicsMode){
     const mean=k=>d[k].reduce((s,x)=>s+x,0)/m.n;
     close(m.hemo.tmRA,m.hemo.cvp-m.hemo.thor-mean('pericardial'));
     assert.ok(d.pericardial.every(x=>x>=0&&x<8));
     assert.ok(d.septalShift.every(x=>Math.abs(x)<=12));
     if(!(a.mechanicsMode&1))assert.ok(d.pericardial.every(x=>x===0));
     if(!(a.mechanicsMode&2))assert.ok(d.septalShift.every(x=>x===0));
     maxPeri=Math.max(maxPeri,...d.pericardial);
     maxShift=Math.max(maxShift,...d.septalShift.map(Math.abs));
   }
   minRA=Math.min(minRA,m.hemo.tmRA);
   if(Number.isFinite(m.hemo.co)){minCO=Math.min(minCO,m.hemo.co);maxCO=Math.max(maxCO,m.hemo.co)}
   minP=Math.min(minP,m.hemo.map);maxMap=Math.max(maxMap,m.hemo.map);
   a.start=m.nextBody;beats++;first??=m.hemo.co;
 }
 stats[key]={minRA:+minRA.toFixed(2),maxPeri:+maxPeri.toFixed(3),maxShift:+maxShift.toFixed(3),minCO:+minCO.toFixed(2),maxCO:+maxCO.toFixed(2),minMAP:+minP.toFixed(1),maxMAP:+maxMap.toFixed(1),firstCO:first}
}
for(const mode of [0,1,2,3])for(const auto of [true,false])for(const scene of sceneList){
 if(!auto&&scene==='sleep')continue;run(make(mode,scene,auto),20,mode+' '+auto+' '+scene)
}
for(const drug of Object.keys(rxAgents))for(const auto of [false,true])run(make(3,'rest',auto,false),20,'drug '+drug+' '+auto,drug)
console.log(JSON.stringify({beats,maxMass,maxSv,invalid,nonComparable,stats}));
