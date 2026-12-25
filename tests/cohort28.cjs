'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),read=f=>fs.readFileSync(f,'utf8');
const src=JSON.parse(read('manifest.json')).worker_parts.slice(0,-1).concat(['src/physiology/rest-reference.js','src/physiology/experiment-state.js','src/physiology/commit-body.js','src/charts/reference-and-steady-state.js','src/layout/adult-variants.js']).map(read).join('\n');
function checks(){
 const keys=Object.keys(adultVariantProfiles);
 const log={pk:0,blocked:0,baselines:{},chronotropy:{},cross:{}};
 let tested=0;
 function close(a,b,p=1e-10){assert.ok(Number.isFinite(a)&&Math.abs(a-b)<p,[a,b]);tested++}
 function make(key,auto=true){
  const a={adultVariant:key,olderResponse:true,mechanicsMode:3,scene:'rest',effort:65,auto,vent:false,hand:{...handDefaults},coronaryMode:'relative'};
  startExperiment(false,a);assert.ok(a.rest.referenceStatus.converged);return a
 }
 for(const key of keys){
  const p=populationExample(key),k=p?.volume??1,age=p?.age,a=make(key),h=a.ref,r=a.rest;
  const b=solveBeat(a,0);close(b.pr,r.pr,.03);close(b.qr,r.qr,.03);
  assert.ok(h.ef>50&&h.ef<70);
  const bsa=k*Math.sqrt(170*65/3600),s3=b.beats[0].s3;
  log.baselines[key]={mass:p?.weight||65,bsa,hr:h.hr,rr:60*respiratoryHz(a),pr:b.pr,qrs:b.qr,sbp:h.sbp,dbp:h.dbp,edv:h.edv,sv:h.sv,ef:h.ef,co:h.co,ci:h.co/bsa,s3:s3?.reason||s3?.audible};
  if(!age&&!isOlderExample(key)){assert.ok(s3.audible);close(h.co/bsa,log.baselines.reference.ci,1e-4)}
  if(age)assert.ok(b.pr<155&&b.qr<88&&!b.rx&&s3.reason==='age');
  for(const id of Object.keys(rxAgents)){
   const dose=(kind,match=false,l=1)=>rxDoseAction([],id,kind,l,key,match);
   if(age){
    assert.equal(dose('inject').error,'unavailable');assert.equal(dose('pump').error,'unavailable');
    assert.equal(rxSizePlan(id,1,key),null);assert.equal(rxComparePump({...rxEmpty(id),rate:.03},key),null);
    log.blocked++;continue
   }
   let w=(p?.weight??65)/65,plan=rxSizePlan(id,1,key,true),pro=rxConstants(id,w),x=dose('inject').items[0],y=dose('inject',true).items[0],pump=dose('pump').items[0];
   close(plan.amount,w);close(x.fast+x.slow,1/w);close(y.fast+y.slow,1);close(pro.cl/rxConstants(id).cl,w**.75);close(pro.tau,w**.25);
   close(rxPlateau(pump).ce,1);close(rxAdvance(pump,1e7).ce,1);
   close(rxComparePump(pump,'reference').ce,1);close(rxComparePump(pump,'reference',true).ce,w**.75);
   for(const input of [x,pump]){
    const z=rxAdvance(rxAdvance(input,14.25),26.5),q=rxAdvance(input,40.75);
    for(const f of ['fast','slow','ce'])close(q[f],z[f]);
   }
   if(w!==1)assert.equal(rxDoseAction([pump],id,'pump',1,'reference').error,'invalid');
   const lim=rxDoseAction([],id,'inject',rxDoseBounds(id).max,key,true).items[0];
   assert.equal(rxDoseAction([lim],id,'inject',1,key,true).error,'limit');
   let stop=rxDoseAction([rxPlateau(pump)],id,'stop',0,key).items[0];close(rxAdvance(stop,1e7).ce,0);
   log.pk++
  }
 }
 for(const key of ['reference','olderSedentary','olderEndurance']){
  const a=make(key,false),x=rxDoseAction([],'iso','pump',.5,key).items.map(rxPlateau);
  a.start.rx=x;const y=solveBeat(a,0);a.olderResponse=false;const z=solveBeat(a,0);
  assert.deepEqual(y.rx,z.rx);assert.ok(key==='reference'?y.hr===z.hr:y.hr<z.hr);
  a.hand.lock=true;a.olderResponse=true;assert.equal(solveBeat(a,0).hr,80);
  log.chronotropy[key]=[y.hr,z.hr];
 }
 for(const fixed of [false,true])for(const key of ['smallerAdult','tallerAdult']){
  let a=make(key),x=rxDoseAction([],'ne','pump',.5,'smallerAdult').items[0];
  a.pkFixedRate=fixed;a.start.rx=[x];const v=steadyTrial(a);
  assert.ok(v&&Number.isFinite(v.co));log.cross[key+(fixed?'Rate':'Cp')]={cp:rxComparePump(x,key,fixed).ce,co:v.co,hr:v.hr}
 }
 log.floatChecks=tested;console.log(JSON.stringify(log,null,2))
}
new Function('state','self','assert',src+'\n('+checks.toString()+')()')({dominance:0},{},assert);
