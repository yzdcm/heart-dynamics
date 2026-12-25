function driveScenario(cfg={}){
 const a={auto:true,vent:false,effort:65,hand:{...handDefaults,...cfg.hand},scene:'rest',mechanicsMode:3,...cfg};
 a.hand={...handDefaults,...cfg.hand};
 startExperiment(false,a);
 if(cfg.drug)a.start.rx=cfg.drug.split('+').map(id=>rxPlateau({...rxEmpty(id),rate:rxConstants(id).cl*(cfg.dose||1)}));
 let out=[],outside=0,invalid=0,noCapture=0,small=20,max=0;
 while(a.start.sec<(cfg.seconds||65)){
  const m=solveBeat(a,0,true),b=m.beats[0]; a.start=m.nextBody;
  const h=m.hemo;
  if(![h.map,m.ec.end[13],m.ec.end[14],...m.endZ].every(Number.isFinite))throw Error('NaN '+JSON.stringify(cfg));
  if(!b.comparable)invalid++;if(!m.ec.capture)noCapture++;if(m.extrapolated)outside++;
  const p=Math.max(...m.ec.cai);max=Math.max(max,p);small=Math.min(small,p);
  out.push([m.hr,h.sbp,h.dbp,h.map,h.sv||0,h.ef||0,h.co||0,h.edp||0,h.svr,b.s2||0,b.lvRise,m.lvStrength, Math.max(...m.ec.cai), m.ec.apd??NaN]);
 }
 const mean=out.at(-1).map((x,i)=>out.slice(-14).reduce((s,r)=>s+r[i],0)/14);
 console.log([cfg.drug||cfg.hand?.bpm||cfg.scene||'rest',a.auto?'A':'M',a.vent?'V':'-',invalid,noCapture,outside,...mean.map(x=>Number.isFinite(x)?+x.toFixed(2):'--')].join(' '));
 return {mean,invalid,noCapture,outside,small,max}
}
console.log('case mode resp invalid missed outside HR SBP DBP MAP SV EF CO EDP SVR S2 dPdt gain Ca APD')
for(const scene of ['rest','raise','stand','sleep','exercise','deep','strain'])driveScenario({scene,vent:true})
for(const drug of ['ne','epi','iso','phe','atr','pro','iso+pro'])driveScenario({drug})
for(const bpm of [40,50,60,80,120,140,160])driveScenario({auto:false,hand:{bpm}})

