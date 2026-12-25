'use strict';
// Real solver isolation / washout / locked HR; separate injected failure fixtures
// verify termination conditions without pretending to supply measured physiology.
const fs=require('node:fs'),assert=require('node:assert/strict'),read=p=>fs.readFileSync(p,'utf8');
const chart=read('src/charts/reference-and-steady-state.js'),trial=chart.slice(chart.indexOf('function steadyTrial('),chart.indexOf('function steadyCompare('));
const src=JSON.parse(read('manifest.json')).worker_parts.slice(0,-1).concat(['src/physiology/rest-reference.js','src/physiology/experiment-state.js','src/physiology/commit-body.js','src/charts/reference-and-steady-state.js']).map(read).join('\n');
function genuine(){
 const mk=(key,auto=true)=>{const a={adultVariant:key,olderResponse:true,mechanicsMode:3,scene:'rest',effort:65,auto,vent:false,hand:{...handDefaults},respRateByScene:{},coronaryMode:'relative'};startExperiment(false,a);return a};
 const e=mk('reference');e.start.rx=rxDoseAction(rxDoseAction([],'iso','inject',.25).items,'pro','pump',.1).items;
 const without={...e,start:{...e.start,rx:e.start.rx.filter(x=>x.rate>0)}};const old=[e.start,e.history,e.ecg,e.rxSession,e.track,e.hand,e.respRateByScene],snap=JSON.stringify(e.start);
 Object.freeze(e);Object.freeze(e.hand);Object.freeze(e.respRateByScene);Object.freeze(e.start.rx[0]);
 const r=steadyTrial(e),w=steadyTrial(without);assert.ok(r);assert.deepEqual(r,w);
 assert.deepEqual([e.start,e.history,e.ecg,e.rxSession,e.track,e.hand,e.respRateByScene].map((x,i)=>x===old[i]),Array(7).fill(true));assert.equal(JSON.stringify(e.start),snap);
 // Old/small/large and locked HR: drug binding persists despite fixed pacemaker rate.
 let locked=0;const hrs={};
 for(const key of ['smallerAdult','reference','tallerAdult','olderSedentary','olderEndurance']){
   const a=mk(key,false);a.hand={...a.hand,lock:true,bpm:90,sym:.2,vagus:0};
   a.start.rx=rxDoseAction(rxDoseAction([],'iso','pump',.09,key).items,'pin','pump',.1,key).items;
   const copy=JSON.stringify(a.start),r=steadyTrial(a);assert.ok(r,key);assert.ok(Math.abs(r.hr-90)<1e-9,`${key}: ${r.hr}`);assert.equal(JSON.stringify(a.start),copy);
   const m=solveBeat({...a,start:{...a.start,rx:a.start.rx.map(rxPlateau)}},0,true);
   assert.equal(m.hr,90);assert.ok(m.rx.sites[0].share.pin>0&&m.rx.sites[0].share.iso>0);hrs[key]=r.hr;locked++
 }
 const after=steadyTrial(e);assert.deepEqual(r,after);
 let rejected=0;
 for(const items of [[{id:'missing',fast:1,slow:0,ce:0,rate:0}], [{...rxEmpty('ne'),rate:-1}], [rxEmpty('ne'),rxEmpty('ne')],[{...rxEmpty('ne'),ce:1},{...rxEmpty('epi'),ce:1}], [{...rxEmpty('ne'),ce:NaN}]]){
   assert.equal(steadyTrial({...e,start:{rx:items}}),null);rejected++
 }
 assert.equal(steadyTrial({...e,adultVariant:'schoolChild'}),null);assert.equal(steadyTrial({...e,adultVariant:'not-a-subject'}),null);
 console.log(JSON.stringify({realSolverLocked:locked,hr:hrs,mixedBolusPumpIdenticalToWashedPump:true,repeatEquality:true,invalidFixtures:rejected,steadyRest:{hr:r.hr,co:r.co}}));
}
new Function('state','self','assert',src+'\n('+genuine.toString()+')()')({dominance:0},{},assert);
function guard(id){
 let solves=0;const cfg={adultVariant:'reference',start:{sec:901,rx:[]},hand:{},respRateByScene:{}};
 const initial=(_,a)=>{a.start={sec:0};a.rest={referenceStatus:{converged:id!=='unverified'}}};
 const solve=a=>{if(++solves>5)throw Error('no progress guard: '+id);
  let sec=id==='early'?29:id==='exact100'?100:id==='over100'?101:30;const m={nextBody:{sec,hemo:{map:90},z:[1,2]},ecCarry:{end:[1,2]}};
  if(id==='zero')m.nextBody.sec=0;if(id==='backward')m.nextBody.sec=-1;if(id==='clockNaN')m.nextBody.sec=NaN;
  if(id==='mapInfinity')m.nextBody.hemo.map=Infinity;if(id==='bloodNaN')m.nextBody.z[0]=NaN;if(id==='emptyBlood')m.nextBody.z=[];if(id==='missingVector')m.nextBody.z={length:2};if(id==='ecNaN')m.ecCarry.end[0]=NaN;
  return m
 };
 const commit=(m,_,a)=>{a.start=m.nextBody;a.track={ready:true,avg:{ok:true}}};
 const names=['rxAgents','adultVariantProfiles','rxPresent','pediatricPopulation','corEnabled','rxComparePump','startExperiment','solveBody','commitBody'];
 const f=new Function(...names,trial+';return steadyTrial')({}, {reference:1},()=>false,()=>false,()=>false,()=>null,initial,solve,commit);
 const out=f(cfg);assert.equal(!!out,['exact100','ok'].includes(id),id);assert.equal(cfg.start.sec,901);assert.equal(solves,id==='unverified'?0:id==='early'?2:1);
}
for(const id of ['unverified','early','zero','backward','clockNaN','mapInfinity','bloodNaN','emptyBlood','missingVector','ecNaN','over100','exact100','ok'])guard(id);
console.log('13 synthetic termination/acceptance fixtures passed.');
