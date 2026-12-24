const state={dominance:0},timing=opts=>processSolution(simulate(conduction(opts)),0);
const trial=(auto,id,x,scene='rest',time=65,second=null,vent=false)=>{
 let a={scene,auto,vent,respRate:null,hand:{...handDefaults},effort:65};
 startExperiment(false,a);
 const run=(sec)=>{let m,stop=a.start.sec+sec;while(a.start.sec<stop){m=solveBeat(a,0,true);a.start=m.nextBody}return m};
 run(28);a.onset=a.start.sec;
 if(id){a.start.rx=[{...rxEmpty(id),rate:x*rxConstants(id).cl}];if(second)a.start.rx.push({...rxEmpty(second),rate:rxConstants(second).cl});a.start.rx=a.start.rx.map(rxPlateau)}
 return run(time)
};
if(typeof validateRx==='undefined'){
console.log('agent · dose · auto? · HR · MAP · SBP · DBP · SVR · SV · CO · PR · LV strength · raw S V · effective S V');
for(const auto of [true,false])for(const id of [null,...Object.keys(rxAgents)])for(const x of (id==='epi'?[.1,1,4]:[1])){
 const m=trial(auto,id,x);let {map,sbp,dbp,co,svr,sv}=m.hemo;
 console.log(id,x,auto?'A':'M',...[m.hr,map,sbp,dbp,svr,sv,co,m.pr,m.lvStrength,m.control.s,m.control.v,m.rx?.sympathetic,m.rx?.vagal].map(v=>v?.toFixed(2)))
}
}
