const strict=require('node:assert/strict');
let cases=0;
function near(a,b,t=1e-10){strict.ok(Number.isFinite(a)&&Math.abs(a-b)<t,[a,b].join(' vs '));cases++}
const steadyInfusion=(id,level=1)=>rxPlateau({...rxEmpty(id),rate:rxConstants(id).cl*level});
const injection=(id,dose)=>{const {f}=rxConstants(id);return {...rxEmpty(id),fast:f*dose,slow:(1-f)*dose}};
for(const id in rxAgents){
 const {ka,kb,k10,k12,k21,cl}=rxConstants(id);
 for(const n of [k10,k12,k21,cl])strict.ok(n>0);
 near(ka+kb,k10+k12+k21);near(ka*kb,k10*k21);
 for(const dose of [.1,.9,1,2.9,4]){
   const initial=injection(id,dose),inf=steadyInfusion(id,dose);
   near(initial.fast+initial.slow,dose);near(initial.ce,0);
   near(inf.ce,dose);near(inf.ce,inf.fast+inf.slow);
   strict.ok(rxEquilibrated([inf]));strict.ok(!rxEquilibrated([initial]));
   const t=rxAgents[id].t[1]*55;
   const clearing=rxAdvance(initial,t);
   near(clearing.fast+clearing.slow,0); near(clearing.ce,0);
   near(rxAdvance({...rxEmpty(id),rate:inf.rate},t).ce,dose);
   const lag=rxAdvance(initial,.01);
   strict.ok(lag.ce>0&&lag.ce<lag.fast+lag.slow);
   let prev=Infinity;
   for(let dt of [.01,.6,3,30,300,3000,t]){
     const y=rxAdvance(initial,dt);
     const cp=y.slow+y.fast;
     strict.ok(cp<=prev&&cp>=0&&y.ce>=0);prev=cp;
     const mixed={...initial,ce:.73,rate:cl*.42},split=rxAdvance(rxAdvance(mixed,dt*.73),dt*.27),exact=rxAdvance(mixed,dt);
     for(let k of ['fast','slow','ce'])near(split[k],exact[k]);
     const d=rxPD([y],.4,.7);
     for(const [j,site] of d.sites.entries()){
      const e=rxEfficacy(id,j),theta=site.share[id];
      strict.ok(e>=0&&e<=1);
      near(site.endo+site.stim+site.block+site.free,1);
      near(site.endo+site.external,site.active);near(site.stim+site.block,theta);
      near(site.activation[id],theta*e);near(site.delta,theta*(e-site.rest));
     }
   }
 }
}
for(const s of [-.35,0,.6,1.2])for(const v of [-.8,0,.4,.85]){
 let x=rxPD([],s,v);near(x.sympathetic,s);near(x.vagal,v);near(x.resistance,1);near(x.recruit,0);
 for(const a of Object.keys(rxAgents).filter(id=>!rxAgents[id].block))for(const b of Object.keys(rxAgents).filter(id=>rxAgents[id].block)){
  const d=rxPD([steadyInfusion(a),steadyInfusion(b)],s,v);
  for(const r of d.sites){near(r.free+r.endo+r.share[a]+r.share[b],1);near(r.active,r.endo+r.activation[a]+r.activation[b]);near(r.active+r.free+r.share[a]-r.activation[a]+r.share[b]-r.activation[b],1)}
 }
}
for(const j of [0,2]){
 const unopposed=rxPD([steadyInfusion('iso')],0,0).sites[j];
 const blocked=rxPD([steadyInfusion('iso'),steadyInfusion('pro')],0,0).sites[j];
 strict.ok(blocked.active<unopposed.active&&blocked.share.iso<unopposed.share.iso&&blocked.block>0)
}
console.log('Kinetics & receptor identities verified',cases);
const zero=trial(true,null),neA=trial(true,'ne',1),neM=trial(false,'ne',1),atr=trial(true,'atr',1),pro=trial(true,'pro',1),iso=trial(true,'iso',1),phe=trial(true,'phe',1);
const isoP=trial(true,'iso',1,'rest',65,'pro');
const epiLow=trial(false,'epi',.1),epiHigh=trial(false,'epi',4);
const ex=trial(true,null,0,'exercise'),exP=trial(true,'pro',1,'exercise');
const pairs={zero,neA,neM,atr,pro,iso,phe,isoP,epiLow,epiHigh,ex,exP};
for(const [name,m] of Object.entries(pairs)){
 console.log(name,...[m.hr,m.hemo.map,m.hemo.svr,m.hemo.co,m.pr,m.lvStrength,m.control.s,m.control.v].map(v=>v.toFixed(3)),m.extrapolated?'outside':'');
 strict.ok([m.hr,m.hemo.map,m.hemo.co,m.pr,m.hemo.svr,m.lvStrength].every(Number.isFinite));
}
strict.ok(neA.hr<zero.hr&&neM.hr>zero.hr&&neA.hemo.map>zero.hemo.map);
strict.ok(neA.control.v>0&&neM.control.v===0&&neA.pr>zero.pr&&neM.pr<zero.pr);
strict.ok(atr.hr>zero.hr&&atr.pr<zero.pr&&atr.rx.sites[3].block>0);
strict.ok(pro.hr<zero.hr&&pro.lvStrength<zero.lvStrength);
strict.ok(phe.hr<zero.hr&&phe.hemo.svr>zero.hemo.svr);
strict.ok(iso.hr>zero.hr&&iso.hemo.svr<zero.hemo.svr&&isoP.hr<iso.hr);
strict.ok(epiLow.rx.resistance<1&&epiHigh.rx.resistance>1);
strict.ok(exP.hr<ex.hr&&exP.control.s>ex.control.s);
console.log('Closed-loop and manual directional comparisons passed.');
