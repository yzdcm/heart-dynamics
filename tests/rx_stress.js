const assertStress=require('node:assert/strict');
const state={dominance:0},timing=o=>processSolution(simulate(conduction(o)),state.dominance);
const inf=(id,level=1)=>rxPlateau({...rxEmpty(id),rate:rxConstants(id).cl*level});
let tested=0,warn=0;
for(const auto of [true,false]){
 for(const scene of ['rest','stand','sit','raise','deep','exercise','strain','sleep']){
  if(!auto&&scene==='sleep')continue;
  const a={scene,auto,vent:true,effort:65,respRate:null,hand:{...handDefaults}};
  startExperiment(false,a);
  const run=()=>{const m=solveBeat(a,0,true);a.start=m.nextBody;return m};
  while(a.start.sec<30)run();
  const ref=a.start;
  for(const id of Object.keys(rxAgents))for(const n of [.1,1,4]){
   a.start={...ref,rx:[inf(id,n)]};
   let outside=0;
   for(let t=0;t<12;t++){
    const m=run();tested++;
    assertStress.ok([m.hr,m.pr,m.hemo.map,m.hemo.svr,m.hemo.cvp,m.lvStrength,m.nodal,...m.endZ].every(Number.isFinite),[scene,id,n].join(' '));
    if(m.extrapolated){outside++;warn++}
    if(t===0&&m.extrapolated&&auto&&n===1)console.log('Outside on first beat',scene,id,'MAP',m.hemo.map.toFixed(1))
   }
   if(scene==='rest'&&n===1)console.log(auto?'Auto':'Manual',id,'warn',outside,'last HR/MAP',a.start.hemo.hr,a.start.hemo.map.toFixed(2))
  }
 }
}
console.log('PASS',tested,'beats with infusion. All checked fields finite.',warn,'outside range flags.');
