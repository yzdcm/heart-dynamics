// Re-evaluating a slider replaces a pending beat but never advances the clock.
function solveBody(a=bodySim,inspectOnly=false){return solveBeat(a,state.dominance,inspectOnly)}
function commitBody(m,leads,a=bodySim){
 steadyAdd(a,m);const u=m.nextBody;
 a.start=u;
 a.history.push({...m.hemo,s:u.s,v:u.v,sec:u.sec});
 while(a.history[0].sec<u.sec-65)a.history.shift()
 if(leads){a.ecg.unshift({rr:m.rr,leads});if(a.ecg.length>25)a.ecg.pop()}
}


