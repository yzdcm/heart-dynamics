// Educational central-compartment exposure experiment. Pure functions run identically in the page and the worker.
// Concentrations in arbitrary units per standardized central volume (U/L*).
// The reference subject has Vc=1 L*. States store concentrations; rate is amount/min.
// Adult size sensitivity only. No pediatric, disease or patient dosing parameters.
// Columns: fast & slow half-times in seconds, fast intercept fraction, effect-site
// half-time, competitive binding constants [β1, α1, β2, M2]. 0 means omitted.
// Optional eff: efficacy weights by the same four sites (0 = neutral, 1 = full,
// 0<eff<1 = partial agonism). 'block' is the drug class, NOT its efficacy.
// The kinetic shapes, affinities/efficacies and organ gains are illustrative, not clinical fits.
const rxAgents={
 epi: {t:[19,180,.40,8], k:[.64,1.42,.145,0]},
 ne:  {t:[16,144,.32,6], k:[2.75,.92,0,0]},
 iso: {t:[14,108,.34,5], k:[.39,0,.26,0]},
 phe: {t:[32,300,.43,9], k:[0,.66,0,0]},
 atr: {t:[205,10800,.78,33], k:[0,0,0,.18],block:true},
 pro: {t:[420,12600,.80,47], k:[.19,0,.22,0],block:true},
 // New teaching examples: relative selectivity and ISA, NOT measured Ki or
 // human PK/PD constants. The shared central input is an idealized exposure
 // experiment, not an assertion that a real IV formulation exists.
 met: {t:[300,14400,.74,45], k:[.20,0,2.40,0], block:true,eff:[0,0,0,0]},
 esm: {t:[45,540,.72,9],     k:[.20,0,2.40,0], block:true,eff:[0,0,0,0]},
 car: {t:[420,21600,.74,55],k:[.20,.42,.22,0],block:true,eff:[0,0,0,0]},
 pin: {t:[300,14400,.72,40],k:[.24,0,.24,0], block:true,eff:[.30,0,.30,0]},
 ace: {t:[420,18000,.70,48],k:[.24,0,1.80,0], block:true,eff:[.14,0,.14,0]},
 // Research-only β2 tool. Generic artificial exposure clock, no modeled
 // constitutive signaling/inverse agonism; values are not clinical constants.
 ici: {t:[120,1800,.70,20], k:[2.40,0,.04,0], block:true,eff:[0,0,0,0]}
};
// Both compartment volumes scale with preset mass, both clearances with
// mass^0.75. This dilates BOTH disposition half-times by mass^0.25.
// The effect-site equilibration and receptor constants are unchanged.
function rxBodyScale(key){
 if(!key||key==="reference"||key==="olderSedentary"||key==="olderEndurance")return 1;
 const pop=populationExample(key);
 return !pop||pop.age!=null?null:pop.weight/65
}
function rxConstants(id,vc=1){
 const [a,b,f,h]=rxAgents[id].t,tau=vc===1?1:Math.pow(vc,.25),ka=Math.LN2/(a*tau),kb=Math.LN2/(b*tau),ke=Math.LN2/h;
 // C(t)=D/Vc · (f exp(-ka t)+(1-f) exp(-kb t)).
 const k21=f*kb+(1-f)*ka,k10=ka*kb/k21,k12=ka+kb-k21-k10;
 return {ka,kb,ke,f,k10,k12,k21,cl:k10*60*vc,vc,tau}
}
function rxEmpty(id,vc=1){return {id,fast:0,slow:0,ce:0,rate:0,...(vc===1?{}:{pkSize:vc})}}
function rxSizePlan(id,level,key,matchCp=false){
 const vc=rxBodyScale(key);
 if(vc==null)return null;
 const {cl,tau}=rxConstants(id,vc);
 return {vc,cl,tau,delta:matchCp?level:level/vc,amount:matchCp?level*vc:level,rate:cl*level}
}
// Matched Cp∞ is the default in the A/B lab; same-rate comparison is explicit.
// Always rebind a fresh steady arm, never migrate a person's live compartments.
function rxComparePump(x,key,sameRate=false){
 const dest=rxBodyScale(key);
 if(!dest||!x||!Object.hasOwn(rxAgents,x.id)||!Number.isFinite(x.rate)||x.rate<=0)return null;
 const src=x.pkSize??1;if(!Number.isFinite(src)||src<=0)return null;
 const rate=sameRate||src===dest?x.rate:x.rate/rxConstants(x.id,src).cl*rxConstants(x.id,dest).cl;
 const y=rxPlateau({...rxEmpty(x.id,dest),rate});
 return rxAboveCeiling(x.id,y.ce)?null:y
}
const rxDoseCache=new Map();
// Every number here is in dimensionless teaching concentration U/L* (or,
 // for a normalized bolus into 1 L*, U). Never use this for a human dose.
function rxDoseBounds(id){
 if(rxDoseCache.has(id))return rxDoseCache.get(id);
 const a=rxAgents[id],ks=a.k.filter(x=>Number.isFinite(x)&&x>0);
 const {f}=rxConstants(id),unit={...rxEmpty(id),fast:f,slow:1-f};
 // Analytic unit-bolus response sampled densely in log time, not Euler PK.
 // Its peak fraction lets the bolus, not merely the infusion plateau,
 // reach near-saturation at the weakest included binding site.
 let peak=0,lo=Math.min(a.t[0],a.t[1],a.t[3])/1000,hi=Math.max(a.t[0],a.t[1],a.t[3])*20;
 for(let i=0;i<=200;i++){
   const t=lo*Math.pow(hi/lo,i/200);peak=Math.max(peak,rxAdvance(unit,t).ce)
 }
 const min=Number(Math.min(.1,Math.pow(10,Math.floor(Math.log10(Math.min(...ks)*1e-4)))).toPrecision(12));
 const max=Math.max(5,Math.pow(10,Math.ceil(Math.log10(Math.max(5,100*Math.max(...ks)/peak)))));
 const bounds=Object.freeze({min,max,bolusPeak:peak});rxDoseCache.set(id,bounds);return bounds
}
// Central exposure ceiling, not a clinical threshold; allow roundoff at the exact boundary.
function rxAboveCeiling(id,cp){return !Number.isFinite(cp)||cp>rxDoseBounds(id).max*(1+8*Number.EPSILON)}
function rxPresent(x){return !!x&&(x.rate>0||x.fast>0||x.slow>0||x.ce>0)}
function rxExposureEnvelope(x){
 const p=rxPlateau(x);
 // Each central component approaches its own plateau monotonically. Their
 // sum cannot exceed this bound, and Ce is a positive first-order filter.
 return Math.max(x.ce,Math.max(x.fast,p.fast)+Math.max(x.slow,p.slow))
}
function rxDoseAction(list,id,kind,level,key='reference',matchCp=false){
 const vc=rxBodyScale(key);if(vc==null)return {error:'unavailable'};
 if(!Object.hasOwn(rxAgents,id)||!['inject','pump','stop'].includes(kind))return {error:'invalid'};
 const {min,max}=rxDoseBounds(id),d=rxAgents[id];
 if(kind!=='stop'&&(!Number.isFinite(level)||level<min||level>max))return {error:'invalid'};
 if(!Array.isArray(list)||list.length>2||list.some(x=>!x||(x.pkSize??1)!==vc||!Object.hasOwn(rxAgents,x.id)||!['fast','slow','ce','rate'].every(k=>Number.isFinite(x[k])&&x[k]>=0))||new Set(list.map(x=>x.id)).size!==list.length)return {error:'invalid'};
 const live=list.filter(rxPresent);
 if(live.length===2&&!!rxAgents[live[0].id].block===!!rxAgents[live[1].id].block)return {error:'invalid'};
 const old=list.find(x=>x.id===id);
 if(kind==='stop'&&!old?.rate)return {error:'inactive'};
 if(kind!=='stop'&&list.some(x=>x.id!==id&&!!rxAgents[x.id].block===!!d.block&&rxPresent(x)))return {error:'blocked'};
 // Only exact zero states can be replaced. Do not silently discard a low
 // remaining exposure when selecting another drug of the same class.
 const items=list.filter(x=>x.id===id||rxPresent(x)).map(x=>({...x}));
 let x=items.find(q=>q.id===id);
 if(!x){x=rxEmpty(id,vc);items.push(x)}
 if(kind==='inject'){
   const {f}=rxConstants(id,vc),delta=matchCp?level:level/vc;x.fast+=f*delta;x.slow+=(1-f)*delta
 }else x.rate=kind==='stop'?0:level*rxConstants(id,vc).cl;
 const envelope=rxExposureEnvelope(x);
 // Floating-point rounding of an exact upper-limit administration can
 // be a few ulps; never use the old 0.001 absolute allowance.
 if(!Number.isFinite(envelope)||(kind!=='stop'&&rxAboveCeiling(id,envelope)))return {error:'limit'};
 return {items}
}
function rxExtended(list){
 // The release's previous bolus/plateau example range is not a validated
 // physiological range. This flag merely identifies enlarged exposures.
 return !!list?.some(x=>Math.max(x.fast+x.slow,x.ce)>5+1e-9||rxPlateau(x).ce>4+1e-9)
}
function rxPlateau(x){
 const {ka,kb,f}=rxConstants(x.id,x.pkSize??1),u=x.rate/60/(x.pkSize??1);
 const fast=f*u/ka,slow=(1-f)*u/kb;
 return {...x,fast,slow,ce:fast+slow}
}
// Exact constant-input solution of the two-compartment central curve, plus
// dCe/dt = ke (Cp - Ce). No Euler steps, no kinetics tied to frame count.
function rxAdvance(x,dt){
 if(dt===0)return {...x};
 const {ka,kb,ke,f}=rxConstants(x.id,x.pkSize??1),u=x.rate/60/(x.pkSize??1);
 const af=f*u/ka,as=(1-f)*u/kb,df=x.fast-af,ds=x.slow-as;
 const ea=Math.exp(-ka*dt),eb=Math.exp(-kb*dt),ee=Math.exp(-ke*dt);
 const integral=(k,y)=>Math.abs(ke-k)<1e-10?ke*dt*ee:ke*(y-ee)/(ke-k);
 return {...(x.pkSize==null?{}:{pkSize:x.pkSize}),id:x.id,rate:x.rate,fast:Math.max(0,af+df*ea),slow:Math.max(0,as+ds*eb),
   ce:Math.max(0,x.ce*ee-(af+as)*Math.expm1(-ke*dt)+df*integral(ka,ea)+ds*integral(kb,eb))}
}
function rxEquilibrated(list){
 return !list?.length||list.every(x=>{
  const b=rxPlateau(x),epsilon=.001*(b.ce>0?b.ce:rxDoseBounds(x.id).min);
  return Math.abs(x.fast-b.fast)+Math.abs(x.slow-b.slow)<=epsilon&&Math.abs(x.ce-b.ce)<=epsilon
 })
}
function rxEfficacy(id,j){
 const drug=rxAgents[id];
 return drug.k[j]?(drug.eff?.[j]??(drug.block?0:1)):0
}
function rxPD(list,s,v){
 // Endogenous transmitter has efficacy 1. Drug class partitions binding
 // shares, but activation is independently weighted by receptor efficacy.
 const basal=[.23+.40*s,.18+.16*s,.06,.33+.32*v];
 const sites=basal.map((b,j)=>{
   const native=b/(1-b),weights=list.map(x=>{let k=rxAgents[x.id].k[j];return k?x.ce/k:0});
   const den=1+native+weights.reduce((z,w)=>z+w,0);
   let stim=0,block=0,external=0,blockInactive=0;
   const share={},eff={},activation={};
   list.forEach((x,i)=>{
     const frac=share[x.id]=weights[i]/den,epsilon=eff[x.id]=rxEfficacy(x.id,j);
     const contribution=activation[x.id]=frac*epsilon;
     external+=contribution;
     if(rxAgents[x.id].block){block+=frac;blockInactive+=frac*(1-epsilon)}else stim+=frac
   });
   const endo=native/den,active=endo+external;
   // Preserve delta = 0 exactly without exogenous binding, and preserve
   // the original order of arithmetic for full/neutral drugs.
   return {rest:b,endo,stim,block,active,free:1/den,share,delta:stim||block?active-b:0,eff,activation,external,blockInactive}
 });
 const [b1,a1,b2,m2]=sites;
 // Preserve central neural outputs in driveInput. Only post-receptor signals go
 // to the sinus/AV model, myocardium and local electrophysiology.
 const sympathetic=clamp(s+b1.delta/.40,-.58,1.73),vagal=clamp(v+m2.delta/.32,-1.035,1);
 const resistance=clamp(1+1.15*a1.delta-.55*b2.delta,.54,1.90);
 const recruit=110*a1.delta;
 return {sites,sympathetic,vagal,resistance,recruit}
}
function rxCapture(u){
 // The completed beat is already in start.hemo / start.prev: at exact P
 // onset tm is only the predicted next beat; after a mid-beat dose its
 // predecessor has just been committed. PR is Q onset because RA/P is zero.
 const b=u.hemo;
 return {hr:b.hr,map:b.map,co:b.co,pr:u.prev?.q??null,svr:b.svr}
}
