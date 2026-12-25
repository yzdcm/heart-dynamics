// Representative adult working myocyte. Reimplemented from the published mathematical
// formulation of ten Tusscher & Panfilov, AJP 2006 (doi:10.1152/ajpheart.00109.2006).
// Reduced TP06: [Na]i/[K]i clamped, free calcium dynamic, rapid buffers + kinetic
// troponin, adjustable beta drive. This is NOT a clinical implementation of TP06.
// Time ms; voltage mV; currents pA/pF = mV/ms; compartment concentrations mM.
// The ECG activation graph supplies the stimulus time, never the voltage waveform.
const ecF=96485.3415,ecRT=8314.472*310/ecF,ecNa=7.67,ecK=138.3,ecKo=5.4,ecNao=140,ecCao=2;
const ecENa=ecRT*Math.log(ecNao/ecNa),ecEK=ecRT*Math.log(ecKo/ecK),ecEKs=ecRT*Math.log((ecKo+.03*ecNao)/(ecK+.03*ecNa));
const ecVc=.016404,ecVss=.00005468,ecVsr=.001094,ecCap=.185,ecQ=ecCap/(2*ecF);
const ecTable=new Array(4801);
// Voltage-only coefficients on a 0.05 mV mesh. Rates are evaluated at 310 K.
// Exact exponential relaxation for frozen gating coefficients (Rush–Larsen).
function ecRow(i){
 const V=i*.05-140,exp=Math.exp,s=x=>1/(1+exp(-x)),sq=x=>x*x;
 const inact=s(-(V+71.55)/7.43)**2;
 let ah=0,bh=0,aj=0,bj=0;
 if(V< -40){
  ah=.057*exp(-(V+80)/6.8);bh=2.7*exp(.079*V)+310000*exp(.3485*V);
  aj=(-25428*exp(.2444*V)-6.948e-6*exp(-.04391*V))*(V+37.78)*s(-.311*(V+79.23));
  bj=.02424*exp(-.01052*V)*s(.1378*(V+40.14))
 }else{
  bh=.77/.13*s((V+10.66)/11.1);bj=.6*exp(.057*V)*s(.1*(V+32))
 }
 const U=V-ecEK,k1a=.1*s(-.06*(U-200)),k1b=(3*exp(.0002*(U+100))+exp(.1*(U-10)))*s(.5*U);
 const ghk=2*(V-15)/ecRT,ghkFac=.0000398*2*ecF*(Math.abs(ghk)<1e-8?1:ghk/Math.expm1(ghk));
 const nx=1000/((87.5**3+ecNao**3)*(1.38+ecCao)*(1+.1*exp(-.65*V/ecRT)));
 const a=[
  s((V+56.86)/9.03)**2,1/(s((V+60)/5)*(.1*s(-(V+35)/5)+.1*s(-(V-50)/200))),
  inact,ah+bh,inact,aj+bj,
  s((V+26)/7),1/(450*s((V+45)/10)*6*s(-(V+30)/11.5)),
  s(-(V+88)/24),1/(3*s((V+60)/20)*1.12*s(-(V-60)/20)),
  s((V+5)/14),1/(1400/Math.sqrt(1+exp((5-V)/6))*s((35-V)/15)+80),
  s((V-20)/6),1/(9.5*exp(-sq(V+40)/1800)+.8),
  s(-(V+20)/5),1/(85*exp(-sq(V+45)/320)+5*s(-(V-20)/5)+3),
  s((V+8)/7.5),1/((1.4*s((V+35)/13)+.25)*1.4*s(-(V+5)/5)+s((V-50)/20)),
  s(-(V+20)/7),1/(1102.5*exp(-sq(V+27)/225)+200*s((V-13)/10)+180*s(-(V+30)/10)+20),
  .67*s(-(V+35)/7)+.33,1/(562*exp(-sq(V+27)/240)+31*s((V-25)/10)+80*s(-(V+30)/10)),
  5.405*k1a/(k1a+k1b),.0146*s((V-25)/5.98),
  2.724*(ecKo/(ecKo+1))*(ecNa/(ecNa+40))/(1+.1245*exp(-.1*V/ecRT)+.0353*exp(-V/ecRT)),
  nx*exp(.35*V/ecRT)*ecNa**3*ecCao,nx*exp(-.65*V/ecRT)*ecNao**3*2.5,
  ghkFac*.25*exp(ghk),ghkFac*ecCao
 ];
 return ecTable[i]=a
}
function ecFree(total,buffer,k){
 const a=total-buffer-k;
 return .5*(a+Math.sqrt(a*a+4*k*total))
}
const ecTotal=(c,b,k)=>c+b*c/(c+k);
// State indices 0..10: m,h,j,Xr1,Xr2,Xs,r,s,d,f,f2. 11 fCass, 12 R',
// 13 V, 14..16 free Ca in cytosol, dyadic subspace and SR, 17 CaTnC,
// 18 permissive thin filament fraction, 19 weak and 20 strong cross-bridges.
// 21 adapted frequency drive, 22 elapsed time since the preceding ventricular
// stimulus (ms), 23 target frequency drive from the last completed interval.
// The additional three pacing-memory variables are not ionic concentrations.
const ecInitial=[.00172,.7444,.7045,.00621,.4712,.0095,2.42e-8,.999998,.00003373,.7888,.9755,.9953,.9073,-85.23,.000126,.00036,3.64,.16,.001,.001,.001];
const ecLabels='vm cai ss sr tn open weak strong force ina ical ito ikr iks ik1 inak incx ibna ibca ipca ipk inet istim rel up'.split(' ');
const ecCurrents=['ina','ical','ito','ikr','iks','ik1','inak','incx','ibna','ibca','ipca','ipk'];
const ecFrequency=ms=>clamp((60000/ms-80)/80,-.45,1.25);
// Effective frequency-dependent recruitment/relaxation adapts after measured
// pacing intervals, not the future RR setting. The 1.5 s time constant is a
// teaching assumption, not a measured molecular CaMKII/phosphorylation rate.
const ecFrequencyTau=1500;
function ecInitialState(m,previous){
 const y=new Float64Array(24);
 y.set(previous||ecInitial);
 if(!previous||previous.length<24){
   const rate=ecFrequency(m.rr);
   y[21]=rate;y[22]=m.rr-m.q;y[23]=rate
 }
 return y
}
// Unit-aware one-cycle residual: retain the established Vm/SR tolerances and
// test every other propagated state, including the stimulus-history variables.
const ecTolerance=[...Array(13).fill(1e-6),.001,1e-8,1e-8,1e-6,1e-5,1e-5,1e-5,1e-5,1e-6,.001,1e-6];
function ecStateResidual(a,b){
 let result=0;
 for(let i=0;i<ecTolerance.length;i++){
   const d=Math.abs(a[i]-b[i])/ecTolerance[i];
   if(!Number.isFinite(d))return Infinity;
   result=Math.max(result,d)
 }
 return result
}
// One substep updates every current, voltage and calcium compartment together.
// No prescribed APD, Ca peak, twitch envelope or per-beat normalization.
function ecIntegrate(m,y,ec,refine=1){
 const n=m.n,dt=m.dt,stimIndex=Math.floor(m.q/dt),steps=2*refine,upsteps=24*refine;
 const beta=clamp(m.stress,-.58,1.75);
 const gCal=1+.28*beta,kup=.00025/(1+.15*beta),kt=.00065*(1+.08*beta),relax=m.ecRelax||1;
 let rate=y[21],target=y[23];
 const nextRate=ecFrequency(y[22]+m.q),rateAlpha=-Math.expm1(-dt/ecFrequencyTau);
 let gKs,pump,crossRate,sens,relaxRate,lastRate=NaN;
 // The surviving normal human ventricular twitch generally potentiates as
 // pacing accelerates, with faster contraction/relaxation (Mulieri 1992,
 // PMID 1572031; Chung 2019, PMID 31347914). Remove the excessive low-rate
 // sensitization and high-rate desensitization. The effective cycling factor
 // describes recruitment under changing activation, not measured maximal Ktr.
 // These gains are phenomenological; do not force monotonicity or scale force.
 const rateCoefficients=()=>{
   gKs=1+.64*beta+.28*rate;
   pump=.006375*(1+.26*beta+.13*rate);
   crossRate=1+.21*beta+.30*Math.min(rate,0)+1.5*Math.max(rate,0);
   sens=.280+.065*Math.min(rate,0)+.100*Math.max(rate,0);
   relaxRate=relax*(1+.4*Math.max(rate,0));
   lastRate=rate
 };
 let ca=y[14],ss=y[15],sr=y[16],v=y[13],tn=y[17],op=y[18],w=y[19],b=y[20];
 let tc=ecTotal(ca,.13,.001),ts=ecTotal(ss,.4,.00025),tr=ecTotal(sr,10,.3);
 const mass0=(tc+.07*tn)*ecVc+ts*ecVss+tr*ecVsr,v0=v;
 let influx=0,charge=0,maxdv=0,minV=v,peak=-200,upAt=0,apd=null;
 const accum=new Float64Array(16);
 for(let i=0;i<n;i++){
   if(rate!==lastRate)rateCoefficients();
   const stim=i-stimIndex,fast=stim>=0&&stim*dt<6.5,ns=fast?upsteps:rate<-.30?steps+refine:steps,h=dt/ns;
   // Deposit the 1 ms pulse by temporal overlap, independently of the output grid.
   if(ec){
    ec.vm[i]=v;ec.cai[i]=ca*1000;ec.ss[i]=ss*1000;ec.sr[i]=sr;ec.tn[i]=tn;
    ec.open[i]=op;ec.weak[i]=w;ec.strong[i]=b;ec.force[i]=b;
    accum.fill(0)
   }
   if(i===stimIndex)minV=v;
   for(let j=0;j<ns;j++){
    const t0=i*dt+j*h;
    const st=fast?-52*clamp((Math.min(t0+h,m.q+1)-Math.max(t0,m.q))/h):0;
    const k=Math.max(0,Math.min(4800,Math.round((v+140)*20))),p=ecTable[k]||ecRow(k);
    for(let q=0;q<11;q++)y[q]+=(p[q*2]-y[q])*(1-Math.exp(-h*p[2*q+1]));
    const fc=1/(1+400*ss*ss);
    y[11]+=(.6*fc+.4-y[11])*(1-Math.exp(-h/(80*fc+2)));
    const ena=v-ecENa,ek=v-ecEK,eca=v-.5*ecRT*Math.log(ecCao/ca);
    const ina=14.838*y[0]*y[0]*y[0]*y[1]*y[2]*ena;
    const ical=gCal*y[8]*y[9]*y[10]*y[11]*(p[27]*ss-p[28]);
    const ito=.294*y[6]*y[7]*ek,ikr=.153*y[3]*y[4]*ek,iks=.392*gKs*y[5]*y[5]*(v-ecEKs);
    const ik1=p[22]*ek,ipk=p[23]*ek,inak=p[24],incx=p[25]-p[26]*ca;
    const ibna=.00029*ena,ibca=.000592*eca,ipca=.1238*ca/(ca+.0005);
    const ion=ina+ical+ito+ikr+iks+ik1+inak+incx+ibna+ibca+ipca+ipk;
    const dv=-(ion+st);v+=h*dv;charge+=h*(ion+st);
    // CICR via junctional Ca and luminal control of RyR availability.
    const ksr=2.5-1.5/(1+2.25/(sr*sr)),a=.15*ss*ss/ksr;
    y[12]+=(.005*(1-y[12])-.045*ksr*ss*y[12])*h;
    const rel=.102*(a*y[12]/(.06+a))*(sr-ss),leak=.00036*(sr-ca);
    const up=pump*ca*ca/(ca*ca+kup*kup),transfer=.0038*(ss-ca);
    const caCurrent=ibca+ipca-2*incx;
    const dtn=h*70*(ca*(1-tn)-kt*tn)/(1+h*70*(ca+kt));
    // Buffered totals are integrated conservatively. Bound TnC consumes cytosolic
    // Ca; release, leak, uptake and subspace diffusion cancel across volumes.
    tr+=h*(up-rel-leak);
    ts+=h*((rel*ecVsr-ical*ecQ)/ecVss-transfer*ecVc/ecVss);
    tc+=h*((leak-up)*ecVsr/ecVc+transfer-caCurrent*ecQ/ecVc)-.07*dtn;
    influx-=h*ecQ*(ical+caCurrent);tn+=dtn;
    ca=ecFree(tc,.13,.001);ss=ecFree(ts,.4,.00025);sr=ecFree(tr,10,.3);
    // CaTnC -> cooperative regulatory units -> weak/strong cycling.
    const u=tn/sens,u2=u*u,u4=u2*u2,u8=u4*u4,u14=u8*u4*u2,perm=u14/(1+u14);
    op+=(perm-op)*h*crossRate/(perm>op?16:18/relaxRate);
    const bind=(.01098+.01098*b)*op*(1-w-b),stroke=.0222*op*w,unhook=(.004+.04*(1-op))*w;
    const detach=(.002+.083*(1-op)**3*relaxRate)*b;
    w+=h*crossRate*(bind-stroke-unhook);b+=h*crossRate*(stroke-detach);
    if(ec){
     const z=accum;
     z[0]+=ina;z[1]+=ical;z[2]+=ito;z[3]+=ikr;z[4]+=iks;z[5]+=ik1;z[6]+=inak;z[7]+=incx;
     z[8]+=ibna;z[9]+=ibca;z[10]+=ipca;z[11]+=ipk;z[12]+=ion;z[13]+=st;z[14]+=rel;z[15]+=up;
     const t=(i+(j+1)/ns)*dt;
     if(stim>=0){
      if(fast&&dv>maxdv){maxdv=dv;upAt=t}
      if(v>peak)peak=v;
      if(apd===null&&peak>0&&v<minV+.1*(peak-minV))apd=t-upAt
     }
    }
   }
   if(ec)for(let l=0;l<16;l++)ec[ecLabels[l+9]][i]=accum[l]/ns;
   // Hold the established rate drive before the ventricular stimulus. Change
   // its target only after the actual scheduled stimulus, including its
   // fractional position on the output grid. The state itself is continuous.
   if(i===stimIndex){
     const before=clamp(m.q-i*dt,0,dt);
     if(rate!==target)rate+=(target-rate)*(-Math.expm1(-before/ecFrequencyTau));
     target=nextRate;
     if(rate!==target)rate+=(target-rate)*(-Math.expm1(-(dt-before)/ecFrequencyTau))
   }else if(rate!==target)rate+=(target-rate)*rateAlpha
 }
 y[13]=v;y[14]=ca;y[15]=ss;y[16]=sr;y[17]=tn;y[18]=op;y[19]=w;y[20]=b;
 y[21]=rate;y[22]=m.rr-m.q;y[23]=target;
 if(ec){
  ec.apd=apd;ec.peak=peak;ec.rest=minV;ec.upstrokeTime=upAt;ec.dv=maxdv;ec.capture=peak>0&&maxdv>50;
  ec.err={v:v-v0+charge,ca:(tc+.07*tn)*ecVc+ts*ecVss+tr*ecVsr-mass0-influx};
  ec.end=y
 }
}
function ecSolve(m,previous=null,refine=1){
 const y=ecInitialState(m,previous);
 // Independent references must demonstrate one-period convergence; a bounded
 // iteration budget is not convergence. Never discard real alternation in a
 // live beat, nor claim that a sampled member of an oscillation is periodic.
 let paced=0,residual=Infinity,settled=0;
 const snapshot=previous?null:new Float64Array(y.length);
 if(snapshot)for(;paced<150;){
    snapshot.set(y);
   ecIntegrate(m,y,null,refine);paced++;
    residual=ecStateResidual(y,snapshot);
    settled=residual<=1?settled+1:0;
    if(paced>=16&&settled>=2)break
 }
 const out={};for(const k of ecLabels)out[k]=new Float64Array(m.n);
 if(snapshot)snapshot.set(y);
 ecIntegrate(m,y,out,refine);out.paced=paced;
 if(snapshot){
   const saved=ecStateResidual(y,snapshot);
   out.reference={converged:settled>=2&&saved<=1&&out.capture,residual:Math.max(residual,saved),beats:paced}
 }
 return out
}


// Cell -> active stress -> operating elastance. The reference stress fixes a
// SINGLE conversion for the model, shared across all rates, loads and drugs.
// Actual force is never rescaled to make the beat reach a target pressure.
const ecRefStress=110,ecRefStrong=.730;
function ecAttach(m){
 const c=m.ec=ecSolve(m,m.prev?.ecCarry?.end);
 const scale=(m.ecInotropy??1)*(1+.31*m.stress)*ecRefStress/ecRefStrong;

 const before=m.prev?.ecCarry,span=Math.ceil(44/m.dt);
 const scale0=before?.scale??scale;
 for(let i=0;i<m.n;i++)c.force[i]=(scale0+(scale-scale0)*range(i*m.dt,0,m.q))*c.strong[i];
 const sample=t=>{
  if(t<0&&before){
    if(t>-before.dt)return c.force[0]+(-t/before.dt)*(before.tail.at(-1)-c.force[0]);
    return at(before.tail,clamp(before.tail.length+t/before.dt,0,before.tail.length-1))
   }
  return at(c.force,(t<0?t+m.rr:t)/m.dt)
 };
 // Activation reaches the RV later. A small load-dependent dispersion of the
 // mechanical response preserves respiratory splitting, without prescribing valves.
 const split=m.splitLoad||0,delays=[3+Math.max(-split,0),m.lag+Math.max(split,0)];
 c.delay=delays;
 m.ecCarry={end:c.end,dt:m.dt,tail:c.force.slice(-span),scale,delays};
 const result=[];
 for(let side=0;side<2;side++){
  const a=new Float64Array(m.n),d=delays[side],peakSearch=Math.min(m.rr,m.q+340);
  const onset=side?m.lag:3,prior=before?.delays?.[side]??d;
  let peak=0,pk=0;
  for(let i=0;i<m.n;i++){
    const t=i*m.dt;
    // Preserve the tail across P. Load dispersion influences late force,
    // not the order of initial activation.
    const delay=prior+(onset-prior)*range(t,0,m.q)+(d-onset)*range(t,m.q+55,m.q+166);
    a[i]=sample(t-delay)/ecRefStress;
    if(t>=m.q&&t<peakSearch&&a[i]>peak){peak=a[i];pk=i}
  }
  // Mark the first 1% of this twitch above the post-activation minimum.
  let foot=Math.min(pk,Math.round((m.q+onset)/m.dt));
  for(let i=foot;i<pk;i++)if(a[i]<a[foot])foot=i;
  const threshold=a[foot]+.01*(peak-a[foot]);
  while(foot<pk&&a[foot]<threshold)foot++;
  m.contract[side+2]=peak>0?foot*m.dt:null;
  // Only display quantities are normalized. Keep the pressure input intact.
  result.push(a);
  if(!side){
    c.peakStress=peak*ecRefStress;
    let p=pk;
    while(p<m.n&&a[p]>.9*peak)p++;
    const begin=p;while(p<m.n&&a[p]>.1*peak)p++;
    c.relax=p<m.n&&peak>0?(p-begin)*m.dt:null
  }
  if(side)m.rvStrength=peak;else m.lvStrength=peak
 }
 return result
}

