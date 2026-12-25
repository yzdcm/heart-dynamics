// Receptor-specific intrinsic efficacy/ISA assertions. Run via tests/run_rx.py.
// Standalone branch can exercise representative fixtures before the drug catalogue
// branch is merged. In integrated builds, pin/ace are the actual product entries.
const assert=require('node:assert/strict');
let checks=0;
const eq=(a,b,t=1e-12)=>{assert.ok(Number.isFinite(a)&&Math.abs(a-b)<t,String(a)+' != '+b);checks++};
const actualPIN=!!rxAgents.pin,actualACE=!!rxAgents.ace;
rxAgents.pin??={t:[300,1260,.7,24],k:[.24,0,.24,0],eff:[.30,0,.30,0],block:true};
rxAgents.ace??={t:[270,14400,.68,35],k:[.24,0,1.8,0],eff:[.14,0,.14,0],block:true};
rxAgents.fixture??={t:[20,120,.5,7],k:[.3,.41,.59,.9],eff:[.21,.13,.62,.81],block:true};
const exposure=(id,ce)=>({...rxEmpty(id),ce});
const receptorAt=(ids,s,v,j)=>rxPD(ids,s,v).sites[j];
for(const id of Object.keys(rxAgents)){
 for(let j=0;j<4;j++)assert.ok(rxEfficacy(id,j)>=0&&rxEfficacy(id,j)<=1);
 for(const s of [-.35,0,.5,1.2])for(const v of [-.8,0,.85])for(const dose of [0,1e-12,.01,.1,1,4,100,1e8]){
  const m=rxPD([exposure(id,dose)],s,v);
  for(const [j,r] of m.sites.entries()){
   const e=rxEfficacy(id,j),x=r.share[id];
   eq(r.free+r.endo+r.stim+r.block,1);
   eq(r.activation[id],x*e);eq(r.external,x*e);eq(r.active,r.endo+x*e);
   eq(r.delta,x*(e-r.rest));
   eq(r.blockInactive,rxAgents[id].block?x*(1-e):0);
   if(!rxAgents[id].k[j]){eq(r.active,r.rest);eq(x,0)}
   if(dose===0){eq(r.delta,0);eq(x,0)}
   assert.ok(r.active>=0&&r.active<=1+1e-12);
  }
 }
}
for(const id of ['pin','ace','fixture']){
 const low=receptorAt([exposure(id,1)],-.35,0,0);
 const high=receptorAt([exposure(id,1)],1.2,0,0);
 assert.ok(low.delta>0&&high.delta<0,'ISA direction '+id);
 assert.ok(low.block>0&&low.stim===0&&low.activation[id]>0);
 const zeroTone=(rxEfficacy(id,0)-.23)/.4;
 eq(receptorAt([exposure(id,2)],zeroTone,0,0).delta,0);
 eq(receptorAt([exposure(id,1e12)],0,0,0).active,rxEfficacy(id,0),1e-10);
 const full=receptorAt([exposure('iso',3)],0,0,0),paired=receptorAt([exposure('iso',3),exposure(id,3)],0,0,0);
 assert.ok(paired.share.iso<full.share.iso&&paired.active<full.active&&paired.activation[id]>0);
 eq(paired.free+paired.endo+paired.share.iso+paired.share[id],1);
 eq(paired.active,paired.endo+paired.activation.iso+paired.activation[id]);
 eq(paired.blockInactive,paired.share[id]*(1-rxEfficacy(id,0)));
 // Antagonist-class occupancy still holds one class even with partial activity.
 assert.equal(rxAgents[id].block,true)
}
const state={dominance:0},timing=o=>{const m=conduction(o);if(o.mechanicsMode)m.mechanicsMode=o.mechanicsMode;return processSolution(simulate(m),0)};
let beats=0,maxMass=0,maxSv=0,extrap=0;
for(const id of ['pin','ace'])for(const auto of [true,false])for(const mech of [0,3])for(const cor of ['relative','auto']){
 const a={auto,scene:'exercise',effort:50,vent:true,respRate:18,hand:{...handDefaults},mechanicsMode:mech,coronaryMode:cor};
 startExperiment(false,a);
 a.start.rx=[rxPlateau({...rxEmpty(id),rate:rxConstants(id).cl*.5})];
 for(let i=0;i<26;i++){
  if(i===13)a.start.rx.push(rxPlateau({...rxEmpty('iso'),rate:rxConstants('iso').cl*.5}));
  const m=solveBeat(a,0,true);
  const d=m.data, n=m.n;
  if(i===0&&cor!=='relative')assert.ok(m.endZ.length>12);
  const before=a.start.z.slice(0,8),after=m.endZ.slice(0,8);
  // Additional coronary stores are two real blood compartments after 12 states.
  const total=z=>z.slice(0,8).reduce((s,x)=>s+x,0)+(z.length>12?z[12]+z[13]:0);
  // First transition to quantitative beds initializes/splits the stores as
  // documented by the coronary solver; subsequent samples must conserve total.
  const err=Math.abs(total(m.endZ)-total(a.start.z));
  if(i||cor==='relative'){maxMass=Math.max(maxMass,err);assert.ok(err<1e-7,'blood mass '+err)}
  for(const k in d)assert.ok(d[k].every(Number.isFinite),k);
  if(m.beats[0].comparable){maxSv=Math.max(maxSv,Math.abs(m.beats[0].volumeError));assert.ok(Math.abs(m.beats[0].volumeError)<1e-6)}
  if(m.extrapolated)extrap++;
  assert.ok(m.rx.sites[0].activation[id]>0);
  a.start=m.nextBody;beats++;
 }
}
console.log(JSON.stringify({checks,beats,maxMass,maxSv,extrap,actualCatalogue:{pin:actualPIN,ace:actualACE}}));
