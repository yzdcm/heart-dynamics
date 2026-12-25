// Numerical software verification (not external physiological/clinical validation).
// All vanilla scenarios are predeclared observations; never filter out a failed comparison.
// For live seeded beats, each sample is the pre-update volume and post-valve-update flow.
// The eight-box ledger independently recovers the four vessel volumes from the exported
// pressures and compliances; it checks EACH physical state transition, not just total mass.
(()=>{
 const ref=processSolution(simulate(conduction(restDrive)),0),ro=bodyValues(ref);
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 function finite(x,label){need(Number.isFinite(x),'nonfinite '+label+': '+x);return x}
 function near(got,want,tol,label){
   const e=Math.abs(finite(got,label+'.got')-finite(want,label+'.want'));
   need(e<=tol,label+' error '+e+' > '+tol);return e
 }
 const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
 function eq(a,b,key){
   if(Object.is(a,b))return;
   if(a==null||b==null||typeof a!=='object'||typeof b!=='object')throw Error(key+' differs');
   if(ArrayBuffer.isView(a)){
     need(a.constructor===b.constructor&&a.length===b.length,key+' changed shape');
     const x=bytes(a),y=bytes(b);
     for(let k=0;k<x.length;k++)if(x[k]!==y[k])throw Error(key+' changed array bytes');
     return
   }
   const ka=Object.keys(a),kb=Object.keys(b);
   need(ka.length===kb.length&&!ka.some((k,i)=>k!==kb[i]),key+' changed keys');
   for(const k of ka)eq(a[k],b[k],key+'.'+k)
 }
 const scenarios=['rest','stand','deep','exercise','sleep','strain'],rates=[40,80,125,160],beatsPerCase=12;
 const count=scenarios.length*rates.length*beatsPerCase,ledger={perCompartmentMaxMl:Array(8).fill(0),
   maxTotalDriftMl:0,maxBeatExchangeErrorMl:0,transitions:0,totalTransitions:0,maxTransientLrDifferenceMl:0};
 let tested=0,ct=0,lvCount=0,rvCount=0,rvPairs=0,maxLV=0,maxRV=0,maxLvHemo=0,finiteEndStates=0;
 const sum8=v=>v.slice(0,8).reduce((x,y)=>x+y,0);
 function ledgerBeat(m,seed,name){
   const b=m.data,h=m.dt/1000,rs=m.resistance.systemic,rp=m.resistance.pulmonary,
     ca=1.29*(m.load.ca??1),rec=m.load.recruit||0,chAo=m.resp?.strain?.95:.35;
   const bits=[[],[]],net=Array(8).fill(0),f=Array(8),vinit=sum8(seed);
   function state(j,v){
     if(j===m.n){for(let k=0;k<8;k++)v[k]=m.endZ[k];return}
     const t=b.thor[j];
     v[0]=b.vra[j];v[1]=b.vrv[j];v[2]=(b.pa[j]-.012*b.pv[j]-.65*t)*4.9;
     v[3]=(b.vp[j]-1.26*t)*19;v[4]=b.vla[j];v[5]=b.vlv[j];
     v[6]=(b.ao[j]-.035*b.av[j]-chAo*t)*ca;v[7]=b.vs[j]*78-rec;
   }
   state(0,bits[0]);
   for(let k=0;k<8;k++)near(bits[0][k],seed[k],1e-8,name+' initial V'+k);
   for(let j=0;j<m.n;j++){
     const v=bits[j%2],next=bits[(j+1)%2];state(j+1,next);
     // V2 pressures contain a flow correction for plotting. Recover the proximal
     // pressure before computing passive pulmonary / systemic runoff.
     const pg=b.pa[j]-.012*b.pv[j]-b.vp[j],ap=b.ao[j]-.035*b.av[j]-b.vs[j];
     const qp=pg/rp,qs=ap/rs*range(ap,12,55);
     f[0]=b.rs[j]-b.tv[j];f[1]=b.tv[j]-b.pv[j];f[2]=b.pv[j]-qp;f[3]=qp-b.rp[j];
     f[4]=b.rp[j]-b.mv[j];f[5]=b.mv[j]-b.av[j];f[6]=b.av[j]-qs;f[7]=qs-b.rs[j];
     for(let k=0;k<8;k++){
       const dx=h*f[k],e=Math.abs(next[k]-v[k]-dx);
       if(!Number.isFinite(e)||e>1e-8)throw Error(name+' sample '+j+' chamber '+k+': '+e);
       ledger.perCompartmentMaxMl[k]=Math.max(ledger.perCompartmentMaxMl[k],e);net[k]+=dx;
     }
     const de=Math.abs(sum8(next)-vinit);
     if(!Number.isFinite(de)||de>1e-8)throw Error(name+' total volume at '+j+': '+de);
     ledger.maxTotalDriftMl=Math.max(ledger.maxTotalDriftMl,de);ledger.transitions++;
   }
   for(let k=0;k<8;k++){
     const e=near(m.endZ[k]-seed[k],net[k],1e-8,name+' integrated '+k);
     ledger.maxBeatExchangeErrorMl=Math.max(ledger.maxBeatExchangeErrorMl,e)
   }
   ledger.totalTransitions+=m.n;
 }
 function side(m,side,name){
   const z=m.beats[0],left=side==='LV',o=left?'av':'pv',inlet=left?'mv':'tv',v=m.data[left?'vlv':'vrv'];
   // Determine window eligibility from native forward-flow samples and inlet inflow,
   // not from the flag under test. Simultaneous TV inflow can legitimately make
   // an RV outlet-only integral differ from EDV-ESV during transient respiration.
   const q=m.data[o],iq=m.data[inlet];let was=m.prev.data[o].at(-1)>0,start=was?-1:null,opens=0,closes=0,begin=-1,end=-1;
   for(let j=0;j<m.n;j++){
     const on=q[j]>0;
     if(on&&!was){opens++;start=j}
     if(!on&&was){closes++;if(start!==null&&start>=0){begin=start;end=j}start=null}
     was=on
   }
   const paired=opens===1&&closes===1&&begin>=0&&end>begin&&!was;
   need(z[o].paired===paired,name+' outlet-run classification '+o);
   let comparable=false,errNet=null;
   if(paired){
     need(z[o].main.begin===begin&&z[o].main.end===end,name+' ejection indexing '+o);
     let blood=0,incoming=0;
     for(let j=begin;j<end;j++){blood+=q[j]*m.dt/1000;incoming+=iq[j]*m.dt/1000}
     const diff=v[begin]-v[end];
     errNet=near(blood-incoming,diff,1e-8,name+' net ejection ledger '+o);
     comparable=incoming<1e-6&&(left?v[begin]>0:true);
     if(comparable)near(left?m.hemo.sv:m.hemo.rvsv,blood,1e-8,name+' measured '+o);
   }
   need((left?z.comparable:z.rvComparable)===comparable,name+' false or missing comparable '+o);
   if(!comparable)need((left?m.hemo.sv:m.hemo.rvsv)===null,name+' incomparable '+o+' not null');
   return {comparable,errNet,paired}

 }
 function base(){return {z:ref.endZ,prev:keepBeat(ref,true),seq:0,sec:0,phase:0,hemo:ro,
   s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1}}
 for(const scene of scenarios)for(const bpm of rates){
   const rate={...handDefaults,bpm,lock:bpm===40};let start=base();
   for(let i=0;i<beatsPerCase;i++){
     const a={start,auto:bpm===80,scene,effort:55,vent:i>=4,onset:0,hand:rate,ref:ro},name=scene+':'+bpm+':'+i;
     const dominance=i%3,expected=solveBeat(a,dominance),trace=profiles(expected);
     const answer={...a,start:{...a.start,prev:{...a.start.prev,data:{}}}};
     for(const key of keys)answer.start.prev.data[key]=a.start.prev.data[key];
     let actual;self.postMessage=(response,transfer)=>{actual=response;ct+=transfer.length};
     self.onmessage({data:{stamp:i,input:answer,dominance}});need(actual&&actual.stamp===i&&!actual.unavailable,'kernel fallback '+name);
     const m=actual.beat;m.prev=start.prev;eq(expected,m,'beat');eq(trace,actual.trace,'ECG');
     for(const val of m.endZ){finite(val,name+' end state');finiteEndStates++}
     const l=side(m,'LV',name),r=side(m,'RV',name);lvCount+=+l.comparable;rvCount+=+r.comparable;rvPairs+=+r.paired;
     if(l.paired)maxLV=Math.max(maxLV,l.errNet);if(r.paired)maxRV=Math.max(maxRV,r.errNet);
     maxLvHemo=Math.max(maxLvHemo,near(m.hemo.edv-m.hemo.esv,m.hemo.sv,1e-8,name+' LV metrics'));
     ledger.maxTransientLrDifferenceMl=Math.max(ledger.maxTransientLrDifferenceMl,Math.abs(m.beats[0].av.forward-m.beats[0].pv.forward));
     ledgerBeat(m,start.z,name);start=m.nextBody;tested++
   }
 }
 // Missing data contract: a deliberately incomparable observation is null, not a fabricated zero.
 const noObs=bodyValues({...ref,beats:[{...ref.beats[0],comparable:false,rvComparable:false,mv:{...ref.beats[0].mv,hasClose:false}}]});
 for(const k of ['sv','rvsv','co','edv','esv','ef','lvEt','edp'])need(noObs[k]===null,'missing '+k+' must remain null');
 // Same parameterization, same initial state and physical duration. Refine the integration
 // grid twice, not the plot/UI raster. Look at eight endpoint volumes and beat-mean MAP.
 const steps=[];
 for(const bpm of [55,80,125]){
   const solve=mul=>{
     const m=conduction({...restDrive,bpm,lock:true});
     m.n*=mul;m.dt=m.rr/m.n;m.cycles=1;
     const b=simulate(m,ref.endZ),a=b.data.ao;
     return {ml:b.endZ.slice(0,8),map:a.reduce((x,y)=>x+y,0)/a.length,dt:m.dt};
   };
   const [a,b,c]=[1,2,4].map(solve);
   const maxV=(x,y)=>Math.max(...x.ml.map((v,i)=>Math.abs(v-y.ml[i])));
   // Mixed 1e-6 absolute floor (near exact) plus a conservative shrinkage bound for this first-order solver.
   const ab=finite(maxV(a,b),'h/h2 volumes'),bc=finite(maxV(b,c),'h2/h4 volumes'),
     mp=Math.abs(a.map-b.map),np=Math.abs(b.map-c.map);
   need(bc<=.8*ab+1e-6&&bc<=.3,'step refinement volume '+bpm+': '+ab+', '+bc);
   need(Number.isFinite(np)&&np<=.85*mp+1e-6&&np<=.35,'step refinement MAP '+bpm+': '+mp+', '+np);
   steps.push({bpm,stepMs:[a.dt,b.dt,c.dt],maxEndVolumeDeltaMl:[ab,bc],meanAoPressureDeltaMmHg:[mp,np]});
 }
 // Smoke-test the checker's failure branches. These cases must fail closed, not disappear.
 for(const [x,y] of [[NaN,0],[0,Infinity],[null,0],[1,0]]){
   let rejected=false;try{near(x,y,1e-8,'intentional negative control')}catch(_){rejected=true}
   need(rejected,'invalid residual accepted');
 }
 // V2.5 fixed matrix. New pressure-dependent RR feedback and RV overlap count.
 // V2 reference was 441860 samples and 262 RV comparable beats. Every flow is checked above.
 need(tested===count&&lvCount===count&&rvPairs===count&&rvCount===272&&ct>=tested*16&&ledger.transitions===441286&&ledger.transitions===ledger.totalTransitions,'coverage/transfer regression');
 need(ledger.transitions>0&&ledger.maxTransientLrDifferenceMl>.01,'transient LR coverage missing');
 return JSON.stringify({completeBeats:tested,comparableBeats:lvCount,rvComparableBeats:rvCount,rvPairedWindows:rvPairs,
   maxLvStrokeVolumeErrorMl:Math.max(maxLV,maxLvHemo),maxRvStrokeVolumeErrorMl:maxRV,
   transferableBufferCount:ct,finiteEndStates,ledger,stepRefinement:steps,missingObservedAsNull:8,negativeControls:4})
})()
