// Poses live in the undeformed coordinate system of organ. Each tuple is
// [transducer face, point on central ray, direction of the screen marker, depth in cm].
// These numbers select the beam only. No preset contains an image contour.
const atlasPoses={
 a4:[[.95,-4.02,.89],[-.12,.30,-.262],[1,0,-.10],17],
 a5:[[1.10,-4.14,.28],[.02,.32,.025],[1,.25,-.02],17],
 a2:[[1.30,-4.12,.25],[1.13,.04,-.10],[0,0,1],17],
 a3:[[1.53,-4.08,.05],[.88,.05,-.156],[-.74,.06,.65],17],
 rvf:[[.17,-4.10,.83],[-.83,.13,-.045],[1,0,-.15],17],
 rv2:[[-.38,-3.94,.62],[-1.25,.15,.10],[0,0,-1],17],
 cs:[[1.05,-4.08,.86],[-.12,.04,-.83],[1,0,-.15],17],
 la4:[[1.18,-3.65,.51],[-.05,1,-.32],[1,0,-.1],16],
 la2:[[1.15,-3.60,.98],[1.19,1.08,-.29],[.30,0,1],15],
 plax:[[-1.83,-.16,1.80],[.98,-.18,-.12],[.08,1,-.06],15],
 asc:[[-1.81,1.33,2.1],[.14,1.45,.02],[0,1,0],11],
 rvin:[[-2.37,-1.03,3.13],[-1.16,.09,.08],[0,1,-.1],14],
 rvot:[[-.14,-1.43,3.66],[-.40,.75,.69],[.14,1,.21],13],
 pab:[[-.24,1.57,3.38],[.49,2.36,-.35],[1,.06,.15],14],
 avx:[[-.14,1.37,3.43],[.35,.631,.02],[1,.20,0],13],
 co:[[-.288,1.8466,3.27845],[.3797,.6512,.26128],[1,.1636,.1565],10],
 mvx:[[.02,.21,3.41],[.86,.01,.05],[1,.067,0],12],
 pm:[[.11,-1.54,3.25],[.42,-1.36,0],[1,.018,0],12],
 apex:[[.75,-2.59,3.19],[1.05,-2.32,.07],[1,.05,0],12],
 s4:[[-4.33,-2.04,.85],[0,.03,-.08],[.54,-1,.1],18],
 ias:[[-4.0,.18,.88],[-.30,1.03,-.05],[.02,-1,.52],16],
 bic:[[-4.97,.36,-1.04],[-1.43,.76,-.22],[0,-1,-.21],18],
 ivc:[[-2.00,-2.81,1.84],[-2.04,-.7,-.72],[.13,1,.19],14],
 ivcx:[[-.92,-2.65,2.60],[-.62,-2.44,-1.16],[1,0,0],14],
 abd:[[1.15,-3.1,2.55],[1.06,-2.28,-1.71],[.16,1,.13],14],
 srvo:[[-1.89,-2.81,1.75],[-.35,.84,.70],[.24,1,.15],17],
 sav:[[-3.37,-.72,2.46],[.05,.64,.1],[.66,.17,1],16],
 smv:[[-3.51,-1.05,1.98],[.43,-.04,.03],[.54,.12,1],17],
 spm:[[-3.52,-2.08,1.93],[.40,-1.34,.01],[.55,.04,1],17],
 sap:[[-2.68,-2.88,1.72],[1.13,-2.32,.06],[.45,.10,1],14],
 arch:[[.54,5.42,-.41],[.73,2.17,-.7445],[1,0,-.55],15],
 ssax:[[-.34,5.46,-1.20],[.48,2.79,-.4],[1,.04,.89],13],
 svc:[[-1.05,5.99,.28],[-1.06,3.22,-.012],[1,.02,.21],13],
 crab:[[.16,5.03,-1.21],[.35,1.31,-.91],[1,0,.117],15],
 rps:[[-3.73,.28,.28],[.03,1.69,.09],[0,1,.13],15],
 lat:[[-5.18,-1.59,-.99],[-2.06,-.46,-.70],[0,1,.29],14]
};
const quickKeys=['plax','avx','pm','a4','a2','a3'];
const beam={o:V(),d:V(),u:V(),n:V(),base:new T.Quaternion(),adj:[0,0,0,0,0,0],tab:0,
 unit:2.4,depth:17,scale:1,rev:0,face:false,custom:false,angle:.792,live:null};
const radian=Math.PI/180;
function loadBeam(key){
 beam.windowKey=key;beam.unit=2.4*(populationExample(bodySim.adultVariant)?.length??1);
 beam.clipSide=0; // A new landmark plane chooses the side facing the current view.
 const [origin,aim,right,depth]=atlasPoses[key];
 const d=vec(aim).sub(vec(origin)).normalize(),n=V().crossVectors(vec(right),d).normalize(),u=V().crossVectors(d,n).normalize();
 beam.base.setFromRotationMatrix(new T.Matrix4().makeBasis(u,d,n));
 beam.home=vec(origin);beam.depth=depth;beam.adj.fill(0);
 if($('dpx').options.length)$('dpx').value=depth;
 syncBeam();reset3DCamera()
}
function syncBeam(){
 const b=beam,[roll,tilt,swing,x,y,z]=b.adj;
 const rot=new T.Quaternion().setFromEuler(new T.Euler(tilt*radian,roll*radian,swing*radian,'ZXY'));
 rot.premultiply(b.base);
 b.d.set(0,1,0).applyQuaternion(rot);
 b.u.set(1,0,0).applyQuaternion(rot);
 b.n.crossVectors(b.u,b.d).normalize();
 b.o.set(x,y,z).multiplyScalar(1/b.unit).add(b.home);
 b.D=b.depth/b.unit;b.scale=455/b.D;
 b.rev++;b.custom=b.adj.some(a=>a!==0);
 probeRoot.quaternion.copy(rot);probeRoot.position.copy(b.o);fanGroup.scale.setScalar(b.D);
 probeRoot.updateMatrix();fanGroup.updateMatrix();
 us.spectral=null;us.mscan=null;us.pick='';b.cursor=null;showAdjust();beamStatus();invalidate()
}
function beamPoint(x,y){return beam.o.clone().addScaledVector(beam.u,x/beam.scale).addScaledVector(beam.d,y/beam.scale)}
function toBeam(p){
 const v=p.clone().sub(beam.o);
 return [v.dot(beam.u)*beam.scale,v.dot(beam.d)*beam.scale,v.dot(beam.n)]
}
function inSector(x,y,margin=0){return y>=18+margin&&Math.abs(x)<(y-margin)*Math.tan(beam.angle)&&x*x+y*y<(455-margin)**2}
function beamStatus(){
 const v=currentSlice();
 for(const b of all('[data-quick]'))b.setAttribute('aria-pressed', !beam.custom&&v.key===b.dataset.quick);
 read('planeTitle',beam.custom?'自由扫查':v.name);
 read('viewName',beam.custom?'自由 · '+v.code:v.code);
 read('viewWin',beam.custom?'起始于'+v.name:windowsTTE[v.win][1]);
 read('viewOrder',epLang('深度 ','Depth ')+beam.depth+' cm'+(pediatricPopulation(bodySim.adultVariant)?epLang(' · 示意几何，非儿科影像',' · schematic, not pediatric imaging'):''));
 $('resetProbe').classList.toggle('changed',beam.custom||beam.depth!==atlasPoses[us.slice][3])
}
// The fan and its transducer use local +Y for depth, +X for the marked side.
const probeRoot=group(),fanGroup=group(probeRoot),toolBody=group(probeRoot);
probeRoot.visible=false;
function guideLine(parent,pts,color,opacity,order=82,dash=0){
 const opt={color,transparent:true,opacity,depthTest:false,depthWrite:false};
 const obj=new T.Line(new T.BufferGeometry().setFromPoints(pts),dash?new T.LineDashedMaterial({...opt,dashSize:dash,gapSize:dash*.62}):new T.LineBasicMaterial(opt));
 obj.renderOrder=order;parent.add(obj);if(dash)obj.computeLineDistances();return obj
}
function sectorRim(r=1){
 const ar=[];for(let j=0;j<=96;j++){let a=(j/48-1)*beam.angle;ar.push(V(Math.sin(a)*r,Math.cos(a)*r,0))}return ar
}
const rimArc=sectorRim();
const fanFill=new T.Mesh(arrays([0,0,0,...rimArc.flatMap(v=>v.toArray())],Array.from({length:96},(_,i)=>[0,i+1,i+2]).flat()),
 new T.MeshBasicMaterial({color:0x3fffd6,opacity:.13,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide}));
fanFill.renderOrder=73;fanGroup.add(fanFill);
guideLine(fanGroup,[V(),...rimArc,V()],0x7affdf,.91);
guideLine(fanGroup,[V(),V(0,1,0)],0xb2eee6,.56,81,.021);
for(const r of [.25,.5,.75])guideLine(fanGroup,sectorRim(r),0x97f7e6,.35,80,.014);
const liveBeam=guideLine(fanGroup,[V(),V(0,1,0)],0xffdf8e,.93,84,.019);
const contours=new T.BufferGeometry();
contours.setAttribute('position',new T.BufferAttribute(new Float32Array(6*32768),3).setUsage(T.DynamicDrawUsage));
const contours3D=new T.LineSegments(contours,new T.LineBasicMaterial({color:0xd5fff5,transparent:true,opacity:.8,depthWrite:false,depthTest:false}));
contours3D.renderOrder=83;contours3D.frustumCulled=false;fanGroup.add(contours3D);
function locatorSphere(parent,center,r,color){
 const ball=new T.Mesh(new T.SphereGeometry(r,16,10),new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true}));
 ball.renderOrder=93;ball.position.copy(center);parent.add(ball);return ball
}
const twistMarker=locatorSphere(fanGroup,rimArc[96],.014,0x64ffdb);
const liveSpot=locatorSphere(fanGroup,V(),.012,0xffd172);
const inspectSpot=locatorSphere(fanGroup,V(),.015,0xffcf69);
function buildHandle(){
 // Closed rounded rectangular rings. The varying cross-section and rim make the head readable end-on.
 const layers=[[.008,.192,.111,0x2ba198],[-.038,.214,.126,0x21455a],[-.087,.218,.131,0x60e6d2],
 [-.114,.232,.135,0x92fced],[-.155,.237,.143,0xcbdde9],[-.28,.25,.151,0xf3fcff],[-.47,.194,.158,0xc1d2e1],
 [-.64,.154,.15,0xe3edf4],[-.92,.128,.119,0xc8d6e4],[-1.01,.108,.104,0x658397],[-1.05,.09,.083,0x4a667e],[-1.20,.062,.055,0x263849]];
 const p=[],c=[],idx=[],w=32;const arc=x=>Math.sign(x)*Math.sqrt(Math.abs(x));
 for(const [y,rx,rz,col] of layers){
   for(let j=0;j<=w;j++){
     const a=j*TAU/w;p.push(rx*arc(Math.cos(a)),y,rz*arc(Math.sin(a)));c.push(...rgb(col).toArray())
   }
 }
 connect(idx,w,layers.length-1);for(let j=1;j<w-1;j++)idx.push(0,j,j+1);
 let g=arrays(p,idx);g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 const body=new T.Mesh(g,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthTest:true,depthWrite:true,
 vertexColors:true,vertexShader:`varying vec3 v; void main(){vec3 n=normalize(normalMatrix*normal);v=color*(.57+.4*abs(n.z)+.15*n.x)+.14*pow(abs(n.z),14.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v; void main(){gl_FragColor=vec4(v,1.);}`}));
 body.renderOrder=90;toolBody.add(body);
 const cable=new T.Mesh(tubeGeom([[0,-1.18,0],[.01,-1.39,0],[.19,-1.57,.02],[.5,-1.72,-.05]],.044,22,10),
  new T.MeshBasicMaterial({color:0x71889c,transparent:true,depthTest:false}));
 cable.renderOrder=89;toolBody.add(cable);
 locatorSphere(toolBody,V(.226,-.245,0),.066,0x38f9cb);
}
buildHandle();
const adjustments=[
 ['旋转','沿声束轴旋转切面',180,1],['倾斜','向切面两侧倾斜探头',90,1],['摆动','在扇面内改变中央声束方向',180,1],
 ['左右','沿心脏模型 X 轴平移，正值向患者左侧',18,.1],['上下','沿心脏模型 Y 轴平移，正值向头侧',18,.1],['前后','沿心脏模型 Z 轴平移，正值向胸前',18,.1]
];
function setAdjust(i,value){
 let [,,limit,step]=adjustments[i];
 beam.adj[i]=+clamp(Math.round(value/step)*step,-limit,limit).toFixed(1)
}
function showAdjust(){
 choose('[data-adjust]','adjust',beam.tab);
 for(const el of all('#poseRows label')){
   let i=+el.dataset.axis, [name,title,limit,step]=adjustments[i],val=beam.adj[i];
   el.hidden=Math.floor(i/3)!==beam.tab;
   const input=el.querySelector('input');input.value=val;
   input.style.setProperty('--percent',((val/limit+1)*50)+'%');
   el.querySelector('output').value=(val>0?'+':'')+val.toFixed(i<3?0:1)+(i<3?'°':' cm')
 }
}
function setProbeCut(open){
 beam.clip=open;beam.clipSide=0;
 $('clipModel').setAttribute('aria-pressed',open);$('flipClip').hidden=!open;
 read('clipModel',open?'合拢':'切开');invalidate()
}
function initProbe(){
 $('clipModel').onclick=()=>setProbeCut(!beam.clip);
 $('flipClip').onclick=()=>{if(beam.clip&&beam.clipSide){beam.clipSide=-beam.clipSide;invalidate()}};
 $('fitLinked').onclick=()=>{
   rememberProbeFraming();state.zoom=1;cameraState.x=cameraState.y=0;invalidate()
 };
 $('favorites').innerHTML=quickKeys.map(k=>`<button data-quick="${k}" title="${windowsTTE[byKey[k].win][1]} · ${byKey[k].code}">${({avx:'主动脉瓣短轴',pm:'乳头肌短轴'})[k]||byKey[k].name}</button>`).join('');
 for(let el of all('[data-quick]'))el.onclick=()=>choosePlane(el.dataset.quick);
 $('poseRows').innerHTML=adjustments.map(([name,title,max,step],i)=>`<label data-axis="${i}" title="${title}，双击归零"><span>${name}</span><input id="adj${i}" aria-label="探头${name}" type="range" min="${-max}" max="${max}" step="${step}" value="0"><output for="adj${i}"></output></label>`).join('');
 for(let el of all('[data-adjust]'))el.onclick=()=>{beam.tab=+el.dataset.adjust;showAdjust()};
 for(let i=0;i<6;i++){
   const input=$('adj'+i);
   input.oninput=()=>{setAdjust(i,+input.value);syncBeam()};
   input.parentNode.ondblclick=()=>{setAdjust(i,0);syncBeam()}
 }
 for(let i=8;i<=26;i++)$('dpx').add(new Option(i+' cm',i));
 $('dpx').onchange=e=>{beam.depth=+e.target.value;syncBeam();dopplerLabUI()};
 $('resetProbe').onclick=()=>{loadBeam(us.slice);echoSettings()};
 $('resetCam').onclick=()=>{reset3DCamera();invalidate()};
 $('faceCam').onchange=e=>{
   const mode=e.target.value;
   reset3DCamera(mode==='plane');
   if(mode==='front'){cameraState.pitch=cameraState.yaw=0;$('faceCam').value=mode}
   invalidate()
 };
 initProbeDrag()
}
function rememberProbeFraming(){
 const {o,u,d,D}=beam;
 beam.frameProbe={o:o.clone(),u:u.clone(),d:d.clone(),D};
}
function reset3DCamera(face=false){
 rememberProbeFraming();
 beam.frozen=null;beam.face=face;$('faceCam').value=face?'plane':'oblique';
 state.zoom=1;
 const v=currentSlice(),ax=v.win===1||['sav','smv','spm','sap','ivcx'].includes(v.key);
 const [yaw,pitch]=face?[0,0]:ax?[.48,-.88]:v.win===2?[-.53,.22]:v.win===4?[.38,-.08]:v.key==='ivc' || v.key==='abd'?[.99,.13]:[-.12,-.24];
 Object.assign(cameraState,{x:0,y:0,yaw,pitch});
}
function poseLinkedCamera(){
 const b=beam,cs=cameraState;
 const rot=new T.Quaternion().setFromEuler(new T.Euler(cs.pitch,cs.yaw,0,'YXZ'));
 if(b.frozen)rot.multiply(b.frozen);
 if(b.face){
   // Face the exposed side of the cut if the user requests a head-on view.
   // Keep the display depth direction; the marker correctly mirrors from the opposite side.
   const reverse=b.clip&&b.clipSide>0;
   rot.multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4()
      .makeBasis(reverse?b.u.clone().negate():b.u,b.d.clone().negate(),b.n.clone().multiplyScalar(reverse?1:-1))).invert());
 }
 organ.quaternion.copy(rot);syncOrganWorld();
 let offX,offY,dist;
 if(b.live){
   // Use the exact framing captured at pointerdown. Refit on release.
   offX=b.live.view.x;offY=b.live.view.y;dist=b.live.view.z;
 }else{
   // Keep the view independent of probe adjustments. Presets, explicit camera
   // reset and Fit capture the current probe; free scanning only moves its beam.
   const q=b.frameProbe??b;
   const field=[V(-2.56,0,0),V(2.63,.7,0),V(1.51,4.1,.32),V(-.92,4.12,0),V(1.2,-3.17,.12),V(0,0,1.77),V(0,0,-1.85),
      q.o.clone().addScaledVector(q.d,-1.12),q.o.clone().addScaledVector(q.d,q.D)];
   for(const i of [0,24,72,96])field.push(q.o.clone().addScaledVector(q.u,rimArc[i].x*q.D).addScaledVector(q.d,rimArc[i].y*q.D));
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
   for(let p of field){p.applyQuaternion(rot);x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
   offX=(x0+x1)*.5;offY=(y0+y1)*.5;
   const slope=Math.tan(camera.fov*Math.PI/360);
   dist=0;
   for(const p of field)dist=Math.max(dist,p.z+Math.max((Math.abs(p.x-offX)+.24)/camera.aspect,Math.abs(p.y-offY)+.31)/slope);
   dist=Math.max(dist,fitDistance(rot,offX,offY));
 }
 b.view=V(offX,offY,dist);
 camera.position.set(cs.x+offX,cs.y+offY,dist/state.zoom);
 camera.lookAt(cs.x+offX,cs.y+offY,0);
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function initProbeDrag(){
 const el=$('heart'),ray=new T.Raycaster();
 const pixel=(e)=>{let r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 function cast(x,y){
   ray.setFromCamera(new T.Vector2(x/size.w*2-1,1-y/size.h*2),camera);
   const handle=ray.intersectObject(toolBody,true);
   const mid=beam.o.clone().addScaledVector(beam.d,-.3).applyMatrix4(organ.matrixWorld).project(camera);
   if(handle.length||Math.hypot((1+mid.x)*size.w/2-x,(1-mid.y)*size.h/2-y)<14)return 'move';
   const on=ray.intersectObject(fanFill,false)[0];
   if(on){
    const p=fanGroup.worldToLocal(on.point.clone());
    if(Math.hypot(p.x,p.y)>.80||Math.abs(p.x)>.85*p.y)return 'rotate'
   }
   return ''
 }
 function down(e){
   if(state.mode!==4||e.button!==0||held.size)return;
   const [x,y]=pixel(e);
   let type=e.altKey?'rotate':e.ctrlKey?'move':cast(x,y);if(!type)return;
   e.preventDefault();e.stopImmediatePropagation();
   if(beam.face){beam.face=false;$('faceCam').value='custom';
      beam.frozen=organ.quaternion.clone();cameraState.pitch=cameraState.yaw=0}
   const z=beam.o.clone().applyMatrix4(organ.matrixWorld).project(camera).z;
   const unproj=(a,b)=>organ.worldToLocal(V(a/size.w*2-1,1-b/size.h*2,z).unproject(camera));
   beam.live={x,y,unproj,start:unproj(x,y),adj:[...beam.adj],type,pid:e.pointerId,view:beam.view};
   beam.tab=+(type==='move');showAdjust();el.setPointerCapture(e.pointerId);el.style.cursor=type==='move'?'move':'grabbing'
 }
 function move(e){
   if(state.mode!==4)return;
   const b=beam.live,[x,y]=pixel(e);
   if(!b){
     if(!held.size){const hit=cast(x,y);el.style.cursor=hit==='move'?'move':hit?'alias':''}
     return
   }
   if(e.pointerId!==b.pid)return;
   e.preventDefault();e.stopImmediatePropagation();
   if(b.type==='move'){
     const delta=b.unproj(x,y).sub(b.start).multiplyScalar(beam.unit);
     for(let k=0;k<3;k++)setAdjust(k+3,b.adj[k+3]+delta.getComponent(k))
   }else{
     setAdjust(0,b.adj[0]+(x-b.x)*.85);setAdjust(1,b.adj[1]+(b.y-y)*.5)
   }
   syncBeam()
 }
 function up(e){
   if(beam.live?.pid===e.pointerId){beam.live=null;el.style.cursor='';invalidate()}
 }
 el.addEventListener('pointerdown',down,true);el.addEventListener('pointermove',move,true);
 for(const ev of ['pointerup','lostpointercapture','pointercancel'])el.addEventListener(ev,up,true);
 el.addEventListener('wheel',e=>{
   if(state.mode!==4||!e.altKey)return;e.stopImmediatePropagation();e.preventDefault();
   beam.tab=0;setAdjust(0,beam.adj[0]+Math.sign(e.deltaY)*3);syncBeam()
 },{passive:false,capture:true})
}
function mountProbe(on,deferLayout=false){
 if(!on)interruptMotionTrace();
 const main=document.querySelector('main');
 for(const s of sectionCaps)s.cap.visible=false;clippedFrame=null;
 clipProbe.value.set(0,0,0,-1);main.classList.toggle('linked',on);probeRoot.visible=on;extraGroup.visible=on;beam.live=null;
 ivcContextLining.visible=on;venousJoins.get(5).rim.visible=!on;
 if(on){
   if(root.parentNode!==$('modelMount'))$('modelMount').append(root);
   viewU.value=0;setFixedClipAA(false);frontG.visible=surface.visible=cavityG.visible=sub.visible=major.visible=coron.visible=true;
   cutG.visible=majorIn.visible=flow.visible=elect.visible=nerves.visible=coronaryFlow.visible=false;
   fade(skin,1);fade(anterior,1);for(const m of vesselMats)fade(m,1);
   for(const m of [corA,corV])fade(m,.84);
   reset3DCamera();beamStatus()
 }else{
   if(root.parentNode!==$('viewer'))$('viewer').insertBefore(root,$('viewer').querySelector('.viewfoot'));
   $('heart').style.cursor='';pickedU.value=0;fade(skin,1)
 }
 if(!deferLayout)resize()
}
// The initial locator's always-present models. Exclude the sample
// spot, inspection point and section outline, whose visibility depends
// on the as-yet unwritten slice. Restrict the compile pass to the same
// current camera frustum and eligible render materials.
function queueA4LocatorLinks(){
 poseLinkedCamera();
 scene.updateMatrixWorld();
 const projection=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 const frustum=new T.Frustum().setFromProjectionMatrix(projection);
 const objects=[],materials=new Set();
 const take=o=>{
   const m=o.material;
   if(!m||Array.isArray(m)||!m.visible||materials.has(m)||!o.layers.test(camera.layers)||
      !(o.isMesh||o.isLine)||o.frustumCulled&&!frustum.intersectsObject(o))return;
   materials.add(m);objects.push(o)
 };
 coron.traverseVisible(take);
 toolBody.traverseVisible(take);
 for(const o of fanGroup.children){
   if(o.visible&&o!==liveBeam&&o!==liveSpot&&o!==inspectSpot&&o!==contours3D)take(o);
 }
 webgl.queueFrameLinks(objects,scene,camera)
}
function renderLinked(f){
 hdqSetSignals(false);
 const c=us.wave===4?tdiGatePoint():us.gatePoint,visible=(us.wave===0||us.wave===4)&&c;
 liveBeam.visible=!!visible||us.wave===2||us.wave===3;
 liveBeam.rotation.z=us.wave===3?-dopplerLab.angle*radian:us.wave===2?-scanAngle():visible?-Math.atan2(c[0],c[1]):0;
 liveSpot.visible=!!visible;
 if(visible)liveSpot.position.set(c[0]/455,c[1]/455,0);
 const point=(us.labels&&us.areas[us.pick])||beam.cursor;
 inspectSpot.visible=!!point;
 if(point)inspectSpot.position.set(point.x/455,point.y/455,0);
 pickedU.value=us.labels&&us.areas[us.pick]?us.areas[us.pick].tag||0:0;
 poseLinkedCamera();exposeSection();webgl.render(scene,camera);drawOrientation()
}
