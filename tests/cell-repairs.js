// Run: node tests/v25.cjs tests/cell-repairs.js
const assert=require('node:assert/strict'),peak=a=>Math.max(...a),valley=a=>Math.min(...a);
const near=(a,b,t,k)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=t,k+': '+a+' vs '+b);
const take=(a,m,t)=>{const x=t/m.dt,i=Math.floor(x);return a[i]+(x-i)*(a[i+1]-a[i])};
const testState=(m)=>{const c=m.ec;
 assert(c.capture);
 assert(c.end.length===24&&c.end.every(Number.isFinite));
 for(const key of ecLabels)assert(c[key].every(Number.isFinite),key);
 assert(c.cai.every(x=>x>0)&&c.sr.every(x=>x>0)&&c.ss.every(x=>x>0));
 for(let i=0;i<m.n;i++)assert(c.strong[i]>=0&&c.weak[i]>=0&&c.strong[i]+c.weak[i]<=1&&c.tn[i]>=0&&c.tn[i]<=1&&c.open[i]>=0&&c.open[i]<=1);
 near(c.err.v,0,1e-9,'charge');near(c.err.ca,0,1e-12,'calcium');
 near(c.istim.reduce((a,b)=>a+b,0)*m.dt,-52,1e-7,'pacing charge');
};
const newRun=(bpm,rx,extra={})=>{const a={auto:false,vent:false,hand:{...handDefaults,bpm,lock:true},effort:65,scene:'rest',mechanicsMode:3,...extra};
 startExperiment(false,a); if(rx)a.start.rx=rx;
 return a
};
const branch=(a,bpm)=>{a.hand.bpm=bpm;return solveBeat(a,0,true)};
const report={reference:[],forks:[],rx:[],refined:[],uncertain:null};
for(const bpm of [40,60,80,100,120,140,160]){
 const m=timing({...restDrive,bpm,lock:true,mechanicsMode:3,dominance:0}),c=m.ec;testState(m);
 assert(m.referenceStatus.converged&&m.referenceStatus.cellResidual<=1,JSON.stringify(m.referenceStatus));
 const h=bodyValues(m),developed=peak(c.force)-valley(c.force),peakAt=c.force.indexOf(peak(c.force))*m.dt-m.q;
 report.reference.push({bpm,developed,peakAt,ca:peak(c.cai),endStress:c.force.at(-1),apd:c.apd,reference:m.referenceStatus,hemo:h});
 if(bpm===80){near(c.apd,307.75,1,'rest APD');near(peak(c.cai),1.067,.02,'rest Ca');near(h.sbp,120.24,1,'rest SBP');near(h.dbp,71.45,1,'rest DBP');near(h.co,6.011,.07,'rest CO')}
 if([40,80,120,160].includes(bpm)){
   const b=ecSolve(m,c.end),fine=ecSolve(m,c.end,8),
      diffs={bpm,V:peak(b.vm)-peak(fine.vm),Ca:100*(peak(b.cai)/peak(fine.cai)-1),stress:100*(peak(b.strong)/peak(fine.strong)-1),APD:b.apd!==null&&fine.apd!==null?b.apd-fine.apd:null};
   assert(Math.abs(diffs.V)<1&&Math.abs(diffs.Ca)<1&&Math.abs(diffs.stress)<1,JSON.stringify(diffs));
   if(diffs.APD!==null)assert(Math.abs(diffs.APD)<1);
   report.refined.push(diffs)
 }
}
// Group-direction constraint for a neutral independently paced healthy-cell
// model, not a pointwise monotonic law for extreme pacing or all patients.
const v=bpm=>report.reference.find(r=>r.bpm===bpm);
assert(v(120).developed>v(80).developed&&v(140).developed>v(60).developed&&v(160).developed>v(60).developed);
assert(v(160).peakAt<v(120).peakAt&&v(120).peakAt<v(80).peakAt);
for(const from of [40,80,160]){
 const a=newRun(from);
 while(a.start.sec<60){const m=solveBeat(a,0,true);testState(m);a.start=m.nextBody}
 const prior=a.start,control=branch(a,from);
 for(const bpm of [40,80,140,160]){
   a.start=prior;const m=branch(a,bpm);testState(m);
   const shared=Math.min(control.q,m.q)-2,errs={vm:0,cai:0,strong:0,force:0};
   for(let t=0;t<shared;t+=2)for(const k in errs)errs[k]=Math.max(errs[k],Math.abs(take(control.ec[k],control,t)-take(m.ec[k],m,t)));
   assert(errs.vm<.06&&errs.cai<.003&&errs.strong<.002&&errs.force<.2,JSON.stringify({from,bpm,errs}));
   const e=prior.prev.ecCarry.end,interval=e[22]+m.q,target=ecFrequency(interval);
   near(m.ec.end[23],target,1e-12,'measured interval');
   near(m.ec.end[22],m.rr-m.q,1e-9,'elapsed since stimulation');
   const expected=target+(e[23]+(e[21]-e[23])*Math.exp(-m.q/ecFrequencyTau)-target)*Math.exp(-(m.rr-m.q)/ecFrequencyTau);
   near(m.ec.end[21],expected,1e-10,'continuous adaptation');
   const av=m.data.av,reopens=[];let preVolume=0;
   for(let i=0;i<m.n&&i*m.dt<m.q;i++){
    preVolume+=av[i]*Math.min(m.dt,m.q-i*m.dt)/1000;
    if(i&&av[i]>0&&av[i-1]===0)reopens.push(i*m.dt)
   }
   if(from===160&&bpm===40){assert(!reopens.length,'new aortic opening before ventricular stimulus');near(preVolume,0,1e-8,'pre-stimulus forward volume')}
   report.forks.push({from,bpm,errs,preVolume,reopens,oldRate:e[21],measuredInterval:interval,target,endRate:m.ec.end[21],comparable:m.beats[0].comparable,hemo:m.hemo});
   // Preserve true electrical/circuit transition through the subsequent slow
   // adjustment; do not demand comparable valve partition on transitional beats.
   a.start=m.nextBody;
   while(a.start.sec<prior.sec+8){const n=solveBeat(a,0,true);testState(n);a.start=n.nextBody}
 }
}
const doses=[['iso',4],['epi',1],['ne',1],['pro',2],['met',2],['esm',2],['car',2],['pin',2],['ace',2],['ici',2],['atr',2],['phe',2],['iso',1,'pro',2],['iso',1,'met',2]];
for(const row of doses){
 let x=rxDoseAction([],row[0],'pump',row[1]);if(row.length===4)x=rxDoseAction(x.items,row[2],'pump',row[3]);assert(!x.error);
 const a=newRun(80,x.items.map(rxPlateau),{auto:true});
 a.hand.lock=false;let rows=[],count=0;
 while(a.start.sec<40){const m=solveBeat(a,0,true);testState(m);a.start=m.nextBody;count++;if(a.start.sec>25)rows.push({hr:m.hr,co:m.hemo.co,ca:peak(m.ec.cai),comparable:m.beats[0].comparable,ext:m.extrapolated})}
 report.rx.push({row,count,ca:[Math.min(...rows.map(r=>r.ca)),Math.max(...rows.map(r=>r.ca))],hr:[Math.min(...rows.map(r=>r.hr)),Math.max(...rows.map(r=>r.hr))],noncomparable:rows.filter(r=>!r.comparable).length,extrapolated:rows.filter(r=>r.ext).length})
}
// Previous counterexample: real high-beta oscillation is not artificially
// damped, and a forced single-beat reference cannot enter a steady comparison.
const iso=rxDoseAction([],'iso','pump',4).items.map(rxPlateau),pd=rxPD(iso,0,0);
const high=timing({...restDrive,bpm:133,sym:pd.sympathetic,vagus:pd.vagal,lock:true,mechanicsMode:3,dominance:0});
assert(high.referenceStatus&&!high.referenceStatus.converged&&!high.referenceStatus.cellConverged,JSON.stringify(high.referenceStatus));
let prev=high.ec.end,peaks=[];
for(let i=0;i<50;i++){const c=ecSolve(high,prev);prev=c.end;peaks.push(peak(c.cai));}
assert(peak(peaks)-valley(peaks)>.5,'do not artificially suppress high-beta calcium oscillation');
report.uncertain={reference:high.referenceStatus,peaks:[valley(peaks),peak(peaks)]};
console.log(JSON.stringify(report,null,2));
