// Demonstration intervals, not cutoffs for normality. Quiet postures and
// post-Valsalva recovery share a rate, while NREM has a separate setting.
const respBands={quiet:[12,20],sleep:[12,20],deep:[5,8],exercise:[14,50]};
function respBand(scene){
 return scene==='exercise'||scene==='deep'||scene==='sleep'?scene:'quiet'
}
function respiratoryHz(a){
 const key=respBand(a.scene),u=a.start,quiet=populationExample(a.adultVariant)?.breaths??14;
 if(Number.isFinite(a.respRate))return clamp(a.respRate,...respBands[key])/60;
 if(key==='deep')return .10; // ESC paced breathing protocol, not quiet rest.
 if(key==='sleep')return (quiet-2*u.sleep)/60; // Quiet sleep (NREM example).
 if(key==='exercise'){
   // The existing filtered model effort smoothly approaches the target.
   // Weavil et al. (2022), Table 4 informs scale and trend, not direct
   // conversion of this slider to percent Wpeak or percent VO2max.
   const w=clamp(u.work);
   return (quiet+16*w*(1+w))/60
 }
 return quiet/60
}
// Only a beat edited mid-flight has segments. Earlier chest-pressure samples
// retain their original time base. The next beat carries just the final phase.
function respiratorySegment(r,sec){
 const steps=r.steps;
 let i=0,j=steps.length;
 while(i+1<j){const mid=(i+j)>>>1;if(steps[mid].sec<=sec)i=mid;else j=mid}
 return steps[i]
}
function respiratoryPhaseAt(r,sec){
 const s=respiratorySegment(r,sec);
 return mod(s.phase+(sec-s.sec)*s.hz)
}
function respPressure(r,dt){
 if(r.strain){
   const t=r.elapsed+dt;
   return 4.8*range(t,0,.28)*(1-range(t,12,12.25))
 }
 if(!r.amp)return 0;
 const p=r.steps?respiratoryPhaseAt(r,dt):mod(r.phase+dt*r.hz);
 return -r.amp*((p<.42?range(p,0,.42):1-range(p,.42,1))-.5)
}
// This pure model runs identically on the main thread and the optional worker.
function solveBeat(a,dominance,inspectOnly=false){
 const u=a.start,sim=a.auto,h=a.hand,k=a.scene,t=u.sec-a.onset;
 const lag=(x,goal,tau,dt)=>mix(x,goal,1-Math.exp(-dt/tau));
 const stand=k==='stand',strain=k==='strain'&&t<12.25,deep=k==='deep';
 const work=k==='exercise'?a.effort/100:0;
 const posture=stand?-155:k==='sit'?-68:k==='raise'?65:0;
 const activeBreath=!strain&&(a.vent||deep);
 const resp={phase:u.phase,hz:respiratoryHz(a),
    amp:activeBreath?(deep?5.4:2.8):0,strain,elapsed:t};
 if(activeBreath&&u.respSteps)resp.steps=u.respSteps;
 // Active standing: rapid contraction and vagal withdrawal precede the
 // transient fall in skeletal muscle resistance. No pressure or HR trace is prescribed.
 const onset=(t+.35)/2;
 const early=stand?onset*Math.exp(1-onset):0;
 const pump=118*early,dilation=stand?Math.pow(t/8.5*Math.exp(1-t/8.5),4):0;
 // Compare measured beat MAP and transmural filling with resting operating points.
 // Muscle afferents and local metabolic vasodilation have distinct time scales.
 const pop=populationExample(a.adultVariant),kV=pop?.volume??1,kP=pop?.pressure??1;
 const set=a.ref.map+13*u.work*kP-8*u.sleep*kP;
 const arterial=clamp((set-u.hemo.map)/(20*kP),-1.1,1.1);
 const filling=clamp((a.ref.tmRA-u.hemo.tmRA)/(1.55*kP),-1,1);
 const command=.70*work+.30*u.muscle;
 const rsa=activeBreath?-(deep?.34:.14)*Math.cos(2*Math.PI*(u.phase-.19)):0;
 const sTarget=clamp(.68*arterial+.24*filling+command-.10*u.sleep,-.35,1.2);
 const vTarget=clamp(-(strain?0:.21)*filling-.72*arterial-.58*work-.41*early+.32*u.sleep+rsa,-.8,.85);
 const guess=60/Math.max(u.hemo.hr,35);
 const s=sim?lag(u.s,sTarget,2.4,guess):h.sym;
 const v=sim?lag(u.v,vTarget,.62,guess):h.vagus;
 const drive={...restDrive,...(pop?.age?{adultVariant:a.adultVariant}:{}),bpm:sim?(pop?.bpm??80):h.bpm,lock:!sim&&h.lock,sym:s,vagus:v,breath:activeBreath};
 const binding=pop?.age==null&&u.rx?.length?rxPD(u.rx,s,v):null;
 // Isolated age sensitivity experiment: attenuate positive beta chronotropy
 // at the sinus node only. Keep central outputs and ligand binding observable.
 if(a.olderResponse&&isOlderExample(a.adultVariant))drive.betaChronotropy=.8;
 const effective=binding?{...drive,sym:binding.sympathetic,vagus:binding.vagal,rxBounds:{sym:s,vagus:v}}:drive;
 const m=conduction(effective),dt=m.rr/1000;
 if(binding)m.rx=binding;
 const pool=lag(u.pool,posture,stand?4.2:2.4,dt);
 const exercise=lag(u.work,work,4.2,dt),muscle=lag(u.muscle,work,10,dt);
 const sleep=lag(u.sleep,+(k==='sleep'),4,dt);
 const vaso=sim?lag(u.vaso,.48*s+.13*filling,4,dt):0;
 const vein=sim?lag(u.vein,63*s+24*filling,3,dt):0;
 const ca=lag(u.ca,sim?1-.14*exercise:h.ca,2,dt);
 // Manual vascular and myocardial multipliers describe isolated interventions.
 // Gravity, muscle pump, local vasodilation and thoracic pressure remain active.
 const load={work:exercise,recruit:pool+pump+exercise*217+vein+(sim?0:h.recruit/kV),
    svr:(sim?1:h.svr)*(1+vaso)*(1-.31*dilation)/(1+1.32*exercise),
    pvr:(sim?1:h.pvr)/(1+.27*exercise),ca,cd:sim?1:h.cd};
 if(binding){load.svr*=binding.resistance;load.recruit+=binding.recruit}
 const inotropy=sim?1:h.inotropy,relax=sim?1:h.relax;
 m.ecInotropy=inotropy;m.ecRelax=relax;
 // Deviations of preceding filling from the local mean modulate late tension timing.
 // The actual closure times are still determined by pressure and forward flow.
 const fill=(u.z[1]-u.z[5])/kV,base=u.fillMean??fill;
 m.splitLoad=activeBreath?clamp((fill-base)*.42,-10,10)*Math.min(1,m.syst)**2:0;
 Object.assign(m,{load,resp,cycles:1,prev:u.prev,seq:u.seq,startMs:u.sec*1000,driveInput:drive});
 applyAdultVariant(m,a.adultVariant);
 if(a.mechanicsMode)m.mechanicsMode=a.mechanicsMode;
 if(pop?.age==null&&corEnabled(a.coronaryMode)){
   m.coronaryMode=a.coronaryMode;m.coronaryDominance=dominance;
   m.previousCoronaryDominance=u.coronaryReg?.dominance;
   m.coronaryTone=m.coronaryMode==='hyperemic'?corMinTone:m.coronaryMode==='fixed'?1:clamp(u.coronaryReg?.tone??1,corMinTone,corMaxTone);
 }
 processSolution(simulate(m,u.z),dominance,inspectOnly);
 const hemo=bodyValues(m);
 m.extrapolated=!m.ec.capture||!m.beats[0].comparable||(!sim||!!binding)&&(m.hr<40||m.hr>160||hemo.map<60||hemo.map>130||hemo.sbp>190);
 m.hemo=hemo;m.control={arterial,filling,set,work,command,rsa,early,t,sim,s,v,vaso,vein:vein*kV,pool:pool*kV,exercise};
 m.nextBody={z:m.endZ,prev:keepBeat(m),seq:u.seq+1,sec:u.sec+dt,hemo,s,v,vaso,vein,pool,work:exercise,muscle,sleep,ca,fillMean:lag(base,fill,3,dt),
   phase:activeBreath?(resp.steps?respiratoryPhaseAt(resp,dt):mod(u.phase+dt*resp.hz)):0};
 if(binding)m.nextBody.rx=u.rx.map(x=>rxAdvance(x,dt));
 if(m.coronarySummary)m.nextBody.coronaryReg=corNext(m);
 return m
}
