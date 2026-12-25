// Integrated view: one organ, one clock. Choices only change visibility.
const layerDefs=[
 ['wall','心肌','#ffbda4'],['great','大血管','#a5c7ed'],['valve','瓣膜','#ffe4b5'],['flow','心内血流','#8deaff'],
 ['tree','冠脉','#ff8797'],['perfusion','冠脉血流','#ed92ba'],['electric','传导','#ffd259'],['nerve','神经','#cbb0ff']
];
const baseLayers={wall:true,great:true,valve:true,flow:true,tree:true,perfusion:false,electric:true,nerve:false};
const layers={...baseLayers};
let labelGroup='auto';
const comboOn=()=>state.mode===5;
function selectionLayer(id){
 if(id<10)return 'wall';
 if(id<14)return 'valve';
 if(id<25)return 'great';
 if(id<40)return 'tree';
 if(id<50)return 'electric';
 return 'nerve'
}
function layerHas(id){
 return !!id&&(layers[selectionLayer(id)]||((id===40||id===41)&&layers.nerve))
}
function comboGroups(back){
 const body=back?backLabels:state.view===0?outside:anato;
 const structure=body.filter(a=>layerHas(regions3D[a[0]]));
 const tree=layers.tree?(back?backCor:corLabels).filter(a=>layerHas(regions3D[a[0]])):[];
 return {structure,tree,electric:layers.electric?conLabels:[],nerve:layers.nerve?neuroLabels:[]}
}
function comboAnnotations(back,small){
 const sets=comboGroups(back);
 if(labelGroup!=='auto')return sets[labelGroup]||[];
 const available=Object.values(sets).flat();
 const priorities=back?[34,36,39,33,32,2,1,40,45,51,17,22,19,14,3,4,44,46,50,54]:[40,41,31,33,12,6,45,3,4,51,50,10,44,32,16,18,1,2,13,11,47,54,35,26,7,43,55,42,46,52,53];
 const out=[],limit=small?3:4;
 for(const id of [pickedU.value,...priorities]){
    const a=available.find(r=>regions3D[r[0]]===id);
    if(a&&!out.includes(a)&&out.filter(b=>b[3]===a[3]).length<limit)out.push(a)
 }
 // Keep the LAD annotation away from the projected left bundle branch.
 return out.map(a=>a===corLabels[5]?[a[0],a[1],comboLAD,a[3],a[4],a[5]]:a)
}
const comboLAD=curve(TREE[0][3]).getPointAt(.71).toArray();
function comboCatalog(){
 const map=new Map();
 for(const row of [...anato,...outside,...backLabels,...corLabels,...backCor,...conLabels,...neuroLabels]){
   const id=regions3D[row[0]];
   if(layerHas(id)&&!map.has(id))map.set(id,row)
 }
 return map
}
function pickCombined(id){
 const row=comboCatalog().get(id);
 if(!row){closeInfo();return}
 const [title,code,,,,text,i]=row;
 openInfo({name:title+(code?' · '+code:''),text,i,val:valves[i]})
}
function comboControls(){
 arrangeMonitorNavigation();
 const use=comboOn();
 if(!use){corA.depthTest=corV.depthTest=true}
 document.querySelector('.stage').classList.toggle('comboView',use);
 $('comboBar').hidden=$('comboTools').hidden=!use;
 $('labels').hidden=$('flow').hidden=use;
 if(!use)return;
 const alone=Object.values(layers).filter(Boolean).length===1;
 for(const btn of all('[data-layer]')){
   const on=!!layers[btn.dataset.layer];
   btn.setAttribute('aria-pressed',on);
   btn.disabled=alone&&on;
   btn.title=btn.disabled?'可先开启其他图层':'显示或隐藏'+btn.textContent;
 }
 const label=$('comboLabel');
 for(const opt of label.options){
   opt.disabled=opt.value==='structure'?!(layers.wall||layers.great||layers.valve):Object.hasOwn(layers,opt.value)&&!layers[opt.value]
 }
 if(label.querySelector('[value="'+labelGroup+'"]')?.disabled)labelGroup='auto';
 label.value=labelGroup;state.labels=labelGroup!=='none';
 const picker=$('focusPick');
 picker.replaceChildren(new Option('聚焦结构','0'));
 const catalog=comboCatalog();
 for(const [key,name] of layerDefs){
   const group=document.createElement('optgroup');group.label=name;
   for(const [id,row] of catalog)if(selectionLayer(id)===key)group.append(new Option(row[0],String(id)));
   if(group.children.length)picker.append(group)
 }
 picker.value=String(pickedU.value);
 const legend=[];
 if(layers.flow)legend.push(['#6be3ff','低氧'],['#ffae92','富氧']);
 if(layers.tree)legend.push(['#ff6982','冠动脉'],['#819cff','心静脉']);
 if(layers.electric)legend.push(['#ffd259','除极'],[recoveryColor,'复极']);
 if(layers.nerve)legend.push(['#bb93ff','交感'],['#52edc3','迷走']);
 $('legend').innerHTML=legend.map(([c,t])=>'<span><i style="--c:'+c+'"></i>'+t+'</span>').join('');
}
function applyLayers(){
 const use=comboOn(),open=state.view!==0;
 showDetachedCava(use&&layers.great&&!layers.wall);
 showAtrialOstia(use&&layers.wall&&!layers.great);
 surface.visible=major.visible=true;
 if(!use)return;
 surface.visible=layers.wall;frontG.visible=layers.wall&&state.view!==1;
 cutG.visible=layers.wall&&open;
 for(const obj of cutG.children)obj.visible=obj===cutWall;
 major.visible=layers.great;majorIn.visible=false;
 sub.visible=layers.wall&&open;cavityG.visible=layers.valve;
 flow.visible=layers.flow;coron.visible=layers.tree;coronaryFlow.visible=layers.perfusion;
 elect.visible=layers.electric;nerves.visible=layers.nerve;
 const isolatedVessels=layers.great&&!layers.wall;
 // Surface is a solid anatomical view with or without the myocardial
 // layer. Partitioned walls must depth-test in either combination.
 // The Section view only becomes a layered cut when there is myocardium.
 // With no cut myocardium, only X-ray is opt-in transparency for the shells.
 const vesselOpacity=!open||state.view===1&&isolatedVessels?1:state.view===2&&isolatedVessels?glassVesselOpacity(state.opacity):.44;
 for(const m of vesselMats)fade(m,vesselOpacity);
 fade(corA,.995);fade(corV,.994);
 if(state.view===2)fade(anterior,state.opacity);
}
function comboFrame(f){
 const id=pickedU.value,who=id?selectionLayer(id):'';
 const treeFocus=who==='tree';
 corA.depthTest=corV.depthTest=!treeFocus;
 if(treeFocus&&layers.wall)fade(skin,.38);else fade(skin,1);
 if(state.view===2)fade(anterior,treeFocus?Math.min(.15,state.opacity):state.opacity);
 const tracing=layers.electric&&(!id||who==='electric'||id===6);
 const scope=who==='tree'?1:who==='nerve'?3:tracing?2:0;
 senseU.value.set(scope,f.tm.qr,f.tm.stress,scope===2?f.tm.septMs:state.vagus);
 // combined.x stays positive for all Combined modes. Only the isolated
 // great-vessel Surface should not inherit ghosting for other overlays.
 const isolatedGreat=layers.great&&!layers.wall&&!layers.valve&&!layers.flow&&
                     !layers.tree&&!layers.perfusion&&!layers.electric&&!layers.nerve;
 comboU.value.set(isolatedGreat?2:1,tracing?1:0,clamp(f.p.lcor/115),clamp(f.p.rcor/105));
 const local=who==='electric'||id===6;
 if(elect.visible){
   for(const [m,run,r] of netSegments){
     const u=run(f),travelling=u>=0&&u<=1;
     const rest=local?.63:r<.022?.095:.29;
     m.uniforms.alpha.value=tracing?(travelling?.99:rest):.055;
   }
   for(const node of [saNode,avNode]){
     if(!tracing){node.m.uniforms.alpha.value=.08;node.halo.uniforms.alpha.value=.015}
     else node.m.uniforms.alpha.value=.95
   }
 }
 if(nerves.visible)for(const [m,sym] of nerveMats){
   m.uniforms.alpha.value=id&&who!=='nerve'?.075:who==='nerve'?.84:.42+.35*(sym?state.sym:state.vagus)
 }
 const allow=who==='valve'||!id||id<=4||who==='great';
 flow.visible=layers.flow&&allow;
 coronaryFlow.visible=layers.perfusion&&(!id||who==='tree');
}
function updateCombination(){
 if(pickedU.value&&!layerHas(pickedU.value))closeInfo();
 layerControls();setSelected(state.info);invalidate()
}
function resetLayers(){
 Object.assign(layers,baseLayers);labelGroup='auto';
}
function initCombo(){
 for(const [key,title,color] of layerDefs){
   const b=document.createElement('button');b.dataset.layer=key;b.style.setProperty('--t',color);
   b.innerHTML='<i></i>'+title;b.title='显示或隐藏'+title;
   b.onclick=()=>{
     layers[key]=!layers[key];
     if(!Object.values(layers).some(Boolean)){layers[key]=true;return}
     if(state.info)closeInfo();
     updateCombination()
   };
   $('layerKeys').append(b)
 }
 $('layerDefaults').onclick=()=>{resetLayers();closeInfo();updateCombination()};
 $('comboLabel').onchange=e=>{labelGroup=e.target.value;updateCombination()};
 $('focusPick').onchange=e=>pickCombined(+e.target.value);
 $('wigToggle').onclick=()=>openMonitor(state.panel===6?priorMonitor:'wiggers');
 initMonitorDisclosure();initMonitorPins();
}
let priorMonitor='ecg';
const monitorPinKey='cardiacMonitorPins.v1';
const monitorEntries=[
 ['wiggers','wigToggle',6,'Wiggers 图','Wiggers'],
 ['ecg','signals',0,'12 导联','12-lead'],
 ['pv','pressurePanel',2,'压力容积','P–V'],
 ['flow','metricPanel',4,'血流参数','Flow metrics'],
 ['timing','timingPanel',1,'心动时序','Event timing'],
 ['body','nervePanel',3,'全身反应','Body response'],
 ['coronary','perfPanel',5,'冠脉血流','Coronary flow'],
 ['ap','apOnlyToggle',7,'动作电位','Action potentials'],
 ['ion','apToggle',7,'膜电流与离子通道','Membrane currents & channels'],
 ['ec','ecToggle',8,'心室兴奋–收缩耦联','Ventricular E–C coupling']
];
const monitorDefaultPins=monitorEntries.slice(0,4).map(x=>x[0]);
const monitorByKey=new Map(monitorEntries.map(x=>[x[0],x]));
function loadMonitorPins(){
 try{
  const list=JSON.parse(localStorage.getItem(monitorPinKey));
  if(Array.isArray(list)&&list.every(k=>monitorByKey.has(k)))return new Set(list)
 }catch{}
 return new Set(monitorDefaultPins)
}
let monitorPins=loadMonitorPins(),monitorLastArrangement='';
function monitorButton(key){
 const e=monitorByKey.get(key);
 return [6,7,8].includes(e[2])?$(e[1]):$('monitorNav').querySelector('[data-panel="'+e[2]+'"]')
}
function currentMonitorKey(){
 return state.panel===7?(ionUI.on?'ion':'ap'):monitorEntries.find(e=>e[2]===state.panel)?.[0]??'ecg'
}
function openMonitor(key){
 const e=monitorByKey.get(key)??monitorByKey.get('ecg');
 setPanel(e[2],e[2]===7?e[0]==='ion':undefined);
}
function setMonitorPins(next){
 monitorPins=new Set(next);try{localStorage.setItem(monitorPinKey,JSON.stringify([...monitorPins]))}catch{}
 arrangeMonitorNavigation();syncMonitorPins();comboMonitor();resize();invalidate()
}
// Move the same live buttons; preferences change navigation only, never the
// selected physiological beat, 3D model, AP/channel subtype or active panel.
function arrangeMonitorNavigation(){
 const tag=monitorEntries.map(([k])=>+monitorPins.has(k)).join('');
 if(monitorLastArrangement===tag)return;
 monitorLastArrangement=tag;
 const nav=$('monitorNav'),other=$('moreMonitors'),choices=$('monitorChoices');
 other.open=false;
 const controls=monitorEntries.map(([k])=>[k,monitorButton(k)]);
 for(const [key,btn] of controls){
   btn.hidden=false;btn.dataset.monitorKey=key;
   if(monitorPins.has(key))nav.insertBefore(btn,other);else choices.append(btn)
 }
 other.hidden=monitorPins.size===monitorEntries.length;
}
function initMonitorPins(){
 let root=$('hdMonitorPins');
 // Current settings provide this explicit slot. The fallback lets standalone
 // source tests build before the settings-layout patch is merged.
 if(!root){root=document.createElement('div');root.id='hdMonitorPins';$('hdGroupGeneral').append(root)}
 root.classList.add('hdPrefsGroup');
 root.innerHTML='<h3 id="monitorPinsTitle" class="hdGroupTitle"></h3><div class="hdPrefsCard monitorPinsCard"><p id="monitorPinsHelp"></p><div id="monitorPinsList" role="group" aria-labelledby="monitorPinsTitle"></div><button type="button" id="monitorPinsReset"></button></div>';
 const list=$('monitorPinsList');
 for(const [key] of monitorEntries){
  const label=document.createElement('label'),input=document.createElement('input'),title=document.createElement('span');
  label.className='monitorPinRow';input.type='checkbox';input.id='monitorPin_'+key;input.dataset.monitorPin=key;
  input.addEventListener('change',()=>{
   const next=new Set(monitorPins);if(input.checked)next.add(key);else next.delete(key);
   setMonitorPins(next)
  });
  label.append(input,title);list.append(label)
 }
 $('monitorPinsReset').onclick=()=>setMonitorPins(monitorDefaultPins);
 arrangeMonitorNavigation();syncMonitorPins();
 new MutationObserver(()=>{syncMonitorPins();comboMonitor()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
}
function syncMonitorPins(){
 const l=epLang,root=$('hdMonitorPins');
 if(root){
  read('monitorPinsTitle',l('常用监测项目','Pinned monitors'));
  read('monitorPinsHelp',l('勾选显示在前排；未勾选仍可在「其他监测」打开。实验、数据和监测功能不变。','Checked monitors appear up front. Unchecked monitors stay accessible under More. The experiment and all views are unchanged.'));
  for(const [key] of monitorEntries){
   const el=$('monitorPin_'+key);if(!el)continue;
   el.checked=monitorPins.has(key);
   const [, , ,zh,en]=monitorByKey.get(key);writeText(el.nextElementSibling,l(zh,en))
  }
  read('monitorPinsReset',l('恢复默认四项','Restore the four defaults'))
 }
 read('monitorMoreToggle',l('其他监测','More'));
}
function initMonitorDisclosure(){
 const box=$('moreMonitors'),toggle=$('monitorMoreToggle');
 const close=focus=>{
   if(!box.open)return;
   box.open=false;if(focus)toggle.focus({preventScroll:true})
 };
 box.addEventListener('click',e=>{if(e.target.closest('#monitorChoices button'))close(true)});
 box.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&box.open){e.preventDefault();e.stopPropagation();close(true)}
 });
 document.addEventListener('pointerdown',e=>{if(box.open&&!box.contains(e.target))close(false)},true);
 document.addEventListener('focusin',e=>{if(box.open&&!box.contains(e.target))close(false)});
}
function syncMonitorSelection(){
 const key=currentMonitorKey(),on=key==='wiggers',secondary=!monitorPins.has(key),l=epLang;
 if(!on)priorMonitor=key;
 $('monitor').classList.toggle('isWig',on);
 $('monitor').classList.toggle('hasAP',state.panel===7);
 $('moreMonitors').classList.toggle('hasSelection',secondary);
 for(const [k,,,zh,en] of monitorEntries){
  const btn=monitorButton(k);btn.setAttribute('aria-pressed',key===k);
  writeText(btn,l(zh,en));btn.title=l(zh,en)
 }
 $('wigToggle').title=on?l('返回刚才的监测','Return to the previous monitor'):l('查看 Wiggers 心动周期图','Show the Wiggers diagram');
 const [, , ,zh,en]=monitorByKey.get(key);
 read('monitorTitle',on?l('Wiggers 心动周期图','Wiggers diagram'):l(zh,en));
}
function comboMonitor(){
 arrangeMonitorNavigation();syncMonitorSelection();
}


// Screen-space picking uses the same morph attributes and torsion as the vertex
// shader. Only compute the positions when a click ends, never in the frame loop.
function comboHit(e){
 const bounds=hc.getBoundingClientRect(),mx=e.clientX-bounds.left,my=e.clientY-bounds.top;
 const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(organ.matrixWorld);
 const projected=V(),choices=comboCatalog();
 const margin=e.pointerType==='touch'?8:4;
 const sampling=state.panel===7;
 let score=Infinity,result=0,hitObj,hitIndex;
 function candidate(id,d,depth,priority,obj,i){
   if(id>60)id-=40;
   if(!sampling&&!choices.has(id))return;
   if(id===31&&priority===-2)id=25;
   const rank=d+priority+depth;
   if(rank<score){score=rank;result=id;hitObj=obj;hitIndex=i}
 }
 function testObject(obj,group){
   if(!obj.geometry||!obj.visible||!obj.material.visible)return;
   const g=obj.geometry,{position:p,part,vmorph:v,amorph:a}=g.attributes;
   let tag=part?.getX(0)||0;
   const wall=group===surface;
   if(!tag&&!wall)return;
   const u=new Float32Array(p.count*3);
   let loX=Infinity,loY=Infinity,hiX=-Infinity,hiY=-Infinity;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     projected.set(x,y,z);
     if(v&&a){
       const left=range(x+.30*Math.min(0,y),-.095,.355),s=shapeU.value;
       const ve=mix(s.x,s.y,left),at=mix(s.z,s.w,range(x,-.47,.47));
       const shear=.034*(mix(toneU.value.x,toneU.value.y,left)-ve)*clamp(-y*.38)*clamp(Math.hypot(v.getX(i),v.getY(i),v.getZ(i))*14);
       projected.x+=v.getX(i)*ve+a.getX(i)*at+(z-.07)*shear;
       projected.y+=v.getY(i)*ve+a.getY(i)*at;
       projected.z+=v.getZ(i)*ve+a.getZ(i)*at+(-x+.18-.31*y)*shear
     }
     projected.applyMatrix4(matrix);
     const dx=(1+projected.x)*size.w/2-mx,dy=(1-projected.y)*size.h/2-my;
     loX=Math.min(loX,dx);loY=Math.min(loY,dy);hiX=Math.max(hiX,dx);hiY=Math.max(hiY,dy);
     u[3*i]=dx;u[3*i+1]=dy;u[3*i+2]=projected.z;
   }
   if(loX>margin||hiX<-margin||loY>margin||hiY<-margin)return;
   const thin=group===coron||group===elect||group===nerves;
   function check(i,d){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     let id=tag,priority=thin?0:group===cavityG?5:(group===major||group===detachedCavaGroup||group===separatedPulmonaryRoot)?7:10;
     if(wall){
       const ch=g.userData.myocardialChambers[i],axis=x+.3*Math.min(y,0)-.13;
       const septal=ch>=myocardialChamber.RV&&y<0&&y>-2.48&&Math.abs(axis)<.20&&Math.abs(z)<1.15;
       id=septal?6:ch
     }
     if(group===major&&id===16)id=y<1.48?(z<-.7?17:24):16;
     if(tag===31&&y>.34)priority=-2;
     if(group===coron&&z*Math.cos(cameraState.yaw)-x*Math.sin(cameraState.yaw)<-.25)priority+=3;
     if(id===40||id===41)priority=-1;
     candidate(id,d,(u[3*i+2]-.99)*450,priority,obj,i)
   }
   if(thin||sampling)for(let i=0;i<p.count;i++){
      const d=Math.hypot(u[3*i],u[3*i+1]);if(d<margin)check(i,d);
   }
   const idx=g.index?.array;
   if(!idx)return;
   for(let k=0;k<idx.length;k+=3){
     const i=idx[k]*3,j=idx[k+1]*3,l=idx[k+2]*3;
     const s1=u[i]*u[j+1]-u[j]*u[i+1],s2=u[j]*u[l+1]-u[l]*u[j+1],s3=u[l]*u[i+1]-u[i]*u[l+1];
     if((s1>=0&&s2>=0&&s3>=0||s1<=0&&s2<=0&&s3<=0)&&Math.abs(s1+s2+s3)>.00001){
       if(!sampling)check(idx[k],0);
       else for(const v of [i,j,l])check(v/3,Math.hypot(u[v],u[v+1]))
     }
   }
 }
 const filter=sampling?$('apFilter').value:'auto';
 for(const group of sampling?(filter==='wall'?[]:[elect]):[elect,nerves,coron,cavityG,major,detachedCavaGroup,separatedPulmonaryRoot])if(group?.visible)for(const obj of group.children)testObject(obj,group);
 if(filter!=='fiber'&&(sampling?surface.visible:layers.wall)&&score>6){
   testObject(backWall,surface);
   if(frontG.visible&&state.view===0)testObject(frontWall,surface);
   if(cutG.visible)testObject(cutWall,surface)
 }
 if(result){if(sampling)return apPick(result,hitObj,hitIndex);pickCombined(result);return true}
 return false
}


