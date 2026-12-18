// Engine-independent self-test, with no DOM, renderer or timing measurement.
// Joined after the same shared numerical source as the browser Worker.
(()=>{
 const ref=processSolution(simulate(conduction(restDrive)),0);
 const ro=bodyValues(ref);
 let tested=0,volumes=0,delta=0,ct=0;
 const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
 function eq(a,b,key){
   if(Object.is(a,b))return;
   if(a==null||b==null||typeof a!=='object'||typeof b!=='object')throw Error(key+' differs');
   if(ArrayBuffer.isView(a)){
     if(a.constructor!==b.constructor||a.length!==b.length)throw Error(key+' changed shape');
     const x=bytes(a),y=bytes(b);
     for(let k=0;k<x.length;k++)if(x[k]!==y[k])throw Error(key+' changed array bytes');
     return
   }
   const ka=Object.keys(a),kb=Object.keys(b);
   if(ka.length!==kb.length||ka.some((k,i)=>k!==kb[i]))throw Error(key+' changed keys');
   for(const k of ka)eq(a[k],b[k],key+'.'+k)
 }
 const scenarios=['rest','stand','deep','exercise','sleep','strain'];
 for(const scene of scenarios){
   for(const bpm of [40,80,125,160]){
     const rate={...handDefaults,bpm,lock:bpm===40};
     let start={z:ref.endZ,prev:keepBeat(ref,true),seq:0,sec:0,phase:0,hemo:ro,s:0,v:0,vaso:0,vein:0,pool:0,work:0,muscle:0,sleep:0,ca:1};
     for(let i=0;i<12;i++){
       const a={start,auto:bpm===80,scene,effort:55,vent:i>=4,onset:0,hand:rate,ref:ro};
       const dominance=i%3,expected=solveBeat(a,dominance),trace=profiles(expected);
       const answer={...a,start:{...a.start,prev:{...a.start.prev,data:{}}}};
       for(const key of keys)answer.start.prev.data[key]=a.start.prev.data[key];
       let actual;
       self.postMessage=(response,transfer)=>{actual=response;ct+=transfer.length};
       self.onmessage({data:{stamp:i,input:answer,dominance}});
       if(!actual||actual.stamp!==i||actual.unavailable)throw Error('kernel fallback '+i);
       actual.beat.prev=start.prev;
       eq(expected,actual.beat,'beat');eq(trace,actual.trace,'ECG');
       if(actual.beat.beats[0].comparable){
          const s=actual.beat.hemo,e=Math.abs(s.edv-s.esv-s.sv);
          delta=Math.max(delta,e);volumes++
       }
       start=actual.beat.nextBody;tested++
     }
   }
 }
 if(delta>1e-8||tested!==288||ct<tested*16)throw Error('conservation or worker transfer regression');
 return JSON.stringify({completeBeats:tested,comparableBeats:volumes,maxLvStrokeVolumeErrorMl:delta,transferableBufferCount:ct})
})()
