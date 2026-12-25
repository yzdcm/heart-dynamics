// Optional acoustic teaching surface shared by B-mode and acoustic traces. The wall and lung masks
// are synthetic local patches attached to each preset, not anatomical meshes.
// Probe translation and rotation use the real locator's pose and units.
const acousticWindow={enabled:true,mhz:3,cache:null,basis:null,basisKey:null};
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
 if(state.cache?.rev===beam.rev&&state.cache.slice===id&&state.cache.unit===beam.unit)return state.cache;
 if(state.basisKey!==id){
   state.basis=acousticBasis(id,currentSlice().win,...atlasPoses[id].slice(0,3));
   state.basisKey=id
 }
 const bytes=new Uint8Array(WINDOW_RAYS*4);let ribs=0,lungs=0,gaps=0;
 for(let i=0;i<WINDOW_RAYS;i++){
   const a=((i+.5)/WINDOW_RAYS*2-1)*beam.angle;
   const ray=beam.d.clone().multiplyScalar(Math.cos(a)).addScaledVector(beam.u,Math.sin(a));
   const r=acousticBlock(state.basis,beam.o,ray,beam.unit,WINDOW_CM),j=i*4;
   bytes[j]=r.type?Math.min(254,Math.round(r.cm/WINDOW_CM*255)):255;
   bytes[j+1]=r.type===1?255:0;bytes[j+2]=r.type===2?255:0;bytes[j+3]=r.type===3?0:255;
   ribs+=+(r.type===1&&r.cm<=beam.depth);lungs+=+(r.type===2&&r.cm<=beam.depth);gaps+=+(r.type===3)
 }
 return state.cache={rev:beam.rev,slice:id,unit:beam.unit,bytes,ribs,lungs,gaps}
}
// Use exactly the same quantized nearest-ray mask and compressed-display
// attenuation as the GPU. This is an illustrative quality, NOT a velocity
// multiplier, tissue property, RF echo amplitude or clinical SNR threshold.
function acousticQuality(x,y){
 if(!acousticWindow.enabled)return 1;
 const rad=Math.hypot(x,y),ang=Math.atan2(x,Math.max(1,y));
 if(!Number.isFinite(rad)||y<0||rad<18||rad>455||Math.abs(ang)>beam.angle)return 0;
 return acousticQualityAngleCm(ang,rad*beam.depth/455)
}
function acousticQualityAngleCm(ang,cm){
 if(!Number.isFinite(ang)||!Number.isFinite(cm)||cm<=0||Math.abs(ang)>beam.angle)return 0;
 const rays=acousticRayMap(),i=Math.min(WINDOW_RAYS-1,Math.floor((ang/(2*beam.angle)+.5)*WINDOW_RAYS)),j=i*4,bytes=rays.bytes;
 if(!bytes[j+3]||((bytes[j+1]||bytes[j+2])&&cm>=bytes[j]*WINDOW_CM/255))return 0;
 const loss=acousticDepthFactor(cm,acousticWindow.mhz);
 if(loss>0&&cm>WINDOW_CM){
   // Outside the texture's encoded range, keep the same nearest-ray
   // direction and check the remaining actual forward path directly.
   const a=((i+.5)/WINDOW_RAYS*2-1)*beam.angle;
   const ray=beam.d.clone().multiplyScalar(Math.cos(a)).addScaledVector(beam.u,Math.sin(a));
   if(acousticBlock(acousticWindow.basis,beam.o,ray,beam.unit,cm).type)return 0
 }
 return loss
}
function acousticQualityAt(p){
 if(!acousticWindow.enabled)return 1;
 const dx=p.x-beam.o.x,dy=p.y-beam.o.y,dz=p.z-beam.o.z;
 return acousticQuality((dx*beam.u.x+dy*beam.u.y+dz*beam.u.z)*beam.scale,
    (dx*beam.d.x+dy*beam.d.y+dz*beam.d.z)*beam.scale)
}
function acousticQualityRay(ray,cm){
 if(!acousticWindow.enabled)return 1;
 const r=455*cm/beam.depth;
 return acousticQuality(r*ray.dot(beam.u),r*ray.dot(beam.d))
}
// CW has no selectable range gate. Its geometric ray contributions can
// extend beyond the current B-mode display depth while remaining attenuated.
function acousticContinuousQualityRay(ray,cm){
 if(!acousticWindow.enabled)return 1;
 const along=ray.dot(beam.d);
 return along>0?acousticQualityAngleCm(Math.atan2(ray.dot(beam.u),along),cm):0
}
function acousticWindowUniforms(u){
 const rays=acousticRayMap(),tex=u.windowMask.value;
 if(tex.userData.windowMap!==rays){tex.image.data.set(rays.bytes);tex.needsUpdate=true;tex.userData.windowMap=rays}
 u.windowDepth.value=beam.depth;u.windowFreq.value=acousticWindow.mhz
}
function acousticWindowUI(){
 const a=acousticWindow,tag=$('windowLessonTag'),open=$('windowLessonOpen'),on=a.enabled;
 const lang=document.documentElement.lang;
 if(open.dataset.lang!==lang){open.dataset.lang=lang;acousticWindowLabels()}
 if(a.uiOn!==on){a.uiOn=on;tag.hidden=!on}
 const bar=$('barScale'),hide=!us.color;if(bar.hidden!==hide)bar.hidden=hide;
 if(!on)return;
 const rays=acousticRayMap();
 const key=[document.documentElement.lang,beam.rev,us.slice,a.mhz,us.wave].join('/');
 if(tag.dataset.key!==key){
   tag.dataset.key=key;
   const pct=n=>Math.round(n*100/WINDOW_RAYS)+'%';
   read('windowLessonTag',epLang('声窗示教 · 肋骨 ','Acoustic window · Rib ')+pct(rays.ribs)+epLang(' · 肺 ',' · Lung ')+pct(rays.lungs)+(rays.gaps?epLang(' · 超出接触范围 ',' · Outside contact ')+pct(rays.gaps):'')+' · '+a.mhz+' MHz')
 }
}
function acousticWindowLabels(){
 read('windowLessonTitle',epLang('声窗遮挡与衰减','Acoustic window & attenuation'));
 read('windowLessonSwitch',epLang('开启声窗示教','Enable acoustic-window lesson'));
 read('windowFreqName',epLang('示教发射频率','Illustrative frequency'));
 read('windowLessonNote',epLang('肋骨和含气肺可遮挡深部；增益可提高剩余回声亮度，不能恢复被挡住的信号。每个预设有一块固定的合成胸壁/肺界面；移动或旋转探头可改变声束交点。不同声窗用不同界面。改变深度比较远场，频率越高额外衰减越大。彩流、PW、CW、TDI、M 型仅显示可用声程的教学回波；遮挡的区域或采样显示空缺，不代表没有血流、也不是零速度。这里的频率用于教学衰减；多普勒实验的频率与 PRF 仍独立控制混叠。Q 仍为循环求解器流量。这不是完整胸壁/肺、真实 RF/IQ 或临床图像。',
   'Rib and air interfaces can conceal deep structures. Gain brightens remaining echoes, not blocked signal. Each preset has a fixed synthetic wall/lung patch; moving or rotating the probe changes ray intersections. Different windows use different patches. Compare far-field depth and larger loss at higher frequency. Color, PW, CW, TDI and M-mode show teaching echoes only along available paths. Missing samples are not zero velocity or evidence of absent blood flow. The window frequency illustrates loss; the Doppler lab frequency and PRF still independently control aliasing. Q remains solver flow. No whole-chest model, RF/IQ or clinical imaging.'));
 read('windowLessonClose',epLang('返回心超设置','Back to echo settings'));

}
function refreshAcousticAcquisition(){
 us.spectral=null;us.axis=null;us.dragAxis=null;interruptMotionTrace();us.mscan=null;
}
function setAcousticWindow(on){
 const a=acousticWindow;
 if(a.enabled===on)return;
 a.enabled=on;refreshAcousticAcquisition();
 $('windowLessonToggle').checked=on;delete $('windowLessonTag').dataset.key;
 acousticWindowUI();invalidate()
}
function initAcousticWindow(){
 const dialog=$('windowLessonDialog'),a=acousticWindow;
 $('windowLessonOpen').onclick=()=>{acousticWindowLabels();dialog.showModal()};
 $('windowLessonClose').onclick=()=>dialog.close();
 $('windowLessonToggle').onchange=e=>setAcousticWindow(e.target.checked);
 $('windowMHz').onchange=e=>{a.mhz=+e.target.value;refreshAcousticAcquisition();acousticWindowUI();invalidate()};
 dialog.onclose=()=>{invalidate()};
 $('resetAll').addEventListener('click',()=>{
   a.mhz=3;$('windowMHz').value='3';setAcousticWindow(true);
   $('windowLessonToggle').checked=true;refreshAcousticAcquisition();acousticWindowUI();invalidate();
 });
 $('windowLessonToggle').checked=a.enabled;acousticWindowLabels();acousticWindowUI()
}
function acousticSpectrum(f){
 // Keep UI synchronization but never globally suppress a modality.
 acousticWindowUI();return false
}
