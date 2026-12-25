'use strict';
// Compare reference and candidate under identical solved beats; no PCM, Web Audio, browser or sound.
const fs=require('node:fs'),assert=require('node:assert/strict');
const names=process.argv.slice(2,4);if(names.length!==2)throw Error('Usage: node tests/s3_marker_parity.cjs baseline.html candidate.html');
function rows(){
 const ref=conduction(restDrive);ref.mechanicsMode=3;processSolution(simulate(ref),0,true);
 const hemo=bodyValues(ref),z={ref:hemo,start:{z:ref.endZ,prev:keepBeat(ref,true),seq:0,sec:0,phase:0,hemo,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1}};
 const matrix={};
 const configs=[...[40,80,88,90,100,120,160].map(bpm=>['fixed-'+bpm,{hand:{...handDefaults,bpm}}]),...['rest','deep','exercise','raise','stand'].map(scene=>['scene-'+scene,{auto:true,vent:true,scene}]),...['olderSedentary','olderEndurance'].map(adultVariant=>[adultVariant,{adultVariant}])];
 for(const [id,cfg] of configs){
  const a={...z,start:{...z.start},hand:{...handDefaults},auto:false,vent:false,mechanicsMode:3,scene:'rest',effort:65,onset:0,...cfg},out=matrix[id]=[];
  for(let b=0;b<30;b++){
   const q=solveBeat(a,0,true),h=q.beats[0];a.start=q.nextBody;
   const modes=[0,1,2].map(mode=>{s3UI.mode=mode;return s3Event(h)});
   assert.equal(modes[0],null);if(h.s3.reason)assert.ok(modes.every(e=>e===null));
   out.push({candidate:h.s3,modes});
  }
 }
 return matrix
}
function run(file){
 const src=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),worker=JSON.parse(src.match(/^const beatWorkerSource=(.*);$/m)[1]),gate=src.match(/const s3UI=\{mode:[01]\};[^\n]*\nfunction s3Event\(h,site=0\)\{[\s\S]*?\n\}/)[0];
 return new Function('self','assert',worker+'\n'+gate+'\nreturn ('+rows.toString()+')()')({},assert);
}
const [old,cur]=names.map(run);assert.deepEqual(cur,old);
const summary=Object.fromEntries(Object.entries(cur).map(([id,beats])=>[id,{beats:beats.length,reason:beats.at(-1).candidate.reason||null,auto:beats.at(-1).modes[1]?.off??null,enhanced:beats.at(-1).modes[2]?.off??null}]));
console.log(JSON.stringify(summary,null,2));console.log('PASS',Object.values(cur).reduce((n,beats)=>n+beats.length,0),'paired beats; candidate and event times/amplitudes match for Off, Auto and Enhanced');
