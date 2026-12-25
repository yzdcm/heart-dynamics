// Apical educational projection. Grey levels encode reflectivity, a second texture holds projected flow.
const us={slice:"plax",angle:0,prefColor:1,prefWave:0,gate:0,color:1,wave:0,labels:true,gain:1,pick:'',ready:false,param:0,metrics:null,labelsDOM:{},areas:{},w:660,h:466};
const echoNames={LV:'左心室',RV:'右心室',LA:'左心房',RA:'右心房',MV:'二尖瓣',TV:'三尖瓣',Ao:'主动脉根部',AV:'主动脉瓣'};
// GPU prep is optional. The pending renderer isn't linked to us, the
// display, or the simulation until the user actually opens the echo view.
let echoPending=null,echoWarmFailed=false;
// This ticket comes only from the actual A4-mode selection control. Normal
// cold boot, deep links, retry and re-entry retain their existing paths.
let a4LinkTicket=null,a4LinkTried=false;
function armA4Links(event){
 if(!event?.isTrusted||a4LinkTried||us.ready||us.slice!=='a4'||beam.clip||
    beam.custom||us.wave!==0||beam.depth!==atlasPoses.a4[3])return;
 a4LinkTicket=beam.rev
}
function startA4Links(){
 const ticket=a4LinkTicket;
 a4LinkTicket=null;
 if(ticket===null||ticket!==beam.rev||state.mode!==4||us.slice!=='a4'||
    beam.clip||beam.custom||us.wave!==0||beam.depth!==atlasPoses.a4[3])return;
 a4LinkTried=true;
 try{
   if(!webgl.canQueueFrameLinks?.()||!us.canQueueA4Links?.())return;
   if(!us.queueA4Links())return;
   queueA4LocatorLinks()
 }catch(_){
   // Invoke the unmodified synchronous renderer below, including its original
   // context/error handling. No cache readiness assumption changes rendering.
 }
}
// These are the two unchanged Canvas2D sources, not cached rendered frames.
const echoMasks={
 tissue:{ctx:null,model:null,version:0,w:0,h:0},
 jets:{ctx:null,model:null,version:0,w:0,h:0,visible:false,hasJet:false}
};
function forgetMask(mask){
 mask.ctx=null;mask.model=null;mask.leafPose=null
}
function sameMaskSurface(mask,ctx){
 return mask.ctx===ctx&&mask.w===ctx.canvas.width&&mask.h===ctx.canvas.height
}
function usableMaskContext(ctx){
 return typeof ctx.isContextLost==='function'&&!ctx.isContextLost()
}
function echoLost(event){
 event.preventDefault();
 if(event.target!==$('scan'))return;
 if(echoPending)discardEchoPrep();
 else if(us.ready)failEcho(Error('Echo context lost'))
}
function replaceEchoCanvas(){
 // A failed THREE constructor may have attached a context-restored handler.
 // Retry with a fresh canvas instead of reviving that renderer.
 const old=$('scan'),next=old.cloneNode(false);
 next.removeAttribute('data-engine');next.onclick=old.onclick;
 next.addEventListener('webglcontextlost',echoLost);
 old.replaceWith(next)
}
function discardEchoPrep(){
 try{echoPending?.cleanup?.()}catch(_){}
 echoPending=null;echoWarmFailed=true;replaceEchoCanvas()
}
function failEcho(error){
 console.warn('Echo renderer unavailable:',error);
 forgetMask(echoMasks.tissue);forgetMask(echoMasks.jets);
 try{us.cleanup?.()}catch(_){}
 us.mark?.remove();
 replaceEchoCanvas();
 Object.assign(us,{ready:false,cleanup:null,mark:null,render:null,g:null,c:null,overlay:null,
  sizeId:null,spectral:null,mscan:null,axis:null,points:null,gatePoint:null,canQueueA4Links:null,queueA4Links:null});
 $('echoFailure').hidden=false;
 if(state.mode===4)switchMode(0);
 invalidate()
}
function prewarmEchoGPU(){
 if(state.mode===4||us.ready||echoWarmFailed||!$('echoFailure').hidden)return true;
 try{
   if(!echoPending){echoPending={};createEchoRenderer(echoPending);return false}
   if(echoPending.compile){echoPending.compile();echoPending.compile=null}
 }catch(_){discardEchoPrep()}
 return true
}
function setupUltrasound(){
 if(echoPending){
   if(echoPending.lost())discardEchoPrep();
   else{const {compile,lost,...resources}=echoPending;Object.assign(us,resources);echoPending=null}
 }
 if(!us.render)createEchoRenderer(us);
 us.mark=document.createElement('canvas');us.mark.id='marks';$('sector').insertBefore(us.mark,$('usLabels'));
 us.ready=true;$('echoFailure').hidden=true
}
function createEchoRenderer(target){
 const field=document.createElement('canvas'),color=document.createElement('canvas');
 for(const a of [field,color]){a.width=us.w;a.height=us.h}
 const g=target.g=field.getContext('2d'),c=target.c=color.getContext('2d');
 // A restored 2D source is empty even if its size and intended pose are unchanged.
 function restore(mask,ctx){
   if(mask.ctx!==ctx)return;
   forgetMask(mask);
   if(state.mode===4)invalidate()
 }
 field.addEventListener('contextrestored',()=>restore(echoMasks.tissue,g));
 color.addEventListener('contextrestored',()=>restore(echoMasks.jets,c));
 const grey=new T.CanvasTexture(field),paint=new T.CanvasTexture(color);
 for(const im of [grey,paint]){im.generateMipmaps=false;im.minFilter=T.LinearFilter;im.magFilter=T.LinearFilter}
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,3),scene=new T.Scene();
 camera.position.z=1;
 let renderer,material,plane,windowMaterial=null,windowMask=null,windowU=null;
 target.cleanup=()=>{plane?.dispose();material?.dispose();windowMaterial?.dispose();grey.dispose();paint.dispose();windowMask?.dispose();renderer?.dispose()};
 renderer=new T.WebGLRenderer({canvas:$('scan'),alpha:false,antialias:false,powerPreference:'low-power'});
 if(renderer.getContext().isContextLost())throw Error('Echo WebGL context is lost');
 renderer.setSize(924,652,false);
 const u={reflect:uniform(grey),jets:uniform(paint),phase:uniform(0),motion:uniform(new T.Vector4()),gain:uniform(1)};
 material=new T.ShaderMaterial({
 uniforms:u,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 uv0;
 void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 uv0;
 uniform sampler2D reflect,jets;
 uniform float phase,gain;
 uniform vec4 motion;
 float rnd(vec2 p) {
   vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
   p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
 }
 float vn(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1,1)),f.x),f.y);
 }
 vec2 getuv(vec2 p){return vec2(p.x/660.+.5,1.-p.y/466.);}
 void main(){
   vec2 p=vec2((uv0.x-.5)*660.,(1.-uv0.y)*466.);
   float rad=length(p),ang=atan(p.x,max(1.,p.y));
   if(rad>455.||abs(ang)>.792||rad<18.){gl_FragColor=vec4(.016,.035,.051,1.);return;}
   float ven=mix(motion.x,motion.y,smoothstep(-17.,17.,p.x));
   float atr=mix(motion.z,motion.w,smoothstep(-10.,10.,p.x));
   vec2 q=p;
   q.y+=ven*24.*smoothstep(58.,240.,p.y)*(1.-smoothstep(258.,400.,p.y));
   q.x+=(p.x-sign(p.x)*75.)*(.20*ven*(1.-smoothstep(195.,294.,p.y))+.16*atr*smoothstep(255.,302.,p.y));
   vec2 sector=vec2(ang*(80.+rad*.68),rad);
   vec2 warp=vec2(vn(q/13.)+vn(q/3.8)*.32-.66,vn(74.+q/9.)+vn(q/2.8)*.3-.65);
   vec2 s=p+warp*vec2(4.1,3.0);
   vec2 horiz=vec2(cos(ang),-sin(ang))*(1.03+rad*.006);
   vec2 vert=vec2(sin(ang),cos(ang))*1.82;
   float base=texture2D(reflect,getuv(s)).r;
   float wide=.5*(texture2D(reflect,getuv(s-horiz)).r+texture2D(reflect,getuv(s+horiz)).r);
   float glow=.5*(texture2D(reflect,getuv(s+vert)).r+texture2D(reflect,getuv(s-vert)).r);
   float amp=.41*base+.38*wide+.21*glow;
   float beam=vn(vec2(ang*18.+5.,rad*.007));
   float bands=vn(q*vec2(.05,.093));
   float scatter=vn(q*vec2(.39,.81)+warp*.6);
   float fine=vn(q*vec2(.67,1.13)+vec2(1.9,1.)*warp);
   float grain=(rnd(floor(uv0*vec2(924.,652.))+floor(phase*9.))-.5);
   float speckle=.62*scatter+.38*fine;
   float textureFactor=.54+.42*bands+.34*beam+.12*vn(sector*vec2(1.7,.02));
   float echo=amp*textureFactor*(.13+speckle*1.21+speckle*speckle*.52+grain*.24);
   echo+=.05*speckle*beam+.016*grain;
   echo*=.87+.23*vn(vec2(ang*32.,1.8));
   echo*=1.-.32*smoothstep(.58,.8,abs(ang));
   echo*=.27+.73*smoothstep(22.,88.,rad);
   echo=mix(echo,echo+.105*smoothstep(.68,1.,scatter),smoothstep(0.,.4,amp));
   vec3 col=vec3(.95,1.,1.04)*max(.009,(echo-.023)*gain);
   vec2 flow=texture2D(jets,getuv(p+warp*5.)).rb;
   float f=max(flow.r,flow.g);
   if(f>.002){
      float plume=vn(p*vec2(.11,.074)+vec2(0.,phase*11.));
      float vel=clamp(f*(.45+.34*scatter+.41*plume),0.,1.);
      vec3 jet=flow.r>flow.g?mix(vec3(.63,.055,.04),vec3(1.,.83,.13),vel*vel):mix(vec3(.05,.17,.67),vec3(.21,.96,1.),vel*vel);
      col=mix(col,jet,smoothstep(.028,.32,vel)*(.69+.23*plume)*(1.-smoothstep(.20,.49,amp)));
   }
   gl_FragColor=vec4(col,1.);
 }`
 });
 function teachingMaterial(){
   // Preserve the literal V2 gray/color shader and original GPU path. Build
   // a separate teaching shader on first opt-in only; never recompile V2 to
   // carry a branch that could alter its floating-point pixels.
   if(!windowMaterial){
     windowMask=new T.DataTexture(new Uint8Array(WINDOW_RAYS*4),WINDOW_RAYS,1,T.RGBAFormat);
     windowMask.generateMipmaps=false;windowMask.minFilter=windowMask.magFilter=T.NearestFilter;windowMask.needsUpdate=true;
     windowU={...u,windowMask:uniform(windowMask),windowDepth:uniform(17),windowFreq:uniform(3)};
     const source=material.fragmentShader.replace('uniform vec4 motion;',
       'uniform vec4 motion; uniform sampler2D windowMask; uniform float windowDepth,windowFreq;');
     // The original jet hue and projection are preserved. Apply the same
     // world-depth/ray mask as gray and scale only colored echo visibility.
     const fragmentShader=source.replace('   vec2 flow=texture2D(jets,',`
       float cm=rad*windowDepth/455.;
       float loss=clamp(1.-.9*cm*windowFreq/80.,0.,1.);
       vec4 mask=texture2D(windowMask,vec2(ang/(2.*.792)+.5,.5));
       if(mask.a<.5){gl_FragColor=vec4(.009,.009,.009,1.);return;}
       float blocker=mask.r*40.,blocked=max(mask.g,mask.b);
       float quality=loss;
       col=vec3(.009)+max(vec3(0.),col-vec3(.009))*loss;
       if(blocked>.5){
         float linec=1.-smoothstep(.05,.16,abs(cm-blocker));
         if(cm>=blocker)quality=0.;
         if(cm>blocker+.14)col=vec3(.009);
         col=max(col,vec3(linec*clamp(gain*.78,0.,1.)));
       }
       vec2 flow=texture2D(jets,`)
       .replace('if(f>.002){','if(f>.002&&quality>0.){')
       .replace('(.69+.23*plume)*(1.-smoothstep(.20,.49,amp))','(.69+.23*plume)*(1.-smoothstep(.20,.49,amp))*quality');
     windowMaterial=new T.ShaderMaterial({uniforms:windowU,depthTest:false,depthWrite:false,
       vertexShader:material.vertexShader,fragmentShader})
   }
   acousticWindowUniforms(windowU);return windowMaterial
 }
 plane=new T.PlaneGeometry(2,2);
 const quad=new T.Mesh(plane,material);scene.add(quad);
 target.canQueueA4Links=()=>renderer.canQueueFrameLinks?.();
 target.queueA4Links=()=>!!renderer.info.programs.length||
    renderer.queueFrameLinks([quad],scene,camera);
 if(target!==us){
   target.lost=()=>renderer.getContext().isContextLost();
   target.compile=()=>renderer.compile(scene,camera)
 }
 let tissueUpload=-1,jetUpload=-1;
 target.render=f=>{
   if(renderer.getContext().isContextLost())throw Error('Echo WebGL context is lost');
   const {tissue,jets}=echoMasks;
   if(tissueUpload!==tissue.version){grey.needsUpdate=true;tissueUpload=tissue.version}
   if(jetUpload!==jets.version){paint.needsUpdate=true;jetUpload=jets.version}
   u.phase.value=f.t/1000;u.gain.value=us.gain;
   quad.material=acousticWindow.enabled?teachingMaterial():material;
   u.motion.value.set(f.rv,f.lv,f.ra,f.la);renderer.render(scene,camera)
 };
}
function overlayEcho(f){
 const c=us.mark,sect=$('sector');
 const w=sect.clientWidth,h=sect.clientHeight,z=Math.min(w/us.w,h/us.h);
 const x0=w/2,y0=(h-z*us.h)/2;
 const scan=$('scan');
 const sizeId=w+'x'+h+'x'+dpi();
 if(us.sizeId!==sizeId){
   us.sizeId=sizeId;
   Object.assign(scan.style,{width:us.w*z+'px',height:us.h*z+'px',left:x0-us.w*z/2+'px',top:y0+'px'});
   us.overlay=canvasSetup(c,w,h);
 }
 let g=us.overlay;g.clearRect(0,0,w,h);g.save();g.translate(x0,y0);g.scale(z,z);
 if(!acousticWindow.enabled&&us.pick&&us.labels&&us.areas[us.pick]){
    const area=us.areas[us.pick],stroke=area.w,path=outlinePath(area);
    if(!stroke){g.fillStyle='#ffbc3735';g.fill(path)}
    g.strokeStyle='#ffda70';g.lineWidth=stroke||2.7;g.stroke(path)
 }
 if(!acousticWindow.enabled&&us.labels)for(const a of Object.values(us.areas)){
   if(a.lx===a.x&&a.ly===a.y)continue;
   line(g,a.x,a.y,a.lx,a.ly,'#cfe7eeac',.95/z);
   disk(g,a.x,a.y,1.4/z,'#ffdb80')
 }
 echoOverlay(f,g,z);
 line(g,0,9,11,17,'#b4ffd4',2.3/z);disk(g,12,17,3.4/z,'#a0f5d2');
 const N=beam.depth;
   for(let n=1;n<=N;n++){
      let d=n*455/N,bx=d*Math.sin(.792),by=d*Math.cos(.792);
      line(g,bx,by,bx+(n%2?4:8),by-6,'#a7bfcc',1/z);
      if(n%4===0&&n<N)txt(g,bx+11,by-8,''+n,'#a9c4d5','left',10/z)
   }
   if(beam.cursor){
     const {x,y}=beam.cursor;
     disk(g,x,y,3/z,'#ffc465');line(g,x-10/z,y,x+10/z,y,'#ffd58a',1/z);line(g,x,y-10/z,x,y+10/z,'#ffd58a',1/z)
   }
 g.restore();
 for(let [id,el] of Object.entries(us.labelsDOM)){
   const a=us.areas[id],hidden=acousticWindow.enabled||!a||!us.labels;
   if(el.hidden!==hidden)el.hidden=hidden;
   if(hidden)continue;
   const x=Math.round(x0+a.lx*z)+'px',y=Math.round(y0+a.ly*z)+'px',pressed=String(id===us.pick);
   if(el.style.left!==x)el.style.left=x;
   if(el.style.top!==y)el.style.top=y;
   if(el.getAttribute('aria-pressed')!==pressed)el.setAttribute('aria-pressed',pressed)
 }
 const sel=us.areas[us.pick]?us.pick:'';
 const tip=$('echoTip'),hideTip=acousticWindow.enabled||!sel||!us.labels;
 if(tip.hidden!==hideTip)tip.hidden=hideTip;
 if(sel){
   read('echoTip',echoLabelTip(sel,f))
 }
}
function initEcho(){
 $('retryEcho').onclick=()=>switchMode(4);
 $('dismissEcho').onclick=()=>{$('echoFailure').hidden=true};
 $('scan').addEventListener('webglcontextlost',echoLost);
 for(const [key,title] of Object.entries(echoNames)){
    let b=document.createElement('button');b.textContent=key;b.title=title;b.setAttribute('aria-label','高亮'+title);
    $('usLabels').appendChild(b);us.labelsDOM[key]=b;
    b.onclick=()=>{
      beam.cursor=null;us.pick=us.pick===key?'':key;
      if(us.pick&&['AV','MV','TV','PV'].includes(key))selectProbe(['AV','MV','TV','PV'].indexOf(key));
      echoSettings()
    }
 }
 initDopplerLab();initCatalog();initAcousticWindow();
 all('[data-gate]').forEach(b=>b.onclick=()=>selectProbe(+b.dataset.gate));
 all('[data-wave]').forEach(b=>b.onclick=()=>selectTrace(+b.dataset.wave));
 all('[data-color]').forEach(b=>b.onclick=()=>{us.prefColor=us.color=+b.dataset.color;echoSettings()});
 $('gain').oninput=e=>{us.gain=e.target.value/100;e.target.style.setProperty('--percent',(e.target.value-55)+'%');invalidate()};
 $('gain').style.setProperty('--percent','45%');
 $('echoLabel').onclick=()=>{us.labels=!us.labels;us.pick='';echoSettings()};
 $('scan').onclick=e=>{
   us.pick='';
   const r=$('scan').getBoundingClientRect(),x=(e.clientX-r.left)*660/r.width-330,y=(e.clientY-r.top)*466/r.height;
   beam.cursor=inSector(x,y)&&(!beam.cursor||Math.hypot(x-beam.cursor.x,y-beam.cursor.y)>12)?{x,y}:null;
   invalidate()
 };
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){beam.cursor=null;us.pick='';invalidate()}});
 const spec=$('doppler');
 // Only the current beat is seekable; the left-hand history strip must
 // never replay the same fractional time with a different RR/flow.
 const seek=e=>{
   const rect=spec.getBoundingClientRect(),r=us.dragAxis;
   if(!r||r.m!==tm||rect.width<=r.W+12)return;
   const u=clamp((e.clientX-rect.left-r.W)/(rect.width-r.W-12));
   const t=r.start+r.span*u;
   if(t<0)return;
   seekAt(t/tm.rr)
 };
 spec.onpointerdown=e=>{spec.setPointerCapture(e.pointerId);us.dragAxis=us.axis;seek(e)};
 spec.onpointermove=e=>{if(spec.hasPointerCapture(e.pointerId))seek(e)};
 echoSettings()
}
// Analyze source-time samples before sizing a canvas. The preceding
// ejection end to this beat's inlet closure is ONE real filling interval.
// The rest solution seeds mechanics but is not a recorded prior beat.
function spectrumData(f){
 const m=f.tm,id=probeKeys[us.gate],pw=!us.wave,inlet=inFlow(),gate=us.gate;
 const prev=inlet&&m.prev&&!m.prev.seed?m.prev:null;
 const outlet=id==='mv'?'av':'pv',aStart=id==='mv'?m.aL:m.aR;
 const prior=prev?.beats[0][outlet],lo=prior?.paired?prior.main.end:0;
 const available=!!(prev&&prior?.paired&&(id==='mv'?prev.beats[0].comparable:prev.beats[0].rvComparable));
 const lead=available?prev.n-lo:0,N=lead+m.n,dt=m.dt;
 const t=new Float64Array(N),v=new Float64Array(N),raw=new Float64Array(N);
 const quality=pw&&acousticWindow.enabled?new Float32Array(N):null;
 let min=0,max=0,peak=-1,mag=0;
  const limit=pw?pwNyquistLimit():0,wraps=limit?new Float64Array(N):null;
 const area=sampleArea(gate);
 function append(z,first,offset,base){
   for(let i=first;i<z.n;i++){
     const j=offset+i-first,flow=z.data[id][i];
     t[j]=base+i*z.dt;raw[j]=flow;
     const sensor=pw?recordedGate(z,i,gate):null;
     if(quality)quality[j]=sensor.quality;
     const physical=!pw?flow:sensor.point&&(!quality||sensor.quality>0)?flow*sensor.cos/area:NaN;
      const y=v[j]=limit?foldDoppler(physical,limit):physical;
      if(wraps)wraps[j]=foldIndex(physical,limit);
     if(!Number.isFinite(y))continue;
     min=Math.min(min,y);max=Math.max(max,y);
     if(Math.abs(y)>mag){mag=Math.abs(y);peak=j}
   }
 }
 if(available)append(prev,lo,0,prev.startMs-m.startMs);
 append(m,0,lead,0);
 const start=t[0],span=m.rr-start;
 const sample=x=>{
   const j=x<0&&available?clamp((x-start)/prev.dt,0,lead):lead+clamp(x/dt,0,m.n-1);
   const i=Math.floor(j),frac=j-i;
   return frac<1e-8||i+1>=N?v[i]:wraps&&wraps[i]!==wraps[i+1]?NaN:mix(v[i],v[i+1],frac)
 };
 const sampleQuality=x=>{
   if(!quality)return 1;
   const j=x<0&&available?clamp((x-start)/prev.dt,0,lead):lead+clamp(x/dt,0,m.n-1);
   const i=Math.floor(j),frac=j-i;
   return frac<1e-8||i+1>=N?quality[i]:Math.min(quality[i],quality[i+1])
 };
 let pair=null,status='waiting',vti=null;
  const aliased=!!wraps&&wraps.some(x=>Number.isFinite(x)&&x!==0);
 const valve=f.h[id],close=valve.off;
 if(inlet&&available&&valve.hasClose&&close>aStart&&(id==='mv'?f.h.comparable:f.h.rvComparable)){
   let e=-1,a=-1,sign=0,gap=false;
   const stop=Math.min(N-1,lead+Math.round(close/dt));
   // A true local maximum, not a clipped display edge. Pick the dominant
   // early and atrial peaks on opposite sides of atrial mechanical onset.
   for(let i=1;i<stop;i++){
     if(!(raw[i]>0))continue;
     const x=Math.abs(v[i]);
     if(!Number.isFinite(x)){gap=true;continue}
     if(!sign)sign=Math.sign(v[i]);
     if(sign!==Math.sign(v[i]))gap=true;
     if(!(x>Math.abs(v[i-1])&&x>=Math.abs(v[i+1])))continue;
     if(t[i]<aStart){if(e<0||x>Math.abs(v[e]))e=i}
     else if(a<0||x>Math.abs(v[a]))a=i
   }
   status=gap?'gap':'fused';
   if(!gap&&e>0&&a>e+1){
     let valley=Infinity;
     for(let i=e+1;i<a;i++)valley=Math.min(valley,raw[i]===0?0:Math.abs(v[i]));
     // Conservative demonstration rule, not a diagnostic cutoff.
     if(valley<.88*Math.min(Math.abs(v[e]),Math.abs(v[a]))){
        pair={e,a,ratio:Math.abs(v[e]/v[a]),eTime:t[e],aTime:t[a],eValue:v[e],aValue:v[a]};
        status='separate'
     }
   }
 }else if(!inlet&&pw&&valve.paired&&(id==='av'?f.h.comparable:f.h.rvComparable)){
   const s=valve.main;
   let integral=0,direction=0,valid=true;
   for(let i=s.begin;i<s.end;i++){
     if(!Number.isFinite(v[i])){valid=false;break}
     if(!direction)direction=Math.sign(v[i]);
     if(Math.sign(v[i])!==direction){valid=false;break}
     integral+=Math.abs(v[i])*dt/1000
   }
   if(valid)vti=integral
 }
 // Do not offer a full filling ratio, peak velocity or VTI from an
 // incompletely observed gate sweep. Preserve the visible samples and alias
 // status; a missing echo is never recoded as zero.
 const partial=!!quality&&quality.some(q=>q<=0),any=!quality||v.some(Number.isFinite);
 if(partial){pair=null;vti=null;peak=-1;status='shadow'}
 if(aliased){pair=null;vti=null;peak=-1;status='alias'}
 return {t,v,raw,start,span,sample,peak,mag,min,max,pair,close,status,vti,lead,limit,aliased,wraps,...(quality?{quality,sampleQuality,partial,any}:{})}
}
// Some canvas engines parse legacy rgba() alpha to an 8-bit channel.
// Verify equivalence on a separate surface before bypassing CSS parsing.
// Unsupported engines retain the original per-speckle CSS path.
let pwByteAlpha;
function verifyPWAlpha(){
 try{
   const c=document.createElement('canvas');c.width=256;c.height=4;
   const g=c.getContext('2d',{willReadFrequently:true});
   g.fillStyle='#050b10';g.fillRect(0,0,256,4);
   for(let i=0;i<256;i++){
     const a=clamp((i+(i%2?.41:-.41))/255);
     g.fillStyle='rgba(255,230,167,'+a+')';g.fillRect(i+.125,.25,1.47,1.45)
   }
   g.fillStyle='#ffe6a7';
   for(let i=0;i<256;i++){g.globalAlpha=i/255;g.fillRect(i+.125,2.25,1.47,1.45)}
   const data=g.getImageData(0,0,256,4).data;
   for(let i=0;i<2048;i++)if(data[i]!==data[i+2048])return false;
   return true
 }catch(_){return false}
}
function spectrumBase(f,w,h){
 const d=spectrumData(f),pw=!us.wave,inlet=inFlow(),unit=pw?'cm/s':'mL/s';
 const W=w<450?39:56,R=w-12,dx=Math.max(1,R-W),bot=h-16,top=16;
 const step=d.limit?d.limit/2:pw?(d.min< -85||d.max>100?50:25):100;
 const upper=d.limit||Math.ceil(d.max*1.10/step)*step||(!d.min?step:0);
 const lower=d.limit?-d.limit:Math.floor(d.min*1.10/step)*step,scale=(bot-top-4)/(upper-lower);
 const pt=y=>top+2+(upper-y)*scale,b0=pt(0),X=t=>W+dx*(t-d.start)/d.span;
 const c=document.createElement('canvas'),g=canvasSetup(c,w,h);
 g.fillStyle='#050b10';g.fillRect(0,0,w,h);
 if(d.start<0){g.fillStyle='#13253490';g.fillRect(W,0,X(0)-W,bot)}
 txt(g,6,8,unit,'#bbced9','left',10);
 for(let y=lower;y<=upper;y+=step){
   const sy=pt(y);
   if(y&&(upper-lower)/step>4&&Math.abs(y/step)%2)continue;
   line(g,W-2,sy,R,sy,y?'#21303b':'#96adbc',y?.7:1.2);
   txt(g,W-6,sy,d.limit?y.toFixed(1):String(y),'#bbccdc','right',10)
 }
 for(let x=Math.ceil(d.start/100)*100;x<f.tm.rr;x+=100){
   const px=X(x);
   line(g,px,b0-3,px,b0+3,'#aac0cc');
   if(px>W&&px<R-5)line(g,px,top,px,bot,'#243747',.6)
 }
 txt(g,W,h-6,epLang('100 ms / 格','100 ms / div'),muted,'left',10);
 txt(g,R,h-6,(pw?'PW':'Q')+'  ·  '+keysEcho[us.gate],muted,'right',10);
 let seed=426;const r=()=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296};
 const ratio=dpi(),pixels=Math.max(1,Math.ceil(dx*ratio));
 if(pw&&!d.limit){
   const fast=pwByteAlpha??=verifyPWAlpha();
   if(fast)g.fillStyle='#ffe6a7';
   for(let k=0;k<pixels;k++){
     const u=k/pixels,x=W+u*dx,l=d.sample(d.start+u*d.span),amp=Math.abs(l)*scale;
     if(!(amp>=.8))continue;
     const height=amp*(.97+.045*r()),dir=Math.sign(l);
     for(let j=0;j<height*ratio;j++){
       const p=j/(height*ratio),peak=Math.exp(-(((p-.83)/.129)**2));
       const power=(.18+.19*p+.66*peak)*(.19+.98*r())*Math.min(1,amp/4);
       const alpha=clamp(d.quality?power*d.sampleQuality(d.start+u*d.span):power),scaled=alpha*255,byte=Math.round(scaled);
       // Preserve the browser's decimal parser at ambiguous half-byte edges.
       const direct=!fast||Math.abs(scaled-byte)>.499;
       if(direct){
         g.globalAlpha=1;g.fillStyle='rgba(255,230,167,'+alpha+')'
       }else g.globalAlpha=byte/255;
       g.fillRect(x,b0-dir*j/ratio,1.47/ratio,1.45/ratio);
       if(fast&&direct)g.fillStyle='#ffe6a7'
     }
   }
   g.globalAlpha=1
 }else if(!pw){
   const gg=g.createLinearGradient(0,top,0,b0);gg.addColorStop(0,'#61eac778');gg.addColorStop(1,'#61eac712');
   g.beginPath();g.moveTo(W,b0);
   for(let i=0;i<=dx;i++)g.lineTo(W+i,pt(d.sample(d.start+i*d.span/dx)));
   g.lineTo(R,b0);g.fillStyle=gg;g.fill()
 }
 g.strokeStyle=pw?'#ffe8b4b0':mint;g.lineWidth=pw?1:1.8;g.beginPath();
 let connected=false;
 if(d.quality){
   for(let i=1;i<d.v.length;i++){
     if(!Number.isFinite(d.v[i-1])||!Number.isFinite(d.v[i])||(d.wraps&&d.wraps[i-1]!==d.wraps[i]))continue;
     g.globalAlpha=Math.min(d.quality[i-1],d.quality[i]);
     g.beginPath();g.moveTo(X(d.t[i-1]),pt(d.v[i-1]));g.lineTo(X(d.t[i]),pt(d.v[i]));g.stroke()
   }
   g.globalAlpha=1;g.beginPath()
 }else if(d.limit){
   // A change in wrap count is a discontinuity, never bridge it with a line.
   for(let i=0;i<d.v.length;i++){
     const y=d.v[i],x=X(d.t[i]);
     if(!Number.isFinite(y)){connected=false;continue}
     if(connected&&d.wraps[i]===d.wraps[i-1])g.lineTo(x,pt(y));else g.moveTo(x,pt(y));
     connected=true
   }
 }else for(let i=0;i<=dx;i++){
   const y=d.sample(d.start+i*d.span/dx);
   if(!Number.isFinite(y)){connected=false;continue}
   if(connected)g.lineTo(W+i,pt(y));else g.moveTo(W+i,pt(y));
   connected=true
 }
 g.stroke();
 if(inlet){
   const origin=X(0);
   g.setLineDash([3,4]);line(g,origin,top-8,origin,bot,'#92edc888');g.setLineDash([]);
   txt(g,origin,7,'P','#85d7be','center',10);
   if(origin-W>62)txt(g,W+4,7,epLang('上一搏','Previous'),muted,'left',9)
 }
 const pair=d.pair;
 let msg='';
 if(inlet){
   if(pair)msg='E '+Math.round(pair.eValue)+'  ·  A '+Math.round(pair.aValue)+' '+unit+(pw?'  ·  E/A '+pair.ratio.toFixed(2):'');
   else msg=d.status==='gap'?epLang('取样不连续，不报比值','Signal gap • no ratio'):d.status==='waiting'?
     epLang('等待完整充盈','Waiting for complete filling'):epLang('E/A 未分离','E/A not separable')
 }else{
   msg=(pw?'Vmax ':epLang('峰流量 ','Peak flow '))+(d.peak>=0?Math.round(d.v[d.peak]):'—')+' '+unit;
   if(pw)msg+='  ·  VTI '+(d.vti===null?'—':d.vti.toFixed(1)+' cm')
 }
 if(d.quality&&d.partial)msg=d.any?epLang('部分回波缺失 · 隐藏定量','Partial returns • measurements withheld'):epLang('无有效回波 · 调整取样门或探头','No valid echo • adjust gate or probe');
 if(d.limit)msg=epLang('奈奎斯特 ±','Nyquist ±')+d.limit.toFixed(1)+' cm/s · '+(d.aliased?epLang('混叠，隐藏测量','Aliased • measurements withheld'):msg);
  return {c,W,R,pt,X,d,unit,msg}
}
function echoSpectrum(f){
 const box=chartBox('doppler');if(!box)return;
 const {w,h,g}=box;
 if(!us.wave&&!us.gatePoint){
   us.axis=null;
   g.fillStyle='#050b10';g.fillRect(0,0,w,h);
   txt(g,w/2,h/2,epLang('取样门偏离切面或声束接近垂直，请调整探头或更换取样点','Off-plane or near 90° • adjust probe or gate'),'#c3d9e4','center',w<470?10.5:13);
   read('dopinfo','PW · '+gateTitles[us.gate]+epLang(' 未取到信号',' • no signal'));read('dopnow','— cm/s');return
 }
 const key=[w,h,dpi(),us.param,us.gate,us.wave,pwNyquistLimit(),beam.rev,document.documentElement.lang,acousticWindow.enabled&&!us.wave?acousticWindow.mhz:'off'].join('/');
 if(us.spectral?.key!==key||us.spectral?.m!==f.tm)us.spectral={key,m:f.tm,...spectrumBase(f,w,h)};
 const {c,W,R,pt,X,d,unit,msg}=us.spectral,x=X(f.t);
 us.axis=d.quality&&!d.any?null:{m:f.tm,W,start:d.start,span:d.span};
 if(!us.axis)us.dragAxis=null;
 g.drawImage(c,0,0,w,h);
 g.fillStyle='#02081242';g.fillRect(x,0,R-x,h-14);
 const waiting=inFlow()&&(f.t+1e-6<d.close||d.status==='waiting');
 const marks=inFlow()?(d.pair&&!waiting?[[d.pair.e,'E'],[d.pair.a,'A']]:[]):d.peak>=0?[[d.peak,us.wave?'Qmax':'Vmax']]:[];
 for(const [i,s] of marks){
   const y=d.v[i];txt(g,clamp(X(d.t[i]),W+6,R-8),clamp(pt(y)-Math.sign(y)*9,8,h-10),s,us.wave?'#8ffad3':'#ffe9af','center',11.5,650)
 }
 if(!d.quality||!d.partial)s3DopplerMark(g,f,d,X,W,R,h);
 const physical=us.wave?f.p[probeKeys[us.gate]]:f.p[probeKeys[us.gate]]*us.projection/sampleArea(us.gate);
 const live=d.quality&&(!us.gateQuality||!d.sampleQuality(f.t))?NaN:d.limit?foldDoppler(physical,d.limit):physical;
 line(g,x,0,x,h-15,'#92f7dc',1.4);
 if(!d.quality||Number.isFinite(live))disk(g,x,pt(live),3,'#9affdb');
 const info=d.quality&&(!us.gateQuality||!Number.isFinite(live))?epLang('本时刻无有效回波','No valid echo at cursor')+(d.aliased?epLang(' · 混叠',' · aliasing'):''):waiting&&!d.aliased&&!d.partial?epLang('等待完整充盈','Waiting for complete filling'):msg;
 read('dopinfo',info+(acousticWindow.enabled&&us.wave===1?epLang(' · 模型流量（非超声）',' · Solver flow (not ultrasound)'):'')+(!us.wave&&w>535?'　|　'+epLang('偏角 ','Angle ')+Math.round(Math.acos(Math.abs(us.projection))/radian)+'°':''));
 read('dopnow',d.quality&&!Number.isFinite(live)?'— '+unit:live.toFixed(1)+' '+unit)
}
function echoFrame(f){
 if(!us.ready)setupUltrasound();
 if(a4LinkTicket!==null)startA4Links();
 paintPlane(f);us.render(f);overlayEcho(f);updateEchoInfo(f);
 if(acousticSpectrum(f))return;
 if(us.wave===2)motionPlot(f);else if(us.wave>=3)advancedDopplerPlot(f);else echoSpectrum(f)
}

