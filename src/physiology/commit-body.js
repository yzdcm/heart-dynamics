// Re-evaluating a slider replaces a pending beat but never advances the clock.
function solveBody(a=bodySim,inspectOnly=false){return solveBeat(a,state.dominance,inspectOnly)}
function commitBody(m,leads,a=bodySim){
 steadyAdd(a,m);const u=m.nextBody;
 a.start=u;
 const point={...m.hemo,s:u.s,v:u.v,sec:u.sec};
 // The UI only inspects committed, real model beats; exclude speculative
 // workers and background A/B steady-state copies. No solver input changes.
 if(a===bodySim)point.s2Event=s2Observation(m);
 a.history.push(point);
 while(a.history[0].sec<u.sec-65)a.history.shift()
 if(leads){a.ecg.unshift({rr:m.rr,leads});if(a.ecg.length>25)a.ecg.pop()}
}


