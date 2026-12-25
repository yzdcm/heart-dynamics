'use strict';
// Integration contract, not an independent physiological reference. Run on the
// actual offline file after the coronary and pericardial modules have been merged.
// The separate candidate QA ledger owns whole-circuit and mass-balance validation.
const fs=require('node:fs'),assert=require('node:assert/strict');
const filename=process.argv[2];if(!filename)throw Error('node tests/check_cardiac_coupling.cjs CANDIDATE.html');
const token=fs.readFileSync(filename,'utf8').match(/const beatWorkerSource\s*=\s*("(?:[^"\\]|\\.)*");/);
assert.ok(token,'missing packed worker');
const body=`
const stable=processSolution(simulate(conduction(restDrive)),0),base=bodyValues(stable);
const check=(a,b,tol,id)=>{if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a-b)>tol)throw Error(id+' '+a+' != '+b)};
let points=0,reserves=0,maxPeri=0,maxShift=0,total=0;
const measured=[];
for(const c of ['fixed','auto','hyperemic'])for(const mech of [0,1,2,3]){
 const dom=['fixed','auto','hyperemic'].indexOf(c),beds=corConfig(dom);
 const a={auto:true,scene:'raise',effort:65,vent:true,respRate:null,onset:0,ref:base,hand:{...handDefaults},mechanicsMode:mech,coronaryMode:c,
   start:{z:stable.endZ.slice(),prev:keepBeat(stable,true),seq:0,sec:0,phase:0,hemo:base,
     s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1}};
 for(let j=0;j<18;j++){
   if(j===9)a.start.rx=[rxPlateau({...rxEmpty('ne'),rate:.5*rxConstants('ne').cl})];
   const m=solveBeat(a,dom),b=m.data,h=m.dt*.001;
   assert.equal(b.cExternal.length,m.n);
   for(let i=0;i<m.n;i+=31){
     const per=b.pericardial?.[i]??0,shared=b.thor[i]+per;
     maxPeri=Math.max(maxPeri,Math.abs(per));maxShift=Math.max(maxShift,Math.abs(b.septalShift?.[i]||0));
     check(b.cExternal[i],shared,1e-12,'single common external pressure');
     const pg=[b.cDriveAo[i],b.ra[i],b.lv[i],b.rv[i],shared];
     for(let k=0;k<2;k++){
       const side=k?'R':'L',v=b['cStore'+side][i],cfg=beds[k],expected=corFlowAt(v,cfg,m.coronaryTone,...pg,h);
       check(b['cArt'+side][i],expected[0],1e-11,'correct inflow pressure ports '+side);
       check(b['cVein'+side][i],expected[1],1e-11,'correct outflow pressure ports '+side);
       const moved=corFlowAt(v,cfg,m.coronaryTone,...pg.map(p=>p+7.3),h);
       check(moved[0],expected[0],1e-11,'pressure zero shift, inflow');
       check(moved[1],expected[1],1e-11,'pressure zero shift, outflow');
       points++;
     }
   }
   a.start=m.nextBody;total++;
   if(j===17){
     const ref=corReserve(m);assert.ok(ref&&ref.total>1,'reserve unavailable in fixed fixture');
     const shift=t=>4.8*Math.cos(2*Math.PI*t/m.n)+5;
     // Vary the arbitrary pressure zero identically for all inputs, including the
     // saved shared external waveform; all net flows, hence both replay integrals,
     // must stay unchanged. Alter thor alone as a canary for bypassing cExternal.
     const d={...b};for(const key of ['cDriveAo','ra','lv','rv','cExternal'])d[key]=b[key].map((x,t)=>x+shift(t));
     d.thor=b.thor.map((x,t)=>x-shift(t));
     const changed=corReserve({...m,data:d});assert.ok(changed);
     for(const k of ['basal','max'])for(let k1=0;k1<2;k1++)check(changed[k][k1],ref[k][k1],1e-8,'same pressure reference in stored reserve replay');
     measured.push([c,mech,ref.total]);reserves++;
   }
 }
}
assert.ok(maxPeri>0&&maxShift>0&&total===216&&reserves===12&&points>1000);
return {beats:total,sampledPortChecks:points,reservePairs:reserves,maxExtraPericardialMmHg:maxPeri,maxAbsoluteSeptalShiftMl:maxShift,reserveByMode:measured};
`;
const fn=new Function('self','assert',JSON.parse(token[1])+'\n'+body);
console.log(JSON.stringify(fn({},assert)));

