// Educational IV pharmacology. Pure functions run identically in the page and the worker.
// Concentrations in arbitrary units per standardized central volume (U/L*).
// A normalized injection of 1 U raises Cp by 1. Infusion is a rate in U/min.
// Columns: fast & slow half-times in seconds, fast intercept fraction, effect-site
// half-time, competitive binding constants [β1, α1, β2, M2]. 0 means omitted.
// The kinetic shapes, affinity ratios and organ gains are illustrative, not clinical fits.
const rxAgents={
 epi: {t:[19,180,.40,8], k:[.64,1.42,.145,0]},
 ne:  {t:[16,144,.32,6], k:[2.75,.92,0,0]},
 iso: {t:[14,108,.34,5], k:[.39,0,.26,0]},
 phe: {t:[32,300,.43,9], k:[0,.66,0,0]},
 atr: {t:[205,10800,.78,33], k:[0,0,0,.18],block:true},
 pro: {t:[420,12600,.80,47], k:[.19,0,.22,0],block:true}
};
function rxConstants(id){
 const [a,b,f,h]=rxAgents[id].t,ka=Math.LN2/a,kb=Math.LN2/b,ke=Math.LN2/h;
 // From C(t)=D (f exp(-ka t)+(1-f) exp(-kb t)) for Vc=1.
 const k21=f*kb+(1-f)*ka,k10=ka*kb/k21,k12=ka+kb-k21-k10;
 return {ka,kb,ke,f,k10,k12,k21,cl:k10*60}
}
function rxEmpty(id){return {id,fast:0,slow:0,ce:0,rate:0}}
function rxPlateau(x){
 const {ka,kb,f}=rxConstants(x.id),u=x.rate/60;
 const fast=f*u/ka,slow=(1-f)*u/kb;
 return {...x,fast,slow,ce:fast+slow}
}
// Exact constant-input solution of the two-compartment central curve, plus
// dCe/dt = ke (Cp - Ce). No Euler steps, no kinetics tied to frame count.
function rxAdvance(x,dt){
 if(dt===0)return {...x};
 const {ka,kb,ke,f}=rxConstants(x.id),u=x.rate/60;
 const af=f*u/ka,as=(1-f)*u/kb,df=x.fast-af,ds=x.slow-as;
 const ea=Math.exp(-ka*dt),eb=Math.exp(-kb*dt),ee=Math.exp(-ke*dt);
 const integral=(k,y)=>Math.abs(ke-k)<1e-10?ke*dt*ee:ke*(y-ee)/(ke-k);
 return {id:x.id,rate:x.rate,fast:Math.max(0,af+df*ea),slow:Math.max(0,as+ds*eb),
   ce:Math.max(0,x.ce*ee-(af+as)*Math.expm1(-ke*dt)+df*integral(ka,ea)+ds*integral(kb,eb))}
}
function rxEquilibrated(list){
 return !list?.length||list.every(x=>{
  const b=rxPlateau(x),epsilon=.001*Math.max(1,b.ce);
  return Math.abs(x.fast-b.fast)+Math.abs(x.slow-b.slow)<=epsilon&&Math.abs(x.ce-b.ce)<=epsilon
 })
}
function rxPD(list,s,v){
 // The first term is the endogenous agonist. Its tone is distinct from occupancy
 // by an external agonist and from neutral competitive antagonist binding.
 const basal=[.23+.40*s,.18+.16*s,.06,.33+.32*v];
 const sites=basal.map((b,j)=>{
   const native=b/(1-b),weights=list.map(x=>{let k=rxAgents[x.id].k[j];return k?x.ce/k:0});
   const den=1+native+weights.reduce((z,w)=>z+w,0);
   let stim=0,block=0;const share={};
   list.forEach((x,i)=>{
     const frac=share[x.id]=weights[i]/den;
     if(rxAgents[x.id].block)block+=frac;else stim+=frac
   });
   const endo=native/den,active=endo+stim;
   return {rest:b,endo,stim,block,active,free:1/den,share,delta:stim||block?active-b:0}
 });
 const [b1,a1,b2,m2]=sites;
 // Preserve central neural outputs in driveInput. Only post-receptor signals go
 // to the sinus/AV model, myocardium and local electrophysiology.
 const sympathetic=clamp(s+b1.delta/.40,-.58,1.73),vagal=clamp(v+m2.delta/.32,-1.035,1);
 const resistance=clamp(1+1.15*a1.delta-.55*b2.delta,.54,1.90);
 const recruit=110*a1.delta;
 return {sites,sympathetic,vagal,resistance,recruit}
}
function rxCapture(m){
 return {hr:m.hr,map:m.hemo.map,co:m.hemo.co,pr:m.pr,svr:m.hemo.svr}
}
