
'use strict';
// Node 20+; test source in this checkout or actual inline worker from a built HTML.
// Run: node tests/coronary_dominance_transition.cjs [candidate.html]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const parts=JSON.parse(read('manifest.json')).worker_parts;
const worker=process.argv[2]?JSON.parse(fs.readFileSync(path.resolve(process.argv[2]),'utf8').match(/const beatWorkerSource=("(?:[^"\\]|\\.)*")\s*;/)[1]):parts.slice(0,-1).map(read).join('\n');
const supplemental=['src/physiology/rest-reference.js','src/physiology/experiment-state.js','src/charts/reference-and-steady-state.js'].map(read).join('\n');
const report=new Function('assert','const self={};\n'+worker+'\nconst state={dominance:0};\n'+supplemental+'\nreturn ('+verify.toString()+')()')(assert);
console.log(JSON.stringify(report,null,2));
function verify(){
 const report={beats:0,samples:0,maxMassError:0,maxReservoirError:0,maxSeedError:0,negativePortBeats:0,transitions:[],noChange:[],controls:{}};
 const add=a=>a.reduce((s,x)=>s+x,0);
 const mass=z=>add(z.slice(0,8))+(z[12]||0)+(z[13]||0);
 const check=(m,before)=>{
   report.beats++;report.samples+=m.n;
   const dz=Math.abs(mass(m.endZ)-mass(before));report.maxMassError=Math.max(report.maxMassError,dz);assert(dz<1e-8);
   assert(m.endZ.every(Number.isFinite));assert(m.data&&m.data.vrv.every(x=>Number.isFinite(x)&&x>=0));
   for(const [j,k] of ['L','R'].entries()){
    const store=m.data['cStore'+k],f=m.data['cArt'+k],r=m.data['cVein'+k];
    let err=Math.abs(m.endZ[12+j]-store[0]-(add(f)-add(r))*m.dt/1000);
    report.maxReservoirError=Math.max(err,report.maxReservoirError);
    assert(err<1e-8);assert(store.every(x=>Number.isFinite(x)&&x>=-1e-12));
   }
   if(m.data.cArtL.some(v=>v<0)||m.data.cArtR.some(v=>v<0))report.negativePortBeats++;
 };
 const commit=(a,m)=>{check(m,a.start.z);steadyAdd(a,m);a.start=m.nextBody};
 function settle(a,dom,maxSec=100,minSec=30){
   state.dominance=dom;const start=a.start.sec;let last=null;
   while(a.start.sec-start<maxSec){
     last=solveBeat(a,dom,true);commit(a,last);
     if(a.track?.ready&&a.start.sec-start>=minSec)return last
   }
   assert.fail('not settled in '+maxSec+'s '+JSON.stringify([dom,a.scene,a.coronaryMode,a.start.sec,a.track?.rows.length,last?.extrapolated]));
 }
 function seed(dom,scene,mode,vent){
   state.dominance=dom;const a={scene,auto:true,vent,effort:65,hand:{...handDefaults},mechanicsMode:3,coronaryMode:mode};
   startExperiment(false,a);a.coronaryMode=mode;return a
 }
 function summarize(m){return {firstL:m.data.cArtL[0]*60,firstR:m.data.cArtR[0]*60,L:m.coronarySummary.left,R:m.coronarySummary.right,tone:m.coronarySummary.tone,co:m.hemo.co,map:m.hemo.map}}
 function verifySeed(m,old,from,to){
   const left0=m.data.cStoreL[0],right0=m.data.cStoreR[0],diff=Math.abs(left0+right0-old[12]-old[13]);
   report.maxSeedError=Math.max(report.maxSeedError,diff);assert(diff<1e-12);
   // Donor transferable territory is an explicit, auditable initialization rule.
   const s0=corConfig(from)[1].share,s1=corConfig(to)[1].share;
   if(s1<s0)assert(Math.abs(right0-old[13]*s1/s0)<1e-12);
   else assert(Math.abs(left0-old[12]*(1-s1)/(1-s0))<1e-12);
   for(const [k,i] of [['vra',0],['vrv',1],['vla',4],['vlv',5]])assert(Object.is(m.data[k][0],old[i]),k+' changed during relabel');
   assert(m.nextBody.coronaryReg.dominance===to);
 }
 for(const [scene,vent] of [['rest',false],['exercise',true]]){
  for(const mode of ['fixed','auto','hyperemic'])for(const from of [0,1,2]){
   const a=seed(from,scene,mode,vent),old=settle(a,from),base=a.start.sec,stableKey=a.track.key;
   assert(a.track.ready);assert(a.start.coronaryReg.dominance===from);
   for(const to of [0,1,2].filter(x=>x!==from)){
    // Both target scenarios use exactly the same committed snapshot. There is
    // no UI-side mutation of committed arrays if the chooser is clicked twice.
    const b={...a,start:a.start,track:structuredClone(a.track)};
    state.dominance=to;assert(steadyKey(b)!==stableKey);
    const before=b.start.z.slice(),frozen=JSON.stringify(b.start.coronaryReg);
    const first=solveBeat(b,to,true),again=solveBeat(b,to,true);
    assert.deepEqual(b.start.z,before);assert.equal(JSON.stringify(b.start.coronaryReg),frozen);
    assert.deepEqual(again.data.cStoreL,first.data.cStoreL);assert.deepEqual(again.data.cStoreR,first.data.cStoreR);
    assert.deepEqual(again.data.cArtR,first.data.cArtR);
    verifySeed(first,before,from,to);
    commit(b,first);assert(!b.track.ready);assert.equal(b.track.rows.length,1);
    assert(Math.abs(b.track.born-base)<1e-9);
    // No second remap after committing. The next store starts at saved state.
    const next=solveBeat(b,to,true);
    assert(Object.is(next.data.cStoreL[0],b.start.z[12]));
    assert(Object.is(next.data.cStoreR[0],b.start.z[13]));
    commit(b,next);
    const last=settle(b,to,100,18);
    report.transitions.push({scene,vent,mode,from,to,before:summarize(old),first:summarize(first),stable:summarize(last),settleSeconds:b.start.sec-base});
   }
   state.dominance=from;const m=solveBeat(a,from,true);
   assert.equal(m.data.cStoreL[0],a.start.z[12]);assert.equal(m.data.cStoreR[0],a.start.z[13]);
   report.noChange.push({scene,mode,from,steadySeconds:base});
  }
 }
 // Check enable/disable paths preserve every stored mL across dominance changes.
 {
   const a=seed(0,'rest','fixed',false);settle(a,0);a.coronaryMode='relative';
   state.dominance=1;const old=a.start.z.slice(),off=solveBeat(a,1,true);
   assert(off.endZ.length===12);assert(Math.abs(mass(off.endZ)-mass(old))<1e-8);
   a.start=off.nextBody;a.coronaryMode='fixed';
   const before=a.start.z.slice(),on=solveBeat(a,1,true);
   assert.equal(on.data.cStoreL[0],.005*corConfig(1)[0].share*55);
   assert.equal(on.data.cStoreR[0],.005*corConfig(1)[1].share*55);
   check(on,before);
 }
 // Negative pressure gradient stays signed; no switch fix clips reverse flow.
 {
   const cfg=corConfig(0)[0],v=.005*cfg.share*80;
   const inout=corFlowAt(v,cfg,1,60,6,140,25,0,.0005);
   assert(inout[0]<0&&inout[1]>0);report.controls.signedPorts=inout;
 }
 // Coronary convergence isn't determined by the small whole-body metrics alone.
 {
   const a=seed(0,'rest','fixed',false);state.dominance=0;
   settle(a,0);
   const oldKey=steadyKey(a);const m=solveBeat(a,0,true);
   // A single explicitly extrapolated beat resets the stability window.
   steadyAdd(a,{...m,extrapolated:true});assert(!a.track.ready&&a.track.rows.length===0);assert.equal(a.track.born,m.nextBody.sec);assert.equal(oldKey,a.track.key);
   steadyReset(a);let b;
   for(let i=0;i<75;i++){
    b=solveBeat(a,0,true);
    // Artificial observation-only drift: purely tests full-window rejection.
    b.coronarySummary={...b.coronarySummary,right:35+i};
    commit(a,b);assert(!a.track.ready,'false coronary convergence');
   }
 }
 return report
}
