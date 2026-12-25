function bodyValues(m){
 const q=m.beats[0],d=m.data,mean=k=>d[k].reduce((s,x)=>s+x,0)/m.n;
 const cvp=mean('ra'),thor=mean('thor'),sv=q.av.sum;
 // Model resistances describe the vascular beds. A transitory pressure/CO ratio
 // also includes reservoir filling and must not be used as their control input.
 return {hr:m.hr,sbp:q.aoMax,dbp:q.aoMin,map:mean('ao'),cvp,tmRA:d.pericardial?cvp-thor-mean('pericardial'):cvp-thor,thor,
   pap:mean('pa'),pas:q.paMax,pad:q.paMin,lap:mean('la'),edp:q.mv.hasClose?d.lv[Math.round(q.mv.off/m.dt)]:null,
   edv:q.comparable?q.lvEDV:null,esv:q.comparable?q.lvESV:null,sv:q.comparable?sv:null,co:q.comparable?sv*m.hr/1000:null,
   ef:q.comparable?sv/q.lvEDV*100:null,comparable:q.comparable,rvsv:q.rvComparable?q.pv.sum:null,vr:(mean('rs')+(d.cVein?mean('cVein'):0))*.06,
   svr:m.resistance.systemic*1000/60,pvr:m.resistance.pulmonary*1000/60,
   rise:q.lvRise,fall:q.lvFall,ivrt:q.ivrt,lvEt:q.comparable?q.av.off-q.av.on:null}
}
