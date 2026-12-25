// A paced, feed-forward activation graph for steady sinus rhythm. All clocks
// use atrial breakthrough (P onset) as zero, including a pre-P sinus discharge.
function normalPath(avIn,nodal,hv,la,lag,stress){
 const exit=18-3*stress;
 const at={sinus:-exit};
 const arrive=(key,parent,delay)=>at[key]=at[parent]+delay;
 arrive('ra','sinus',exit);
 arrive('la','ra',la);
 arrive('av','ra',avIn);
 arrive('his','av',nodal);
 arrive('fork','his',hv-15);
 for(const side of ['l','r']){
   const shift=side==='r'?lag:0;
   arrive(side+'bb','fork',8+shift);
   arrive(side+'pf',side+'bb',4);
   arrive(side+'v',side+'pf',3);
   arrive(side+'Apex',side+'bb',18);
 }
 return at
}
function conduction(opts){
 const {bpm,sym:s,vagus:v,bias,lock,breath}=opts;
 // Illustrative fixed interatrial and interventricular offsets. PR still responds to AV nodal tone.
 const age=opts.adultVariant&&developmentalExamples[opts.adultVariant];
 const la=28-(age?.atrial??0),lag=7;
 const beta=x=>x>0&&opts.betaChronotropy!=null?x*opts.betaChronotropy:x;
 const sp=beta(s),sa=v*(1+.27*bias),node=v*(1-.31*bias),intrinsic=bpm+31*sp-21*sa-6*sp*sa;
 // Only the baseline slider is bounded by 40–160. The model's permitted
 // inputs give positive rates even with maximal vagal stimulation.
 const baseHr=bpm,modulatedHr=Math.round(intrinsic);
 // Apply the educational numerical guard to the additional drug effect,
 // not to a different baseline. When the untreated input is already
 // outside the guard, permit its existing rate (and return toward the
 // interval) instead of creating a discontinuity at zero occupancy.
 // These endpoints are solver safeguards, not physiological cutoffs.
 let lo=32,hi=180;
 if(opts.rxBounds && typeof opts.rxBounds==='object'){
   const s0=beta(opts.rxBounds.sym),sa0=opts.rxBounds.vagus*(1+.27*bias);
   const untreated=Math.round(bpm+31*s0-21*sa0-6*s0*sa0);
   lo=Math.min(lo,untreated);hi=Math.max(hi,untreated)
 }
 const hr=lock?baseHr:opts.rxBounds?clamp(modulatedHr,lo,hi):modulatedHr,rr=60000/hr;
 const rate=(hr-72)/88,stress=s*(1-.21*v);
 const erp=clamp(255-36*rate-32*s+49*node,174,342);
 const avIn=53-6*rate-(age?.atrial??0),hisTime=41-2*rate-(age?.hv??0);
 const nodal=clamp(70-(age?.ah??0)-24*rate-14*stress+22*node+11*Math.exp(-(rr-erp)/60),33,122);
 const at=normalPath(avIn,nodal,hisTime,la,lag,stress);
 const q=at.lv,pr=q-at.ra,rv=at.rv;
 const atrStrength=1+.24*stress-.30*v;
 const aDur=clamp(1-.21*rate-.15*(1-stress)*Math.min(rate,0)-.052*stress+.047*v,.68,1.26);
 const aR=at.ra+31-4*s,aL=at.la+31-4*s;
 const qr=88-(age?.qrs??0)-5*rate+(lag-7)*.29;
 const dScale=Math.min(Math.pow(rr/833,.39),Math.max(.46,(rr+12-q-39)/365));
 const syst=dScale*(1-.061*stress);
 const qt=Math.min(396*Math.pow(rr/1000,.34)*(1-.025*stress),rr-q+13);
 const tStart=q+qr+.195*(qt-qr),tw=tStart+.645*(q+qt-tStart),pe=la+74-(age?.atrial??0)-6*rate,raEnd=74-(age?.atrial??0)-5*rate;
 const septMs=qr*.23;
 // Same effective T components for the ECG projections and recovery overlay.
 const recovery=[[tStart,q+qt,.645],[tStart+4,q+qt-9,.632]];
 // Illustrative atrial recovery windows. Neither AV delay nor QRS onset
 // triggers Ta. The left contribution follows the atrial delay.
 const taStart=raEnd+15,taEnd=Math.min(rr-la-6,taStart+280*clamp((rr/750)**.35,.6,1.18));
 const ta=[[taStart,taEnd,.39],[taStart+la,taEnd+la,.39]];
 const m={ta,recovery,septMs,baseHr,modulatedHr,hr,rr,pr,q,qr,qt,tw,tStart,pe,raEnd,ra:0,la,rv,lv:q,lag,aR,aL,avIn,nodal,hisTime,erp,atrStrength,sa,node,stress,aDur,syst,n:Math.ceil(rr*2),cycles:breath?Math.round(hr/14):1,breath,rate,pa:0,intrinsic};
 m.at=at;m.dt=rr/m.n;m.starts=[at.ra,at.la,q,rv];m.contract=[aR,aL,null,null];m.region=regions(m);return m
}
// Effective regional currents projected onto I, II, V1...V6. Remaining limb leads are derived.
function regions({septMs,q,rv,la,qr,pe,raEnd,recovery,ta}){
 const raP=[.066,.102,.098,.097,.079,.076,.068,.061],laP=[.064,.092,-.091,-.036,.039,.064,.069,.055];
 return [
 [0,raEnd,.52,raP,0],[la,pe,.50,laP,1],
 [...ta[0],raP.map(v=>-.26*v),0],[...ta[1],laP.map(v=>-.26*v),1],
 [q,q+septMs*1.45,.411,[-.103,-.083,.168,.162,.069,-.044,-.105,-.098],2],
 [rv,rv+qr*.52,.395,[-.081,.139,.128,.253,.118,-.019,-.072,-.053],3],
 [q+qr*.15,q+qr*.70,.48,[.94,.97,-.21,-.16,.678,1.16,1.10,.875],2],
 [rv+qr*.15,rv+qr*.77,.52,[-.102,.023,-.38,-.54,-.44,-.152,-.059,-.038],3],
 [q+qr*.29,q+qr*.86,.498,[.166,.215,-.71,-.84,-.505,.03,.197,.173],2],
 [q+qr*.485,q+qr,.404,[-.24,-.311,.012,.017,-.21,-.385,-.299,-.208],2],
 [...recovery[0],[.283,.308,-.19,.176,.361,.37,.323,.244],2],
 [...recovery[1],[-.023,.041,.093,.123,.08,.036,-.006,-.006],3]]
}
function wave(t,a,b,p){
 if(t<=a||t>=b)return 0;
 const y=(t-a)/(b-a);
 return (y<p?smooth(y/p):smooth((1-y)/(1-p)))**1.38
}
// Match the ECG and its chart markers against the true preceding T tail.
function recoveryTime(t,m,prev=m.prev??m){
 const oldT=t+prev.rr,[on,off]=prev.recovery[0];
 return t<m.tStart&&oldT>on&&oldT<off?oldT:t
}
function recoveryPhase(t,[a,b,p]){
 if(t<=a||t>=b)return -1;
 const u=(t-a)/(b-a);
 return u<p?.5*u/p:.5+.5*(u-p)/(1-p)
}
const recoveryColor='#44edcd';
function ecgSample(t,tm,x,side=-1,prev=tm.prev??tm){
 x.fill(0);
 // A live beat can start before the preceding beat's T wave has ended.
 // An independent periodic reference has no predecessor and repeats itself.
 for(const [a,b,p,proj,zone] of tm.region)if(side<0||zone===side){
   const k=wave(t,a,b,p);
   if(k)for(let l=0;l<8;l++)x[l<2?l:l+4]+=k*proj[l]
 }
 for(const [a,b,p,proj,zone] of prev.region)if(b>prev.rr&&(side<0||zone===side)){
   const k=wave(t+prev.rr,a,b,p);
   if(k)for(let l=0;l<8;l++)x[l<2?l:l+4]+=k*proj[l]
 }
 const I=x[0],II=x[1];x[2]=II-I;x[3]=-(I+II)*.5;x[4]=I-II*.5;x[5]=II-I*.5;return x
}
function profiles(tm,zone=-1){
 const n=tm.n,out=leadNames.map(()=>new Float32Array(n)),x=new Float64Array(12);
 for(let i=0;i<n;i++){ecgSample(i*tm.dt,tm,x,zone);for(let j=0;j<12;j++)out[j][i]=x[j]}
 return out
}
// A mechanical pulse belongs to the beat in which it started. A seeded
// beat inherits its predecessor's RR, onset, relaxation and gain until the
// next onset. Only the independent periodic reference wraps within itself.
function atrialAtAge(age,left,m){
 const u=age/(m.aDur*(left?.918:1));
 return u<157?smooth((u/157)**1.53):1-range(u,157,219)
}
function activation(m){
 const {n,dt}=m,drive=[new Float64Array(n),new Float64Array(n)];
 for(let c=0;c<2;c++)for(let i=0;i<n;i++){
   const t=i*dt,before=t<m.contract[c],src=before?(m.prev||m):m;
   const age=t+(before?src.rr:0)-src.contract[c];
   drive[c][i]=age<0?0:atrialAtAge(age,c===1,src)
 }
 return drive
}
// A single, non-recursive snapshot: neither the controller nor its history
// retains a chain of thousands of previous beats. All times are in ms.
function keepBeat(m,seed=false){
 const {rr,n,dt,contract,aDur,syst,splitLoad,atrStrength,lvStrength,rvStrength,
   data,drives,tension,beats,q,cycles,region,recovery,ta}=m;
 return {...(populationExample(m.adultVariant)?{adultVariant:m.adultVariant}:{}),ecCarry:m.ecCarry,rr,n,dt,contract,aDur,syst,splitLoad,atrStrength,lvStrength,rvStrength,
   data,drives,tension,beats,q,cycles,region,recovery,ta,seed,startMs:seed?-rr:m.startMs,seq:seed?-1:m.seq}
}

