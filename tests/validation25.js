// Run with node tests/v25.cjs tests/validation25.js
const assert=require('node:assert/strict'), report={};
function close(x,t,what){assert(Number.isFinite(x)&&Math.abs(x)<t,what+' '+x)}
function peak(a){return Math.max(...a)}
function tpeak(a,m){return a.indexOf(peak(a))*m.dt}
const error={voltage:0,charge:0,calcium:0,lv:0,rv:0,volume:0,carry:0};
function track(k,x){error[k]=Math.max(error[k],Math.abs(x))}
let beats=0,samples=0,transientNoncomparable=0;
function check(m,seed){
 const c=m.ec,b=m.beats[0],d=m.data,l=m.load,dt=m.dt;
 assert(c.capture&&m.contract[2]<m.contract[3],JSON.stringify([m.seq,m.hr,c.capture,b.comparable,m.contract,m.q]));
 // Abrupt rate changes may carry a genuinely long preceding twitch into the
 // next P window. Do not manufacture a comparable EDV/ESV/SV partition.
 // Keep every transition in the state, mass and pressure checks below.
 if(!b.comparable){
   transientNoncomparable++;
   assert(m.extrapolated&&[m.hemo.edv,m.hemo.esv,m.hemo.sv,m.hemo.co,m.hemo.ef].every(x=>x===null),JSON.stringify([m.seq,m.hr,m.hemo]));
 }
 assert(c.end.every(Number.isFinite)&&m.endZ.every(Number.isFinite));
 assert(c.paced===0);
 for(const key of ecLabels)assert(c[key] instanceof Float64Array&&c[key].length===m.n&&c[key].every(Number.isFinite),key);
 assert(c.up.every(x=>x>0)&&peak(c.rel)>0&&peak(c.up)>0&&Math.min(...c.ical)<0);
 close(-c.istim.reduce((a,b)=>a+b)*m.dt-52,1e-8,'stimulus integral');
 track('carry',c.vm[0]-seed.prev.ecCarry.end[13]);track('carry',c.cai[0]*.001-seed.prev.ecCarry.end[14]);
 track('charge',c.err.v);track('calcium',c.err.ca);
 const mass=z=>z.slice(0,8).reduce((a,b)=>a+b,0)+(z[12]||0)+(z[13]||0);
 if(m.endZ.length===seed.z.length)track('volume',mass(m.endZ)-mass(seed.z));
 for(let i=0;i<m.n;i++){
   const I=c.ina[i]+c.ical[i]+c.ito[i]+c.ikr[i]+c.iks[i]+c.ik1[i]+c.inak[i]+c.incx[i]+c.ibna[i]+c.ibca[i]+c.ipca[i]+c.ipk[i];
   track('voltage',(i<m.n-1?c.vm[i+1]:c.end[13])-c.vm[i]+dt*(I+c.istim[i]));
   assert(c.cai[i]>0&&c.sr[i]>0&&c.ss[i]>0&&c.tn[i]>=0&&c.tn[i]<=1&&c.open[i]>=0&&c.open[i]<=1&&c.weak[i]>=0&&c.strong[i]>=0&&c.weak[i]+c.strong[i]<=1);
   const lvm=passivePressure(d.vlv[i],false,l.cd)*(l.lvPassiveScale??1)+2.45*(d.vlv[i]-7)*m.tension[2][i]+d.thor[i]+d.pericardial[i]+d.septalLV[i];
   const rvm=passivePressure(d.vrv[i],true,l.cd)+.407*(d.vrv[i]-7)*m.tension[3][i]+d.thor[i]+d.pericardial[i]+d.septalRV[i];
   track('lv',d.lv[i]-lvm);track('rv',d.rv[i]-rvm)
 }
 if(!b.s3.reason){
   const f=b.s3;
   assert(b.mv.on>b.av.off&&b.mv.on<=f.eTime&&f.eTime<f.off&&f.off>b.pv.off&&f.off+42<m.rr+.0001);
   const j=Math.round(f.off/dt),k=Math.round(10/dt);assert(d.mv[j-k]>d.mv[j+k]);
   close((d.mv[j-k]-d.mv[j+k])/(2*k*dt)-f.dec,1e-10,'filling')
 }
 samples+=m.n;beats++
}
function exerciseCase(key,opts){
 const a={auto:true,vent:true,effort:65,hand:{...handDefaults},scene:'rest',mechanicsMode:3,...opts};
 a.hand={...handDefaults,...opts.hand};startExperiment(false,a);
 if(opts.drug)a.start.rx=opts.drug.split('+').map(id=>rxPlateau({...rxEmpty(id),rate:rxConstants(id).cl}));
 const rows=[];
 while(a.start.sec<50){
   const m=solveBeat(a,0,true);check(m,a.start);a.start=m.nextBody;
   const h=m.hemo,f=m.beats[0].s3;
    if(a.start.sec>34){
      assert(h.comparable,'unsettled example window '+key+' '+m.seq);
      rows.push({hr:m.hr,sbp:h.sbp,dbp:h.dbp,sv:h.sv,ef:h.ef,co:h.co,cai:peak(m.ec.cai),stress:peak(m.ec.force),S3eligible:+!f.reason,auto:+!!f.audible,delay:f.delta??null,score:f.score??null})
    }
 }
 const avg=k=>{const x=rows.map(r=>r[k]).filter(a=>a!=null);return x.length?+(x.reduce((x,y)=>x+y)/x.length).toFixed(3):null};
 const r=report[key]={beats:rows.length};for(const k in rows[0])r[k]=avg(k);
 console.log(key,r.beats,'HR',r.hr,'SV',r.sv,'CO',r.co,'S3',r.S3eligible,r.auto,r.delay,r.score);
 return r
}
for(const scene of ['rest','stand','raise','sleep','exercise','deep','strain'])exerciseCase(scene,{scene});
for(const adultVariant of ['olderSedentary','olderEndurance'])exerciseCase(adultVariant,{adultVariant});
for(const bpm of [40,60,80,100,120,140,160])exerciseCase('isolated'+bpm,{hand:{bpm},auto:false,vent:false});
for(const drug of [...Object.keys(rxAgents),'iso+pro'])exerciseCase(drug,{drug});
for(const [name,h] of Object.entries({sym:{sym:.65},vagal:{vagus:.5},weak:{inotropy:.78},strong:{inotropy:1.22},slower:{relax:.75},faster:{relax:1.25}}))exerciseCase(name,{auto:false,hand:{lock:true,...h},vent:false});
assert(report.sym.hr===report.vagal.hr&&report.sym.cai>report.vagal.cai);
assert(report.strong.sv>report.weak.sv&&report.strong.cai===report.weak.cai);
for(const coronaryMode of ['fixed','auto','hyperemic'])exerciseCase('cor_'+coronaryMode,{coronaryMode});
console.log('samples',samples,'beats',beats,'transient non-comparable',transientNoncomparable,error);
assert(report.rest.auto>report.stand.auto&&report.raise.auto>report.stand.auto);
assert(report.olderSedentary.S3eligible===0&&report.olderEndurance.S3eligible===0);
assert(report.exercise.co>report.rest.co&&report.iso.cai>report['iso+pro'].cai);
for(const k in error)close(error[k],k==='calcium'?1e-12:1e-8,k);
const m=timing({...restDrive,dominance:0,mechanicsMode:3}),c=m.ec;
const times=[c.vm,c.cai,c.tn,c.open,c.strong,m.data.lv].map(a=>+((tpeak(a,m)-m.q).toFixed(2)));
console.log('Reference from q, Vm/Ca/TnC/regulated/strong/LVP',times,'APD',c.apd,'range',[Math.min(...c.vm),peak(c.vm),Math.min(...c.cai),peak(c.cai)],m.beats[0].s3);
for(let i=0;i<4;i++)assert(times[i]<times[i+1]);
const test={...restDrive,mechanicsMode:3,dominance:0},refined=[];
for(const bpm of [40,80,120,160]){
 const v=conduction({...test,bpm}),s=ecSolve(v),b=ecSolve(v,s.end),fine=ecSolve(v,s.end,8);
 const differences={bpm,V:peak(b.vm)-peak(fine.vm),Ca:100*(peak(b.cai)/peak(fine.cai)-1),force:100*(peak(b.strong)/peak(fine.strong)-1),APD:b.apd?b.apd-fine.apd:null};
 refined.push(differences);close(differences.V,1,'peak V');close(differences.Ca,1,'peak Cai');close(differences.force,1,'strong XB');
 if(differences.APD!==null)close(differences.APD,1,'APD90')
}
// Counterfactual only within this test. No user-facing experimental controls.
const originalIntegrate=ecIntegrate,base=bodyValues(m),control=ecSolve(m,m.ecCarry.end);
assert(base.lvEt>247&&base.lvEt<330&&base.ivrt>58&&base.ivrt<130&&base.ef>52&&base.ef<70&&base.co>4&&base.co<8);
assert(base.sbp>100&&base.sbp<140&&base.dbp>60&&base.dbp<90);
const interventions={};
for(const [id,from,to] of [['noCaL','gCal=1+.28*beta','gCal=0'],['noStrong','stroke=.0222*op*w','stroke=0']]){
 const src=originalIntegrate.toString().replace(from,to);
 assert(src!==originalIntegrate.toString());ecIntegrate=eval('('+src+')');
 const a=conduction(restDrive);a.mechanicsMode=3;a.prev=keepBeat(m,true);
 const modified=simulate(a,m.endZ);
 const r=interventions[id]={ca:peak(a.ec.cai),stress:peak(a.ec.force),LVP:peak(a.data.lv),aortic:peak(a.data.av)};
 assert(r.stress<.20*peak(c.force)&&r.LVP<.3*peak(m.data.lv)&&r.aortic===0);
 if(id==='noCaL')assert(r.ca<.4*peak(c.cai));
 if(id==='noStrong')assert(r.ca===peak(control.cai));
 ecIntegrate=originalIntegrate;
}
console.log('counterfactuals',interventions);
require('fs').writeFileSync('../qa/validation25.json',JSON.stringify({samples,beats,transientNoncomparable,error,times,refined,interventions,report,baseline:{...base,apd:c.apd,ca:peak(c.cai),stress:peak(c.force),s3:m.beats[0].s3}},null,2));
console.log('PASS V2.5')
