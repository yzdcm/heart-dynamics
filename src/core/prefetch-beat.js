// Speculative numerical work only; the main loop never waits on a worker.
// A missed or stale result is indistinguishable from an ordinary solve.
const beatWorkerSource=/* @inline:beat-worker */;
const beatPreparation=(()=>{
 const supported=typeof Worker==='function'&&typeof URL.createObjectURL==='function'&&
   (navigator.hardwareConcurrency||0)>=4&&(!navigator.deviceMemory||navigator.deviceMemory>=4);
 const setting=$('prepPolicy');
 let worker=null,workerURL=null,blocked=!supported,active=null,ready=null,last=null,stamp=0;
 let requested=0,accepted=0,stale=0,sync=0;
 const handKeys=['bpm','lock','sym','vagus','recruit','svr','pvr','ca','cd','inotropy','relax'];
 const signature=a=>JSON.stringify([state.dominance,!!a.olderResponse,a.auto,a.scene,a.effort,a.vent,a.respRate,a.onset,a.rxSession?.revision||0,a.mechanicsMode||0,adultVariantKey(a.adultVariant),a.coronaryMode||'relative',a.ref.map,a.ref.tmRA,
    a.auto?null:handKeys.map(key=>a.hand[key])]);
 const want=()=>setting.value!=='demand'&&state.run&&state.loop<0&&!document.hidden&&!document.querySelector('dialog[open]');
 function cleanup(){
   worker?.terminate();worker=null;
   if(workerURL)URL.revokeObjectURL(workerURL);
   workerURL=null;active=ready=last=null
 }
 function disable(){blocked=true;cleanup()}
 function spawn(){
   workerURL=URL.createObjectURL(new Blob([beatWorkerSource],{type:'text/javascript'}));
   worker=new Worker(workerURL);
   worker.onmessage=({data})=>{
      if(workerURL){URL.revokeObjectURL(workerURL);workerURL=null}
      const task=active;active=null;
      if(!task||task.stamp!==data.stamp||data.unavailable){disable();return}
      if(!want()||task.model!==tm||task.key!==signature(bodySim)){stale++;return}
      if(data.beat?.seq!==task.start.seq||!data.trace?.every(a=>a instanceof Float32Array&&a.length===data.beat.n)){
         disable();return
      }
      ready={task,result:{beat:data.beat,trace:data.trace}}
   };
   worker.onerror=event=>{event.preventDefault();disable()};
   worker.onmessageerror=()=>disable()
 }
 function inputs(start,a){
   const {prev,...next}=start;
   const {rr,dt,n,startMs,cycles,contract,aDur,syst,splitLoad,atrStrength,lvStrength,rvStrength,beats,data,region}=prev;
   // Send exactly the old quantities read by the solver: prior contraction,
   // chamber limits and valve flows for events, plus ECG regions crossing the beat boundary.
   // Keep the original full previous-beat object in the main thread for display.
   const carry={ecCarry:prev.ecCarry,rr,dt,n,startMs,cycles,contract,aDur,syst,splitLoad,atrStrength,lvStrength,rvStrength,beats,region,
      data:{tv:data.tv,pv:data.pv,mv:data.mv,av:data.av}};
   const {auto,hand,scene,effort,vent,respRate,onset,ref,mechanicsMode,adultVariant,olderResponse,coronaryMode}=a;
   return {start:{...next,prev:carry},auto,hand,scene,effort,vent,respRate,onset,ref,mechanicsMode,adultVariant,olderResponse,coronaryMode}
 }
 function schedule(model){
   if(blocked||active||(last===model)||!want()||mod(state.clock)>.92)return;
   last=model;
   if(ready){stale++;ready=null}
   try{
     if(!worker)spawn();
     const start=model.nextBody,key=signature(bodySim),id=++stamp;
     active={stamp:id,model,start,key};
     worker.postMessage({stamp:id,input:inputs(start,bodySim),dominance:state.dominance});
     requested++
   }catch(_){disable()}
 }
 function take(model){
   const entry=ready;ready=null;
   if(!entry||entry.task.model!==model||entry.task.start!==bodySim.start||
     entry.task.key!==signature(bodySim)||setting.value==='demand') {sync++;return null}
   entry.result.beat.prev=bodySim.start.prev;
   accepted++;return entry.result
 }
 // Suspend idle work for hidden documents and drop results if the user wants
 // no background preparation. A bfcache restore starts with a clean worker.
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cleanup()});
 window.addEventListener('pagehide',cleanup);
 setting.addEventListener('change',()=>{if(setting.value==='demand')cleanup()});
 return {schedule,take,stats:()=>({requested,accepted,stale,sync,blocked})}
})();
