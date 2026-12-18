// A fixed outer sample avoids zoom pulsation. Fit the perspective projection
// in both dimensions, including large vessels and near-side depth.
const fitCloud=(()=>{
 const pts=[];
 for(const [key,[s]] of Object.entries(SHAPE)){
   const fit=cameraFitSamples.get(key);
   if(fit){pts.push(...fit);continue}
   // Future packed surfaces can enter the fixed projection without a mesh.
   const p=decode(s,Int16Array);
   for(let i=0;i<p.length;i+=36)pts.push(V(p[i]/8200,p[i+1]/8200,p[i+2]/8200))
 }
 cameraFitSamples=null;
 return pts.concat([new T.Vector3(1.51,4.1,.32),new T.Vector3(-.92,4.12,0),new T.Vector3(-2.56,0,0),new T.Vector3(2.63,.7,0),new T.Vector3(1.2,-3.17,.12)])
})();
// The cloud is immutable. Panning the 3D heart and every probe pose
// still use the full original perspective fit; reuse only identical poses.
let fittedView;
function fitDistance(rot,cx,cy){
 const old=fittedView;
 if(old&&old.rot.equals(rot)&&old.cx===cx&&old.cy===cy&&old.aspect===camera.aspect&&
    old.fov===camera.fov&&old.height===size.h)return old.d;
 const p=new T.Vector3(0,0,0),slope=Math.tan(camera.fov*Math.PI/360);
 const sx=slope*camera.aspect*.90,sy=slope*(size.h<370?.84:.91);
 let d=0;
 for(const q of fitCloud){
  p.copy(q).applyQuaternion(rot);
  d=Math.max(d,p.z+Math.max((Math.abs(p.x-cx)+.09)/sx,(Math.abs(p.y-cy)+.1)/sy))
 }
 fittedView={rot:rot.clone(),cx,cy,aspect:camera.aspect,fov:camera.fov,height:size.h,d};
 return d
}

function primeRest(){
 // Keep all the original integration, event timing and controller steps.
 // Intermediate trial beats are not published and have no chart consumers.
 let last=null;
 while(!bodySim.track?.ready&&bodySim.start.sec<100){
   const m=solveBody(bodySim,true);if(m.extrapolated)break;
   commitBody(m,null);last=m
 }
 // The final carry is visible at the first real beat's left boundary.
 // keepBeat shares last.data, so completing it enriches the same carry
 // without solving the same integration again.
 if(last)finishSolution(last,state.dominance)
}
function breathLamp(f){
 const el=$('breathing'),m=f.tm,r=m.resp,p=respPhase(f),on=m.breath&&!r.strain;
 const depth=on?(p<.42?range(p,0,.42):1-range(p,.42,1)):0;
 const rate=respRateAt(f);
 const label=on?(p<.42?epLang('吸气','In'):epLang('呼气','Out'))+' '+rate+epLang('/分','/min'):epLang('呼吸关','Resp. off');
 const info=on?epLang('呼吸联动 · 每分钟 ','Breathing · ')+rate+epLang(' 次，点击关闭',' breaths/min, click to unlink'):epLang('呼吸联动已关','Breathing unlinked');
 if(el.textContent!==label)el.textContent=label;
 if(el.title!==info){el.title=info;el.setAttribute('aria-label',info)}
 el.style.setProperty('--depth',depth.toFixed(3))
}
const orient=document.createElement('canvas');
orient.id='echoOrient';orient.width=204;orient.height=166;
$('viewport').append(orient);
orient.setAttribute('role','img');
function cameraLabels(){
 const sel=$('faceCam');
 sel.title=epLang('三维观察角度','3D viewpoint');sel.setAttribute('aria-label',sel.title);
 ['预设斜视','患者正面','正对切面','自由视角'].forEach((zh,i)=>sel.options[i].textContent=epLang(zh,['Oblique','Front','Scan plane','Custom'][i]))
}
function drawOrientation(){
 const g=orient.getContext('2d'),l=epLang;
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,102,126);
 const key=beam.windowKey,keys=Object.keys(atlasPoses),idx=keys.indexOf(key);
 const group=idx<9?0:idx<19?1:idx<30?2:idx<34?3:4;
 const names=[['心尖','Apical'],['胸骨旁','Parasternal'],['剑突下','Subcostal'],['胸骨上','Suprasternal'],['右胸','Right chest']];
 const name=l(...names[group]),mint='#76ebd2',fg='#c7dfef';
 const title=l('仰卧正面参考 · 左右按患者。黄点为声窗示意，短线为声束投影。','Front view, supine. Patient left and right. Gold marks the approximate window and beam projection.');
 const hint=title;
 if(orient.title!==hint){orient.title=hint;orient.setAttribute('aria-label',hint)}
 txt(g,51,9,l('仰卧 · 正面','Supine · front'),fg,'center',10);
 const path=new Path2D('M44 18 L43 23 Q20 25 19 34 L24 48 L30 44 L30 63 L72 63 L72 44 L78 48 L83 34 Q82 25 59 23 L58 18');
 g.fillStyle='#213e51';g.strokeStyle='#7194aa';g.fill(path);g.stroke(path);
 line(g,51,26,51,53,'#a3c2d2',2);
 for(let i=0;i<4;i++){
  const y=31+i*6;
  line(g,35,y-2,49,y,'#476377',1);line(g,53,y,67,y-2,'#476377',1)
 }
 txt(g,9,39,l('右','R'),fg,'center',10);txt(g,93,39,l('左','L'),fg,'center',10);
 const [x,y]=[[65,48],[55,37],[51,57],[51,23],[35,38]][group];
 const px=x+beam.adj[3]*1.35,py=y-beam.adj[4]*1.35;
 line(g,px,py,px+12*beam.d.x,py-12*beam.d.y,'#ffde95',2);
 disk(g,px,py,5,'#ffd16a45');disk(g,px,py,3.1,'#ffd16a');
 txt(g,51,71,(beam.custom?l('自调 · ','~ '):'')+name,'#ffda91','center',10);
 const axes=[[1,0,0,'左','L','右','R','#ff9b8f'],[0,1,0,'头','H','足','F',mint],[0,0,1,'前','A','后','P','#8acaff']];

 renderPatientAxes(axes)
}
const axisLayer=document.createElement('canvas'),axisButton=document.createElement('button');
axisLayer.id='patientAxes';axisButton.id='axisToggle';
axisLayer.setAttribute('aria-hidden','true');
$('viewport').append(axisLayer,axisButton);
// The projected patient axes depend only on the 3D view and backing store,
// not the animating cardiac anatomy or the scan inside the echo sector.
let axesPaint;
function resetAxisPaint(){axesPaint=null}
function reusableAxes(g){
 return typeof g.isContextLost==='function'&&!g.isContextLost()&&(!document.fonts||document.fonts.status==='loaded')
}
for(const type of ['loading','loadingdone','loadingerror'])document.fonts?.addEventListener?.(type,resetAxisPaint);
for(const type of ['contextlost','contextrestored'])axisLayer.addEventListener(type,resetAxisPaint);
let axesOn=true;
axisButton.onpointerdown=e=>e.stopPropagation();
axisButton.onclick=()=>{axesOn=!axesOn;invalidate()};
$('resetAll').addEventListener('click',()=>{axesOn=true;invalidate()},{capture:true});
function renderPatientAxes(axes){
 const title=epLang('患者三轴','3D axes');
 if(axisButton.textContent!==title){
   axisButton.textContent=title;
   axisButton.title=epLang('显示或隐藏患者方向。实线朝向观察者，虚线远离观察者。','Toggle patient axes. Solid toward you, dashed away. L/R left/right, H/F head/feet, A/P anterior/posterior.')
 }
 if(axisButton.getAttribute('aria-pressed')!==String(axesOn))axisButton.setAttribute('aria-pressed',axesOn);
 if(axisLayer.hidden===axesOn)axisLayer.hidden=!axesOn;
 if(!axesOn){axesPaint=null;return}
 const w=axisLayer.clientWidth,h=axisLayer.clientHeight;
 if(!w||!h)return;
 if(axisLayer.width!==2*w||axisLayer.height!==2*h){axisLayer.width=2*w;axisLayer.height=2*h;axesPaint=null}
 const g=axisLayer.getContext('2d'),reuse=reusableAxes(g),lang=document.documentElement.lang;
 const organPose=organ.matrixWorld.elements,view=camera.matrixWorldInverse.elements,lens=camera.projectionMatrix.elements;
 const before=axesPaint,unchanged=(now,was)=>now.every((n,i)=>Object.is(n,was[i]));
 if(reuse&&before&&before.w===w&&before.h===h&&before.lang===lang&&
    unchanged(organPose,before.organ)&&unchanged(view,before.view)&&unchanged(lens,before.lens))return;
 paintPatientAxes(g,axes,w,h);
 axesPaint=reuse?{w,h,lang,organ:organPose.slice(),view:view.slice(),lens:lens.slice()}:null;
}
function paintPatientAxes(g,axes,w,h){
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);
 const project=p=>{
   const v=p.applyMatrix4(organ.matrixWorld).project(camera);
   return [(1+v.x)*w/2,(1-v.y)*h/2,v.z]
 };
 const center=V(0,-.36,0),[cx,cy,cz]=project(center.clone());
 const tags=[],rays=[];
 for(const [x,y,z,a,b,c,d,color] of axes){
  const v=V(x,y,z);
  const [u,t,near]=project(center.clone().addScaledVector(v,3.25));
  if(Math.hypot(u-cx,t-cy)<Math.min(w,h)*.105){
    tags.push({x:cx+27,y:cy-16,text:'⊙ '+(near<cz?epLang(a,b):epLang(c,d)),color});
    tags.push({x:cx+27,y:cy+16,text:'⊗ '+(near<cz?epLang(c,d):epLang(a,b)),color});continue
  }
  for(const s of [-1,1]){
    const [px,py,pz]=project(center.clone().addScaledVector(v,3.25*s));
    const dx=px-cx,dy=py-cy,len=Math.hypot(dx,dy)||1;
    const scale=Math.max(0,Math.min(1,Math.abs(dx)<1e-6?1:((dx>0?w-16:16)-cx)/dx,Math.abs(dy)<1e-6?1:((dy>0?h-16:16)-cy)/dy));
    rays.push({x:cx+dx*scale,y:cy+dy*scale,depth:pz,color,text:s===1?epLang(a,b):epLang(c,d),ux:dx/len,uy:dy/len})
  }
 }
 for(const p of rays.sort((a,b)=>b.depth-a.depth)){
   const {x,y,depth,color,ux,uy}=p;
   g.save();if(depth>cz+1e-7)g.setLineDash([4,4]);
   line(g,cx,cy,x,y,'#061324aa',3.4);line(g,cx,cy,x,y,color,1.45);g.restore();
   for(const s of [-1,1])line(g,x-14*ux,y-14*uy,x-20*ux+s*3*uy,y-20*uy-s*3*ux,color,1.7);
   tags.push(p)
 }
 for(const p of tags){
   const width=p.text.length>1?36:21;
   let x=clamp(p.x,width/2+2,w-width/2-2),y=clamp(p.y,12,h-12);
   for(const t of tags){
    if(t===p)break;
    if(Math.abs(t.x-x)<25&&Math.abs(t.y-y)<22)y=clamp(t.y+(t.y>h/2?-24:24),12,h-12)
   }
   if(Math.hypot(x-p.x,y-p.y)>3)line(g,p.x,p.y,x,y,p.color,1);
   p.x=x;p.y=y;
   g.beginPath();g.roundRect(x-width/2,y-10,width,20,8);g.fillStyle='#071827ef';g.fill();g.strokeStyle=p.color;g.lineWidth=1;g.stroke();
   txt(g,x,y,p.text,p.color,'center',11,650)
 }
 disk(g,cx,cy,4,'#102434');disk(g,cx,cy,2.3,'#fff')
}

