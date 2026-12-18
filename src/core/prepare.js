// Adaptive resource scheduling only. These jobs never advance a beat, draw
// a hidden frame, replace a shader, or set a size, sampling rate or FPS cap.
// The synchronous paths are always authoritative, even mid-preparation.
const backgroundPrep=(()=>{
 const select=$('prepPolicy'),key='cardiacPrepPolicy';
 const cores=navigator.hardwareConcurrency||0,memory=navigator.deviceMemory||0;
 const constrained=(memory&&memory<=2)||(cores&&cores<=2);
 const roomy=cores>=8&&(memory?memory>=8:!matchMedia('(pointer:coarse)').matches);
 const idle=typeof window.requestIdleCallback==='function'&&typeof window.cancelIdleCallback==='function';
 let policy='auto',profile='',pending=null,holdUntil=0,frames=0,drawMs=0,interval=0;
 let epDone=false,planeDone=false,gpuDone=false,attempt=0,stopped=false;
 try{
   const v=localStorage.getItem(key);
   if(v==='early'||v==='demand')policy=v
 }catch(_){}
 select.value=policy;

 // Only a hint: bounded CPU slices first. An extra context is expensive on
 // low-memory devices, so automatic eager GPU work requires real headroom.
 function chooseProfile(){
   if(policy!=='auto')return policy;
   if(constrained)return 'demand';
   return roomy&&(frames<5||drawMs<18&&interval<29)?'early':'staged'
 }
 function labels(){
   const t=epLang;
   read('prepLabel',t('性能调度','Preparation'));
   [t('自动','Auto'),t('提前准备','Preload'),t('按需准备','On demand')].forEach((label,i)=>writeText(select.options[i],label));
   const hint=t('只调整超声和传导资源的准备时机，画质与播放速度不变。','Only the timing of echo and conduction setup changes. Same detail and playback speed.');
   read('prepAbout',hint);select.title=hint;
   status()
 }
 function status(){
   const name=profile==='early'?epLang('提前准备','Preload'):profile==='staged'?epLang('分段准备','In stages'):epLang('按需准备','On demand');
   read('prepStatus',policy==='auto'?name:'')
 }
 function gpuAllowed(){
   return !gpuDone&&(profile==='early'&& (policy==='early'||frames>=5)||roomy&&!state.run)
 }
 function hasWork(){
   return !stopped&&profile!=='demand'&&(!epDone||!planeDone||pwByteAlpha===undefined||gpuAllowed())
 }
 function cancel(){
   if(pending===null)return;
   if(idle)window.cancelIdleCallback(pending);else clearTimeout(pending);
   pending=null
 }
 function queue(){
   if(pending!==null||!hasWork()||document.hidden)return;
   pending=idle?window.requestIdleCallback(run,{timeout:180}):setTimeout(run,profile==='early'?24:55)
 }
 function selectProfile(force=false){
   const next=chooseProfile();
   if(next===profile&&!force)return;
   profile=next;cancel();status();queue()
 }
 function run(deadline){
   pending=null;
   if(!hasWork()||document.hidden)return;
   const now=performance.now();
   if(now<holdUntil){queue();return}
   const eager=profile==='early',slack=deadline?deadline.timeRemaining():4;
   const time=Math.min(eager?3:1,Math.max(0,slack-1));
   if(!time&&!deadline?.didTimeout){queue();return}
   try{
     // Keep each batch bounded even on browsers with a coarse timer.
     // One dedicated idle turn for each heavyweight GPU operation.
     if(gpuAllowed()&&(slack>=6||!deadline||deadline.didTimeout)){
       gpuDone=prewarmEchoGPU();
       queue();return
     }
     if(pwByteAlpha===undefined){pwByteAlpha=verifyPWAlpha();queue();return}
     let chunks=0;
     while(!epDone||!planeDone){
       if(!epDone&&(planeDone||attempt++%5!==4))epDone=prewarmEP();
       else planeDone=state.mode===4||prepareSliceChunk(false);
       if(++chunks>=16||performance.now()-now>=time)break
     }
   }catch(_){
     // An optional job must not prevent the normal first click or playback.
     stopped=true
   }
   queue()
 }
 function sample(delta,ms){
   if(policy!=='auto'||!roomy||!state.run||stopped||gpuDone&&epDone&&planeDone)return;
   if(!(delta>0&&delta<1000))return;
   const k=frames ? .18 : 1;
   interval=mix(interval,delta,k);drawMs=mix(drawMs,ms,k);frames++;
   if(frames===5||frames%12===0){selectProfile();queue()}
 }
 select.onchange=()=>{
   policy=select.value;
   try{localStorage.setItem(key,policy)}catch(_){}
   selectProfile(true)
 };
 const hold=()=>{holdUntil=performance.now()+150};
 for(const type of ['pointerdown','wheel','keydown'])document.addEventListener(type,hold,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>document.hidden?cancel():queue());
 document.addEventListener('click',()=>{if(!state.run)queue()},{passive:true});
 document.addEventListener('keyup',()=>{if(!state.run)queue()},{passive:true});
 new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 profile=chooseProfile();labels();requestAnimationFrame(queue);
 return {sample}
})();


