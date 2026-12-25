'use strict';
// Independent, deterministic software verification with no patient records or clinical cutoffs.
// Run from any directory: node tests/v28-physiology-audit.cjs [output.json] [--html candidate.html]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const baseline=fs.readFileSync(path.join(dir,'心脏动力学-V2.7.html'));
const oldSha=crypto.createHash('sha256').update(baseline).digest('hex');
assert.equal(oldSha,'88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e','wrong official V2.7');
const old=JSON.parse(baseline.toString('utf8').match(/const beatWorkerSource=("(?:\\.|[^"\\])*");/)[1]);
const args=process.argv.slice(2),atFlag=args.indexOf('--html');
let candidateSha256=null,kernel,extras;
if(atFlag>=0){
 const file=args[atFlag+1];assert.ok(file,'--html requires a file');args.splice(atFlag,2);
 const bytes=fs.readFileSync(file),h=bytes.toString('utf8').replaceAll('\r\n','\n');
 candidateSha256=crypto.createHash('sha256').update(bytes).digest('hex');
 kernel=JSON.parse(h.match(/const beatWorkerSource=("(?:\\.|[^"\\])*");/)[1]);
 const piece=(a,b)=>{
   const i=h.indexOf(a),j=h.indexOf(b,i+a.length);assert.ok(i>=0&&j>i&&h.indexOf(a,i+a.length)===-1,'ambiguous main-thread source: '+a);
   return h.slice(i,j);
 };
 // Restrict to the actual shipped main-thread reference/controller, not the local checkout.
 extras=piece('const memo=new Map();\n','function frame(beat,tm){')+'\n'+
    piece('const defaultMechanicsMode=3;\n','function bodyValues(m){');
}else{
 kernel=JSON.parse(read('manifest.json')).worker_parts.slice(0,-1).map(read).join('\n');
 extras=['src/physiology/rest-reference.js','src/physiology/experiment-state.js'].map(read).join('\n');
}
assert.ok(args.length<=1,'usage: [output.json] [--html candidate.html]');
function run(source,fn,...args){
  return new Function('self','state','assert','args',source+'\nreturn ('+fn.toString()+')(...args)')({},{dominance:0},assert,args);
}
function resting(){
 const a={};for(const key of Object.keys(adultVariantProfiles)){
   const p=populationExample(key),m=conduction({...restDrive,bpm:p?.bpm??80,adultVariant:key});
   applyAdultVariant(m,key);m.mechanicsMode=3;processSolution(simulate(m),0);
   const h=bodyValues(m);
   a[key]={hr:m.hr,pr:m.pr,qrs:m.qr,sbp:h.sbp,dbp:h.dbp,sv:h.sv,co:h.co,
     aorticComplianceMultiplier:m.load?.ca??1,s3:m.beats[0].s3};
 }return a
}
function verify(){
 function close(a,b,t,msg){assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=t,msg+': '+a+' vs '+b)}
 const ageKeys=['schoolChild','adolescent'],sizeKeys=['reference','smallerAdult','tallerAdult'];
 const all=[...sizeKeys,...ageKeys,'olderSedentary','olderEndurance'],older=k=>k.startsWith('older');
 function make(key){
   const a={adultVariant:key,olderResponse:true,mechanicsMode:3,scene:'rest',effort:90,auto:true,vent:false,hand:{...handDefaults},coronaryMode:'relative'};
   startExperiment(false,a);assert.equal(a.rest.referenceStatus.converged,true,key+' rest');return a
 }
 let timingCases=0;
 for(const bpm of [40,73,80,84,120,160])for(const s of [-.35,0,1])for(const v of [0,1])for(const key of ageKeys){
   const o={...restDrive,bpm,sym:s,vagus:v,lock:true},ref=conduction(o),m=conduction({...o,adultVariant:key});
   assert.ok(m.pr<ref.pr&&m.qr<ref.qr&&m.hr===bpm);
   for(const side of ['l','r']){
     const order=['ra','av','his','fork',side+'bb',side+'pf',side+'v',side+'Apex'].map(k=>m.at[k]);
     for(let i=1;i<order.length;i++)assert.ok(order[i]>order[i-1],'conduction time travels backward');
   }
   close(m.at.rv-m.at.lv,7,1e-10,'LV → RV');close(m.pr,m.at.lv-m.at.ra,1e-10,'PR vs graph');
   close(Math.max(...m.region.slice(4,10).map(x=>x[1]))-m.at.lv,m.qr,1e-10,'QRS end vs measured regional currents');
   timingCases++
 }
 // Check both cache orders: original V2.8 returned the first rate for both.
 const rateRows=[];
 for(const order of [[1,.8],[.8,1]]){
   memo.clear();
   for(const gain of order){
     const o={...restDrive,bpm:80,sym:1,mechanicsMode:3,dominance:0,adultVariant:'olderSedentary',betaChronotropy:gain};
     const calc=conduction(o),matched=timing(o);
     assert.equal(matched.hr,calc.hr,'reference must match independent sinus rate');
     assert.equal(matched.hr,gain===1?111:105);assert.equal(timing(o),matched,'identical inputs should hit');
     rateRows.push({order:order.join('/'),gain,bpm:matched.hr})
   }
 }
 const guardRows=[];
 for(const [bpm,s,v,values] of [[160,1,0,[185,180,180,185]],[40,0,1,[19,32,32,19]]]){
   const guards=[null,true,{sym:0,vagus:0},{sym:s,vagus:v}];
   for(const order of [[0,1,2,3],[3,2,1,0]]){
     memo.clear();
     for(const i of order){
       const o={...restDrive,bpm,sym:s,vagus:v,adultVariant:'olderSedentary',betaChronotropy:.8,mechanicsMode:3,dominance:0,rxBounds:guards[i]};
       assert.equal(conduction(o).hr,values[i]);assert.equal(timing(o).hr,values[i],'guard cache order');
       guardRows.push({bpm,i,effective:values[i]})
     }
   }
 }
 const ablation={};
 for(const key of ageKeys){
   ablation[key]=[];
   for(const useAgeTiming of [false,true])for(const useCompliance of [false,true]){
     const m=conduction({...restDrive,bpm:populationExample(key).bpm,...(useAgeTiming?{adultVariant:key}:{})});
     applyAdultVariant(m,key);if(!useCompliance)m.load.ca=1;m.mechanicsMode=3;
     processSolution(simulate(m),0);const h=bodyValues(m);
     ablation[key].push({useAgeTiming,useCompliance,pr:m.pr,qrs:m.qr,sbp:h.sbp,dbp:h.dbp,co:h.co})
   }
 }
 let betaCases=0;
 for(const key of all)for(const s of [-.35,0,.3,1])for(const v of [0,.8])for(const lock of [false,true]){
    const a=make(key);Object.assign(a,{auto:false,hand:{...handDefaults,sym:s,vagus:v,lock}});
    const x=solveBeat(a,0,true);a.olderResponse=false;const y=solveBeat(a,0,true);
    const spec=g=>Math.round(80+31*g*s-21*v-6*g*s*v);
    assert.equal(x.hr,lock?80:spec(older(key)&&s>0?.8:1));assert.equal(y.hr,lock?80:spec(1));
    assert.equal(x.stress,y.stress);assert.equal(x.atrStrength,y.atrStrength);
    if(lock||!older(key)||s<=0){assert.deepEqual(x.endZ,y.endZ);assert.deepEqual(x.ecCarry.end,y.ecCarry.end)}
    betaCases++
 }
 // Reconstruct every physical reservoir independently from the public pressures,
 // flows, size ratios and capacitances. Do NOT equate a transient LV stroke with RV stroke.
 const led={beats:0,steps:0,compartmentTransitions:0,worstStepMl:0,worstTotalDriftMl:0,worstPortTerminalMl:0,
   maxCoronaryRebuildError:0,comparableLV:0,incomparableLV:0,comparableRV:0,incomparableRV:0,
   maxEjectionMismatchMl:0,maxRVNetEjectionErrorMl:0};
 function ledger(m,p,stock){
   const k=p?.volume??1,r=p?.pressure??1,b=m.data,h=m.dt/1000,c=!!b.cStoreL,nc=c?10:8;
   const ca=1.29*(m.load.ca??1),rec=m.load.recruit??0,trans=m.resp.strain?.95:.35;
   const sum=z=>z.reduce((a,x)=>a+x,0),v0=Array(nc),v1=Array(nc),net=Array(nc).fill(0),q=Array(nc);
   function volumes(j,z){
     if(j===m.n){for(let c=0;c<nc;c++)z[c]=m.endZ[c<8?c:c+4];return}
     const thor=b.thor[j],pp=b.pa[j]-.012*r/k*b.pv[j],ao=b.ao[j]-.035*r/k*b.av[j];
     z[0]=b.vra[j];z[1]=b.vrv[j];z[2]=(pp-.65*thor)*4.9*k/r;z[3]=(b.vp[j]-1.26*thor)*19*k/r;
     z[4]=b.vla[j];z[5]=b.vlv[j];z[6]=(ao-trans*thor)*ca*k/r;z[7]=b.vs[j]*78*k/r-rec*k;
     if(c){z[8]=b.cStoreL[j];z[9]=b.cStoreR[j]}
   }
   volumes(0,v0);const start=v0.slice();let prev=v0,next=v1;
   for(let j=0;j<m.n;j++){
     volumes(j+1,next);
     const dp=b.ao[j]-.035*r/k*b.av[j]-b.vs[j];
     const t=Math.max(0,Math.min(1,(dp/r-12)/43)),qsys=dp/m.resistance.systemic*t*t*(3-2*t);
     const qpul=(b.pa[j]-.012*r/k*b.pv[j]-b.vp[j])/m.resistance.pulmonary;
     q[0]=b.rs[j]-b.tv[j];q[1]=b.tv[j]-b.pv[j];q[2]=b.pv[j]-qpul;q[3]=qpul-b.rp[j];
     q[4]=b.rp[j]-b.mv[j];q[5]=b.mv[j]-b.av[j];q[6]=b.av[j]-qsys;q[7]=qsys-b.rs[j];
     if(c){
       q[0]+=b.cVeinL[j]+b.cVeinR[j];q[6]-=b.cArtL[j]+b.cArtR[j];q[8]=b.cArtL[j]-b.cVeinL[j];q[9]=b.cArtR[j]-b.cVeinR[j];
       led.maxCoronaryRebuildError=Math.max(led.maxCoronaryRebuildError,Math.abs(qsys-b.cSystemic[j]))
     }
     for(let i=0;i<nc;i++){net[i]+=h*q[i];led.worstStepMl=Math.max(led.worstStepMl,Math.abs(next[i]-prev[i]-h*q[i]))}
     led.worstTotalDriftMl=Math.max(led.worstTotalDriftMl,Math.abs(sum(next)-stock));
     let z=prev;prev=next;next=z
   }
   for(let i=0;i<nc;i++)led.worstPortTerminalMl=Math.max(led.worstPortTerminalMl,Math.abs(prev[i]-start[i]-net[i]));
   const z=m.beats[0];
   if(z.comparable){led.comparableLV++;led.maxEjectionMismatchMl=Math.max(led.maxEjectionMismatchMl,Math.abs(z.lvEDV-z.lvESV-z.av.sum))}
   else{led.incomparableLV++;assert.equal(m.hemo.sv,null)}
   if(z.rvComparable){led.comparableRV++;assert.ok(Number.isFinite(m.hemo.rvsv))}
   else{led.incomparableRV++;assert.equal(m.hemo.rvsv,null)}
   if(z.pv.paired){
      const w=z.pv.main;let net=0;
      for(let j=w.begin;j<w.end;j++)net+=h*(b.pv[j]-b.tv[j]);
      const last=w.end===m.n?m.endZ[1]:b.vrv[w.end];
      led.maxRVNetEjectionErrorMl=Math.max(led.maxRVNetEjectionErrorMl,Math.abs(b.vrv[w.begin]-last-net));
   }
   led.steps+=m.n;led.compartmentTransitions+=m.n*nc;led.beats++
 }
 const allS3={},extremes={};
 for(const key of all){
   const a=make(key),p=populationExample(key),k=p?.volume??1;
   const total=z=>z.slice(0,8).reduce((x,y)=>x+y,0)+(z[12]??0)+(z[13]??0),stock=total(a.start.z);
   const rows=[];let minHR=Infinity,maxHR=-Infinity,minMAP=Infinity,maxMAP=-Infinity,flagged=0;
   for(let i=0;i<68;i++){
     const sc=i<6?'rest':i<12?'deep':i<25?'exercise':i<32?'stand':i<40?'strain':'rest';
     if(a.scene!==sc){a.scene=sc;a.onset=a.start.sec}
     a.vent=i>=6&&i<47;
     a.coronaryMode=i>=40&&i<47?'auto':'relative';
     if(i>=48){const bpm=i<53||i>=58&&i<63?160:40;Object.assign(a,{auto:false,hand:{...handDefaults,bpm,lock:i<58,sym:i>=58&&i<63?1:0,vagus:i>=63?1:0}})}
     const m=solveBeat(a,i>=43&&i<46?1:0,true);assert.ok(m.endZ.every(Number.isFinite));
     if(p?.age!=null){assert.equal(m.rx,undefined);assert.equal(m.coronarySummary,undefined);assert.equal(m.beats[0].s3.reason,'age')}
     if(older(key))assert.equal(m.beats[0].s3.reason,'age');
     ledger(m,p,stock);const h=m.beats[0].s3;
     rows.push(h.reason?{reason:h.reason}:{t:h.off,peakPerK:h.peak/k,decPerK:h.dec/k,score:h.score,audible:h.audible});
     minHR=Math.min(minHR,m.hr);maxHR=Math.max(maxHR,m.hr);minMAP=Math.min(minMAP,m.hemo.map);maxMAP=Math.max(maxMAP,m.hemo.map);flagged+=+m.extrapolated;
     a.start=m.nextBody
   }
   allS3[key]=rows;extremes[key]={minHR,maxHR,minMAP,maxMAP,flagged};
   assert.ok(minHR<32&&maxHR>180&&flagged>0,'must retain low and high stress cases, not clip them')
 }
 // Exercise all four bi-ventricular modes, manual respiratory rate bounds in each scene,
 // and a mid-beat change. The same body state is the control; an edit cannot rewrite history.
 const modeSteps={cases:0,segmented:0,maxEarlyThorDiff:0,maxPhaseError:0,obs:{}};
 for(const key of all)for(const mode of [0,1,2,3]){
   const a=make(key),p=populationExample(key),stock=a.start.z.slice(0,8).reduce((x,y)=>x+y,0);
   setMechanicalMode(a,mode,0);a.vent=true;
   for(const [sc,low,high] of [['rest',12,20],['deep',5,8],['exercise',14,50],['sleep',12,20]]){
     a.scene=sc;a.onset=a.start.sec;
     for(const requested of [low-3,high+5]){
       a.respRate=requested;const expected=requested<low?low:high,rate=respiratoryHz(a);
       close(rate,expected/60,1e-12,'scene respiratory boundary');
       const m=solveBeat(a,0,true);assert.equal(m.resp.hz,rate);
       if(mode===0)assert.equal(m.data.pericardial,undefined);
       else if(mode===1)assert.ok(m.data.septalShift.every(v=>v===0));
       else if(mode===2)assert.ok(m.data.pericardial.every(v=>v===0));
       const x=.137,nextHz=(expected===high?low:high)/60,atX=(a.start.phase+x*rate)%1;
       a.start.respSteps=[{sec:0,phase:a.start.phase,hz:rate},{sec:x,phase:atX,hz:nextHz}];
       const edited=solveBeat(a,0,true);delete a.start.respSteps;
       for(let j=0;j<m.n&&j*m.dt*.001<x;j++)modeSteps.maxEarlyThorDiff=Math.max(modeSteps.maxEarlyThorDiff,Math.abs(m.data.thor[j]-edited.data.thor[j]));
       const phase=(atX+(edited.rr*.001-x)*nextHz)%1;
       modeSteps.maxPhaseError=Math.max(modeSteps.maxPhaseError,Math.abs(edited.nextBody.phase-phase));
       ledger(edited,p,stock);a.start=edited.nextBody;modeSteps.cases++;modeSteps.segmented++;
       modeSteps.obs[sc]=(modeSteps.obs[sc]??0)+1
     }
   }
 }
 assert.ok(modeSteps.maxEarlyThorDiff<1e-10&&modeSteps.maxPhaseError<1e-10,JSON.stringify(modeSteps));
 assert.ok(led.worstStepMl<1e-8&&led.worstTotalDriftMl<1e-7&&led.worstPortTerminalMl<1e-8&&led.maxEjectionMismatchMl<1e-7&&led.maxCoronaryRebuildError<1e-8&&led.maxRVNetEjectionErrorMl<1e-8,JSON.stringify(led));
 const norm={compared:0,withWindow:0,withAudible:0,reasons:{},maxTimeDiffMs:0,maxPeakPerK:0,maxDecPerK:0,maxScoreDifference:0};
 for(const key of sizeKeys.slice(1))for(const [i,x] of allS3.reference.entries()){
   const y=allS3[key][i];assert.equal(y.reason,x.reason,key+' S3 reason beat '+i);norm.compared++;
   if(x.reason){norm.reasons[x.reason]=(norm.reasons[x.reason]??0)+1;continue}
   norm.withWindow++;if(x.audible)norm.withAudible++;
   assert.equal(y.audible,x.audible,'S3 onset gating must be body-size independent');
   for(const [field,stat] of [['t','maxTimeDiffMs'],['peakPerK','maxPeakPerK'],['decPerK','maxDecPerK'],['score','maxScoreDifference']])
      norm[stat]=Math.max(norm[stat],Math.abs(y[field]-x[field]))
 }
 assert.ok(norm.withAudible>0&&norm.withWindow<norm.compared&&norm.maxTimeDiffMs<1e-7&&norm.maxPeakPerK<1e-6&&norm.maxDecPerK<1e-7&&norm.maxScoreDifference<1e-5,JSON.stringify(norm));
 return {ageRateCombinations:timingCases,matchedReferenceCache:rateRows,guardCache:guardRows,pediatricAblation:ablation,
   sinusToggles:betaCases,ledger:led,respiratoryMechanical:modeSteps,S3SizePairs:norm,extremes};
}
const result={schema:1,node:process.version,officialV27Sha256:oldSha,candidateSha256,v27:run(old,resting),v28:run(kernel,resting),
 checks:run(kernel+'\n'+extras,verify)};
const text=JSON.stringify(result,null,2)+'\n';
if(args[0])fs.writeFileSync(args[0],text);
console.log(text);
