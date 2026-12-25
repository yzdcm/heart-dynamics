const defaultMechanicsMode=3;
const bodySim={olderResponse:true,mechanicsMode:defaultMechanicsMode,adultVariant:'reference',auto:true,scene:'rest',effort:65,vent:true,respRate:null,respRateByScene:{},hand:{...handDefaults},bank:0,page:0};
function setMechanicalReference(a,dominance=state.dominance){
 // The neutral baseline has no drug, respiratory perturbation or quantitative
 // coronary experiment. Match its mechanics mode, not the old unconditionally
 // uncoupled pressure equation. Cache lookup does not change live blood volume.
 const ref=timing({...restDrive,bpm:populationExample(a.adultVariant)?.bpm??restDrive.bpm,dominance,mechanicsMode:a.mechanicsMode??0,adultVariant:adultVariantKey(a.adultVariant)});
 a.ref=bodyValues(ref);a.rest=ref;
 return ref
}
function setMechanicalMode(a,mode,dominance=state.dominance){
 if(!Number.isInteger(mode)||mode<0||mode>3)throw Error('invalid mechanics mode');
 if((a.mechanicsMode??0)===mode)return false;
 a.mechanicsMode=mode;setMechanicalReference(a,dominance);
 a.mechanicalReferenceChanged=true;a.track=null;a.ghost=null;
 return true
}
function startExperiment(reset=false,a=bodySim,dominance=state.dominance){
 // Full product reset restores normal coupling; custom historical test inputs
 // retain their specified mode, or the legacy mode when not specified.
 if(reset)Object.assign(a,{olderResponse:a===bodySim?true:a.olderResponse,mechanicsMode:a===bodySim?defaultMechanicsMode:(a.mechanicsMode??0),adultVariant:a===bodySim?'reference':adultVariantKey(a.adultVariant),coronaryMode:'relative',auto:true,scene:'rest',effort:65,vent:true,respRate:null,respRateByScene:{},hand:{...handDefaults},bank:0,page:0,ghost:null,pv:0});
 const ref=setMechanicalReference(a,reset&&a===bodySim?0:dominance);
 a.mechanicalReferenceChanged=false;a.pv??=0;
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
