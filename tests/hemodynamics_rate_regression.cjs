
'use strict';
// Independent coupled-circulation review of K01/K02. All inputs are synthetic.
// Usage: node tests/hemodynamics_rate_regression.cjs CANDIDATE.html [--gate]
// The report-only default is usable on the historical failing baseline.
const fs=require('fs'),assert=require('assert/strict'),path=require('path'),crypto=require('crypto');
const file=process.argv[2];
if(!file)throw Error('provide a built HTML');
const blob=fs.readFileSync(path.resolve(file)),source=JSON.parse(blob.toString('utf8').match(/const beatWorkerSource=("(?:[^"\\]|\\.)*")\s*;/)[1]);
const report=new Function('assert','const self={};\n'+source+'\nreturn ('+verify.toString()+')()')(assert);
report.sha256=crypto.createHash('sha256').update(blob).digest('hex');
console.log(JSON.stringify(report,null,2));
if(process.argv.includes('--gate'))assert(report.pass,'independent K01/K02 regression gate');
function verify(){
 const sum=x=>x.reduce((a,b)=>a+b,0),mass=z=>sum(z.slice(0,8))+(z[12]||0)+(z[13]||0),max=a=>Math.max(...a),min=a=>Math.min(...a);
 const report={tests:{},rates:[],switches:[],scenes:[],beats:0,samples:0,maxMassError:0,maxCompartmentError:0,finite:true,nonnegative:true};
 function ref(bpm=80){
   const m=conduction({...restDrive,bpm,lock:true});m.mechanicsMode=3;
   return processSolution(simulate(m),0)
 }
 function actual(m,bpm,opts={}){
   const hemo=bodyValues(m);
   return {scene:'rest',mechanicsMode:3,effort:65,vent:false,auto:false,onset:0,...opts,
      hand:{...handDefaults,bpm,lock:true,...opts.hand},ref:hemo,start:{z:m.endZ,prev:keepBeat(m,true),seq:0,sec:0,phase:0,hemo,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1}}
 }
 function check(m,a){
   report.beats++;report.samples+=m.n;
   const drift=Math.abs(mass(m.endZ)-mass(a.start.z));report.maxMassError=Math.max(report.maxMassError,drift);
   const b=m.data,dt=m.dt/1000,check=(xs,k)=>{if(!xs.every(Number.isFinite))report.finite=false;if(k&&!xs.every(x=>x>=-1e-12))report.nonnegative=false};
   check(m.endZ,false);for(const k in b)check(b[k],['vra','vla','vrv','vlv','cStoreL','cStoreR'].includes(k));
   const q=m.data;
   for(const [k,i,I,O] of [['vra',0,'rs','tv'],['vrv',1,'tv','pv'],['vla',4,'rp','mv'],['vlv',5,'mv','av']]){
    for(let j=0;j<m.n;j++){
     const e=(j===m.n-1?m.endZ[i]:q[k][j+1])-q[k][j]-dt*(q[I][j]-q[O][j]+(i===0?q.cVein?.[j]||0:0));
     report.maxCompartmentError=Math.max(report.maxCompartmentError,Math.abs(e))
    }
   }
   if(b.cStoreL){
    for(const [i,k] of ['L','R'].entries()){
      const residual=m.endZ[12+i]-b['cStore'+k][0]-dt*(sum(b['cArt'+k])-sum(b['cVein'+k]));
      report.maxCompartmentError=Math.max(report.maxCompartmentError,Math.abs(residual))
    }
   }
 }
 function saveBeat(m,a){check(m,a);a.start=m.nextBody}
 function short(m){const h=m.hemo,c=m.ec,b=m.data;return {HR:m.hr,CO:h.co,SV:h.sv,RVSV:h.rvsv,MAP:h.map,SBP:h.sbp,DBP:h.dbp,CVP:h.cvp,LAP:h.lap,mPAP:h.pap,EF:h.ef,IVRT:h.ivrt,ET:h.lvEt,APD90:c.apd,peakCa:max(c.cai),peakStress:max(c.force),developedStress:max(c.force)-min(c.force),capture:c.capture,extrapolated:m.extrapolated,AoMl:sum(b.av)*m.dt/1000,PAMl:sum(b.pv)*m.dt/1000,rvMaxP:max(b.rv),RVminV:min(b.vrv),RVmaxV:max(b.vrv),cor:m.coronarySummary??null}}
 const R={};for(const rate of [40,60,80,100,120,140,160]){
   R[rate]=ref(rate);const m=R[rate],h=short({...m,hemo:bodyValues(m)});
   report.rates.push({...h,rate,paced:m.ec.paced??null,vmMin:min(m.ec.vm),vmMax:max(m.ec.vm),strongMax:max(m.ec.strong)});
 }
 const get=(x,t,dt)=>{const u=t/dt,lo=Math.floor(u),hi=Math.min(x.length-1,lo+1);return x[lo]+(x[hi]-x[lo])*(u-lo)};
 for(const lo of [40,60,80,100,120,160]){
   const a=actual(R[lo],lo);for(let k=0;k<10;k++)saveBeat(solveBeat(a,0,true),a);
   for(const hi of [40,60,80,100,120,160]){
     if(lo===hi)continue;
     const baseline=solveBeat(a,0,true),changed={...a,hand:{...a.hand,bpm:hi}},m=solveBeat(changed,0,true);
     // Match the actual historical state, then compare at the same elapsed
     // time. Leave >2 output steps before the earlier next ventricular
     // stimulus, so grid interpolation cannot include a stimulated endpoint.
     const end=Math.min(baseline.q,m.q)-2*Math.max(baseline.dt,m.dt),pre={};
     for(const k of ['vm','cai','strong','force']){
       let d=0;
       for(let t=0;t<end;t+=.5)d=Math.max(d,Math.abs(get(baseline.ec[k],t,baseline.dt)-get(m.ec[k],t,m.dt)))
       pre[k]=d
     }
     const preOpen=z=>z.beats[0].av.events.filter(e=>e.open&&e.local<z.q).map(e=>e.local);
     const oldEvents=preOpen(baseline),newEvents=preOpen(m);const row={from:lo,to:hi,priorStimulusAt:a.start.prev.q,priorRR:a.start.prev.rr,nextStimulusAt:m.q,referenceNextStimulusAt:baseline.q,comparisonUntil:end,pre,newPreAV:oldEvents.length?newEvents.filter(t=>!oldEvents.some(s=>Math.abs(s-t)<=Math.max(m.dt,baseline.dt)*2)):newEvents,unchangedAV:oldEvents,changedAV:newEvents,first:short(m),reference:short(baseline),post:[]};
     saveBeat(m,changed);for(let k=0;k<8;k++){const x=solveBeat(changed,0,true);row.post.push(short(x));saveBeat(x,changed)}
     report.switches.push(row);
   }
 }
 for(const [name,opts] of Object.entries({rest:{auto:true,vent:true},stand:{auto:true,vent:true,scene:'stand'},raise:{auto:true,vent:true,scene:'raise'},exercise:{auto:true,vent:true,scene:'exercise'},sleep:{auto:true,vent:true,scene:'sleep'},deep:{auto:true,vent:true,scene:'deep'},strain:{auto:true,vent:true,scene:'strain'},corRest:{auto:true,vent:true,coronaryMode:'auto'},corExercise:{auto:true,vent:true,scene:'exercise',coronaryMode:'auto'},pvrLow:{hand:{pvr:.7}},pvrHigh:{hand:{pvr:1.45}},relaxLow:{hand:{relax:.8}},relaxHigh:{hand:{relax:1.3}},strong:{hand:{inotropy:1.3}},weak:{hand:{inotropy:.75}},extreme:{vent:true,scene:'deep',coronaryMode:'hyperemic',hand:{bpm:160,svr:1.4,pvr:1.45,cd:.75,ca:.7,recruit:-110,inotropy:.75,relax:.8}}})){
   const a=actual(R[80],80,opts),rows=[];
   let missing=0;
   while(a.start.sec<50){
     const m=solveBeat(a,0,true);if(!m.hemo.comparable)missing++;saveBeat(m,a);
     if(a.start.sec>=34)rows.push(short(m));
   }
   const means=Object.fromEntries(Object.keys(rows[0]).filter(k=>typeof rows[0][k]==='number').map(k=>[k,rows.some(x=>x[k]===null||!Number.isFinite(x[k]))?null:sum(rows.map(x=>x[k]))/rows.length]));
   if(rows[0].cor)for(const k of ['left','right','target','tone'])means['cor_'+k]=sum(rows.map(x=>x.cor[k]))/rows.length;
   report.scenes.push({name,missing,means});
 }
 // Compare actual discrete cell traces, not clinical patient limits. Numerical
 // interpolation tolerances below permit small output-grid differences; no
 // user-specific calibration, and high-rate force may plateau or decrease.
 const rate=r=>report.rates.find(x=>x.rate===r).developedStress;
 const scene=name=>report.scenes.find(x=>x.name===name).means;
 const tests=report.tests;
 tests.preStimulusHistory=report.switches.every(x=>x.pre.vm<=.15&&x.pre.cai<=.008&&x.pre.strong<=.004&&x.pre.force<=.6);
 tests.noSpuriousLowRateReopening=report.switches.filter(x=>x.from===160&&x.to===40).every(x=>!x.newPreAV.length);
 tests.usableFrequencyTrend=rate(120)>rate(60)&&rate(140)>rate(60)&&(rate(120)+rate(140)+rate(160))/3>rate(60);
 tests.nonnegativeFinite=report.finite&&report.nonnegative;
 tests.massClosure=report.maxMassError<1e-8&&report.maxCompartmentError<1e-8;
 tests.postureDirection=scene('rest').CO>scene('stand').CO&&scene('raise').CO>scene('rest').CO;
 tests.exerciseDirection=scene('exercise').CO>scene('rest').CO&&scene('exercise').mPAP>scene('rest').mPAP;
 tests.pvrDirection=scene('pvrHigh').mPAP>scene('pvrLow').mPAP&&scene('pvrHigh').CO<scene('pvrLow').CO;
 tests.relaxationDirection=scene('relaxHigh').IVRT<scene('relaxLow').IVRT;
 tests.inotropyDirection=scene('strong').SV>scene('weak').SV;
 tests.corDemandDirection=scene('corExercise').cor_left+scene('corExercise').cor_right>scene('corRest').cor_left+scene('corRest').cor_right;
 // No hard clinical acceptance range is assigned to rapid-rate forward volume:
 // report all actual windows, catch nulls, and leave true loading/overlap effects.
 report.pass=Object.values(tests).every(Boolean);
 return report
}
