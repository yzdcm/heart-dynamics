"""Check the embedded worker's active mechanics paths against identical main solves."""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from pack_worker import render_worker
test=r"""
const assert=require('node:assert/strict'),ref=processSolution(simulate(conduction(restDrive)),0),hemo=bodyValues(ref);
let tested=0,buffers=0;
for(const mode of [1,2,3])for(const auto of [false,true]){
 const a={start:{z:ref.endZ,prev:keepBeat(ref,true),seq:0,sec:0,phase:0,hemo,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1},mechanicsMode:mode,auto,scene:'exercise',effort:50,vent:true,respRate:16,onset:0,hand:{...handDefaults},ref:hemo};
 a.start.rx=[rxPlateau({...rxEmpty('ne'),rate:.5*rxConstants('ne').cl})];
 for(let i=0;i<15;i++){
   const expected=solveBeat(a,0),trace=profiles(expected);
   const {prev,...rest}=a.start;
   const {rr,dt,n,startMs,cycles,contract,aDur,syst,lus,splitLoad,atrStrength,lvStrength,rvStrength,beats,data,region}=prev;
   const carry={rr,dt,n,startMs,cycles,contract,aDur,syst,lus,splitLoad,atrStrength,lvStrength,rvStrength,beats,region,data:{tv:data.tv,pv:data.pv,mv:data.mv,av:data.av}};
   const input={...a,start:{...rest,prev:carry}};let actual;
   self.postMessage=(r,b)=>{actual=r;buffers+=b.length};
   self.onmessage({data:{stamp:tested,input,dominance:0}});
   assert.ok(!actual.unavailable);assert.equal(actual.stamp,tested);
   actual.beat.prev=prev;assert.deepEqual(actual.beat,expected);assert.deepEqual(actual.trace,trace);
   a.start=actual.beat.nextBody;tested++
 }
}
console.log(JSON.stringify({workerActiveBeats:tested,transferBuffers:buffers}));
"""
subprocess.run(['node','-'],input=('const self={};\n'+render_worker()+'\n'+test).encode(),check=True)
