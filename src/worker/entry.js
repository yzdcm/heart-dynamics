// This worker has no renderer, UI, clocks, networking, or electrodes of its own.
// It provisionally solves one future beat using the same synchronous kernel.
self.onmessage=({data:{stamp,input,dominance}})=>{
 try{
  const beat=solveBeat(input,dominance),leads=profiles(beat);
  beat.prev=null; // The main thread restores its original history reference.
  const buffers=new Set(),seen=new Set();
  const visit=value=>{
    if(!value||typeof value!=='object'||seen.has(value))return;
    seen.add(value);
    if(ArrayBuffer.isView(value)){buffers.add(value.buffer);return}
    for(const item of Object.values(value))visit(item)
  };
  visit(beat);visit(leads);
  self.postMessage({stamp,beat,trace:leads},[...buffers])
 }catch(_){
  self.postMessage({stamp,unavailable:true})
 }
};
