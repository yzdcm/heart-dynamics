'use strict';
// Compare two real, offline HTML files. No dependencies, internet or page instrumentation.
// Freeze only V2 identities: the candidate may add optional outputs, not change old values.
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const expectSha='bea7349c7f398f5461f371807229a3e41c709d652f59bed0e0040e4425c0fbe7';
const [baseFile,candidateFile]=process.argv.slice(2);
if(!baseFile||!candidateFile)throw Error('node tests/check_frozen_v2_candidate.js ORIGINAL_V2.html CANDIDATE.html');
const program=`
(function(){
 const referenceByDom=new Map();
 function make(scene,auto,dom){
   let pair=referenceByDom.get(dom);
   if(!pair){
     const m=processSolution(simulate(conduction(restDrive)),dom);pair={m,value:bodyValues(m)};
     referenceByDom.set(dom,pair);
   }
   const {m,value}=pair;
   return {auto,scene,vent:dom!==1,effort:65,respRate:null,onset:0,ref:value,
     hand:{...handDefaults,bpm:86,sym:.14,vagus:.22,svr:1.1},start:{
       z:m.endZ.slice(),prev:keepBeat(m,true),seq:0,sec:0,phase:0,hemo:value,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1}};
 }
 function dose(a,primary,block){
   const x=rxEmpty(primary),f=rxConstants(primary).f;
   x.fast=.7*f;x.slow=.7*(1-f);x.rate=.35*rxConstants(primary).cl;
   a.start.rx=[x];
   if(block){const y=rxEmpty(block);y.rate=.40*rxConstants(block).cl;a.start.rx.push(rxPlateau(y));}
 }
 function step(a,dom,i){
   let response;
   self.postMessage=x=>{response=x};
   self.onmessage({data:{stamp:i,input:a,dominance:dom}});
   if(response?.unavailable||!response?.beat||response.stamp!==i)throw Error('no packed worker result');
   const m=response.beat,z=m.nextBody.z.slice(0,12);
   a.start=m.nextBody;
   return {hr:m.hr,rr:m.rr,pr:m.pr,qr:m.qr,qt:m.qt,lus:m.lus,syst:m.syst,at:m.at,
     atrStrength:m.atrStrength,lvStrength:m.lvStrength,rvStrength:m.rvStrength,beats:m.beats,
     hemo:m.hemo,control:m.control,rx:m.rx||null,carryRx:m.nextBody.rx||null,
     extrapolated:m.extrapolated,z,trace:response.trace,data:m.data,tension:m.tension,drives:m.drives,
     aperture:m.aperture,progress:m.progress};
 }
 return {make,dose,step}
})()`;
function open(file){
 const bytes=fs.readFileSync(file),hash=crypto.createHash('sha256').update(bytes).digest('hex');
 const literal=bytes.toString('utf8').match(/const beatWorkerSource\s*=\s*("(?:[^"\\]|\\.)*");/);
 if(!literal)throw Error('Missing packed worker: '+file);
 const api=vm.runInNewContext(JSON.parse(literal[1])+'\n'+program,{self:{}},{filename:path.basename(file)});
 return {api,hash};
}
const frozen=open(baseFile),test=open(candidateFile);
if(frozen.hash!==expectSha)throw Error('Reference is not the frozen v2.0 release: '+frozen.hash);
let arrayCount=0,rawBytes=0,beats=0,drugFree=0,withDrug=0,paired=0,checks=0;
const digest=crypto.createHash('sha256');
function eq(a,b,key){
 if(ArrayBuffer.isView(a)){
   if(!ArrayBuffer.isView(b)||a.constructor.name!==b.constructor.name||a.length!==b.length)throw Error('Array shape: '+key);
   const x=Buffer.from(a.buffer,a.byteOffset,a.byteLength),y=Buffer.from(b.buffer,b.byteOffset,b.byteLength);
   if(!x.equals(y))throw Error('Sample bytes differ: '+key);
   arrayCount++;rawBytes+=x.length;digest.update(x);return;
 }
 if(Array.isArray(a)&&(!Array.isArray(b)||a.length!==b.length))throw Error('List shape: '+key);
 if(a!==null&&typeof a==='object'){
   if(!b||typeof b!=='object')throw Error('Missing record: '+key);
   for(const k of Object.keys(a)){
     if(!Object.hasOwn(b,k))throw Error('Missing field '+key+'.'+k);eq(a[k],b[k],key+'.'+k)
   }
   return;
 }
 if(!Object.is(a,b)||(typeof a==='number'&&!Number.isFinite(a)))throw Error(key+': '+a+' vs '+b);
 checks++;
}
const scenes=['rest','stand','sit','raise','exercise','deep','strain','sleep'];
const agents=['epi','ne','iso','phe','atr','pro'];
for(let d=0;d<3;d++)for(const auto of [true,false])for(let k=0;k<scenes.length;k++){
 const scene=scenes[k];if(!auto&&scene==='sleep')continue;
 const a=frozen.api.make(scene,auto,d),b=test.api.make(scene,auto,d);
 const n=(k+d+(auto?0:3))%agents.length,id=agents[n],block=n<4?((k+d)%2?'atr':'pro'):null;
 for(let i=0;i<14;i++){
   if(i===6){frozen.api.dose(a,id,block);test.api.dose(b,id,block)}
   const x=frozen.api.step(a,d,i),y=test.api.step(b,d,i);
   eq(x,y,`dom=${d}/${scene}/${auto?'auto':'manual'}/${i}`);
   beats++;if(i<6)drugFree++;else{withDrug++;if(block)paired++}
 }
}
if(beats!==630||drugFree!==270||withDrug!==360||paired===0||!arrayCount||!checks)throw Error('Incomplete grid');
console.log(JSON.stringify({baselineSha256:frozen.hash,candidateSha256:test.hash,beats,drugFree,withDrug,pairedDrugBeats:paired,typedArrays:arrayCount,comparedArrayBytes:rawBytes,matchedScalars:checks,arrayDigest:digest.digest('hex')}));

