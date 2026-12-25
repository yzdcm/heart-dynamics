#!/usr/bin/env node
'use strict';
/* Candidate-only integration ledger. Read the NUMERICAL worker bundle actually embedded in the
   supplied offline HTML. Check product toggles together; not an independent biological validation. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [html,out,expectedHash]=process.argv.slice(2);
if(!html||!out)throw Error('node tests/combined_circuit_gate.cjs <candidate.html> <new-report.json> [expected-html-sha256]');
assert(!fs.existsSync(out),'unique output required');
const bytes=fs.readFileSync(html),hash=crypto.createHash('sha256').update(bytes).digest('hex'),text=bytes.toString('utf8');
if(expectedHash)assert.equal(hash,expectedHash,'wrong candidate');
const key='const beatWorkerSource=',i=text.indexOf(key),end=text.indexOf('\n',i);
assert(i>=0&&end>i&&text.indexOf(key,i+key.length)<0,'expected exactly one embedded numerical worker');
const bundle=JSON.parse(text.slice(i+key.length,end).trim().replace(/;$/,''));
function runCombined(){
 const need=(ok,txt)=>{if(!ok)throw Error(txt)},tol=1e-8,steps=Array(10).fill(0),sums=Array(10).fill(0);
 function near(a,b,l,tag){let e=Math.abs(a-b);if(!Number.isFinite(a)||!Number.isFinite(b)||e>l)throw Error(tag+' '+a+' vs '+b);return e}
 const volumeTotal=z=>z.slice(0,8).reduce((a,b)=>a+b,0)+(z.length===14?z[12]+z[13]:0);
 const ref=processSolution(simulate(conduction(restDrive)),0),ro=bodyValues(ref);
 const scenarios=['rest','deep','stand','raise','exercise','strain'],modes=['relative','fixed','auto','hyperemic','auto','relative'];
 const arms=[[],['ne'],['iso','pro'],['epi'],['phe'],['atr']];
 let beats=0,withCor=0,withMech=0,withRx=0,allThree=0,open=0,close=0,nt=0,storeNt=0,maxWhole=0,maxSwitch=0,
     maxRAext=0,maxPwork=0,maxSummary=0,minStore=Infinity,reserveChecks=0,regChecks=0,extrapolated=0;
 const rv=Array(10),v=Array(10),q=Array(10),net=Array(10),domSet=new Set(),coModes=new Set(),mechSet=new Set(),testedDrugs=new Set();
 function state(m,j,a,cor){
   const d=m.data,load=m.load,t=d.thor[j],hAo=m.resp?.strain?.95:.35;
   a[0]=d.vra[j];a[1]=d.vrv[j];a[2]=(d.pa[j]-.012*d.pv[j]-.65*t)*4.9;a[3]=(d.vp[j]-1.26*t)*19;
   a[4]=d.vla[j];a[5]=d.vlv[j];a[6]=(d.ao[j]-.035*d.av[j]-hAo*t)*1.29*(load.ca??1);a[7]=d.vs[j]*78-(load.recruit||0);
   a[8]=cor?d.cStoreL[j]:0;a[9]=cor?d.cStoreR[j]:0;
 }
 for(let si=0;si<scenarios.length;si++)for(let dom=0;dom<3;dom++)for(let mask=0;mask<=3;mask++){
   const scene=scenarios[si],which=arms[(si+dom+mask)%arms.length];
   let u={z:ref.endZ.slice(),prev:keepBeat(ref,true),seq:0,sec:0,phase:.11,hemo:ro,
     s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1};
   if(which.length)u.rx=which.map(id=>{testedDrugs.add(id);return rxPlateau({...rxEmpty(id), rate:rxConstants(id).cl*.45})});
   for(let phase=0;phase<modes.length;phase++){
     const mode=modes[phase],cor=mode!=='relative',tag=scene+'/'+dom+'/'+mask+'/'+mode+'/'+phase;
     const initial=u.z.slice(),total=volumeTotal(initial),used=u.rx?.length>0;
     const model=solveBeat({start:u,auto:true,scene,effort:55,vent:true,onset:0,hand:{...handDefaults},ref:ro,
       mechanicsMode:mask,coronaryMode:mode},dom,true),d=model.data;
     need(u.z.length===initial.length&&initial.every((x,i)=>x===u.z[i]),tag+' previous state was mutated');
     need((model.mechanicsMode||0)===mask,tag+' wrong mechanics mask');
     need(model.endZ.length===(cor?14:12)&&model.endZ.every(Number.isFinite),tag+' invalid state');
     need(!!model.coronarySummary===cor&&!!d.cSystemic===cor&&!!d.pericardial===!!mask,tag+' flags did not reach requested features');
     need((model.coronaryMode||'relative')===mode,tag+' wrong coronary selection');
     need(!!model.rx===used&&[model.hemo.hr,model.pr,model.hemo.map,model.hemo.tmRA].every(Number.isFinite),tag+' missing finite data or drug');
     const dim=cor?10:8,h=model.dt*.001,n=model.n,qsR=model.resistance.systemic,qpr=model.resistance.pulmonary;
     const data0=Array(10).fill(0);state(model,0,data0,cor);net.fill(0);
     const flowWork=[0,0],corIn=[0,0,0];let transmural=0;
     maxSwitch=Math.max(maxSwitch,near(data0.reduce((a,b)=>a+b,0),total,tol,tag+' switch total'));
     for(let k=0;k<7;k++)near(data0[k],initial[k],tol,tag+' unexpected transfer '+k);
     if(initial.length===12&&cor){open++;near(initial[7]-data0[7],data0[8]+data0[9],tol,tag+' seed debit')}
     else if(initial.length===14&&!cor){close++;near(data0[7]-initial[7],initial[12]+initial[13],tol,tag+' store return')}
     else {
       near(data0[7],initial[7],tol,tag+' venous continuity');
       if(cor){near(data0[8],initial[12],tol,tag+' left storage continuity');near(data0[9],initial[13],tol,tag+' right storage continuity')}
     }
     for(let j=0;j<n;j++){
       state(model,j,v,cor);
       if(j+1<n)state(model,j+1,rv,cor);else {for(let k=0;k<8;k++)rv[k]=model.endZ[k];rv[8]=cor?model.endZ[12]:0;rv[9]=cor?model.endZ[13]:0}
       const pg=d.pa[j]-.012*d.pv[j]-d.vp[j],pAo=d.ao[j]-.035*d.av[j],ap=pAo-d.vs[j];
       const qp=pg/qpr,qs=ap/qsR*range(ap,12,55),aL=cor?d.cArtL[j]:0,aR=cor?d.cArtR[j]:0,vL=cor?d.cVeinL[j]:0,vR=cor?d.cVeinR[j]:0;
       if(cor){near(d.cSystemic[j],qs,tol,tag+' non-coronary runoff');near(d.cDriveAo[j],pAo,tol,tag+' Ao drive');near(d.cVein[j],vL+vR,tol,tag+' venous split');
         minStore=Math.min(minStore,v[8],v[9],rv[8],rv[9]);need(minStore>=-1e-9,tag+' negative coronary storage');storeNt++;
         corIn[0]+=aL;corIn[1]+=aR;corIn[2]+=vL+vR;
       }
       q[0]=d.rs[j]+vL+vR-d.tv[j];q[1]=d.tv[j]-d.pv[j];q[2]=d.pv[j]-qp;q[3]=qp-d.rp[j];q[4]=d.rp[j]-d.mv[j];
       q[5]=d.mv[j]-d.av[j];q[6]=d.av[j]-qs-aL-aR;q[7]=qs-d.rs[j];q[8]=aL-vL;q[9]=aR-vR;
       let all=0;
       for(let k=0;k<dim;k++){const dx=h*q[k],err=Math.abs(rv[k]-v[k]-dx);
          if(!Number.isFinite(err)||err>tol)throw Error(tag+' @'+j+' V'+k+' exchange error mL '+err);steps[k]=Math.max(steps[k],err);net[k]+=dx;all+=rv[k]}
       maxWhole=Math.max(maxWhole,near(all,total,tol,tag+' total storage'));
       nt++;
       // External input appears once: basis + thoracic + common pericardial + optional opposite septal terms.
       const th=d.thor[j],pe=mask?d.pericardial[j]:0,sL=mask?d.septalLV[j]:0,sR=mask?d.septalRV[j]:0,cd=model.load.cd??1;
       need(Number.isFinite(pe)&&Number.isFinite(sL)&&Number.isFinite(sR)&&((mask&1)||pe===0)&&((mask&2)||sL===0&&sR===0),tag+' wrong mechanical terms');
       near(d.ra[j],(v[0]-9)*(.093+.157*model.tension[0][j])+th+pe,tol,tag+' RA pressure');
       near(d.la[j],(v[4]-9)*(.16+.217*model.tension[1][j])+th+pe,tol,tag+' LA pressure');
       near(d.rv[j],.326*Math.expm1((v[1]-6)/51)/cd+.407*model.tension[3][j]*(v[1]-7)+th+pe+sR,tol,tag+' RV pressure');
       near(d.lv[j],.64*Math.expm1((v[5]-5)/50)/cd+2.45*model.tension[2][j]*(v[5]-7)+th+pe+sL,tol,tag+' LV pressure');
       transmural+=d.ra[j]-th-pe;
       // Use native P versus actual V endpoints, independent of the implementation's flow integral.
       flowWork[0]-=d.lv[j]*(rv[5]-v[5]);flowWork[1]-=d.rv[j]*(rv[1]-v[1]);
     }
     for(let k=0;k<dim;k++)sums[k]=Math.max(sums[k],near(rv[k]-data0[k],net[k],tol,tag+' integrated '+k));
     maxRAext=Math.max(maxRAext,near(model.hemo.tmRA,transmural/n,tol,tag+' transmural RA'));
     if(cor){
       const s=model.coronarySummary,t=model.nextBody.coronaryReg?.tone;need(t>=corMinTone&&t<=corMaxTone,tag+' unbounded resistance');
       const avg=corIn.map(x=>x/n*60);for(const [k,j] of [['left',0],['right',1],['venous',2]])maxSummary=Math.max(maxSummary,near(s[k],avg[j],tol,tag+' signed '+k));
       for(const [k,j] of [['lvWork',0],['rvWork',1]])maxPwork=Math.max(maxPwork,near(s[k],flowWork[j]*.000133322,1e-8,tag+' external work '+k));
       if(mode==='auto'){need((t-s.tone)*(s.left+s.right-s.target)>=-1e-11,tag+' wrong resistance feedback sign');regChecks++}
       if(scene==='rest'&&mask===3&&mode==='fixed'){
         const oldEnd=model.endZ.slice(),r=corReserve(model);
         need(r&&r.basal.every(q=>q>0)&&r.max.every(q=>q>0)&&Number.isFinite(r.total),tag+' no reserve result');
         near(r.total,r.max.reduce((a,b)=>a+b,0)/r.basal.reduce((a,b)=>a+b,0),1e-10,tag+' matched reserve');
         need(model.endZ.every((x,i)=>x===oldEnd[i]),tag+' read-only pressure replay perturbed live state');reserveChecks++
       }
     } else need(model.nextBody.coronaryReg==null,tag+' stale coronary regulator');
     beats++;withCor+=+cor;withMech+=+!!mask;withRx+=+used;allThree+=+(!!mask&&cor&&used);extrapolated+=+!!model.extrapolated;
     domSet.add(dom);coModes.add(mode);mechSet.add(mask);u=model.nextBody
   }
 }
 need(beats===432&&withCor===288&&withMech===324&&withRx===360&&allThree>0&&regChecks===144&&reserveChecks===3,
   'coverage '+JSON.stringify({beats,withCor,withMech,withRx,allThree,regChecks,reserveChecks}));
 need(open===72&&close===72&&domSet.size===3&&coModes.size===4&&mechSet.size===4&&testedDrugs.size===6&&nt>0&&storeNt>0,'mode/switch coverage');
 return {beats,withCoronary:withCor,withMechanical:withMech,withDrugs:withRx,withAllThree:allThree,
   scenarios,drugIds:[...testedDrugs].sort(),dominance:[...domSet],enableTransitions:open,disableTransitions:close,
   timeSteps:nt,timeStepsWithTwoExtraReservoirs:storeNt,extrapolationFlags:extrapolated,
   maxLocalExchangeErrorMl:steps,maxIntegratedExchangeErrorMl:sums,maxTotalDriftMl:maxWhole,maxSwitchMassErrorMl:maxSwitch,
   minCoronaryStorageMl:minStore,maxRightAtrialTransmuralErrorMmHg:maxRAext,maxExternalWorkDifferenceJ:maxPwork,
   maxSignedFlowSummaryErrorMlMin:maxSummary,matchedReserveChecks:reserveChecks,autoToneSignChecks:regChecks}
}
let r={html:path.basename(html),sha256:hash};
try{r={...r,...new Function('self',bundle+'\nreturn ('+runCombined.toString()+')()')({}),status:'passed'};}
catch(e){r.status='failed';r.error=String(e.stack||e);process.exitCode=1}
fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{encoding:'utf8',flag:'wx'});console.log(JSON.stringify(r));
