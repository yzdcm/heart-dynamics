"""Active efficacy paths via the actual packed Worker handler.
Standalone branch uses an ISA fixture only when the catalogue is not merged.
"""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from pack_worker import render_worker
test=r"""
const assert=require('node:assert/strict'),actual=!!rxAgents.pin;
rxAgents.pin??={t:[300,1260,.7,24],k:[.24,0,.24,0],eff:[.30,0,.30,0],block:true};
const ref=processSolution(simulate(conduction(restDrive)),0),hemo=bodyValues(ref);
let tested=0,buffers=0;
for(const mechanicsMode of [0,3])for(const coronaryMode of ['relative','auto'])for(const auto of [false,true]){
 const a={start:{z:ref.endZ.slice(),prev:keepBeat(ref,true),seq:0,sec:0,phase:0,hemo,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1},mechanicsMode,coronaryMode,auto,scene:'exercise',effort:50,vent:true,respRate:16,onset:0,hand:{...handDefaults},ref:hemo};
 a.start.rx=[rxPlateau({...rxEmpty('pin'),rate:.5*rxConstants('pin').cl})];
 for(let i=0;i<16;i++){
   if(i===8)a.start.rx.push(rxPlateau({...rxEmpty('iso'),rate:.5*rxConstants('iso').cl}));
   const expected=solveBeat(a,0),trace=profiles(expected);
   const {prev,...rest}=a.start;
   const {rr,dt,n,startMs,cycles,contract,aDur,syst,lus,splitLoad,atrStrength,lvStrength,rvStrength,beats,data,region}=prev;
   const carry={rr,dt,n,startMs,cycles,contract,aDur,syst,lus,splitLoad,atrStrength,lvStrength,rvStrength,beats,region,data:{tv:data.tv,pv:data.pv,mv:data.mv,av:data.av}};
   const {auto,hand,scene,effort,vent,respRate,onset,ref,mechanicsMode,coronaryMode}=a;
   const input={start:{...rest,prev:carry},auto,hand,scene,effort,vent,respRate,onset,ref,mechanicsMode,coronaryMode};let result;
   self.postMessage=(r,b)=>{result=r;buffers+=b.length};
   self.onmessage({data:{stamp:tested,input,dominance:0}});
   assert.ok(!result.unavailable);assert.equal(result.stamp,tested);
   result.beat.prev=prev;assert.deepEqual(result.beat,expected);assert.deepEqual(result.trace,trace);
   a.start=result.beat.nextBody;tested++
 }
}
console.log(JSON.stringify({workerActiveBeats:tested,transferBuffers:buffers,actualCatalogue:actual}));
"""
subprocess.run(['node','-'],input=('const self={};\n'+render_worker()+'\n'+test).encode(),check=True)
