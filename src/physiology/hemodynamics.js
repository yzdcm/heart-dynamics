function passivePressure(V,right,compliance){
 return (right?.326*Math.expm1((V-6)/51):.64*Math.expm1((V-5)/50))/compliance
}
// Closed circuit. Volumes in mL (vascular volumes relative to unstressed volume).
// Each flow is exchanged once between adjoining compartments. No prescribed stroke volume.
const popExtensiveFields=new Set('tv pv mv av rs rp vra vrv vla vlv septalShift cArtL cArtR cVein cVeinL cVeinR cSystemic cStoreL cStoreR'.split(' '));
// The circuit is integrated in reference coordinates; publish actual volume,
// flow and pressure samples BEFORE beat windows, work, conservation or display.
// V=k V*, Q=k Q*, P=p P*, R=(p/k)R*, C=(k/p)C*. Time is NOT rescaled:
// subject-specific pacing, force-frequency memory and breathing still evolve.
function simulate(m,seed=null){
 const pop=populationExample(m.adultVariant);
 if(!pop)return simulateCircuit(m,seed);
 const {volume:k,pressure:p}=pop;
 const out=simulateCircuit(m,seed?seed.map(x=>x/k):null);
 for(const [name,trace] of Object.entries(out.data)){
   const gain=popExtensiveFields.has(name)?k:p;
   if(gain!==1)for(let i=0;i<trace.length;i++)trace[i]*=gain
 }
 out.endZ=out.endZ.map(x=>x*k);
 out.resistance.systemic*=p/k;out.resistance.pulmonary*=p/k;
 if(out.coronarySummary){
   const c=out.coronarySummary;
   for(const key of ['left','right','venous','target'])c[key]*=k;
   for(const key of ['lvWork','rvWork'])c[key]*=k*p
 }
 // Residual is the solver's difference in its reference coordinates; the
 // unchanged normalized convergence test is independent of subject size.
 return out
}
function simulateCircuit(m,seed=null){
 const {n,dt,cycles,rr}=m, count=n*cycles,h=dt*.001;
 const drive=activation(m),[aR,aL]=drive;
 const [left,right]=ecAttach(m),vL=new Float64Array(count),vR=new Float64Array(count);
 const tension=m.tension=Array.from({length:4},()=>new Float64Array(count));
 for(let c=0;c<2;c++)for(let i=0;i<count;i++){
   const atr=c?aL:aR,vent=c?right:left,curve=c?vR:vL,peak=c?m.rvStrength:m.lvStrength;
   tension[c][i]=atr[i%n]*(m.prev&&i*dt<m.contract[c]?m.prev.atrStrength:m.atrStrength);
   tension[c+2][i]=vent[i%n];
   curve[i]=vent[i%n]/Math.max(peak,1e-8)
 }
 drive.push(vL.subarray(0,n),vR.subarray(0,n));
 const load=m.load||{},svC=78,pvC=19,aoC=1.29*(load.ca??1),paC=4.9,cd=load.cd??1;
 const recruited=load.recruit||0,lvPassiveScale=load.lvPassiveScale??1;
 const z=seed?seed.slice():[45,120,paC*14,pvC*10.3,55,118,1.29*93,svC*4.44,0,0,0,0];
 const useCor=corEnabled(m.coronaryMode),beds=useCor?corConfig(m.coronaryDominance):null;
 corSeed(z,useCor,m.coronaryDominance,m.previousCoronaryDominance);
 let corWork=[0,0];
 const chest=new Float64Array(count);
 if(m.resp)for(let j=0;j<count;j++)chest[j]=respPressure(m.resp,j*h);
 else if(m.breath)for(let j=0;j<count;j++){
   const phase=j/count;
   chest[j]=-2.8*((phase<.42?range(phase,0,.42):1-range(phase,.42,1))-.50)
 }
 const labels='ra rv pa vp la lv ao vs tv pv mv av rs rp vra vrv vla vlv thor'.split(' ');
 const b={};for(let k of labels)b[k]=new Float64Array(count);
 const mechanicalMode=m.mechanicsMode||0,mechanical=mechanicalMode?new Float64Array(4):null;
 if(mechanical)for(const k of ['pericardial','septalShift','septalLV','septalRV'])b[k]=new Float64Array(count);
 if(useCor)for(const k of ['cArtL','cArtR','cVein','cVeinL','cVeinR','cSystemic','cStoreL','cStoreR','cDriveAo','cExternal'])b[k]=new Float64Array(count);
 // Leave the original total-bed equation untouched when off; reserve a
 // nominal conductance share for the independent coronary path when on.
 const Rsys=.87*(load.svr??1)/(useCor?1-corSplit:1), Rp=.069*(load.pvr??1);
 m.resistance={systemic:Rsys,pulmonary:Rp};
 function flow(q,dp,r,b,l){
   return Math.max(0,q+h*(dp-r*q-b*q*q)/l)
 }
 function cycle(save){
   let [ra,rv,pa,vp,la,lv,ao,vs,tv,pv,mv,av,cL,cR]=z;
   if(save&&useCor)corWork=[0,0];
   for(let j=0,k=0;j<count;j++,k=(k+1===n?0:k+1)){
     let pt=chest[j];
     let prs=(ra-9)*(.093+.157*tension[0][j])+pt;
     let prv=passivePressure(rv,true,cd)+.407*tension[3][j]*(rv-7)+pt;
     const ppa=pa/paC+pt*.65, ppv=vp/pvC+pt*1.26;
     let pls=(la-9)*(.16+.217*tension[1][j])+pt;
     let plv=passivePressure(lv,false,cd)*lvPassiveScale+2.45*tension[2][j]*(lv-7)+pt;
     const pao=ao/aoC+pt*(m.resp?.strain ? .95 : .35),psv=(vs+recruited)/svC;
     if(mechanical){
       mechanicalLoads(mechanicalMode,ra,rv,la,lv,prv,plv,cd,tension[3][j],tension[2][j],mechanical,lvPassiveScale);
       const [peri,shift,dL,dR]=mechanical;
       prs+=peri;pls+=peri;prv+=peri+dR;plv+=peri+dL;
       if(save){b.pericardial[j]=peri;b.septalShift[j]=shift;b.septalLV[j]=dL;b.septalRV[j]=dR}
     }
     // Nonlinear peripheral runoff outside the normal working range. Conductance
     // tapers as distending pressure is lost, without forcing a minimum pressure.
     const dp=pao-psv;
     const qsys=dp/Rsys*range(dp,12,55),qp=(ppa-ppv)/Rp;
     let qCorL=0,qCorR=0,qVenL=0,qVenR=0,corOutside=pt;
     if(useCor){
       // The myocardial bed shares thoracic + pericardial pressure; chamber
       // pressures above already include that load exactly once.
       if(mechanical)corOutside+=mechanical[0];
       [qCorL,qVenL]=corFlowAt(cL,beds[0],m.coronaryTone,pao,prs,plv,prv,corOutside,h);
       [qCorR,qVenR]=corFlowAt(cR,beds[1],m.coronaryTone,pao,prs,plv,prv,corOutside,h)
     }
     const rs=(psv-prs)/(psv>prs?(.029/(1+.55*(load.work||0))):(m.resp?.strain?1.8:.32)), rp=(ppv-pls)/(ppv>pls?.032:.27);
     tv=flow(tv,prs-prv,.0027+.03*Math.max(0,prv-prs-1.4)**2,.000009,.000174);
     pv=flow(pv,prv-ppa,.0146,.000012,.000089);
     mv=flow(mv,pls-plv,.003,.000013,.000082);
     av=flow(av,plv-pao,.0383,.000018,.000082);
     if(save){
       b.ra[j]=prs;b.rv[j]=prv;b.pa[j]=ppa+.012*pv;b.vp[j]=ppv;b.la[j]=pls;b.lv[j]=plv;b.ao[j]=pao+.035*av;b.vs[j]=psv;
       b.tv[j]=tv;b.pv[j]=pv;b.mv[j]=mv;b.av[j]=av;b.rs[j]=rs;b.rp[j]=rp;
       b.vra[j]=ra;b.vrv[j]=rv;b.vla[j]=la;b.vlv[j]=lv;b.thor[j]=pt;
       if(useCor){
         b.cArtL[j]=qCorL;b.cArtR[j]=qCorR;b.cVein[j]=qVenL+qVenR;
         b.cVeinL[j]=qVenL;b.cVeinR[j]=qVenR;b.cSystemic[j]=qsys;
         b.cStoreL[j]=cL;b.cStoreR[j]=cR;b.cDriveAo[j]=pao;b.cExternal[j]=corOutside;
         corWork[0]+=-h*plv*(mv-av);corWork[1]+=-h*prv*(tv-pv)
       }
     }
     ra+=h*(rs-tv);rv+=h*(tv-pv);pa+=h*(pv-qp);vp+=h*(qp-rp);
     la+=h*(rp-mv);lv+=h*(mv-av);ao+=h*(av-qsys);vs+=h*(qsys-rs);
     if(useCor){
       // Pair every signed port exactly once. The stressed blood stored in
       // these reservoirs belongs to the same closed mass balance.
       ao-=h*(qCorL+qCorR);ra+=h*(qVenL+qVenR);
       cL+=h*(qCorL-qVenL);cR+=h*(qCorR-qVenR)
     }
   }
   let d=0;
   const a=[ra,rv,pa,vp,la,lv,ao,vs,tv,pv,mv,av];
   if(useCor)a.push(cL,cR);
   for(let j=0;j<a.length;j++){d=Math.max(d,Math.abs(z[j]-a[j]));z[j]=a[j]}
   return d
 }
 let residual,loops=0;
 if(!seed)do{residual=cycle(false);loops++}while(residual>.0003&&loops<Math.ceil(80/cycles));
 m.residual=cycle(true);m.endZ=z.slice();m.drives=[aR,aL,vL,vR];m.data=b;m.drive=drive;m.loops=loops;
 if(useCor)m.coronarySummary=corSummary(m,corWork);
 return m
}

// Live charts never wrap an unknown future back onto the start of this beat.
function at(a,index){
 let k=mod(index,a.length),j=Math.floor(k);
 return mix(a[j],a[(j+1)%a.length],k-j)
}
// One event clock for all views. The local coordinate is always time since P.
function valveRuns(m,j,key){
 const {n,dt,data}=m,q=data[key],o=j*n,startMs=(m.startMs??0)+j*m.rr,seq=(m.seq??0)+j;
 const carry=(j===0&&m.prev?m.prev.data[key].at(-1):q[mod(o-1,q.length)])>0;
 let active=carry,run=null,all=0;
 const spans=[],events=[];
 for(let i=0;i<n;i++){
   const flow=q[o+i],on=flow>0;
   if(on!==active){
     events.push({key,open:on,local:i*dt,abs:startMs+i*dt,seq});
     if(!on&&run){run.end=i;run.closed=true;run=null}
     active=on
   }
   if(!on)continue;
   if(!run){
     run={begin:i,end:n,closed:false,carried:i===0&&carry,volume:0,peak:0};
     spans.push(run)
   }
   all+=flow;run.volume+=flow*dt/1000;
   run.peak=Math.max(run.peak,flow)
 }
 const complete=spans.filter(s=>!s.carried&&s.closed);
 const main=(complete.length?complete:spans).reduce((a,b)=>!a||b.volume>a.volume?b:a,null);
 const inlet=key==='mv'||key==='tv';
 return {spans,events,carry,main,on:(main?.begin??0)*dt,off:(main?.end??n)*dt,
   sum:inlet?all*dt/1000:main?.volume??0,forward:all*dt/1000,
   paired:complete.length===1&&spans.length===1}
}
function phaseWindows(m,j,h,inlet,outlet,atrial){
 const {dt,n,rr}=m,rin=h[inlet],out=h[outlet],q=m.data[inlet],o=j*n;
 const prev=j===0&&m.prev?m.prev:m,pj=j===0?prev.cycles-1:j-1;
 const old=prev.data[inlet],po=pj*prev.n;
 const lastOut=m.prev&&j===0?prev.beats[pj][outlet]:j===0&&m.cycles===1?out:valveRuns(prev,pj,outlet);
 const origin=(m.startMs??0)+j*rr;
 const priorOrigin=m.prev&&j===0?prev.startMs:origin-prev.rr;
 const priorClose=priorOrigin+lastOut.off-origin;
 // Follow the first filling wave over the true old/new RR boundary. The
 // 31% cutoff marks the model's teaching phase, not a clinical criterion.
 const rapid=(from,to)=>{
   let open=null,peak=0,atPeak=0,end=null;
   const visit=fn=>{
     if(from<0)for(let i=Math.max(0,Math.round((from+prev.rr)/prev.dt));i<prev.n;i++){
       if(fn(i*prev.dt-prev.rr,old[po+i]))return
     }
     for(let i=Math.max(0,Math.round(from/dt));i<n&&i*dt<to;i++)if(fn(i*dt,q[o+i]))return
   };
   visit((t,v)=>{
     if(open===null&&v>0)open=t;
     if(open!==null&&v<=0)return true;
     if(v>peak){peak=v;atPeak=t}
   });
   if(open===null)return {open:Infinity,end:Infinity};
   visit((t,v)=>{if(t>atPeak&&v<=.31*peak){end=t;return true}});
   return {open,end:end??to}
 };
 const before=rapid(priorClose,Math.min(atrial,rin.off)),after=rapid(out.off,rr);
 // Only a real closure followed by an observed opening yields an interval.
 // If this relaxation is incomplete, show the last complete cross-P pair.
 let ivrt=null,ivrtAcross=false;
 const local=rin.events.find(v=>v.open&&v.local>=out.off);
 const early=rin.events.find(v=>v.open&&v.local<out.on);
 if(out.main?.closed&&local)ivrt=local.abs-(origin+out.off);
 else if(lastOut.main?.closed&&before.open>=0&&early){
   ivrt=early.abs-(priorOrigin+lastOut.off);ivrtAcross=true
 }
 if(ivrt!==null)ivrt=Math.max(0,ivrt);
 const changes=[0,rr,atrial,rin.off,out.on,out.off,before.open,before.end,after.open,after.end,
    ...out.events.map(v=>v.local),...rin.events.map(v=>v.local)];
 const stops=[...new Set(changes.filter(x=>x>=0&&x<=rr))].sort((a,b)=>a-b),segments=[];
 for(let i=1;i<stops.length;i++){
   const a=stops[i-1],b=stops[i],t=(a+b)*.5;
   if(b-a<1e-7)continue;
   let phase;
   if(out.spans.some(s=>t>=s.begin*dt&&t<s.end*dt))phase=2;
   else if(t>=rin.off&&t<out.on)phase=1;
   else if(t>=out.off)phase=t<after.open?3:t<after.end?4:5;
   else if(t>=atrial&&t<rin.off)phase=0;
   else phase=t<before.open?3:t<before.end?4:5;
   const last=segments.at(-1);
   if(last?.phase===phase)last.b=b;
   else segments.push({a,b,phase})
 }
 return {segments,ivrt,ivrtAcross}
}
function inspectBeat(m,j){
 const {data:b,dt,n}=m,o=j*n,end=o+n,stat={j};
 for(const k of ['ra','la','rv','lv','ao','pa','vlv','vrv','vra','vla']){
   const a=b[k];
   let upper=-Infinity,negLower=-Infinity;
   for(let i=o;i<end;i++){
     const x=a[i];upper=Math.max(upper,x);negLower=Math.max(negLower,-x)
   }
   stat[k+'Max']=upper;stat[k+'Min']=-negLower;
 }
 for(const k of keys)stat[k]=valveRuns(m,j,k);
 for(const [inlet,outlet] of [['mv','av'],['tv','pv']]){
   const a=stat[inlet],out=stat[outlet];
   const closure=a.events.filter(z=>!z.open&&z.local<=out.on).at(-1);
   a.hasClose=!!closure;
   a.off=closure?.local??out.on;
   a.on=a.events.find(z=>z.open&&z.local>=out.off)?.local??a.events.find(z=>z.open)?.local??null;
   out.hasClose=!!out.main?.closed
 }
 stat.events=keys.flatMap(k=>stat[k].events).sort((a,b)=>a.local-b.local);
 stat.leftEvents=stat.events.filter(v=>v.key==='mv'||v.key==='av');
 for(const side of ['lv','rv']){
   const a=b[side];
   let rise=-Infinity,fall=-Infinity;
   for(let i=o;i<end;i++){
     // Inside a real beat the previous index is already in range.
     // Keep the two separate subtractions, including signed zero.
     const x=a[i],prev=a[i-1];
     rise=Math.max(rise,i===0?0:(x-prev)*1000/dt);
     fall=Math.max(fall,i===0?0:(prev-x)*1000/dt)
   }
   stat[side+'Rise']=rise;stat[side+'Fall']=fall
 }
 // Exact same [open,close) samples for forward flow and volume change.
 const run=stat.av.main;
 const vol=i=>i<n?b.vlv[o+i]:j+1<m.cycles?b.vlv[o+n]:m.endZ[5];
 stat.lvEDV=vol(run?.begin??0);stat.lvESV=vol(run?.end??0);
 stat.volumeError=stat.lvEDV-stat.lvESV-stat.av.sum;
 stat.comparable=stat.av.paired&&Math.abs(stat.volumeError)<1e-6&&stat.lvEDV>0;
 const rv=stat.pv.main,volR=i=>i<n?b.vrv[o+i]:j+1<m.cycles?b.vrv[o+n]:m.endZ[1];
 stat.rvComparable=stat.pv.paired&&Math.abs(volR(rv.begin)-volR(rv.end)-stat.pv.sum)<1e-6;
 stat.s3=fillingSoundCandidate(m,stat);
 stat.s1=stat.tv.hasClose&&stat.mv.hasClose?stat.tv.off-stat.mv.off:null;
 stat.s2=stat.pv.hasClose&&stat.av.hasClose?stat.pv.off-stat.av.off:null;
 const left=phaseWindows(m,j,stat,'mv','av',m.aL);
 stat.steps=left.segments;stat.ivrt=left.ivrt;stat.ivrtAcross=left.ivrtAcross;
 stat.rightSteps=phaseWindows(m,j,stat,'tv','pv',m.aR).segments;
 return stat
}
function phaseAt(segments,t){return segments.find(v=>t<v.b)?.phase??segments.at(-1).phase}

function processSolution(m,dominance,inspectOnly=false){
 m.beats=Array.from({length:m.cycles},(_,i)=>inspectBeat(m,i));
 m.steps=m.beats[0].steps;
 return inspectOnly?m:finishSolution(m,dominance)
}
// Only published beats (and their retained previous beat) need the
// separately derived rendering/plot data. Circuit integration and
// beat inspection above are always authoritative.
function finishSolution(m,dominance){
 const N=m.n*m.cycles,b=m.data,kV=populationExample(m.adultVariant)?.volume??1;
 m.progress={};m.aperture={};
 for(let key of keys){
    const inlet=key==='mv'||key==='tv';
    const q=b[key],k=new Float64Array(N);
    const flowAt=i=>{
       if(!m.prev)return q[mod(i,N)];
       if(i>=0)return q[Math.min(i,N-1)];
       const z=m.prev,old=z.data[key];
       return old[clamp(old.length+Math.round(i*m.dt/z.dt),0,old.length-1)]
    };
    for(let i=0;i<N;i++){
       if(q[i]<=0)continue;
       const from=flowAt(i-2),to=flowAt(i+2);
       const span=inlet?18:15;
       const future=flowAt(i+Math.round(span/m.dt)),past=flowAt(i-Math.round(span/m.dt));
       const opening=(to>from&&past===0),closing=(to<=from&&future===0);
       let target=(inlet?.19:.29)+(inlet?.81:.71)*smooth(Math.sqrt(clamp(q[i]/((inlet?258:340)*kV))));
       if(opening||closing){
          let elapsed=1;
          while(elapsed*m.dt<span&&flowAt(i+elapsed*(opening?-1:1))>0)elapsed++;
          target*=Math.pow(smooth(elapsed*m.dt/span),.46)
       }
       k[i]=target;
    }
    m.aperture[key]=k
 }
 if(m.coronarySummary){corVisuals(m,dominance)}else{
 b.lcor=new Float64Array(N);b.rcor=new Float64Array(N);b.cven=new Float64Array(N);
 for(let i=0;i<N;i++){
   const a=b.ao[i]-b.ra[i];
   b.lcor[i]=Math.max(0,a-.89*Math.max(0,b.lv[i]-b.ra[i]));
   b.rcor[i]=Math.max(0,a-.62*Math.max(0,b.rv[i]-b.ra[i]));
 }
 // Lumped intramyocardial storage: contraction accelerates venous emptying.
 // Normalize the two inflows separately; no absolute flow calibration.
 const avg=a=>a.reduce((x,y)=>x+y,0)/N||1;
 const ml=avg(b.lcor),mr=avg(b.rcor);
 // Distal beds follow myocardial compression, independent of parent artery.
 // Illustrative relative bed sizes only, not population fractions.
 const {pda,plb}=coronaryModels[dominance];
 for(const k of ['ladFlow','cxFlow','pdFlow','plFlow'])b[k]=new Float64Array(N);
 for(let i=0;i<N;i++){
   const l=b.lcor[i]/ml,r=b.rcor[i]/mr;
   const pd=.8*l+.2*r,pl=l;
   const cx=3*l+(pda==='LCx'?pd:0)+(plb==='LCx'?pl:0);
   const rc=3*r+(pda==='RCA'?pd:0)+(plb==='RCA'?pl:0);
   b.ladFlow[i]=80*l;
   b.cxFlow[i]=80*cx/4;
   b.pdFlow[i]=80*pd;b.plFlow[i]=80*pl;
   b.lcor[i]=10*(5*l+cx);b.rcor[i]=20*rc;
 }
 // The per-sample inflow and emptying coefficient do not change between sweeps.
 const inlet=new Float64Array(N),rate=new Float64Array(N);
 const cven=b.cven,lv=m.drives[2],rv=m.drives[3],venousDt=m.dt;
 for(let i=0;i<N;i++){
   inlet[i]=(b.lcor[i]/10+b.rcor[i]/20)/13;
   rate[i]=(1+1.55*lv[i]+.45*rv[i])/235
 }
 let reserve=0;
 function transit(){
   for(let i=0;i<N;i++){
     cven[i]=reserve*rate[i];
     reserve+=venousDt*(inlet[i]-cven[i])
   }
 }
 for(let j=0;j<16;j++){const last=reserve;transit();if(Math.abs(reserve-last)<1e-6)break}
 transit();
 }
 for(let key of [...keys,'rs','rp','lcor','rcor','cven','ladFlow','cxFlow','pdFlow','plFlow']){
   let q=b[key],area=0,p=new Float64Array(N+1);
   for(let i=0;i<N;i++){area+=q[i];p[i+1]=area}
   for(let i=1;i<=N;i++)p[i]*=area>0?m.cycles/area:0;
   m.progress[key]=p
 }
 return m
}
