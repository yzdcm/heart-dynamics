
// Model input and saturation tests; synthetic concentrations, never doses for humans.
const state={dominance:0},timing=o=>{const m=conduction(o);if(o.mechanicsMode)m.mechanicsMode=o.mechanicsMode;return processSolution(simulate(m),state.dominance)};
const assert=(v,m)=>{if(!v)throw Error(m)},near=(x,y,e=1e-10)=>assert(Math.abs(x-y)<=e*Math.max(1,Math.abs(y)),x+' vs '+y);
const mass=z=>z.slice(0,8).reduce((a,b)=>a+b,0)+(z.length===14?z[12]+z[13]:0);
let checks=0,beats=0,extrapolated=0,maxMass=0,rows=[];
function check(x,s){checks++;assert(x,s)}
for(const id of Object.keys(rxAgents)){
 const a=rxAgents[id],b=rxDoseBounds(id),min=b.min,max=b.max;
 check(min>0&&min<.001&&max>=5&&Number.isFinite(max)&&b.bolusPeak>0&&b.bolusPeak<=1,id+' range');
 const lowPump=rxDoseAction([],id,'pump',min).items;
 const hiPump=rxDoseAction([],id,'pump',max).items;
 const low=rxPlateau(lowPump[0]),hi=rxPlateau(hiPump[0]);
 near(low.ce,min);near(hi.ce,max);
 const bolus=rxDoseAction([],id,'inject',max).items[0];
 const lowBolus=rxDoseAction([],id,'inject',min).items[0];
 near(bolus.fast+bolus.slow,max);near(lowBolus.fast+lowBolus.slow,min);
 check(rxEquilibrated([low])&&!rxEquilibrated(lowPump)&&!rxEquilibrated([lowBolus]),id+' tiny kinetics not erased');
 const loPD=rxPD([low],0,0),hiPD=rxPD([hi],0,0),peakPD=rxPD([{...bolus,ce:max*b.bolusPeak}],0,0);
 let lo=0,oldLo=0,oldHi=1,top=1,pk=1;
 const oldLow=rxPD([{...rxEmpty(id),ce:.1}],0,0),oldHigh=rxPD([{...rxEmpty(id),ce:4}],0,0);
 for(let j=0;j<a.k.length;j++)if(a.k[j]>0){
   const l=loPD.sites[j].share[id],h=hiPD.sites[j].share[id],p=peakPD.sites[j].share[id];
   lo=Math.max(lo,l);top=Math.min(top,h);pk=Math.min(pk,p);
   oldLo=Math.max(oldLo,oldLow.sites[j].share[id]);oldHi=Math.min(oldHi,oldHigh.sites[j].share[id]);
   check(l>0&&l<.001&&h>.95&&p>.95,id+' weak/high occupancy '+j)
 }
 // Original discrete dose paths remain exact, as well as precise entries.
 for(const level of [min,min*1.007,.1,.5,1,4,max]){
   const inj=rxDoseAction([],id,'inject',level),inf=rxDoseAction([],id,'pump',level);
   check(!!inj.items&&!!inf.items,id+' known dose accepted');
   const {f,cl}=rxConstants(id);
   check(Object.is(inj.items[0].fast,f*level)&&Object.is(inj.items[0].slow,(1-f)*level)&&Object.is(inf.items[0].rate,cl*level),id+' old algebra')
 }
 for(const invalid of [0,-1,NaN,Infinity,-Infinity,'1',null,min/2,max+1]){
   for(const kind of ['inject','pump'])check(rxDoseAction([],id,kind,invalid).error==='invalid',id+' reject '+kind)
 }
 check(rxDoseAction([bolus],id,'inject',min).error==='limit',id+' cap repeat');
 check(rxDoseAction([bolus],id,'pump',max).error==='limit',id+' cap mixing');
 check(rxDoseAction(hiPump,id,'pump',max).items[0].rate===hiPump[0].rate,id+' pump update exact');
 const half=rxPlateau(rxDoseAction([],id,'pump',max/2).items[0]);
 const both=rxDoseAction([half],id,'inject',max/2);
 check(!!both.items,id+' valid mixed input');
 const frozen=JSON.stringify(both.items),stopped=rxDoseAction(both.items,id,'stop',NaN);
 check(!!stopped.items&&stopped.items[0].rate===0&&stopped.items[0].ce===both.items[0].ce&&JSON.stringify(both.items)===frozen,id+' stop preserves input and exposure');
 for(let i=0;i<160;i++){
   let x=rxAdvance(both.items[0],i===0?1e-6:Math.pow(10,-4+i/20));
   check(x.fast>=0&&x.slow>=0&&x.ce>=0&&rxExposureEnvelope(x)<=max*(1+1e-12),id+' live envelope')
 }
 const peer=Object.keys(rxAgents).find(q=>q!==id&&!!rxAgents[q].block===!!a.block);
 if(peer){
   const l=[{...rxEmpty(peer),ce:rxDoseBounds(peer).min/1000}];
   check(rxDoseAction(l,id,'pump',min).error==='blocked',id+' preserve trace');
 }
 const unrelated=Object.keys(rxAgents).filter(q=>q!==id).slice(0,2).map(q=>rxEmpty(q));
 check(rxDoseAction(unrelated,id,'inject',min).items.length===1,id+' exact-zero states do not accumulate');
 check(rxDoseAction([lowBolus,lowBolus],id,'inject',min).error==='invalid',id+' duplicate state');
 check(rxDoseAction([{...rxEmpty(id),fast:NaN}],id,'pump',min).error==='invalid',id+' invalid old state');
 // Bounds apply to low and high acute/plateau experiments on the existing
 // feedback circuit alongside quantitative coronary flow and mechanics.
 for(const mode of ['relative','auto'])for(const mechanicsMode of [0,3])
 for(const dose of [min,max])for(const kind of ['inject','pump']){
   let exp={scene:'rest',auto:true,vent:false,effort:65,hand:{...handDefaults},coronaryMode:mode,mechanicsMode};
   startExperiment(false,exp);
   exp.start.rx=rxDoseAction([],id,kind,dose).items;
   if(kind==='pump')exp.start.rx=exp.start.rx.map(rxPlateau);
   for(let j=0;j<15;j++){
     const model=solveBeat(exp,0),next=model.nextBody;
     check(model.endZ.every(Number.isFinite)&&[model.hr,model.hemo.map,model.hemo.svr,model.pr].every(Number.isFinite),id+' finite extreme');
     const d=Math.abs(mass(exp.start.z)-mass(next.z));maxMass=Math.max(maxMass,d);check(d<1e-8,id+' closed mass');
     check(next.rx.every(x=>rxExposureEnvelope(x)<=max*(1+1e-12)),id+' beat exposure bound');
     beats++;extrapolated+=+!!model.extrapolated;exp.start=next;
   }
 }
 rows.push({id,min,max,peak:b.bolusPeak,oldMinMaxShare:oldLo,oldMaxMinShare:oldHi,minMaxShare:lo,maxMinShare:top,bolusPeakMinShare:pk})
}
console.log(JSON.stringify({checks,beats,extrapolated,maxMass,rows},null,2))
