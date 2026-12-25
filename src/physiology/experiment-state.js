const bodySim={auto:true,scene:'rest',effort:65,vent:true,respRate:null,respRateByScene:{},hand:{...handDefaults},bank:0,page:0};
function startExperiment(reset=false,a=bodySim){
 if(reset)Object.assign(a,{mechanicsMode:0,coronaryMode:'relative',auto:true,scene:'rest',effort:65,vent:true,respRate:null,respRateByScene:{},hand:{...handDefaults},bank:0,page:0,ghost:null,pv:0});
 const ref=timing({...restDrive,dominance:state.dominance});
 a.ref=bodyValues(ref);a.rest=ref;a.pv??=0;
 a.start={z:ref.endZ,prev:keepBeat(ref,true),seq:0,sec:0,phase:0,hemo:a.ref,s:0,v:0,vaso:0,vein:0,pool:0,
   work:0,muscle:0,sleep:0,ca:1};
 a.rxSession=null;
 a.history=[{...a.ref,sec:0,s:0,v:0}];a.ecg=[];a.onset=0;a.pointer=null;a.track=null;
}
function respPhase(f){
 const r=f.tm.resp;
 if(r?.steps)return respiratoryPhaseAt(r,f.t/1000);
 return r?mod(r.phase+r.hz*f.t/1000):mod((f.j+f.t/f.tm.rr)/f.tm.cycles)
}
