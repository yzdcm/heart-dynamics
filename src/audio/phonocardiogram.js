// Four band-limited mechanical transients. Durations and relative gains are illustrative.
const timbres=[
 [0.130, .0065, .033,  53, 82,117, 37, .48],
 [0.103, .0041, .028,  68, 98,143, 45, .25],
 [0.094, .0030, .020,  92,136,186, 61, .41],
 [0.087, .0036, .021,  81,119,159, 55, .29]
];
const sites=[[1,.79,.98,.8],[1.22,.49,.55,.20],[.73,1.37,.52,.58],[.50,.24,1.28,.20],[.48,.46,.90,1.28]];
const pcmRate=24000;
function tonePcm(id){
 let [span,rise,decay,f1,f2,f3,f4,k]=timbres[id],w=new Float32Array(Math.round(span*pcmRate));
 let a=0,b=0,c=0,seed=589+id*378;
 for(let i=0;i<w.length;i++){
   const t=i/pcmRate,r=t/decay;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   a+=.127*(seed/2147483648-1-a);b+=.034*(a-b);c+=.021*(b-c);
   const osc=(f,phase=0)=>Math.sin(6.283185307*f*(t+.0023*(1-Math.exp(-t*48)))+phase);
   const body=(osc(f1)+.53*osc(f2,.47)*Math.exp(-r*.56)+.29*osc(f3,.04)*Math.exp(-r*.79)+.46*osc(f4,1.5)+2.23*(b-c));
   const env=(1-Math.exp(-t/rise))*Math.exp(-r)*(1-range(t,span*.66,span));
   w[i]=body*env*k
 }
 return w
}
const soundPcm=[0,1,2,3].map(tonePcm).concat([s3Sample()]);
function heartSounds(m,j,site=0){
 const h=m.beats[mod(j,m.cycles)],intensity=sites[site];
 return ['mv','tv','av','pv'].map((key,i)=>{
    if(!h[key].hasClose)return null;
    let off=h[key].off;
    let load=[h.lvRise/1884,h.rvRise/432,h.aoMax/125,h.paMax/25][i];
    let weight=clamp(Math.sqrt(load),.73,1.29);
    if(i===1||i===3)weight*=1-.075*m.data.thor[h.j*m.n+Math.min(m.n-1,Math.round(off/m.dt))];
    return {id:i,off,amp:intensity[i]*weight};
 }).concat([s3Event(h,site)]).filter(Boolean).sort((a,b)=>a.off-b.off)
}
function pcgSample(m,j,site){
 let samples=new Float32Array(Math.ceil(m.rr*2));
 for(let d of [-1,0]){
   const src=d===-1&&m.prev?m.prev:m;
   for(let e of heartSounds(src,j+d,site)){
     const x=soundPcm[e.id],start=Math.round((e.off+d*src.rr)*2);
     for(let i=Math.max(0,-start);i*12<x.length&&i+start<samples.length;i++)samples[start+i]+=x[12*i]*e.amp
   }
 }
 return samples
}

const sound={enabled:false,ctx:null,master:null,buffers:[],nodes:new Set(),site:0,volume:.50,next:null,bank:new WeakMap(),events:[]};
function stopSounds(){
 if(sound.nodes.size){
  const now=sound.ctx.currentTime;
  for(const {src,g} of sound.nodes)try{
    g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(0,now,.004);src.stop(now+.018)
  }catch(_){}
  sound.nodes.clear();
 }
 sound.next=null;sound.loopLast=null;sound.boundary=null;sound.crossed=[];sound.lastDue=null;sound.lastAt=null;sound.lastGroup=null
}
function pacingMs(fallback){
 if(!sound.enabled||!sound.ctx||sound.ctx.state!=='running')return clamp(fallback,0,360);
 const now=sound.ctx.currentTime;
 if(sound.next==null){sound.syncTime=now;return 0}
 const step=(now-sound.syncTime)*1000;sound.syncTime=now;
 if(step>360){stopSounds();return 0}
 return Math.max(0,step)
}
function soundCanSchedule(){
 return sound.enabled&&sound.ctx&&sound.ctx.state==='running'&&state.run&&!document.hidden&&!document.querySelector('dialog[open]')
}
// Only immutable event descriptors enter this queue. No sound is reconstructed
// here. On a slow frame flush the completed beat before replacing tm.
function soundEventsBetween(m,from,end,origin,rate){
 const rr=m.rr,events=[];
 if(end<=from)return events;
 for(let j=Math.floor(from/rr);j<=Math.floor(end/rr);j++)for(const e of heartSounds(m,j,sound.site)){
    const at=j*rr+e.off;
    if(at>=from&&at<end)events.push({...e,when:origin+at/rate,group:j+':'+(e.id<2?0:e.id<4?1:2)})
 }
 return events
}
function soundBeatBoundary(overshoot){
 if(!soundCanSchedule())return;
 const old=tm,rr=old.rr,beat=Math.floor(state.clock),rate=state.speed*1000;
 const end=(beat+1)*rr,now=sound.syncTime,wall=now-overshoot/rate;
 if(sound.next==null&&sound.boundary==null)return;
 const from=Math.max(beat*rr,sound.next??beat*rr);
 const origin=sound.next==null?sound.boundary-beat*rr/rate:sound.origin;
 (sound.crossed??=[]).push(...soundEventsBetween(old,from,end,origin,rate));
 // The next beat may already be partially or entirely past the cursor.
 // Its first event search must nevertheless start at its own P onset.
 sound.next=null;sound.loopLast=null;sound.boundary=wall
}
function submitSoundEvents(events){
 const ctx=sound.ctx;
 events.sort((a,b)=>a.when-b.when);
 // Web Audio cannot schedule in the past. Preserve intervals between paired
 // closure components, and let later groups recover their original wall
 // time whenever possible. Already-submitted events are never replayed.
 for(const e of events){
    const src=ctx.createBufferSource(),g=ctx.createGain(),obj={src,g};
    src.buffer=sound.buffers[e.id];g.gain.value=e.amp;
    src.connect(g);g.connect(sound.master);sound.nodes.add(obj);
    src.onended=()=>{src.disconnect();g.disconnect();sound.nodes.delete(obj)};
    const paired=sound.lastGroup===e.group&&sound.lastDue!=null&&e.when>=sound.lastDue;
    const ordered=sound.lastAt==null?0:sound.lastAt+(paired?e.when-sound.lastDue:0);
    const when=Math.max(e.when,ctx.currentTime+.002,ordered);
    src.start(when);sound.lastAt=when;sound.lastDue=e.when;sound.lastGroup=e.group
 }
}
function scheduleSounds(){
 if(!sound.enabled||!sound.ctx)return;
 if(!soundCanSchedule()){
    if(sound.next!=null||sound.boundary!=null)stopSounds();
    return
 }
 const ctx=sound.ctx,now=sound.next==null&&sound.boundary==null?(sound.syncTime=ctx.currentTime):sound.syncTime,rate=state.speed*1000,rr=tm.rr;
 let time=state.clock*rr;
 const loop=state.loop>=0,beat=Math.floor(state.clock);
 const win=loop?windowFor(tm,tm.beats[mod(beat,tm.cycles)],state.loop):null;
 if(loop&&sound.loopLast!=null&&time<sound.loopLast){sound.next=null;sound.lastGroup=null}
 sound.loopLast=time;
 const boundary=!loop&&sound.boundary!=null?sound.boundary:null;
 if(sound.next==null)sound.origin=boundary!=null?boundary-beat*rr/rate:now-time/rate;
 const from=sound.next==null?(boundary!=null?beat*rr:time):sound.next;
 const end=Math.min(time+.26*rate,loop?beat*rr+win.b:(beat+1)*rr);
 const events=sound.crossed??[];sound.crossed=[];sound.boundary=null;
 if(end>from){
    events.push(...soundEventsBetween(tm,from,end,sound.origin,rate));
    sound.next=end
 }
 if(events.length)submitSoundEvents(events)
}
function applySoundView(){
 const on=sound.enabled,pending=sound.pending&&sound.pending===sound.revision;
 $('sound').setAttribute('aria-pressed',on);
 $('sound').setAttribute('aria-label',on?'静音心音':pending?'取消开启心音':'开启心音');
 read('listenSwitch',on?'静音':pending?'取消开启':'开启心音');read('level',Math.round(sound.volume*100)+'%');
 $('soundLevel').style.setProperty('--percent',sound.volume*100+'%');
 showPcg();invalidate()
}
async function toggleSound(){
 const pending=sound.pending&&sound.pending===sound.revision;
 const revision=sound.revision=(sound.revision||0)+1;
 if(sound.enabled||pending){sound.enabled=false;sound.pending=null;stopSounds();applySoundView();return}
 sound.pending=revision;applySoundView();
 try{
   if(!sound.ctx){
      const c=sound.ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
      sound.buffers=soundPcm.map(x=>{const b=c.createBuffer(1,x.length,pcmRate);b.copyToChannel(x,0);return b});
      const out=sound.master=c.createGain();out.gain.value=sound.volume;
      const hi=c.createBiquadFilter();hi.type='highpass';hi.frequency.value=24;hi.Q.value=.68;
      out.connect(hi);hi.connect(c.destination);
   }
   await sound.ctx.resume();if(revision!==sound.revision)return;
   sound.pending=null;sound.enabled=true;stopSounds();applySoundView();scheduleSounds()
 }catch(e){
   if(revision!==sound.revision)return;
   sound.pending=null;applySoundView();
   read('listenHint','浏览器未能播放声音。请检查网页的音频权限，或使用新版 Edge。');showSoundMenu(true)
 }
}
function showPcg(){
 let bar=$('pcgBar'),hide=!(s3UI.mode||sound.enabled||state.panel===4||state.mode===4);
 if(hide!==bar.hidden){bar.hidden=hide;resizeChart()}
}
function monitorFrame(f){
 showPcg();
 if(state.panel===4)drawMetrics(f);
 if(!$('soundBox').hidden){
    read('snd1','T₁ − M₁   '+ms(f.h.s1));read('snd2','P₂ − A₂   '+ms(f.h.s2));
    updateS2Lesson(f);s3Refresh(f.h);
 }
 if($('pcgBar').hidden)return;
 let a=chartBox('pcg');if(!a)return;
 const {g,w,h}=a,m=f.tm,sz=h*.55,x=t=>6+(w-12)*t/m.rr;
 g.fillStyle='#0f1d29';g.fillRect(0,0,w,h);
 let groups=sound.bank.get(m);if(!groups){groups=new Map();sound.bank.set(m,groups)}
 const key=f.j*10+sound.site;
 if(!groups.has(key))groups.set(key,pcgSample(m,f.j,sound.site));
 const pc=groups.get(key);
 txt(g,5,8,'PCG',muted,'left',10,550);txt(g,w-4,h-6,epLang('时间 ms · 相对振幅','Time ms · rel. amplitude'),muted,'right',9);
 for(const [tag,k1,k2] of [['S₁','mv','tv'],['S₂','av','pv']]){
   if(!f.h[k1].hasClose||!f.h[k2].hasClose)continue;
   let ta=f.h[k1].off,tb=f.h[k2].off;
   let live=f.t>=Math.min(ta,tb)&&f.t<Math.max(ta,tb)+57;
   txt(g,clamp(x(ta)-5,35,w-16),7,tag,live?'#fff0ac':goldColor,'right',11,600);
   for(let t of [ta,tb])line(g,x(t),1,x(t),h-1,'#dfb66348')
 }
 const third=s3Event(f.h);
 if(third){
   const sx=x(third.off);line(g,sx,1,sx,h-1,'#73e3d397');
   txt(g,sx-3,8,'S₃',f.t>=third.off&&f.t<third.off+95?'#fff6ae':'#8ce4da','right',11,620)
 }else if(w>=205&&h>=27)txt(g,5,h-6,s3MissingLabel(f.h),muted,'left',9);
 const col=p=>p?'#ffda8f':'#aa946e';
 const n=pc.length,pos=f.t*2;
 for(const [a,b] of [[0,Math.floor(pos)],[Math.floor(pos),n-1]]){
   g.beginPath();for(let i=a;i<=b;i++){let yy=sz-clamp(pc[i],-.7,.7)*h*.58;if(i===a)g.moveTo(x(i*.5),yy);else g.lineTo(x(i*.5),yy)}
   g.strokeStyle=col(!a);g.lineWidth=1.4;g.stroke()
 }
 line(g,x(f.t),0,x(f.t),h,'#a7f5da99');disk(g,x(f.t),sz-h*.58*at(pc,pos),2.45,'#ffdf97')
}
function showSoundMenu(yes){
 $('soundBox').hidden=!yes;$('siteToggle').setAttribute('aria-expanded',yes);invalidate()
}
function initSounds(){
 initS3();
 $('s2Lesson').addEventListener('toggle',invalidate);
 $('resetAll').addEventListener('click',()=>{$('s2Lesson').open=false;s2ViewKey=null});
 $('siteToggle').onclick=()=>showSoundMenu($('soundBox').hidden);
 $('listenSwitch').onclick=$('sound').onclick=toggleSound;
 $('site').onchange=e=>{sound.site=+e.target.value;stopSounds();invalidate()};
 $('soundLevel').oninput=e=>{
   sound.volume=+e.target.value/100;
   if(sound.master)sound.master.gain.setTargetAtTime(sound.volume,sound.ctx.currentTime,.016);
   applySoundView()
 };
 $('pcg').onpointerdown=e=>{$('pcg').setPointerCapture(e.pointerId);moveTrace(e)};
 $('pcg').onpointermove=e=>{if($('pcg').hasPointerCapture(e.pointerId))moveTrace(e)};
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.listen'))showSoundMenu(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')showSoundMenu(false)});
 document.addEventListener('visibilitychange',stopSounds);
 window.addEventListener('pagehide',stopSounds);
 applySoundView()
}

