startExperiment();
let tm=solveBody(),lastF,dirty=true,lastPhase=-1,lastElec=-1,previous=performance.now();
const invalidate=()=>{dirty=true};
const forceColor=['#68caff','#ff8278','#ffcf88','#70ebcd','#c4a1ff','#b6cadc',recoveryColor];
const anato=[
 ['上腔静脉','SVC',[-1.96,2.88,-.23],0,0,'汇集头颈、上肢和部分胸部回流的低氧血，开口于右心房上方。'],
 ['右心房','RA',[-1.858,1.22,.068],0,0,'接收上、下腔静脉以及冠状窦回流的低氧血，经三尖瓣将血液送入右心室。'],
 ['肺动脉瓣','PV',valves[1].pos,0,2,valves[1].desc,1],
 ['三尖瓣','TV',valves[0].pos,0,2,valves[0].desc,0],
 ['右心室','RV',[-1.16,-.86,.18],0,0,'较薄的心室壁将血液泵入肺循环。心室射血时，三尖瓣关闭，肺动脉瓣开放。'],
 ['下腔静脉','IVC',[-2.112,-1.22,-.988],0,0,'来自下肢、腹盆腔等部位的静脉血经此回到右心房。'],
 ['室间隔','',[.402,-1.62,.1],0,5,'分隔左右心室的肌性和膜性结构。传导系统的左右束支沿室间隔两侧下行。'],
 ['主动脉弓','Ao',[.764,3.36,-.58],1,1,'左心室射出的富氧血经升主动脉、主动脉弓和降主动脉进入体循环。弓上三处主要分支为头臂干、左颈总动脉和左锁骨下动脉。'],
 ['肺动脉','PA',[1.72,2.565,-.29],1,0,'肺动脉干从右心室发出，分为左、右肺动脉，将低氧血运至肺部。'],
 ['肺静脉','PVs',[2.624,1.721,-.82],1,1,'通常由四支肺静脉将肺内完成气体交换的富氧血送入左心房。'],
 ['左心房','LA',[1.42,1.116,.062],1,1,'左心房主要位于心脏后方。来自肺静脉的富氧血在舒张期经二尖瓣进入左心室。'],
 ['主动脉瓣','AV',valves[3].pos,1,2,valves[3].desc,3],
 ['二尖瓣','MV',valves[2].pos,1,2,valves[2].desc,2],
 ['左心室','LV',[1.447,-.763,.015],1,1,'左室壁较厚，收缩时产生足以把血液送入全身体循环的压力。左心室构成心尖。'],
 ['左室心肌','',[1.86,-2.057,.094],1,5,'射血时心室壁增厚、长轴缩短并发生扭转。舒张时肌壁舒展，心室容积增加。']
];
const outside=[anato[0],['右心耳','',[-1.078,1.13,1.01],0,5,'右心房向前方突出的肌性囊状部分，内面可见梳状肌。'],['右心室','RV',[-.88,-.95,1.368],0,0,anato[4][5]],anato[5],anato[7],anato[8],anato[9],['左心耳','',[1.65,1.49,.906],1,5,'左心房向前延伸的囊状附属结构，位于肺动脉干左侧。'],['左心室','LV',[1.74,-1.36,.969],1,1,anato[13][5]],['心尖','',[1.32,-3.023,.34],1,1,'心尖主要由左心室构成，朝向人体左前下方。']];
const backLabels=[['降主动脉','Ao',[1.43,.908,-1.711],0,1,anato[7][5]],['左肺静脉','',[2.56,1.719,-.91],0,1,anato[9][5]],['左心房','LA',[.74,1.16,-1.39],0,1,anato[10][5]],['左心室','LV',[1.286,-1.48,-.931],0,1,anato[13][5]],anato[0],['右肺动脉','RPA',[-1.031,2.35,-.96],1,0,anato[8][5]],['右肺静脉','',[-2.56,1.666,-1.28],1,1,anato[9][5]],['右心房','RA',[-1.338,1.02,-1.166],1,0,anato[1][5]],anato[5]];
const corLabels=[
 ['主动脉根部','',[.232,.84,.257],0,1,'左、右冠状动脉起于主动脉瓣上方的左、右主动脉窦。'],
 ['右冠状动脉','RCA',corNames.RCA,0,1,'沿右房室沟到达膈面。供应右心室大部及部分下壁。'],
 ['右缘支','',curve(TREE[15][3]).getPointAt(.4).toArray(),0,1,'右冠状动脉发出的分支，沿右心缘走行，供应右心室游离壁。'],
 ['左冠状动脉','LM',curve(TREE[0][3]).getPointAt(.086).toArray(),1,1,'左冠状动脉主干起于左主动脉窦，主要分为前室间支和回旋支。'],
 ['回旋支','LCx',[1.773,.17,.636],1,1,'沿左房室沟转向心脏背面，经钝缘支等分支供应左心室侧壁。'],
 ['前室间支','LAD',corNames.LAD,1,1,'即左前降支，沿前室间沟向心尖走行，供应左室前壁及室间隔前部等区域。'],
 ['心大静脉','GCV',corNames.GCV,0,0,'从近心尖处沿前室间沟向上，与前室间支伴行，再转到左房室沟，最终汇入冠状窦。']
];
const backCor=[
 ['回旋支','LCx',curve(TREE[1][3]).getPointAt(.82).toArray(),0,1,corLabels[4][5]],
 ['冠状窦','CS',corNames.CS,0,0,'位于后方房室沟内，汇集心大、中、小静脉等的静脉血，最终开口于右心房。'],
 ['心中静脉','MCV',corNames.MCV,0,0,'沿后室间沟向心底走行，汇入冠状窦。'],
 ['右冠状动脉','RCA',curve(TREE[2][3]).getPointAt(.80).toArray(),1,1,corLabels[1][5]],
 ['心小静脉','SCV',corNames.SCV,1,0,'沿右侧房室沟向后走行，多汇入冠状窦。'],
 ['后室间支','PDA',corNames.PDA,1,1,'沿后室间沟走行，供应邻近的心室下壁与室间隔后部。'],
 ['左室后外侧支','PLB',corNames.PLB,0,1,'供应左室后外侧壁。']
];
const conLabels=[
 ['窦房结','SA',SA,0,2,'位于右心房上部、靠近上腔静脉入口处。正常窦性节律通常由此起源。'],
 ['心房内传播','',[-1.64,.90,.16],0,2,'心房肌逐步除极，形成 P 波。线条示意优先传播方向，实际兴奋在心肌组织内扩展。'],
 ['房室结','AVN',AV,0,2,'位于右心房下部近房间隔处。传导在这里明显减慢，使心房有时间在心室收缩前完成排血。'],
 ['右束支','RBB',[.022,-1.092,.08],0,2,'沿室间隔右侧向心尖传导，部分纤维经隔缘肉柱到达右心室前乳头肌。'],
 ['房间传导','',[.97,1.801,.221],1,2,'示意心房间的优先传导通路，兴奋从右心房扩展至左心房。'],
 ['希氏束','His',[-.152,.116,.25],1,2,'又称房室束，穿过心脏纤维骨架后分为左、右束支，将兴奋传入心室。'],
 ['左束支','LBB',[.579,-1.29,.079],1,2,'左束支经分支及浦肯野纤维使室间隔左侧早期激动，间隔中部通常由左向右除极。V1 常见初始小 r 波，I、V5、V6 可见小 q 波。'],
 ['浦肯野纤维','',[1.732,-1.86,.068],1,2,'分布于心内膜下的快速传导网络，帮助两侧心室协调除极，随后发生机械收缩。']
];
const neuroLabels=[
 ['交感干','',[-2.641,2.57,-.18],0,4,'交感节前神经元主要位于上胸髓，换元后的节后纤维经颈、胸心支进入心丛。两侧来源在图中合并示意。'],
 conLabels[0],conLabels[2],['心室交感支','',[-1.416,-.571,.97],0,4,'交感神经末梢释放去甲肾上腺素，主要通过 β₁ 受体提高心肌收缩力并促进舒张。'],
 ['迷走神经','X',[2.315,2.728,.077],1,3,'迷走神经的副交感节前纤维经心丛，在心脏附近或心壁内换元。副交感作用以结区及心房为主。'],
 ['心丛','',[.178,2.086,1.05],1,2,'交感与迷走神经的心支在大血管根部附近交织成网，本图将浅、深心丛合并表示。'],
 ['心内神经节','',gang2,1,3,'迷走节前纤维在心内神经节等处换元。节后纤维释放乙酰胆碱，作用于 M₂ 受体，可减慢窦律和房室传导。'],
 ['心肌交感支','',[1.983,-1.258,.703],1,4,'交感神经广泛支配心房肌、心室肌及结区，可加快心率和房室传导，增强心肌收缩。']
];
const size={w:0,h:0},cameraState={yaw:0,pitch:.088,x:0,y:0};
let labelState='',placed=[];
const NS='http://www.w3.org/2000/svg';
function openInfo(info){
 const site=byPart[regions3D[info.name?.split(' · ')[0]]];
 if(state.panel===7&&site){apSet(apState.slot,site);return}
 if(info.val&&state.view===0){state.view=1;layerControls()}
 if(state.info?.name===info.name||info.val&&state.info?.val===info.val){closeInfo();return}
 if(comboOn())labelState='';state.info=info;setSelected(info);$('pop').hidden=false;$('bigValve').hidden=!info.val;
 $('infoTitle').textContent=info.name;$('infoDesc').textContent=zoneU.value.w?zoneInfo[pickedU.value][1]:info.text;
 all('.valve').forEach((v,i)=>v.classList.toggle('active',i===info.i));
 invalidate();
}
function closeInfo(){
 if(comboOn())labelState='';state.info=null;setSelected(null);$('pop').hidden=true;
 all('.valve').forEach(b=>b.classList.remove('active'));invalidate();
}
function labelRecords(){
 const narrow=size.w<570,small=size.w<452,back=Math.cos(cameraState.yaw)<-.24;
 let key=[state.mode,state.view,narrow,small,back,state.labels].join(',');
 if(key===labelState)return;
 labelState=key;placed=[];$('annotations').replaceChildren();$('lines').replaceChildren();
 if(!state.labels)return;
 let data=state.mode===1?(back?backCor:corLabels):state.mode===2?conLabels:state.mode===3?neuroLabels:back?backLabels:state.view===0?outside:anato;
 if(comboOn())data=comboAnnotations(back,narrow);
 if(narrow&&state.mode===0&&!back&&state.view!==0)data=anato.filter((_,i)=>!(small?[2,5,6,9,11,14]:[5,6,9,14]).includes(i));
 if(small&&state.mode===0&&state.view===0)data=outside.filter((_,i)=>![1,3,6,7].includes(i));
 for(const [title,code,p,s,col,txt,k] of data){
  const b=document.createElement('button');b.className='anno';
  b.innerHTML=title+(code?'<span class="tagCode">'+code+'</span>':'');
  if(comboOn()){
    const id=regions3D[title];b.style.setProperty('--labelTint',id>=50?forceColor[col]:id>=40?'#ffcf58':id>=25?(col?'#ff7488':'#93aaff'):forceColor[col])
  }
  let info={name:title+(code?' · '+code:''),text:txt,i:k,val:valves[k]};
  b.onclick=()=>openInfo(info);b.setAttribute('aria-label','高亮并查看'+title+'说明');
  $('annotations').appendChild(b);
  let line=document.createElementNS(NS,'path'),dot=document.createElementNS(NS,'circle');
  dot.setAttribute('r',size.w<520?'2.65':'3.15');dot.setAttribute('fill',forceColor[col]);$('lines').append(line,dot);
  dot.onclick=line.onclick=()=>openInfo(info);
  if(document.documentElement.lang==='en') localizeTree(b);
  placed.push({title,info,b,p,s,line,dot});
 }
 // Batch writes before measuring. Reading after every append forced a full
 // layout per label on a mode, language or camera-side change.
 for(const obj of placed){obj.w=obj.b.offsetWidth;obj.h=obj.b.offsetHeight}
 setSelected(state.info);
}
function project(p){
 const q=deformed(p).applyMatrix4(organ.matrixWorld).project(camera);
 return [(1+q.x)*size.w/2,(1-q.y)*size.h/2]
}
function showLabels(){
 labelRecords();if(!state.labels)return;
 const {w,h}=size,narrow=w<540,mobile=window.innerWidth<711;
 const defaultTop=mobile?(comboOn()?44:15):Math.max(61,h*.138),bottom=mobile?h-(comboOn()?46:18):h-Math.max(60,h*.12);
 for(let obj of placed){
   let [x,y]=project(obj.p);obj.x=x;obj.y=y;
   const outside=x<0||y<0||x>w||y>h;
   if(obj.out!==outside){
     obj.out=outside;
     setHidden(obj.b,outside);
     obj.line.style.display=obj.dot.style.display=outside?'none':''
   }
   obj.b.classList.toggle('active',state.info?.name===obj.info.name||!!obj.info.val&&obj.info.val===state.info?.val);
 }
 for(let side of [0,1]){
  let list=placed.filter(o=>o.s===side&&!o.out);
  if(!list.length)continue;
  if(Math.abs(Math.sin(cameraState.yaw))>.39||Math.cos(cameraState.yaw)<0)list.sort((a,b)=>a.y-b.y);
  else if(state.mode===1||comboOn())list.sort((a,b)=>a.p[1]-b.p[1]).reverse();
  const top=side===0&&state.view===2?Math.max(mobile?50:comboOn()?89:110,defaultTop):defaultTop;
  let gap=Math.min(h/(narrow?8.9:9.58),(bottom-top)/Math.max(1,list.length-1));
  for(let i=0;i<list.length;i++){
   let obj=list[i],{b,line,dot,x,y}=obj;
   let goal=mix(top,bottom,list.length===1?.5:i/(list.length-1));
   let ty=clamp(y*.59+goal*.41,top+i*gap,bottom-(list.length-i-1)*gap);
   if(i)ty=Math.max(list[i-1].ty+gap,ty);
   obj.ty=ty;
   let inner=narrow?Math.max(obj.w+5,w*.17):Math.max(obj.w+15,Math.min(w*.225,(w-h*.56)*.5));
   let xend=side?w-inner:inner,tx=side?xend+4:xend-obj.w-4;
   const px=Math.round(tx),py=Math.round(ty-obj.h*.5);
   if(px!==obj.px||py!==obj.py){
     b.style.transform='translate('+px+'px,'+py+'px)';obj.px=px;obj.py=py
   }
   const c=xend+(x-xend)*.55,xs=x.toFixed(1),ys=y.toFixed(1);
   writeAttr(line,'d','M'+xend.toFixed(1)+' '+ty.toFixed(1)+'H'+c.toFixed(1)+'L'+xs+' '+ys);
   writeAttr(dot,'cx',xs);writeAttr(dot,'cy',ys);
  }
 }
}
let preservePaneCamera=false;
function resize(){
 const w=root.clientWidth,h=root.clientHeight,d=dpi();
 const squeezed=size.w>0&&(w<size.w-1||h<size.h-1);
 if(squeezed&&!preservePaneCamera){state.zoom=1;cameraState.x=cameraState.y=0}
 // setPixelRatio also resizes in this Three.js build. Allocate a single
 // buffer at the original pixel ratio, only if it actually changed.
 if(w&&h&&(size.w!==w||size.h!==h||webgl.getPixelRatio()!==d)){
   webgl.setDrawingBufferSize(w,h,d);camera.aspect=w/h
 }
 size.w=w;size.h=h;
 labelState='';resizeChart();invalidate()
}
function poseCamera(){
 const aspect=camera.aspect,threshold=size.w<490?8.43:8.92;
 const span=Math.max(size.w<530&&window.innerWidth>930?8.97:8.17,threshold/aspect)/state.zoom;
 const dist=Math.max(span*.5/Math.tan(camera.fov*Math.PI/360),fitDistance(new T.Quaternion().setFromEuler(new T.Euler(cameraState.pitch,cameraState.yaw,0,"YXZ")),0,.49)/state.zoom);
 const {x,y,pitch,yaw}=cameraState;
 // Fit the largest reference once. Fitting each scaled mesh independently
 // would visually cancel the intended size difference.
 const h=subjectScaleView?(populationExample(bodySim.adultVariant)?.length??1):1;
 const fit=subjectScaleView?populationExamples.tallerAdult.length:1;
 camera.position.set(x,.49*h+y,dist*fit);camera.lookAt(x,.49*h+y,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 organ.rotation.order='YXZ';organ.rotation.set(pitch,yaw,0);syncOrganWorld(); // renderer updates descendants once, after streams
}
function center(back=false){
 Object.assign(cameraState,{yaw:back?Math.PI:0,pitch:.088,x:0,y:0});state.zoom=1;invalidate()
}
function zoom(factor){state.zoom=clamp(state.zoom*factor,.71,2.65);invalidate()}
let pointerOrigin;
$('heart').addEventListener('pointerdown',e=>pointerOrigin=[e.clientX,e.clientY]);
$('heart').addEventListener('click',e=>{if(pointerOrigin&&Math.hypot(e.clientX-pointerOrigin[0],e.clientY-pointerOrigin[1])<4){
 if((comboOn()||state.panel===7)&&withTeachingSection(comboHit,e))return;
 if(state.info)closeInfo()
}});
const held=new Map(),hc=$('heart');
hc.addEventListener('pointerdown',e=>{hc.setPointerCapture(e.pointerId);held.set(e.pointerId,[e.clientX,e.clientY])});
hc.addEventListener('pointermove',e=>{
 const p=held.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p[0],dy=e.clientY-p[1];
 if(held.size===2){
  const q=Array.from(held.entries()).find(([k])=>k!==e.pointerId)[1];
  zoom(Math.hypot(e.clientX-q[0],e.clientY-q[1])/Math.max(2,Math.hypot(p[0]-q[0],p[1]-q[1])));
 }else if(e.shiftKey||e.buttons===2){
   cameraState.x=clamp(cameraState.x-dx*8/size.h/state.zoom,-2.7,2.7);
   cameraState.y=clamp(cameraState.y+dy*8/size.h/state.zoom,-3,3);
 }else{
  if(state.mode===4&&(dx||dy))$('faceCam').value='custom';
  cameraState.yaw+=dx*.009;cameraState.pitch=clamp(cameraState.pitch+dy*.009,-1.37,1.37);
 }
 held.set(e.pointerId,[e.clientX,e.clientY]);invalidate()
});
hc.oncontextmenu=e=>e.preventDefault();
hc.onlostpointercapture=hc.onpointerup=hc.onpointercancel=e=>held.delete(e.pointerId);
hc.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(-e.deltaY*.001,-.25,.25)))},{passive:false});
$('reset').onclick=()=>center();$('turn').onclick=()=>center(Math.cos(cameraState.yaw)>0);
$('plus').onclick=()=>zoom(1.18);$('minus').onclick=()=>zoom(1/1.18);
$('closePop').onclick=closeInfo;

const choose=(query,attribute,value)=>all(query).forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset[attribute])===value?'true':'false'));
const timeFmt=x=>Math.round(x)+' ms';
const bandEls=[],phaseButtons=[];
for(let i=0;i<6;i++){
 const b=document.createElement('button');b.textContent=phases[i];b.onclick=()=>jump(i);phaseButtons.push(b);$('phaseButtons').append(b);
 // One band per actual time interval; a phase can straddle P onset.
}
function setRunning(run){
 stopSounds();state.run=run;previous=performance.now();
 $('play').innerHTML='<svg><use href="#i-'+(run?'pause':'play')+'"/></svg>';
 $('play').setAttribute('aria-label',run?'暂停':'播放');
 $('sync').innerHTML='<i></i>'+(run?'同步':'已暂停');
 $('sync').classList.toggle('off',!run);if(run)scheduleSounds();invalidate()
}
function seekAt(t,keep=false){
 if(!keep)cancelRange();
 setRunning(false);state.clock=Math.floor(state.clock)+clamp(t,0,.9999999);invalidate()
}
function seekPhase(s){if(s)seekAt(mix(s.a,s.b,s.phase===2?.42:.50)/tm.rr)}
function jump(i){
 const f=frame(state.clock,tm),parts=f.h.steps.filter(s=>s.phase===i);
 seekPhase(parts.find(s=>s.a>f.t+1e-6)||parts[0])
}
function stageStep(dir){
 const f=frame(state.clock,tm),s=f.h.steps;
 const i=s.findIndex(z=>f.t<z.b);
 seekPhase(s[mod(i+dir,s.length)])
}
function phaseKeys(s){
 const lang=document.documentElement.lang;
 if(bandEls.segments===s&&bandEls.lang===lang)return;
 bandEls.segments=s;bandEls.lang=lang;
 while(bandEls.length<s.length){const el=document.createElement('i');$('bands').append(el);bandEls.push(el)}
 while(bandEls.length>s.length)bandEls.pop().remove();
 const atMs=t=>Number(t.toFixed(1))+' ms';
 s.forEach(({a,b,phase},i)=>{
   const bar=bandEls[i];bar.style.flexGrow=b-a;bar.dataset.phase=phase;
   bar.title=phases[phase]+' · '+atMs(a)+' – '+atMs(b)
 });
 phaseButtons.forEach((b,i)=>{
   const parts=s.filter(z=>z.phase===i);
   b.disabled=!parts.length;
   b.title=!parts.length?'本搏未单独划分此阶段':phases[i]+' · '+parts.map(z=>atMs(z.a)+' – '+atMs(z.b)).join(' / ')
 })
}
function recalc(){
 stopSounds();
 const before=tm;
 const next=solveBody();retainInspection(before,next);publishBeat(next);previous=performance.now()
}
function publishBeat(next,nextTrace=null){
 tm=next;
 for(const k in restDrive)state[k]=next.driveInput[k];
 trace=nextTrace??profiles(tm);lab.sources=[];
 const slider=$('hr'),delta=tm.hr-tm.baseHr;
 slider.value=tm.baseHr;
 slider.style.setProperty('--percent',100*(tm.baseHr-slider.min)/(slider.max-slider.min)+'%');
 slider.title='基准心率 '+tm.baseHr+' bpm';
 slider.setAttribute('aria-valuetext',tm.baseHr+' 次/分');
 read('baseHrVal',String(tm.baseHr));
 read('hrVal',String(tm.hr));
 $('hrVal').title=state.lock?'固定为基准心率，解除固定后为 '+tm.modulatedHr+' bpm':'当前模拟心率，决定每搏时长';
 $('hrVal').classList.toggle('changed',delta!==0);
 $('cycleVal').textContent=(tm.rr/1000).toFixed(3)+' s / 搏';
 $('effect').hidden=!(delta||state.breath||state.lock);
 const change=state.lock?'已固定至基准':delta?'Δ '+(delta>0?'+':'')+delta+' bpm':'';
 read('effect',[change,state.breath?epLang('呼吸','Resp.'):''].filter(Boolean).join(' · '));
 $('effect').title=state.lock?'未固定时预计 '+tm.modulatedHr+' bpm，点击查看神经调节':change?'实际心率相对基准的变化，点击查看神经调节':'查看呼吸联动';
 read('prRead','PR '+ms(tm.pr));
 if(state.panel===1&&((lab.focus===2&&tm.beats[0].s1===null)||(lab.focus===3&&tm.beats[0].s2===null)))cancelRange();
 phaseKeys(tm.steps);neuroSettings(tm);syncPanels();syncDeck();
 lastPhase=lastElec=-1;lab.beat=-1;invalidate()
}

function layerControls(deferLayout=false){
 $('viewer').hidden=$('dock').hidden=state.mode===4;
 $('dominanceTip').hidden=state.mode!==1;$('septECG').hidden=state.mode!==2;
 $('echo').hidden=state.mode!==4;
 choose('[data-mode]','mode',state.mode);
 mountProbe(state.mode===4,deferLayout);
 if(state.mode===4){showDetachedCava(false);showAtrialOstia(false);comboControls();invalidate();return}
 choose('[data-view]','view',state.view);
 $('opac').hidden=state.view!==2;
 $('opac').firstChild.nodeValue=state.mode===1?'心肌':'前壁';
 $('opacity').setAttribute('aria-label',state.mode===1?'心肌不透明度':'前壁不透明度');
 $('flow').hidden=false;$('flow').setAttribute('aria-pressed',state.flow);$('labels').setAttribute('aria-pressed',state.labels);
 $('valves').hidden=state.mode===1;$('moduleInfo').hidden=state.mode!==1;
 $('opacity').style.setProperty('--percent',state.opacity*100/.95+'%');$('opaVal').textContent=Math.round(state.opacity*100)+'%';
 let items=[[[0,'低氧血'],[1,'富氧血']],[[1,'冠状动脉'],[0,'心静脉']],[[2,'除极'],[6,'复极']],[[4,'交感神经'],[3,'迷走神经']]][state.mode]||[];
 $('legend').innerHTML=items.map(([c,t])=>'<span><i style="--c:'+forceColor[c]+'"></i>'+t+'</span>').join('');
 comboControls();labelState='';lastElec=lastPhase=-1;showSystem();applyLayers();setSelected(state.info);invalidate()
}
function switchMode(i){
 if(i!==4)a4LinkTicket=null;
 priorMonitor='ecg';$('moreMonitors').open=false;
 cancelRange();state.mode=i;
 state.view=[1,0,1,2,1,2][i];state.labels=true;state.flow=i<2;
 closeInfo();center();layerControls(true);if(i===3)selectResponse(2);setPanel([0,5,1,3,4,6][i]);invalidate()
}
all('[data-mode]').forEach(b=>b.onclick=event=>{
 const next=+b.dataset.mode;if(next===4&&state.mode!==4)armA4Links(event);
 switchMode(next)
});
all('[data-view]').forEach(b=>b.onclick=()=>{
 const retain=zoneU.value.w>0;
 state.view=+b.dataset.view;
 if(!retain&&state.mode!==1&&!comboOn()){
   closeInfo();
   // In Anatomy the view buttons change only how the same pose is drawn.
   // An explicit camera reset remains available for a fresh orientation.
   if(state.mode!==0)center()
 }
 layerControls();
 if(retain)setSelected(state.info)
});
all('[data-speed]').forEach(b=>b.onclick=()=>{
 apState.slow=null;ionUI.slow=null;
 stopSounds();state.speed=+b.dataset.speed;if(lab.restore!=null)lab.restore=state.speed;choose('[data-speed]','speed',state.speed);invalidate()
});
$('flow').onclick=()=>{state.flow=!state.flow;layerControls()};
$('labels').onclick=()=>{state.labels=!state.labels;closeInfo();layerControls()};
$('opacity').oninput=e=>{state.opacity=e.target.value/100;layerControls();setSelected(state.info)};
$('hr').oninput=e=>{if(!bodySim.auto){bodySim.hand.bpm=Number(e.target.value);inputBody()}};
$('seek').oninput=e=>seekAt(Number(e.target.value)/10000);
$('play').onclick=()=>setRunning(!state.run);
$('prev').onclick=()=>stageStep(-1);$('next').onclick=()=>stageStep(1);
// Capture scalar settings before user interaction, never clone renderers or audio nodes.
const initialState={...state},initialBody={...person};
const initialAudio={site:sound.site,volume:sound.volume,enabled:sound.enabled};
const initialScan={prefColor:us.prefColor,prefWave:us.prefWave,labels:us.labels,gain:us.gain};
$('resetAll').onclick=()=>{
 subjectScaleView=true;adultControlsMemo=null;closeRespControl();viewSplits.reset();
 $('echoFailure').hidden=true;
 apReset();startExperiment(true);rxCleanUI(true);$('trendSet').value='0';
 stopSounds();sound.revision=(sound.revision||0)+1;
 Object.assign(sound,initialAudio);
 if(sound.master){
   const gain=sound.master.gain,now=sound.ctx.currentTime;
   gain.cancelScheduledValues(now);gain.setValueAtTime(sound.volume,now)
 }
 showSoundMenu(false);
 held.clear();pointerOrigin=null;beam.live=null;
 Object.assign(state,initialState);resetLayers();
 Object.assign(lab,{restore:null,focus:-1,plot:0,anchor:0});
 Object.assign(person,initialBody);
 Object.assign(us,initialScan,{metrics:null,filter:-1,points:null,gatePoint:null});
 beam.tab=0;beam.lastGates=null;setProbeCut(false);
 document.querySelector('main').classList.remove('large');
 $('monitor').classList.remove('large');$('expand').setAttribute('aria-pressed','false');
 for(const [el,value,percent] of initialControls){
   el.value=value;el.style.setProperty('--percent',percent)
 }
 lead=1;read('currentLead',leadNames[lead]+' 导联');
 choose('[data-speed]','speed',state.speed);
 choosePlane('a4');
 switchMode(initialState.mode);applyDominance(initialState.dominance);
 applySoundView();primeRest();recalc();adjustRespiration(frame(state.clock,tm));
 if(location.hash)history.replaceState(null,'',location.href.split('#')[0]);
 window.scrollTo(0,0);
 resize();setRunning(initialState.run);draw()
};
$('manual').onclick=openAtlasGuide;
$('dismiss').onclick=closeAtlasGuide;
$('help').onclose=()=>{previous=performance.now();invalidate()};
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{window.alert('当前窗口未能进入全屏，可在浏览器中按 F11。')}
};
$('expand').onclick=()=>{
 let big=document.querySelector('main').classList.toggle('large');
 $('expand').setAttribute('aria-pressed',big);$('monitor').classList.toggle('large',big);resize()
};
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'){closeInfo();return}
 const target=e.target;
 if(target?.isContentEditable||target?.closest?.('button,input,select,textarea,a[href],summary,[role="button"],[role="separator"],[role="textbox"],[contenteditable="true"]'))return;
 if(target!==document.body&&target!==document.documentElement&&target?.tagName!=='CANVAS')return;
 if(e.key===','||e.key==='.'){e.preventDefault();fineStep(e.key===','?-1:1)}
 else if(e.code==='Space'||e.key===' '){e.preventDefault();if(!e.repeat)setRunning(!state.run)}
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stageStep(e.key==='ArrowLeft'?-1:1)}
});

$('septPlay').onclick=()=>{
 if(state.loop===1){cancelRange();return}
 if(state.view!==1){state.view=1;layerControls()}
 center();closeInfo();setPanel(1);focusEvent(1);toggleRange()
};
const septAria=$('septTrace').getAttribute('aria-label');
$('cyclePlay').onclick=()=>slowElectrical(5);
$('repolPlay').onclick=()=>slowElectrical(4);
function slowElectrical(mode){
 if(state.loop===mode){cancelRange();return}
 if(ionUI.on)ionRestoreSpeed();
 cancelRange();closeInfo();
 if(state.view!==1){state.view=1;layerControls()}
 center();
 if(mode===5)setPanel(1);
 lab.restore=state.speed;state.speed=.1;state.loop=mode;
 choose('[data-speed]','speed',state.speed);
 state.clock=Math.floor(state.clock)+windowFor(tm,null,mode).a/tm.rr;
 syncPanels();setRunning(true);
}
function atrialTrack(f,g,w,h){
 const m=f.tm,L=23,R=w-7,X=t=>L+(R-L)*t/m.rr;
 const Y=t=>h*.64-h*3*(sample(zoneTrace(0)[1],t,m.rr)+sample(zoneTrace(1)[1],t,m.rr));
 const ta=m.ta[0][0],end=m.ta[1][1];
 g.fillStyle='#ffd07719';g.fillRect(L,2,X(m.pe)-L,h-4);
 g.fillStyle='#44edcd1f';g.fillRect(X(ta),2,X(end)-X(ta),h-4);
 g.fillStyle='#abc7dd20';g.fillRect(X(m.q),2,X(m.q+m.qr)-X(m.q),h-4);
 line(g,L,h*.64,R,h*.64,'#50647b');
 g.font='11px sans-serif';g.fillStyle='#cfdeee';g.fillText('II',3,h*.63);
 g.fillText('QRS',X(m.q+m.qr*.5)-11,13);
 g.fillStyle=goldColor;g.fillText('P',L+2,12);
 g.fillStyle=recoveryColor;g.fillText('Ta',X(end)-14,h-4);
 for(const [a,b,col] of [[0,m.pe,goldColor],[m.pe,m.rr,recoveryColor]]){
   g.beginPath();g.strokeStyle=col;g.lineWidth=1.7;
   const n=Math.ceil(X(b)-X(a));
   for(let j=0;j<=n;j++){const t=mix(a,b,j/n);g.lineTo(X(t),Y(t))}
   g.stroke()
 }
 line(g,X(f.t),1,X(f.t),h-1,'#fff');disk(g,X(f.t),Y(f.t),2.8,'#fff')
}
function recoveryTrack(f,g,w,h){
 const m=f.tm,{a,b}=windowFor(m,null,4),L=23,R=w-7,base=h*.80;
 const X=t=>L+(R-L)*(t-a)/(b-a),now=recoveryLoopTime(f.t,m);
 // This slow-motion view represents one selected T wave, even past the
 // end of its beat; the ordinary ECG instead includes the actual predecessor.
 const wrapped=new Float64Array(12);
 const Y=t=>{
   let k;
   if(t<m.rr-m.dt)k=sample(trace[1],t,m.rr);
   else if(t<m.rr)k=mix(trace[1][m.n-1],Math.fround(ecgSample(0,m,wrapped,-1,m)[1]),(t-(m.rr-m.dt))/m.dt);
   else{
     const step=(t-m.rr)/m.dt,i=Math.floor(step);
     const at=j=>Math.fround(ecgSample(j*m.dt,m,wrapped,-1,m)[1]);
     k=mix(at(i),at(i+1),step-i)
   }
   return base-h*1.73*k
 };
 g.fillStyle='#44edcd19';g.fillRect(X(m.tStart),2,X(m.q+m.qt)-X(m.tStart),h-4);
 g.setLineDash([3,3]);
 for(const t of [m.tStart,m.q+m.qt])line(g,X(t),2,X(t),h-2,'#5fbfb4',1);
 g.setLineDash([]);line(g,L,base,R,base,'#55737b');
 g.fillStyle='#c1eae5';g.font='12px sans-serif';g.fillText('II',4,h*.61);
 g.beginPath();g.strokeStyle=recoveryColor;g.lineWidth=1.85;
 for(let i=0;i<=R-L;i++)g.lineTo(L+i,Y(mix(a,b,i/(R-L))));
 g.stroke();
 if(now>=a&&now<=b){
   line(g,X(now),1,X(now),h-1,'#c4fff6',1.25);
   disk(g,X(now),Y(now),3.4,'#f3fffc');
   if(w>225&&now>=m.tStart&&now<=m.q+m.qt){
     g.font='11px monospace';g.fillStyle='#c4fff6';
     g.fillText('T +'+Math.round(now-m.tStart)+' ms',L+5,14);
   }
 }
}
function recoveryLoopTime(t,m){
 const {a,b}=windowFor(m,null,4);
 return t<a&&t+m.rr<=b+1e-6?t+m.rr:t
}
function scrubRecovery(e){
 if(state.loop<4)return;
 const r=$('septTrace').getBoundingClientRect(),{a,b}=windowFor(tm,null,state.loop);
 const t=mix(a,b,clamp((e.clientX-r.left-23)/(r.width-30)));
 if(state.loop===5){seekAt(t/tm.rr,true);return}
 const beat=Math.floor(state.clock)-Number(recoveryLoopTime(mod(state.clock)*tm.rr,tm)>=tm.rr);
 setRunning(false);state.clock=beat+t/tm.rr;invalidate()
}
$('septTrace').onpointerdown=e=>{
 if(state.loop<4)return;
 e.currentTarget.setPointerCapture(e.pointerId);scrubRecovery(e)
};
$('septTrace').onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))scrubRecovery(e)};
function septalCue(f){
 const dt=f.t-f.tm.q;
 const early=dt>=-1e-6&&dt<f.tm.septMs;
 const visible=early&&state.loop!==5&&state.panel!==7&&state.labels&&(!state.run||state.speed<1)&&
    (state.mode===2||(comboOn()&&layers.wall&&senseU.value.x===2));
 setHidden($('septCue'),!visible);
 if(visible)read('septTime',String(Math.max(0,Math.floor(dt+1e-6))));
 $('septECG').classList.toggle('inSeptum',state.mode===2&&early);
}
function septECG(f){
 const c=$('septTrace'),g=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight;
 if(!w||!h)return;
 if(c.width!==w*2||c.height!==h*2){c.width=w*2;c.height=h*2}
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);
 const loop=state.loop===4,full=state.loop===5;
 if(loop===$('tCaption').hidden||full===$('atrCaption').hidden){
   $('septECG').classList.toggle('recovering',loop||full);
   $('tCaption').hidden=!loop;$('qCaption').hidden=loop||full;$('atrCaption').hidden=!full;
   $('cyclePlay').setAttribute('aria-pressed',full);
   read('cyclePlay',full?'退出慢放':'四腔慢放');
   $('repolPlay').setAttribute('aria-pressed',loop);
   read('repolPlay',loop?'退出慢放':'T 波慢放');
   c.setAttribute('aria-label',full?'II 导联心房分量':loop?'II 导联 T 波放大图，可拖动定位':septAria);
 }
 read('septPlay',state.loop===1?'退出慢放':'间隔慢放');
 if(loop){recoveryTrack(f,g,w,h);return}
 if(full){atrialTrack(f,g,w,h);return}
 const m=f.tm,dt=f.t-m.q,buf=new Float64Array(12),paths=septalPaths(m,w,h);
 for(let i=0;i<2;i++){
   const x=i*w/2+25,W=w/2-34,y=h*.51,idx=i?11:6;
   const xpos=t=>x+W*(t+8)/52;
   g.fillStyle='#ffe09b23';g.fillRect(xpos(0),3,xpos(m.septMs)-xpos(0),h-6);
   g.fillStyle='#cadeeb';g.font='12px sans-serif';g.fillText(i?'V6':'V1',x-24,y+4);
   g.fillStyle='#456070';g.fillRect(x,y,W,1);
   g.beginPath();g.strokeStyle=mint;g.lineWidth=1.65;
   g.save();g.beginPath();g.rect(x,2,W,h-4);g.clip();g.beginPath();
   g.stroke(paths(idx,path=>{
     for(let j=0;j<=W;j++)path.lineTo(x+j,y-ecgSample(m.q+j/W*52-8,m,buf)[idx]*h*1.23)
   }));
   if(dt>=0&&dt<m.septMs){
     const now=ecgSample(f.t,m,buf)[idx];
     g.beginPath();g.arc(xpos(dt),y-now*h*1.23,3.1,0,TAU);
     g.fillStyle='#fff1b7';g.fill();
   }
   g.restore();
   txt(g,x+W-2,h-6,'ms · mV',muted,'right',9);
   if(dt>=-8&&dt<=44){g.fillStyle=goldColor;g.fillRect(xpos(dt),1,1.5,h-2)}
 }
}
function hud(f){
 septalCue(f);
 if(state.mode===2)septECG(f);
 if(lab.beat!==f.j){phaseKeys(f.h.steps);lab.beat=f.j}
 const overlap=f.t+f.tm.rr<f.tm.q+f.tm.qt;
 const taActive=senseU.value.x===2&&f.t>=f.tm.ta[0][0]&&f.t<f.tm.ta[1][1];
 const eventKey=overlap?6:f.electrical+(taActive?10:0);
 if(lastPhase!==f.phase||lastElec!==eventKey){
   if(state.mode===1){
     read('sysTitle',f.phase>0&&f.phase<3?'冠状循环 · 左室收缩期':'冠状循环 · 左室舒张期');
     read('sysText',coronaryNotes[f.phase])
   }
   $('electrical').classList.toggle('recovering',f.electrical===4||overlap);
   read('electrical',overlap?'T 波末段与下一搏 P 波重叠':elecNames[f.electrical]+'  ·  '+elecTexts[f.electrical]+(taActive?' + Ta':''));
   phaseButtons.forEach((b,i)=>b.setAttribute('aria-pressed',f.phase===i));
   lastPhase=f.phase;lastElec=eventKey;
 }
 bandEls.forEach((b,i)=>{const {a,b:until}=f.h.steps[i];const cls=f.t<a?'':f.t>=until?'done':'active';if(b.className!==cls)b.className=cls});
 read('ms',(state.panel===6?Number(f.t.toFixed(1)):Math.round(f.t))+' / '+ms(tm.rr));
 $('seek').value=f.t/tm.rr*10000;
 $('hrName').parentNode.querySelector('svg').style.transform='scale('+(1+.19*f.force)+')';
 note(f);if(state.panel!==6)chartFrame(f);if(state.mode!==4)paintValves(f);drawLab(f);monitorFrame(f);
}

