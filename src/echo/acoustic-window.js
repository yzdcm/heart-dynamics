// Optional B-mode-only acoustic teaching surface. The wall and lung masks
// are synthetic local patches attached to each preset, not anatomical meshes.
// Probe translation and rotation use the real locator's pose and units.
const acousticWindow={enabled:false,mhz:3,cache:null,basis:null,basisKey:null};
const WINDOW_RAYS=384,WINDOW_CM=40;
function acousticBasis(key,win,origin,aim,right){
 const d=vec(aim).sub(vec(origin)).normalize(),n=V().crossVectors(vec(right),d).normalize();
 const u=V().crossVectors(d,n).normalize();
 // Ribs approximately transverse to the superior-inferior direction.
 const vertical=V(0,1,0).addScaledVector(d,-d.y);
 if(vertical.lengthSq()<.12)vertical.copy(n);else vertical.normalize();
 return {key,win,o:vec(origin),d,u,n,vertical,lateral:V().crossVectors(vertical,d).normalize()}
}
function acousticBlock(b,origin,ray,unit,depth){
 // All distances below are illustrative cm in the atlas scale. Different
 // windows explicitly use different patches; there is no body-wide chest model.
 const hit=V().copy(origin).sub(b.o),den=ray.dot(b.d);
 // In the model a probe can be freely translated even through the teaching
 // patch. That cannot count as a newly clear transthoracic acoustic window.
 const contact=hit.dot(b.d)*unit;
 if(den<=.06||contact>1.35||contact< -2.5)return {cm:0,type:3};
 const intersect=cm=>{
   const t=(cm/unit-hit.dot(b.d))/den;
   const at=hit.clone().addScaledVector(ray,t);
   return {cm:t>=0?t*unit:Infinity,v:at.dot(b.vertical)*unit,u:at.dot(b.lateral)*unit}
 };
 const rib=intersect(1.5),lung=intersect(2.65),win=b.win;
 let bone=false,air=false;
 if(win===0||win===1||win===2||win===5){
   const period=3.0,offset=win===2?.22:win===5?-.40:0;
   bone=Math.abs(mod((rib.v+offset)/period)-.5)<.14;
   const width=win===2?2.0:win===5?2.7:1.65;
   air=Math.abs(lung.u+(win===1?.25:win===2?-.45:0))>width+.14*lung.v;
 }else if(win===3){
   // Broad subcostal soft-tissue path; shadow only above peripheral margin.
   bone=rib.v>2.5;
   air=lung.v>3.2&&Math.abs(lung.u)>2.2;
 }else{
   // Narrow suprasternal opening between synthetic hard boundaries.
   bone=Math.abs(rib.u)>1.7;
   air=Math.abs(lung.u)>2.0&&lung.v<1.4
 }
 if(bone&&rib.cm<=depth)return {cm:rib.cm,type:1};
 if(air&&lung.cm<=depth)return {cm:lung.cm,type:2};
 return {cm:Infinity,type:0}
}
function acousticDepthFactor(cm,mhz){
 // Two-way 0.45 dB/(cm MHz) homogeneous-tissue illustration, followed by
 // an arbitrary compressed-display range. No raw RF, TGC or adaptive beamformer.
 return clamp(1-(.9*Math.max(0,cm)*mhz)/80)
}
function acousticRayMap(){
 const state=acousticWindow,id=us.slice;
 if(state.cache?.rev===beam.rev&&state.cache.slice===id)return state.cache;
 if(state.basisKey!==id){
   state.basis=acousticBasis(id,currentSlice().win,...atlasPoses[id].slice(0,3));
   state.basisKey=id
 }
 const bytes=new Uint8Array(WINDOW_RAYS*4);let ribs=0,lungs=0,gaps=0;
 for(let i=0;i<WINDOW_RAYS;i++){
   const a=((i+.5)/WINDOW_RAYS*2-1)*beam.angle;
   const ray=beam.d.clone().multiplyScalar(Math.cos(a)).addScaledVector(beam.u,Math.sin(a));
   const r=acousticBlock(state.basis,beam.o,ray,beam.unit,beam.depth),j=i*4;
   bytes[j]=r.type?Math.min(254,Math.round(r.cm/WINDOW_CM*255)):255;
   bytes[j+1]=r.type===1?255:0;bytes[j+2]=r.type===2?255:0;bytes[j+3]=r.type===3?0:255;
   ribs+=+(r.type===1);lungs+=+(r.type===2);gaps+=+(r.type===3)
 }
 return state.cache={rev:beam.rev,slice:id,bytes,ribs,lungs,gaps}
}
function acousticWindowUniforms(u){
 const rays=acousticRayMap(),tex=u.windowMask.value;
 if(tex.userData.windowMap!==rays){tex.image.data.set(rays.bytes);tex.needsUpdate=true;tex.userData.windowMap=rays}
 u.windowDepth.value=beam.depth;u.windowFreq.value=acousticWindow.mhz
}
function acousticWindowUI(){
 const a=acousticWindow,tag=$('windowLessonTag'),open=$('windowLessonOpen'),on=a.enabled;
 const lang=document.documentElement.lang;
 if(open.dataset.lang!==lang){open.dataset.lang=lang;read('windowLessonOpen',epLang('声窗','Window'));acousticWindowLabels()}
 if(a.uiOn!==on){
   a.uiOn=on;open.setAttribute('aria-pressed',String(on));tag.hidden=!on;
   if(on){
     a.controls=[...all('[data-color]'),$('echoLabel')].map(el=>[el,el.disabled]);
   }else if(a.controls){
     for(const [el,disabled] of a.controls)el.disabled=disabled;
     a.controls=null
   }
 }
 // echoSettings can re-enable color after a preset/mode change. While this
 // lesson owns the controls, keep them disabled; off restores saved state.
 if(on)for(const [el] of a.controls)if(!el.disabled)el.disabled=true;
 const bar=$('barScale'),hide=on||!us.color;if(bar.hidden!==hide)bar.hidden=hide;
 if(!on)return;
 const rays=acousticRayMap();
 const key=[document.documentElement.lang,beam.rev,us.slice,a.mhz,us.wave].join('/');
 if(tag.dataset.key!==key){
   tag.dataset.key=key;
   const pct=n=>Math.round(n*100/WINDOW_RAYS)+'%';
   read('windowLessonTag',epLang('声窗灰阶示教 · 肋骨 ','Acoustic-window B-mode · Rib ')+pct(rays.ribs)+epLang(' · 肺 ',' · Lung ')+pct(rays.lungs)+(rays.gaps?epLang(' · 超出接触范围 ',' · Outside contact ')+pct(rays.gaps):'')+' · '+a.mhz+' MHz')
 }
}
function acousticWindowLabels(){
 read('windowLessonTitle',epLang('声窗遮挡与衰减','Acoustic window & attenuation'));
 read('windowLessonSwitch',epLang('开启灰阶声窗示教','Enable B-mode teaching'));
 read('windowFreqName',epLang('示教发射频率','Illustrative frequency'));
 read('windowLessonNote',epLang('肋骨和含气肺可遮挡深部；增益可提高剩余回声亮度，不能恢复被挡住的信号。每个预设有一块固定的合成胸壁/肺界面；移动或旋转探头可改变声束交点。不同声窗用不同界面。改变深度比较远场，频率越高额外衰减越大。仅灰阶示教；彩流、PW、CW、TDI 和 M 型暂停，不提供受遮挡的谱图或测值。Q 仍为循环求解器流量。不是完整胸壁、肺的三维结构或真实 RF/IQ。',
   'Rib and air interfaces can conceal deep structures. Gain brightens remaining echoes, not blocked signal. Each preset has a fixed synthetic wall/lung patch; moving or rotating the probe changes ray intersections. Different windows use different patches. Compare far-field depth and larger loss at higher frequency. B-mode only; color, PW, CW, TDI and M-mode are suspended, not measured through a shadow. Q remains solver flow. No whole-chest 3D anatomy or RF/IQ.'));
 read('windowLessonClose',epLang('返回扫描','Back to scan'));
 $('windowLessonOpen').title=epLang('声窗遮挡与衰减','Acoustic window & attenuation');$('windowLessonOpen').setAttribute('aria-label',$('windowLessonOpen').title)
}
function setAcousticWindow(on){
 const a=acousticWindow;
 if(a.enabled===on)return;
 a.enabled=on;us.spectral=null;us.axis=null;us.dragAxis=null;interruptMotionTrace();us.mscan=null;
 $('windowLessonToggle').checked=on;delete $('windowLessonTag').dataset.key;
 acousticWindowUI();invalidate()
}
function initAcousticWindow(){
 const dialog=$('windowLessonDialog'),a=acousticWindow;
 $('windowLessonOpen').onclick=()=>{acousticWindowLabels();dialog.showModal()};
 $('windowLessonClose').onclick=()=>dialog.close();
 $('windowLessonToggle').onchange=e=>setAcousticWindow(e.target.checked);
 $('windowMHz').onchange=e=>{a.mhz=+e.target.value;acousticWindowUI();invalidate()};
 dialog.onclose=()=>{invalidate()};
 $('resetAll').addEventListener('click',()=>{
   setAcousticWindow(false);a.mhz=3;$('windowMHz').value='3';$('windowLessonToggle').checked=false;
 });
 acousticWindowLabels()
}
function acousticSpectrum(f){
 acousticWindowUI();
 if(!acousticWindow.enabled||us.wave===1)return false;
 us.axis=null;us.dragAxis=null;
 const box=chartBox('doppler');if(!box)return true;
 const {w,h,g}=box;
 g.fillStyle='#050b10';g.fillRect(0,0,w,h);
 txt(g,w/2,h/2-8,epLang('声窗示教仅限灰阶','Acoustic-window teaching: B-mode only'),'#c3d9e4','center',w<470?10.5:13);
 txt(g,w/2,h/2+10,epLang('关闭声窗示教恢复谱图','Disable lesson to resume traces'),'#c3d9e4','center',w<470?10:12);
 read('dopinfo',epLang('声学采集暂停 · 无测值','Acoustic acquisition suspended · no measurement'));
 read('dopnow','—');return true
}
