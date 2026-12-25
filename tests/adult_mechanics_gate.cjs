'use strict';
// Exercise the actual embedded Worker bundle across adult/heart-mechanics combinations.
// This is a software/numerical contract, not an independent physiological validation.
const fs=require('node:fs'),crypto=require('node:crypto'),A=require('node:assert/strict');
const input=process.argv[2];if(!input)throw Error('node tests/adult_mechanics_gate.cjs CANDIDATE.html');
const bytes=fs.readFileSync(input),sha=crypto.createHash('sha256').update(bytes).digest('hex');
const m=bytes.toString('utf8').match(/const beatWorkerSource\s*=\s*("(?:[^"\\]|\\.)*");/);
A.ok(m,'missing actual embedded worker');
const body=`
const ids=['reference','olderSedentary','olderEndurance'],modes=[0,1,2,3],means=new Map();
const close=(a,b,t,key)=>{assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=t,key+': '+a+' '+b);checked++};
const total=z=>z.slice(0,8).reduce((a,b)=>a+b,0)+(z.length===14?z[12]+z[13]:0);
const base=(mode,variant,d)=>{
 const key=[mode,variant,d].join('/');
 if(!means.has(key)){
  const m=conduction(restDrive);if(mode)m.mechanicsMode=mode;
  applyAdultVariant(m,variant);means.set(key,processSolution(simulate(m),d));
 }
 return means.get(key);
};
const make=(mode,variant,d,auto,scene,vent,cor)=>{
 const m=base(mode,variant,d),hemo=bodyValues(m);
 return {auto,scene,effort:65,vent,respRate:null,onset:0,mechanicsMode:mode,adultVariant:variant,coronaryMode:cor,ref:hemo,hand:{...handDefaults},
  start:{z:m.endZ.slice(),prev:keepBeat(m,true),seq:0,sec:0,phase:0,hemo,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1}}
};
let checked=0,beatCount=0,bufferCount=0,portSamples=0,maxDrift=0,withDrug=0,initialRefs=0,extrapolated=0,mode0Legacy=0,variantChanges=0;
const refRows=[];
for(const mode of modes)for(const variant of ids)for(const d of [0,1,2]){
 const a=make(mode,variant,d,true,'rest',false,'relative'),beat=solveBeat(a,d);
 assert.equal(beat.control.arterial,0);assert.equal(beat.control.filling,0);
 assert.equal(beat.control.s,0);assert.equal(beat.control.v,0);
 assert.equal(beat.mechanicsMode||0,mode);
 assert.equal(beat.load.lvPassiveScale??1,variant==='olderSedentary'?1.4:1);
 assert.ok(beat.endZ.every(Number.isFinite));
 if(d===0)refRows.push({mode,variant,map:a.ref.map,tmRA:a.ref.tmRA,hr:a.ref.hr,co:a.ref.co,edv:a.ref.edv});
 initialRefs++;
}
for(const mode of modes)for(const d of [0,1,2]){
 const m=base(mode,'reference',d),e=base(mode,'olderEndurance',d),s=base(mode,'olderSedentary',d);
 assert.deepEqual(m.data,e.data,'preserved-reference exemplar must not invent a second curve');
 assert.deepEqual(bodyValues(m),bodyValues(e));
 assert.notDeepEqual(m.data.lv,s.data.lv,'sedentary curve never entered solver');
}
for(const mode of modes)for(const initialVariant of ids)for(const d of [0,1,2])for(const cor of ['relative','auto']){
 const fixture=(mode+d)%2===0, a=make(mode,initialVariant,d,fixture,d===0?'rest':d===1?'raise':'exercise',d!==0,cor);
 for(let i=0;i<8;i++){
  if(i===2)a.start.rx=['pin','iso'].map(id=>rxPlateau({...rxEmpty(id),rate:.45*rxConstants(id).cl}));
  if(i===4){
   const variant=ids[(ids.indexOf(a.adultVariant)+1)%ids.length],z=a.start.z.slice(),exposure=JSON.stringify(a.start.rx);
   // Mimic the real UI reference setter while keeping the boundary state.
   a.adultVariant=variant;a.ref=bodyValues(base(mode,variant,d));variantChanges++;
   assert.deepEqual(a.start.z,z);assert.equal(JSON.stringify(a.start.rx),exposure);
  }
  if(i===6)a.start.rx=a.start.rx.map(x=>({...x,rate:0}));
  if(i===7)delete a.start.rx;
  const z0=total(a.start.z),expected=solveBeat(a,d),ecg=profiles(expected);
  let response;self.postMessage=(m,b)=>{response=m;bufferCount+=b.length};self.onmessage({data:{stamp:beatCount,input:a,dominance:d}});
  assert.ok(!response.unavailable&&response.stamp===beatCount);
  const m=response.beat;m.prev=expected.prev;
  assert.deepEqual(m,expected);assert.deepEqual(response.trace,ecg);
  assert.equal(m.mechanicsMode||0,mode);assert.equal(m.adultVariant||'reference',a.adultVariant);
  const scale=a.adultVariant==='olderSedentary'?1.4:1;
  assert.equal(m.load.lvPassiveScale??1,scale);
  const b=m.data,cd=m.load.cd,mech=new Float64Array(4);
  for(let j=0;j<m.n;j+=37){
   const pt=b.thor[j],ra=b.vra[j],rv=b.vrv[j],la=b.vla[j],lv=b.vlv[j],rt=m.tension[3][j],lt=m.tension[2][j];
   const prv=passivePressure(rv,true,cd)+.407*rt*(rv-7)+pt;
   const plv=passivePressure(lv,false,cd)*scale+2.45*lt*(lv-7)+pt;
   mechanicalLoads(mode,ra,rv,la,lv,prv,plv,cd,rt,lt,mech,scale);
   close(b.lv[j],plv+mech[0]+mech[2],1e-10,'LV applied passive scale then mechanical pressure');
   close(b.rv[j],prv+mech[0]+mech[3],1e-10,'RV remains original passive term');
   if(mode)close(b.pericardial[j],mech[0],1e-10,'peri');
   if(b.cExternal)close(b.cExternal[j],pt+mech[0],1e-10,'coronary external load once');
   portSamples++;
  }
  const drift=Math.abs(total(m.endZ)-z0);assert.ok(drift<1e-8);maxDrift=Math.max(maxDrift,drift);
  if(m.extrapolated)extrapolated++;
  if(a.start.rx?.length)withDrug++;
  if(mode===0&&a.adultVariant==='reference')mode0Legacy++;
  beatCount++;a.start=m.nextBody;
 }
}
assert.equal(initialRefs,36);assert.equal(beatCount,576);assert.equal(variantChanges,72);assert.ok(bufferCount>10000&&withDrug>0&&checked>10000);
return {neutralReferenceCount:initialRefs,neutralRefs:refRows,beats:beatCount,withDrugs:withDrug,mode0ReferenceBeats:mode0Legacy,variantReferenceChanges:variantChanges,transferBuffers:bufferCount,pressureSamples:portSamples,pressureChecks:checked,maxDriftMl:maxDrift,extrapolated};
`;
const result=new Function('self','assert',JSON.parse(m[1])+'\n'+body)({},A);
console.log(JSON.stringify({sha256:sha,...result}));
