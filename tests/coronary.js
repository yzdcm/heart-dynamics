
// Opt-in quantitative coronary kernel: numerical, synthetic scenarios only.
const state={dominance:0},timing=o=>processSolution(simulate(conduction(o)),state.dominance??0);
const assert=(x,s)=>{if(!x)throw Error(s)};
const mass=z=>z.slice(0,8).reduce((s,x)=>s+x,0)+(z[12]||0)+(z[13]||0);
const checkFinite=(arr,s)=>assert(arr.every(Number.isFinite),s);
let count=0,maxMass=0,maxCor=0,maxAo=0,maxRA=0,reverse=0,refRows=[];
function check(m,previous){
 const {data:b,n,dt,endZ:z}=m,h=dt/1000,d=Math.abs(mass(z)-mass(previous.z));
 maxMass=Math.max(maxMass,d);assert(d<2e-9,'closed circuit mass');
 assert(z.length===(m.coronarySummary?14:12),'mode state');
 checkFinite(z,'finite state');
 for(const k of Object.keys(b))checkFinite(b[k],'nonfinite '+k);
 if(m.coronarySummary){
   const sum=k=>b[k].reduce((s,x)=>s+x,0)*h;
   for(const [j,side] of ['L','R'].entries()){
     let r=Math.abs(z[12+j]-b['cStore'+side][0]-sum('cArt'+side)+sum('cVein'+side));
     maxCor=Math.max(maxCor,r);assert(r<1e-10,'coronary reservoir closure');
     assert(b['cStore'+side].every(x=>x>=-1e-12),'negative stressed coronary volume')
   }
   // Ao pre-sample source pressure must equal volume/compliance plus the
   // chest-pressure fraction. RA volumes directly record their own balance.
   const aC=1.29*(m.load.ca??1),pScale=m.resp?.strain?.95:.35;
   let startAo=(b.cDriveAo[0]-b.thor[0]*pScale)*aC;
   let aa=Math.abs(z[6]-startAo-sum('av')+sum('cSystemic')+sum('cArtL')+sum('cArtR'));
   let rr=Math.abs(z[0]-b.vra[0]-sum('rs')+sum('tv')-sum('cVein'));
   maxAo=Math.max(maxAo,aa);maxRA=Math.max(maxRA,rr);
   assert(aa<1e-8&&rr<1e-8,'Ao and RA port closure');
   assert(m.coronarySummary.demand>=.3&&m.coronarySummary.demand<=4,'demand bound');
   assert(z[12]>=-1e-12&&z[13]>=-1e-12,'negative terminal coronary storage');
   assert(m.nextBody.coronaryReg.tone>=corMinTone&&m.nextBody.coronaryReg.tone<=corMaxTone,'tone bound');
   if(b.cArtL.some(x=>x<0)||b.cArtR.some(x=>x<0))reverse++
 }
 count++;
}
function run(a,dom,sec,mode){
 a.coronaryMode=mode;let finish=a.start.sec+sec,m;
 do{m=solveBeat(a,dom);check(m,a.start);a.start=m.nextBody}while(a.start.sec<finish);
 return m
}
for(let dom=0;dom<3;dom++){
 state.dominance=dom;
 for(const scene of ['rest','exercise','stand','strain','deep','raise','sleep']){
   const a={scene,auto:true,vent:scene!=='rest',effort:65,hand:{...handDefaults}};
   startExperiment(false,a);
   const rest=run(a,dom,22,'fixed');
   const auto=run(a,dom,30,'auto'),reserve=corReserve(auto);
   assert(!reserve||reserve.total>1,'pressure-matched reserve monotonic');
   const hyper=run(a,dom,12,'hyperemic');
   if(scene==='rest'){
      const phaseFraction=(m,k)=>{const q=m.data[k],d=m.beats[0];return q.filter((x,i)=>i*m.dt>=d.mv.off&&i*m.dt<d.av.off).reduce((s,x)=>s+x,0)/q.reduce((s,x)=>s+x,0)};
      const leftSys=phaseFraction(rest,'cArtL'),rightSys=phaseFraction(rest,'cArtR');
      assert(leftSys>0&&leftSys<.5&&leftSys<rightSys,'resting phasic distribution');
      assert(hyper.coronarySummary.left+hyper.coronarySummary.right>auto.coronarySummary.left+auto.coronarySummary.right,'example hyperemic flow');
      assert(reserve&&reserve.total>1.5&&reserve.total<6,'resting replay reserve value');
      refRows.push({dom,leftSys,rightSys,basal:rest.coronarySummary,auto:auto.coronarySummary,hyper:hyper.coronarySummary,reserve});
   }
   run(a,dom,5,'relative');
   run(a,dom,6,'auto');
 }
}
for(const id of Object.keys(rxAgents)){
 const a={scene:'rest',auto:true,vent:false,effort:65,hand:{...handDefaults}};
 startExperiment(false,a);a.start.rx=[rxPlateau({...rxEmpty(id),rate:rxConstants(id).cl})];
 run(a,0,33,'auto');run(a,0,10,'hyperemic');run(a,0,2,'relative')
}
console.log(JSON.stringify({beats:count,maxMass,maxCor,maxAo,maxRA,reverse,refRows},null,2));
