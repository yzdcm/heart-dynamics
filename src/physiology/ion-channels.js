// AP-clamp teaching layer. Time in ms, voltage in mV, concentrations in mM.
// Weights are illustrative family-specific maxima, not measured densities.
// A missing key means omitted from the sample, not absence of the protein.
// SCN5A fast INa; ICa,L/T; Ito; IKur; IKr; IKs; IK1; If; IKACh.
const ionProfiles={
 sinus: {f:1,cat:1,cal:.86,kr:.92,ks:.56,ach:1},
 av:    {f:.67,cat:.50,cal:.84,kr:.94,ks:.58,ach:1},
 atr:   {na:.82,to:.75,cal:.73,kur:1,kr:.87,ks:.67,k1:.50,ach:.88},
 his:   {na:.95,to:.53,cal:.73,kr:.79,ks:.67,k1:.69,f:.26},
 bundle:{na:.97,to:.56,cal:.73,kr:.79,ks:.67,k1:.69,f:.26},
 pf:    {na:1,to:.74,cal:.68,kr:.75,ks:.64,k1:.55,f:.42},
 sept:  {na:.90,to:.55,cal:1,kr:1,ks:1,k1:1},
 endo:  {na:.90,to:.30,cal:1,kr:1,ks:1,k1:1},
 epi:   {na:.90,to:1,cal:1,kr:1,ks:1,k1:1}
};
const ionSpecies={Na:[1,10,140],K:[1,140,4.5],Ca:[2,.0001,1.8]};
const thermalMV=26.73;
// Goldman-Hodgkin-Katz current per unit permeability, with common F omitted.
// expm1 and a series give a regular limit at 0 mV, including for Ca2+.
function ionGHK(v,species){
 const [z,ci,co]=ionSpecies[species],x=z*v/thermalMV;
 return z*(Math.abs(x)<1e-6?(ci-co)+(ci+co)*x/2+(ci-co)*x*x/12:x*(ci-co*Math.exp(-x))/-Math.expm1(-x))
}
function ionDrive(k,v){
 if(k==='f')return ionGHK(v,'K')+.25*ionGHK(v,'Na');
 return ionGHK(v,k==='na'?'Na':k==='cal'||k==='cat'?'Ca':'K')
}
function ionReverse(k){
 if(k==='f')return thermalMV*Math.log((4.5+.25*140)/(140+.25*10));
 const [z,ci,co]=ionSpecies[k==='na'?'Na':k==='cal'||k==='cat'?'Ca':'K'];
 return thermalMV*Math.log(co/ci)/z
}
// One fixed drawing scale per channel for every site and rate. Different
// channels do not share a common current calibration.
const ionScale={na:94,to:145,cal:4.15,cat:2.35,kr:39,ks:99,k1:10,kur:207,f:48,ach:42};
const ionSig=x=>1/(1+Math.exp(-x));
function ionKinetics(c,m,k){
 const slow=cellProfiles[c.kind].slow,tone=c.kind==='sinus'?m.sa:c.kind==='av'?m.node:(m.sa+m.node)*.5;
 const beta=m.stress,vg=clamp(tone,-.8,1),nodalOrAtr=slow||c.kind==='atr';
 let density=ionProfiles[c.kind][k],power=1,a,h;
 // Each function gives steady state and time constant for a first-order gate.
 switch(k){
 case 'na':
   power=3;
   a=v=>[ionSig((v+43)/5.4),v< -55?.12:.037];
   h=v=>[ionSig(-(v+67)/5.2),v> -45?.32:3.6+6*ionSig((v+75)/4)];
   break;
 case 'to':
   return {density}; // explicit state occupancy below
 case 'cal':
   density*=1+.27*beta-(nodalOrAtr?.15*vg:0);
   a=v=>[ionSig((v+(slow?24:11)+3*beta)/(slow?5.1:5.8)),slow?1.65:.78];
   // Voltage-dependent component only.
   h=v=>[.044+.956*ionSig(-(v+(slow?33:27))/5),v> -35?(slow?48:92):42];
   break;
 case 'cat':
   a=v=>[ionSig((v+48)/4.2),2.9];
   h=v=>[ionSig(-(v+56)/3.9),v> -51?19:57];
   break;
 case 'kr':
   a=v=>[ionSig((v+20)/7),v< -50?72:33];
   h=v=>[ionSig(-(v+19)/10),2.4];
   break;
 case 'ks':
   density*=1+.46*beta;power=2;
   a=v=>[ionSig((v+4+5*beta)/12),v> -30?161-30*beta:92];
   break;
 case 'k1':
   // Fast, voltage-dependent relief of pore block. This is rectification,
   // not a delayed activation gate.
   a=v=>[ionSig(-(v+69)/6.6),0];break;
 case 'kur':
   // Human atrial IKur gating (PMC5425383, Methods). Only the gates
   // are used here. Keep the atlas GHK current and its own AP waveform.
   power=3;
   a=v=>{
     const alpha=.65/(Math.exp(-(v+10)/8.5)+Math.exp(-(v-30)/59));
     const betaA=.65/(2.5+Math.exp((v+82)/17));
     return [ionSig((v+30.3)/9.6),1/(3*(alpha+betaA))]
   };
   h=v=>[ionSig((35-v)/20),800*(2-v/40)];
   return {density,power,a,h,slowH:v=>[ionSig(-(v+5)/5),5800*ionSig((v+80)/11)]};
 case 'f':
   // In latent pacemakers the activation range is more negative.
   a=v=>[ionSig(((slow?-69:-96)+8*beta-(slow?6*vg:0)-v)/7),v< -40?132:5.5];break;
 case 'ach':
   // Vagal activity is an increment over the model's reference setting.
   // The GIRK track reports only the increment above resting activity.
   return {density,power,drive:clamp(vg),a:v=>[ionSig(-(v+28)/14),0]};
 }
 return {a,h,power,density}
}
// Integrate an exponential midpoint gate on a nonuniform grid. Each step
// is affine. Solve its full-beat map x(T)=A*x(0)+B for the periodic x(0).
function ionGate(t,v,rule){
 const n=t.length,b=new Float64Array(n),q=new Float64Array(n);
 let A=1,B=0;
 if(rule(v[0])[1]===0){
   for(let i=0;i<n;i++)b[i]=rule(v[i])[0];
   return b
 }
 for(let i=1;i<n;i++){
   const [inf,tau]=rule((v[i-1]+v[i])*.5);
   q[i]=Math.exp(-(t[i]-t[i-1])/tau);b[i]=inf*(1-q[i]);
   A=q[i]*A;B=q[i]*B+b[i]
 }
 b[0]=B/(1-A);
 for(let i=1;i<n;i++)b[i]+=q[i]*b[i-1];
 return b
}
// Reduced Kv4 scheme, rates per ms. C (rest) <-> P (pre-open closed)
// <-> O. P and O can both feed I, with recovery to P. No physical pore
// plug. This is an illustrative topological model, not a fit to human data.
function kv4Population(t,v){
 const n=t.length,rest=new Float64Array(n),pre=new Float64Array(n),conduct=new Float64Array(n),inactive=new Float64Array(n);
 let C=1,P=0,O=0,I=0;
 const steps=[];
 for(let j=1;j<n;j++){
   const V=(v[j-1]+v[j])/2,dt=t[j]-t[j-1];
   const x=ionSig((V+42)/6),y=ionSig((V+9)/7);
   const cp=1.4*x,pc=.8*(1-x),po=1.14*y,op=.45+.81*(1-y);
   const pi=.025*x+.29*ionSig((V+18)/7),ip=.034*ionSig(-(V+57)/5);
   const oi=.012*y;
   const count=Math.max(1,Math.ceil(dt*Math.max(cp,pc+po+pi,op+oi,ip)/.23));
   steps.push({count,h:dt/count,cp,pc,po,op,pi,ip,oi})
 }
 function record(i){rest[i]=C;pre[i]=P;conduct[i]=O;inactive[i]=I}
 for(let loop=0;loop<32;loop++){
   record(0);
   for(let j=1;j<n;j++){
     const {count,h,cp,pc,po,op,pi,ip,oi}=steps[j-1];
     for(let l=0;l<count;l++){
       const a=h*(cp*C-pc*P),b=h*(po*P-op*O),d=h*(pi*P-ip*I),e=h*oi*O;
       C-=a;P+=a-b-d;O+=b-e;I+=d+e
     }
     record(j)
   }
   if(Math.max(Math.abs(C-rest[0]),Math.abs(P-pre[0]),Math.abs(O-conduct[0]),Math.abs(I-inactive[0]))<1e-11)break
 }
 return {rest,pre,conduct,inactive}
}
// L-type current: slow voltage-dependent availability and a distinct
// influx-dependent CaM feedback variable. Dimensionless local stimulus,
// no inferred [Ca] transient, channel binding stoichiometry or SR model.
function caFeedback(t,v,act,avail,density){
 const stim=v.map((V,i)=>density*act[i]*avail[i]*Math.max(0,-ionDrive('cal',V))/ionScale.cal);

 const g=new Float64Array(t.length);
 let x=1;
 for(let loop=0;loop<20;loop++){
   g[0]=x;
   for(let i=1;i<t.length;i++){
     const drive=(stim[i-1]+stim[i])*.5;
     const close=.049*drive,reset=1/68,k=close+reset;
     x=reset/k+(x-reset/k)*Math.exp(-k*(t[i]-t[i-1]));g[i]=x
   }
   if(Math.abs(g[0]-x)<1e-10)break
 }
 return g
}

function ionSim(c,m){
 const t=[0],v=[c.voltage(0)],rows={};
 function through(stop,step){
   const from=t.at(-1),count=Math.ceil((stop-from)/step);
   for(let i=1;i<=count;i++){
     const u=mix(from,stop,i/count);t.push(u);v.push(c.voltage(u))
   }
 }
 through(3,.0125);through(24,.1);through(c.end,.35);through(c.rr,1);
 for(const k of Object.keys(ionProfiles[c.kind])){
   const {a,h,slowH,power,density,drive}=ionKinetics(c,m,k);
   const pop=k==='to'?kv4Population(t,v):null;
   const act=pop?pop.conduct:ionGate(t,v,a),avail=h?ionGate(t,v,h):null;
   if(slowH){
     const second=ionGate(t,v,slowH);
     for(let i=0;i<t.length;i++)avail[i]*=second[i]
   }
   const cdi=k==='cal'?caFeedback(t,v,act,avail,density):null;
   const n=t.length,perm=new Float64Array(n),cur=new Float64Array(n);
   let pk=0;
   for(let i=0;i<n;i++){
     perm[i]=density*(pop?pop.conduct[i]:act[i]**power*(avail?avail[i]:1)*(cdi?cdi[i]:1)*(drive??1));
     cur[i]=perm[i]*ionDrive(k,v[i])/ionScale[k];
     if(Math.abs(cur[i])>Math.abs(cur[pk]))pk=i
   }
   rows[k]={k,act,avail,pop,cdi,drive,power,perm,cur,density,pk,peak:t[pk],active:Math.abs(cur[pk])>1e-6}
 }
 return {c,t,v,rows}
}
function ionRead(sim,k,u){
 const r=sim.rows[k];if(!r)return null;
 const {t,c}=sim;
 let lo=0,hi=t.length-1;
 while(hi-lo>1){
   const i=(lo+hi)>>1;
   if(t[i]>u)hi=i;else lo=i
 }
 const s=clamp((u-t[lo])/(t[hi]-t[lo])),sample=x=>mix(x[lo],x[hi],s);
 const a=sample(r.act),h=r.avail?sample(r.avail):1,p=sample(r.perm);
 const current=p*ionDrive(k,c.voltage(u))/ionScale[k];
 const open=p/r.density,ca=r.cdi?sample(r.cdi):1;
 // hERG filter availability is conditional on activation. A low filter
 // availability alone must not convert the entire closed pool into I.
 // Interpolate state fractions, not products of interpolated gates.
 const unavailable=i=>r.pop?r.pop.inactive[i]:k==='kr'?r.act[i]*(1-r.avail[i]):
   r.avail?1-r.avail[i]*(r.cdi?.[i]??1):0;
 const i0=unavailable(lo),i1=unavailable(hi),inact=mix(i0,i1,s);
 const pre=r.pop?sample(r.pop.pre):0;
 const block=k==='k1'?1-a:k==='ach'?(r.drive??0)*(1-a):0;
 const shut=Math.max(0,1-open-inact-pre-block);
 const change=(i1-i0)/(t[hi]-t[lo]); // fraction per ms, independent of grid spacing
 return {a,h,p,current,open,inact,pre,block,shut,ca,drive:r.drive,change}
}




