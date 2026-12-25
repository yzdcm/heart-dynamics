'use strict';
// N09/N10/N11: comparison of actual packed workers and the page handlers.
// Usage: node tests/rx_boundary_regression.cjs BASE.html CANDIDATE.html
// Optional --integrated compares the behavior to the candidate's own
// unchanged initial state and continuous-playback oracle. It does not
// demand cross-version numerical identity after separately authorized
// cell/circulation fixes. Isolated mode additionally checks old equality.
const fs=require('node:fs'),A=require('node:assert/strict'),crypto=require('node:crypto'),{performance}=require('node:perf_hooks');
const [baseline,candidate,...options]=process.argv.slice(2),integrated=options.includes('--integrated');if(!baseline||!candidate)throw Error('Supply frozen before/after HTMLs');
function source(html,token){const start=html.lastIndexOf('\n'+token)+1,end=html.indexOf('\n}',start);A.ok(start>0&&end>start,token);return html.slice(start,end+2)}
function open(file){
 const bytes=fs.readFileSync(file),html=bytes.toString('utf8'),sha=crypto.createHash('sha256').update(bytes).digest('hex');
 const p=JSON.parse(html.match(/const beatWorkerSource\s*=\s*("(?:[^"\\]|\\.)*");/)[1]);
 const steady=html.slice(html.lastIndexOf('\nconst steadLimits=')+1,html.lastIndexOf('\nfunction steadyLabel()'));
 const calc=new Function('self',p+'\n'+steady+'\n'+
 'const initial=()=>{const m=conduction(restDrive);m.mechanicsMode=3;const b=processSolution(simulate(m),0);return {z:b.endZ.slice(),prev:keepBeat(b,true),seq:0,sec:0,phase:0,hemo:bodyValues(b),s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1}};'+
 'return {initial,solve:solveBeat,agents:rxAgents,act:rxDoseAction,empty:rxEmpty,pl:rxPlateau,advance:rxAdvance,pd:rxPD,bounds:rxDoseBounds,equil:rxEquilibrated,steadyAdd,handDefaults,capture:rxCapture,cond:conduction,keep:keepBeat};')({});
 const initial=calc.initial();
 function make(auto=true,hand={},scene='rest',vent=true){
  const start=structuredClone(initial);return {scene,auto,mechanicsMode:3,adultVariant:'reference',coronaryMode:'relative',vent,onset:0,respRate:null,effort:65,hand:{...calc.handDefaults,...hand},ref:structuredClone(start.hemo),start,track:null,history:[],ecg:[]}
 }
 const step=(a)=>{const m=calc.solve(a,0,true);calc.steadyAdd(a,m);a.start=m.nextBody;return m};
 const pump=(id,dose)=>calc.act([],id,'pump',dose).items[0],bolus=(id,dose)=>calc.act([],id,'inject',dose).items[0];
 const vals=m=>({hr:m.hr,pr:m.pr,co:m.hemo.co,map:m.hemo.map,svr:m.hemo.svr,lv:m.lvStrength,rv:m.rvStrength,stress:m.stress,ca:Math.max(...m.ec.cai),capture:m.ec.capture,extrapolated:m.extrapolated});
 function commit(a,m){calc.steadyAdd(a,m);a.start=m.nextBody}
 function runtime(a,startClock){
  const state={clock:startClock},ui={key:'epi'},en=(zh,eng)=>eng,container={n:0,steadyLabel:''};
  let tm=calc.solve(a,0,true),r;
  // Run the actual event handlers. DOM rendering/audio are stubbed, not the solver.
  const script=['function rxBoundary(','function rxSessionEvent(','function rxSettle(','function jumpSteady('].map(s=>source(html,s)).join('\n');
  r=new Function('bodySim','state','rxUI','rxList','rxCapture','rxPlateau','rxEquilibrated','mod','commitBody','solveBody','publishBeat','cancelRange','stopSounds','profiles','recalc','rxVisibility','rxSync','invalidate','epLang','read','getTm',
   'let previous=0,trace=null,tm=getTm();const sound={};'+script+'\nreturn {settle(){rxSettle()},jump(){jumpSteady()},dose(x,id){rxBoundary();rxSessionEvent(x,"pump",id)},sync(){tm=getTm()}}')(
   a,state,ui,()=>a.start.rx??[],calc.capture,calc.pl,calc.equil,x=>x-Math.floor(x),(m,l)=>{commit(a,m);container.n++},()=>calc.solve(a,0,true),m=>{tm=m;r.sync()},()=>{},()=>{},()=>null,()=>{tm=calc.solve(a,0,true);r.sync()},()=>{},()=>{},()=>{},en,(k,v)=>{container.steadyLabel=v},()=>tm);
  return {r,state,container,get tm(){return tm}};
 }
 return {sha,make,step,pump,bolus,vals,runtime,commit,...calc};
}
function finite(m){A.ok(m.nextBody.z.every(Number.isFinite),'circuit state');A.ok(m.ecCarry.end.every(Number.isFinite),'cell state');A.ok(Number.isFinite(m.hr)&&m.hr>0&&Number.isFinite(m.hemo.map)&&m.nextBody.sec>0,'finite vital state');}
function fill(a,rate){return Object.assign(a.start,{rx:rate})}
const pre=open(baseline),post=open(candidate),all=Object.keys(post.agents);A.equal(all.length,12);
const out={baseline:pre.sha,candidate:post.sha,integrated,zero:[],autoZero:0,ordinary:{n:0},extremes:{n:0},shortcut:[],reference:[],cost:{}};
const backgrounds=[
 ['lower',{bpm:40,sym:0,vagus:1}],['upper',{bpm:160,sym:1,vagus:0}],['mid',{bpm:80,sym:0,vagus:0}],['highSym',{bpm:80,sym:1,vagus:0}],['highVag',{bpm:80,sym:0,vagus:1}],['locked',{bpm:80,lock:true,sym:1,vagus:1}]
];
for(const [label,hand] of backgrounds){
 const no=post.solve(post.make(false,hand,'rest',false),0,true);
 for(const id of all){
  for(const kind of ['pump','inject','trace']){
   const dose=post.bounds(id).min,rx=kind==='trace'?[{...post.empty(id),ce:1e-13}]:[post.act([],id,kind,dose).items[0]];
   const a=post.make(false,hand,'rest',false);fill(a,rx);const m=post.solve(a,0,true);finite(m);A.equal(m.hr,no.hr,label+' '+id+' '+kind);
   if(kind!=='trace'){
    A.deepEqual(post.vals(m),post.vals(no),label+' first dose equality');A.deepEqual(m.endZ,no.endZ);A.deepEqual(m.ecCarry.end,no.ecCarry.end)
   }
   if(id==='phe'&&kind==='pump'){
    const b=pre.make(false,hand,'rest',false);fill(b,[pre.pump(id,dose)]);out.zero.push({label,old:pre.solve(b,0,true).hr,new:m.hr,noDrug:no.hr})
   }
  }
  // Test all agents in midpoint plateau with high/low neural tone and at caps.
  if(['mid','highSym','highVag','locked'].includes(label)){
   const a=post.make(false,hand,'rest',false),b=pre.make(false,hand,'rest',false);fill(a,[post.pl(post.pump(id,.5))]);fill(b,[pre.pl(pre.pump(id,.5))]);let m,j;
   // All ordinary arms are exactly unchanged when the numerical bounds agree.
   for(let i=0;i<14;i++){m=post.step(a);finite(m);if(!integrated){j=pre.step(b);A.deepEqual(post.vals(m),pre.vals(j));A.deepEqual(m.endZ,j.endZ)}out.ordinary.n++}
  }
  for(const dose of [post.bounds(id).max,post.bounds(id).min]){
   const a=post.make(false,hand,'rest',false);fill(a,[post.pl(post.pump(id,dose))]);
   // Guard cannot introduce a newly more extreme HR than the old numerical
   // domain or change a baseline that is already outside it.
   let m;for(let i=0;i<8;i++){m=post.step(a);finite(m);A.ok(m.hr>=Math.min(32,no.hr)&&m.hr<=Math.max(180,no.hr));out.extremes.n++}
  }
 }
}
// Extra same-kernel automatic conditions: physical outputs must agree
// when the drug has not reached the effect site yet. The outside-example
// annotation may use a different description/guard for drug experiments.
for(const scene of ['rest','stand','exercise','deep']){
 for(const id of all){
  const a=post.make(true,{},scene,true),b=post.make(true,{},scene,true);fill(b,[post.pump(id,.5)]);
  const no=post.solve(a,0,true),zero=post.solve(b,0,true);finite(zero);
  const nv=post.vals(no),zv=post.vals(zero);delete nv.extrapolated;delete zv.extrapolated;
  A.deepEqual(zv,nv);A.deepEqual(zero.endZ,no.endZ);A.deepEqual(zero.ecCarry.end,no.ecCarry.end);out.autoZero++
 }
}
const protocols=[['rest','epi',4],['stand','ne',2],['exercise','ne',4],['rest','epi',.5],['rest','phe',post.bounds('phe').max,true]];
for(const [scene,id,dose,persistent] of protocols){
 const row={scene,id,dose};
 for(const [key,x] of [['old',pre],['new',post]]){
  const a=persistent?x.make(false,{bpm:160,sym:1,vagus:0},scene,true):x.make(true,{},scene,true);fill(a,[x.pump(id,dose)]);a.rxSession={revision:1,origin:0,base:{},events:[]};let ui=x.runtime(a,0);ui.r.settle();
  row[key]={t:a.start.sec,hr:ui.tm.hr,map:ui.tm.hemo.map,extrapolated:ui.tm.extrapolated,steady:!!a.track?.ready,avg:a.track?.avg??null};
  if(key==='new') {
   A.ok(a.start.sec<=104,'bounded shortcut');
   if(integrated){
     // Same post-fix initial condition, forcing exact PK plateau exactly as
     // the shortcut does. Compare whether continuous normal beat commits
     // recover; if so the shortcut must reach that very convergence too.
     const live=persistent?x.make(false,{bpm:160,sym:1,vagus:0},scene,true):x.make(true,{},scene,true);
     fill(live,[x.pl(x.pump(id,dose))]);let m,extrapolated=0;
     while(!live.track?.ready&&live.start.sec<100){m=x.step(live);finite(m);extrapolated+=+m.extrapolated}
     row.oracle={t:live.start.sec,steady:!!live.track?.ready,extrapolated};
     A.equal(!!a.track?.ready,!!live.track?.ready,'Shortcut vs sequential playback '+scene+' '+id);
     if(live.track?.ready)A.equal(a.start.sec,live.start.sec,'First accepted window');
     else A.ok(a.start.sec>=100,'Finite unsettled playback advances to budget');
   }else if(!persistent)A.ok(a.track?.ready,'convergence recovered '+id+' '+scene);
   else A.ok(!a.track?.ready&&ui.tm.extrapolated,'persistent outside-range control');
  }
 }
 out.shortcut.push(row)
}
// Both boundary cases: before first P (seed's last complete beat),
// ordinary +10 s (committed preceding beat), and mid-beat (commit before dose).
for(const [scenario,age,fraction] of [['exercise',0,0],['stand',10,0],['exercise',0,.5],['stand',10,.61]]){
 const row={scenario,age,fraction};
 for(const [key,x] of [['old',pre],['new',post]]){
  const a=x.make(true,{},scenario,true);while(a.start.sec<age)x.step(a);
  const ui=x.runtime(a,a.start.seq+fraction),prior={hr:a.start.hemo.hr,map:a.start.hemo.map,co:a.start.hemo.co,svr:a.start.hemo.svr,pr:a.start.prev.q};
  const during={hr:ui.tm.hr,map:ui.tm.hemo.map,co:ui.tm.hemo.co,svr:ui.tm.hemo.svr,pr:ui.tm.pr};
  ui.r.dose([x.pump('ne',.5)],'ne');
  const stored=a.rxSession.base;row[key]={prior,during,stored,committed:ui.container.n};
  if(key==='new')A.deepEqual(stored,fraction?during:prior);
 }
 out.reference.push(row)
}
// Timing scope: steady coupled one-beat computation on Node, unprofiled.
// Alternate version order; shared physical settings. First sample warms both caches.
if(!integrated&&!options.includes('--skip-perf'))for(const config of [['none',null],['ISO', 'iso'],['PRO','pro']]){
 const settings=()=>({auto:true,hand:{},scene:'rest',vent:true});
 const samples={old:[],new:[]};for(let i=0;i<13;i++){
  for(const [key,x] of i%2?[['new',post],['old',pre]]:[['old',pre],['new',post]]){
   const a=x.make(true,{},'rest',true);if(config[1])fill(a,[x.pl(x.pump(config[1],.5))]);
   for(let j=0;j<3;j++)x.step(a);
   const t=performance.now();for(let j=0;j<24;j++)x.step(a);let dt=(performance.now()-t)/24;if(i)samples[key].push(dt);
  }
 }
 const med=a=>a.toSorted((a,b)=>a-b)[Math.floor(a.length/2)];out.cost[config[0]]={oldMedian:med(samples.old),newMedian:med(samples.new),samples};
}
console.log(JSON.stringify(out,null,2));
