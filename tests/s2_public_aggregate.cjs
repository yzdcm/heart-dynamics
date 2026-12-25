/* Public aggregate-comparable S2 timing summaries only. No audio or human records. */
const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..');
const src=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8')).worker_parts.map(p=>fs.readFileSync(path.join(root,p),'utf8')).join('\n');
const extra=fs.readFileSync(path.join(root,'src/audio/respiratory-s2.js'),'utf8').split('function s2Label')[0];
function check(){
 const ref=processSolution(simulate(Object.assign(conduction(restDrive),{mechanicsMode:3})),0,true),hemo=bodyValues(ref);
 const seed={z:ref.endZ,prev:keepBeat(ref,true),seq:0,sec:0,phase:0,hemo,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1};
 const out=[];
 for(const [scene,rate,auto,vent] of [['rest',12,true,true],['rest',14,true,true],['rest',20,true,true],['deep',6,true,true],['rest',14,false,true],['rest',14,true,false]]){
  let start={...seed},rows=[];
  for(let i=0;i<124;i++){
    const m=solveBeat({start,auto,vent,hand:{...handDefaults,bpm:80,lock:true},scene,respRate:rate,mechanicsMode:3,onset:0,effort:65,ref:hemo,adultVariant:'reference'},0,true);
    start=m.nextBody;if(i<20)continue;
    const h=m.beats[0],s=s2Observation(m);if(s.at===null)continue;
    const phase=s2BreathPhase(m,0,h.av.off);rows.push({phase,spread:s.spread,hr:m.hr,a:h.av.off-m.q,p:h.pv.off-m.q,stage:s.stage})
  }
  function stat(a,b){const r=rows.filter(x=>x.phase!==null&&x.phase>=a&&x.phase<b);const avg=k=>r.length?+((r.reduce((v,x)=>v+x[k],0)/r.length).toFixed(3)):null;return {n:r.length,hr:avg('hr'),split:avg('spread'),QA2:avg('a'),QP2:avg('p')}}
  const peak=rows.reduce((a,b)=>b.spread>a.spread?b:a);
  out.push({scene,rate,auto,vent,n:rows.length,insp:stat(0,.42),exp:stat(.42,1),endInsp:stat(.25,.42),earlyExp:stat(.42,.59),endExp:stat(.83,1),peak:peak,mean:rows.reduce((v,x)=>v+x.spread,0)/rows.length})
 }
 return out
}
console.log(JSON.stringify(new Function('self',src+'\n'+extra+'\nreturn ('+check.toString()+')()')({}),null,2))
