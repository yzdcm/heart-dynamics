"""Pure model reference, parameter isolation and carry-state checks."""
from pathlib import Path
import json,subprocess
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/'manifest.json').read_text(encoding='utf-8'))
files=manifest['worker_parts'][:-1]+['src/physiology/rest-reference.js','src/physiology/experiment-state.js','src/layout/adult-variants.js']
source='\n'.join((root/f).read_text(encoding='utf-8') for f in files)
test=r"""
const assert=require('node:assert/strict');
const state={dominance:0},ids=['reference','olderSedentary','olderEndurance'];
const newInput=(mechanicsMode,adultVariant,coronaryMode='relative')=>({mechanicsMode,adultVariant,coronaryMode,auto:true,scene:'rest',effort:65,vent:false,hand:{...handDefaults}});
function ref(mode,key){return timing({...restDrive,dominance:0,mechanicsMode:mode,adultVariant:key})}
function total(z){return z.slice(0,8).reduce((s,x)=>s+x,0)+(z.length>12?z[12]+z[13]:0)}
let beats=0,conservation=0;
for(const mode of [0,3]){
 const r=ref(mode,'reference'),s=ref(mode,'olderSedentary'),e=ref(mode,'olderEndurance');
 assert.equal(ref(mode,'reference'),r);assert.equal(ref(mode,'olderSedentary'),s);
 assert.notEqual(r,s);assert.notEqual(s,e);
 assert.equal(r.mechanicsMode??0,mode);assert.equal(s.mechanicsMode??0,mode);
 assert.equal(s.load.lvPassiveScale,1.4);assert.equal(r.load?.lvPassiveScale??1,1);assert.equal(e.load?.lvPassiveScale??1,1);
 for(const k of Object.keys(r.data))assert.deepEqual(r.data[k],e.data[k],k);
 assert.notDeepEqual(r.data.lv,s.data.lv);
 for(const id of ids)for(const cor of ['relative','auto']){
   const a=newInput(mode,id,cor);startExperiment(false,a);
   assert.equal(a.rest,ref(mode,id));assert.deepEqual(a.start.z,a.rest.endZ);
   assert.equal(adultVariantKey(a.adultVariant),id);
   let mark=total(a.start.z);
   for(let i=0;i<8;i++){
     const m=solveBeat(a,0);
     assert.equal(m.mechanicsMode??0,mode);assert.equal(m.load.lvPassiveScale??1,adultVariantScale(id));
     assert.ok(m.endZ.every(Number.isFinite) && Number.isFinite(m.hemo.map) && m.hemo.map>0);
     const error=Math.abs(total(m.endZ)-mark);conservation=Math.max(conservation,error);assert.ok(error<1e-7,error);
     a.start=m.nextBody;beats++
   }
   a.start.rx=[{...rxEmpty('iso'),ce:.2,fast:.1,slow:.1,rate:.005}];
   const oldStart=a.start,oldHistory=a.history,oldReference=a.rest;
   const next=id==='olderSedentary'?'reference':'olderSedentary';
   assert.ok(setAdultVariant(a,next,0));
   assert.equal(a.start,oldStart);assert.equal(a.history,oldHistory);assert.notEqual(a.rest,oldReference);
   assert.equal(a.rest,ref(mode,next));assert.equal(a.track,null);
   assert.ok(a.mechanicalReferenceChanged);
   const m=solveBeat(a,0);assert.equal(m.load.lvPassiveScale??1,adultVariantScale(next));
   assert.ok(m.rx.sites[0].share.iso>0 && m.nextBody.rx[0].rate===.005);
   assert.equal(a.start,oldStart);
 }
}
// Matched initial state: the first LV pressure differs by exactly the extra
// passive component (mode 0); RV and other input parameters do not.
const a=newInput(0,'reference'),b=newInput(0,'olderSedentary');
startExperiment(false,a);startExperiment(false,b);
b.start={...a.start,prev:a.start.prev};b.ref=a.ref;
const x=solveBeat(a,0),y=solveBeat(b,0);
const delta=.4*passivePressure(a.start.z[5],false,1);
assert.ok(Math.abs((y.data.lv[0]-x.data.lv[0])-delta)<1e-9);
assert.equal(x.data.rv[0],y.data.rv[0]);assert.equal(x.lvStrength,y.lvStrength);
console.log(JSON.stringify({beats,conservation,matchedLVPressureDifference:delta,referenceEqualsTraining:true}));
"""
subprocess.run(['node','-'],input=(source+'\n'+test).encode('utf-8'),check=True)
