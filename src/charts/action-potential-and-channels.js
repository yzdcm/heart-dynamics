// Surface and conduction probes refer to mesh coordinates, never screen pixels.
const epLang=(cn,en)=>document.documentElement.lang==='en'?en:cn;
const apColors=['#8cd9ff','#ffb675'];
const apState={keys:['le','re'],custom:[null,null],slot:0,model:null,slow:null,sites:[],cells:[]};
const epSites={
 sa:['窦房结','SA node',{node:saNode,p:SA}],
 av:['房室结','AV node',{node:avNode,p:AV}],
 ra:['右房肌','RA muscle',[-2.10,1.20,.095,.9]],
 la:['左房肌','LA muscle',[1.94,1.29,.095,.9]],
 bridge:['房间传导','Interatrial',{seg:interAtrial,u:interAtrial.knot(3)}],
 his:['希氏束','His bundle',{seg:hisSeg,u:.35}],
 lb:['左束支','Left bundle',{seg:lbSeg,u:lbSeg.knot(2)}],
 rb:['右束支','Right bundle',{seg:rbSeg,u:rbSeg.knot(2)}],
 sp:['间隔浦肯野','Septal Purkinje',{seg:septPF,u:1}],
 lp:['左室浦肯野','LV Purkinje',{seg:arbors[1],u:arbors[1].knot(2)}],
 rp:['右室浦肯野','RV Purkinje',{seg:rightPF,u:.94}],
 sl:['室间隔左侧','Septum · LV',[.4,-1.10,.095,1]],
 sr:['室间隔右侧','Septum · RV',[.14,-1.10,.095,1]],
 le:['左室肌 · 内膜下','LV muscle · endo',[1.81,-1.86,.095,1]],
 lx:['左室肌 · 外膜下','LV muscle · epi',[2.25,-1.86,.095,0]],
 re:['右室肌 · 内膜下','RV muscle · endo',[-1.47,-1.50,.095,1]],
 rx:['右室肌 · 外膜下','RV muscle · epi',[-1.85,-1.50,.095,0]]
};
const apPairs=[
 ['心室肌','Ventricles','le','re'],['结区','Nodes','sa','av'],['心房肌','Atria','ra','la'],['束支','Bundles','lb','rb'],
 ['浦肯野','Purkinje','lp','rp'],['间隔','Septum','sl','sr'],['跨壁','Wall','le','lx']
];
const byPart={1:'ra',2:'la',3:'re',4:'le',5:'lx',6:'sl',7:'le',8:'ra',9:'la',
 40:'sa',41:'av',42:'ra',43:'bridge',44:'his',45:'lb',46:'rb',47:'lp'};
const apColumns=['AT','APD₅₀','APD₉₀','RT₉₀','ERP*'];
const apIndices=['at','d50','d90','rt','erp'];
const apNodes=[];
function meshSite(obj,i){
 const a=obj.geometry.attributes;
 return {obj,i,p:V().fromBufferAttribute(a.position,i).toArray(),right:a.detail.getX(i),left:a.detail.getY(i),chamber:obj.geometry.userData.myocardialChambers[i]}
}
function referenceSite(key){
 const def=epSites[key],pt=def[2];
 if(!Array.isArray(pt))return pt;
  const {position:p,detail:d}=cutWall.geometry.attributes,chambers=cutWall.geometry.userData.myocardialChambers;
  const wanted={ra:myocardialChamber.RA,la:myocardialChamber.LA,sl:myocardialChamber.LV,sr:myocardialChamber.RV,le:myocardialChamber.LV,lx:myocardialChamber.LV,re:myocardialChamber.RV,rx:myocardialChamber.RV}[key];
  let best=Infinity,ix=0;
  for(let i=0;i<p.count;i++){
    if(wanted&&chambers[i]!==wanted)continue;
    const dist=(pt[0]-p.getX(i))**2+(pt[1]-p.getY(i))**2+.13*(pt[3]-d.getX(i)-d.getY(i))**2;
    if(dist<best){best=dist;ix=i}
  }
  return def[2]=meshSite(cutWall,ix)
}
function apCell(m,s){
 if(s.node)return s.node.cell;
 const data=[];
 if(s.seg){
   conductionEP(m,s.seg.kind,s.seg.at(s.u),data);
   return membrane(m,s.seg.kind,data)
 }
 const kind=tissueEP(m,...s.p,clamp(s.left+s.right),data,0,s.chamber);
 return membrane(m,kind,data)
}
function apArm(slot){
 apState.slot=slot;
 const target=$('apTarget').firstElementChild;
 target.textContent=slot?'B':'A';target.style.color=apColors[slot];
 apNodes.forEach((n,i)=>{
  n.box.classList.toggle('armed',slot===i);n.arm.setAttribute('aria-pressed',slot===i)
 })
}
function apSet(slot,key,site=null){
 apState.keys[slot]=key;apState.custom[slot]=site;
 apState.model=null;invalidate()
}
function apPair(pair){
 apSet(0,pair[2]);apSet(1,pair[3]);apArm(0)
}
function apTitle(i){
 const s=apState.sites[i],key=apState.keys[i];
 if(key!=='custom')return epLang(...epSites[key]);
 if(s.seg)return epLang(...epSites[s.seg.tag===47?(s.seg.left?'lp':'rp'):byPart[s.seg.tag]])+' · '+Math.round(s.u*100)+'%';
 const kind=apState.cells[i].kind,l=s.chamber===myocardialChamber.LA||s.chamber===myocardialChamber.LV;
 const k=kind==='atr'?(l?'la':'ra'):kind==='sept'?(l?'sl':'sr'):kind==='epi'?(l?'lx':'rx'):(l?'le':'re');
 return epLang(...epSites[k])+' · '+epLang('取样','sample')
}
function refreshProbes(m){
 const a=apState,lang=document.documentElement.lang;
 if(a.model===m&&a.lang===lang)return;
 prepareEP(m);
 a.model=m;a.lang=lang;
 a.sites=a.keys.map((k,i)=>k==='custom'?a.custom[i]:referenceSite(k));
 a.cells=a.sites.map(s=>apCell(m,s));
 apPairs.forEach((p,i)=>{
   const b=$('apPairs').children[i];b.textContent=epLang(...p);
   b.setAttribute('aria-pressed',a.keys[0]===p[2]&&a.keys[1]===p[3])
 });
 apNodes.forEach(({select,arm,metrics},i)=>{
   const custom=a.keys[i]==='custom'?apTitle(i):'';
   if(select._probesLang!==lang||select._custom!==custom){
     const options=Object.entries(epSites).map(([k,v])=>new Option(epLang(...v),k));
     if(custom)options.push(new Option(custom,'custom'));
     select.replaceChildren(...options);
     select._probesLang=lang;select._custom=custom
   }
   if(select.value!==a.keys[i])select.value=a.keys[i];
   select.title=apTitle(i);
   arm.title=epLang('点击后在心脏上取样','Select, then sample on the heart');
   const c=a.cells[i];
   metrics.forEach((btn,j)=>{
    const value=c[apIndices[j]];
    btn.textContent=String(Math.round(value));
    btn.title=epLang('定位至','Go to ')+apColumns[j]+' · '+value.toFixed(1)+' ms'
   })
 })
}
function apJump(i,j){
 const c=apState.cells[i],t=[c.at,c.at+c.d50,c.rt,c.rt,c.at+c.erp][j];
 apArm(i);seekAt(mod(t,tm.rr)/tm.rr)
}
function apPin(s){
 const pt=s.seg?s.seg.path.getPointAt(s.u).toArray():s.p;
 const q=deformed(pt,s.seg?s.seg.right:s.right||0,s.seg?s.seg.left:s.left||0).applyMatrix4(organ.matrixWorld).project(camera);
 return [(1+q.x)*size.w/2,(1-q.y)*size.h/2]
}
function apMarkers(){
 const points=apState.sites.map(apPin);
 apNodes.forEach(({pin},i)=>{
   const [x,y]=points[i],s=apState.sites[i];
   pin.hidden=!state.labels||x<8||y<8||x>size.w-8||y>size.h-8||
     (s.seg||s.node?!elect.visible:!surface.visible);
   pin.style.transform='translate('+Math.round(x-6)+'px,'+Math.round(y-6)+'px)';
   pin.classList.toggle('flip',i===1);
   pin.title=apTitle(i)
 })
}
function apPick(id,obj,i){
 if(id===40||id===41){apSet(apState.slot,byPart[id]);return true}
 const seg=netSegments.find(entry=>entry[3].obj===obj)?.[3];
 if(!seg&&![cutWall,frontWall,backWall].includes(obj))return false;
 apSet(apState.slot,'custom',seg?{seg,u:Math.floor(i/8)/32}:meshSite(obj,i));
 return true
}
function apNote(){
 const a=apState,kind=a.cells[a.slot].kind;
 if(ionUI.on)return ionNote();
 if(a.keys[0]==='le'&&a.keys[1]==='re')return epLang('左右心室肌均有 0 至 4 期。AT 只代表所选两点，心室最早激动顺序见「心动时序」。点「离子通道」查看各期电流。','Both samples show phases 0–4. AT is local. See Events for first activation in each ventricle, or Ion channels to inspect currents.');
 const text={
  sinus:['窦房结的 4 期自动除极使膜电位接近阈值。0 期主要由钙内流形成，放电早于 P 波。','SA phase 4 approaches threshold. The Ca²⁺ upstroke precedes P onset.'],
  av:['房室结传导缓慢，典型结区细胞呈慢反应。房室传导时间与单细胞动作电位时程不同。','AV nodal cells have a slow Ca²⁺ upstroke. Nodal delay and AP duration are distinct.'],
  atr:['心房肌有快速上升支和较短的平台。两房除极形成 P 波，复极形成的 Ta 波常被 QRS 遮盖。','Atrial muscle has a fast upstroke and a brief plateau. QRS usually obscures Ta.'],
  pf:['浦肯野纤维快速传导，复极可晚于邻近心肌。窦律下，上级冲动先到达，潜在起搏活动受到抑制。','Purkinje recovery may outlast nearby muscle. Sinus impulses suppress latent pacing.'],
  bundle:['左右束支沿室间隔传导至浦肯野网络。可比较两侧的激动时间与局部复极时间。','Bundle branches conduct to the Purkinje network. Compare arrival and recovery times.'],
  his:['希氏束接收房室结传来的兴奋，再分为左右束支。快反应细胞的 0 期以钠内流为主。','The His bundle conducts from the AV node to both branches. Fast upstrokes rely on Na⁺ entry.'],
  sept:['室间隔中部通常从左向右除极。间隔两侧都是心内膜面，复极时序单独估计。','Midseptal activation normally proceeds left to right. Both septal faces border a cavity.'],
  wall:['时程较短不一定较早复极。比较这两点时，同时看 AT 和 APD₉₀：RT₉₀ = AT + APD₉₀。','A shorter duration does not guarantee earlier recovery. Compare local activation and duration: RT₉₀ = AT + APD₉₀.']
 };
 return epLang(...(text[kind]||text.wall))
}
function apPhase(c,u){
 const n=c.phase(u);
 const phase=[['快速除极','Upstroke'],['早期复极','Notch'],['平台','Plateau'],['复极','Recovery'],['静息','Rest']];
 if(n===4&&c.ddr>0)phase[4]=['舒张期','Diastole'];
 if(n===0&&cellProfiles[c.kind].slow)phase[0]=['慢上升支','Slow rise'];
 return n+' · '+epLang(...phase[n])
}

function apFrame(f){
 const {tm:m,t}=f;
 refreshProbes(m);apMarkers();

 const box=chartBox('apTrace');
 for(let i=0;i<2;i++){
   const c=apState.cells[i],u=c.elapsed(t),node=apNodes[i];
   writeText(node.vm,c.voltage(u).toFixed(1)+' mV');
   writeText(node.status,apPhase(c,u));
   node.metrics[4].classList.toggle('apRefr',u<c.erp);
 }
 if(ionUI.on)ionFrame(f);
 if(!box)return;
 const {w,h,g}=box,rr=m.rr,L=33,R=w-9,Y0=9,Y1=h-29,paths=apPaths(apState.cells,w,h);
 const X=v=>mix(L,R,v/rr),Y=v=>mix(Y1,Y0,(v+100)/145);
 const ticks=Y1-Y0<90?[40,0,-90]:[40,0,-40,-90];
 for(const v of ticks){
  line(g,L,Y(v),R,Y(v),v===0?'#496677':'#223747',.9);
  txt(g,L-5,Y(v),v,'#9db6c9','right',10)
 }
 txt(g,2,Y(-23),'mV',muted,'left',10);
 const N=w>400?5:w<265?2:4;
 for(let j=0;j<=N;j++){
   const v=j*rr/N;line(g,X(v),Y0,X(v),Y1,'#243a49',.85);
   txt(g,X(v),h-8,j===N?Math.round(v)+' ms':Math.round(v),muted,j===N?'right':'center',10)
 }
 txt(g,L-4,Y1+10,'ERP*',muted,'right',9);
 for(let i=0;i<2;i++){
   const c=apState.cells[i],col=apColors[i],u=c.elapsed(t),node=apNodes[i];
   const v=c.voltage(u);
   const at=mod(c.at,rr),end=at+c.erp;
   const row=Y1+5+i*5;
   g.fillStyle=col;g.globalAlpha=u<c.erp?.88:.36;
   g.fillRect(X(at),row,X(Math.min(rr,end))-X(at),3);
   if(end>rr)g.fillRect(L,row,X(end-rr)-L,3);
   g.globalAlpha=1;
   g.strokeStyle=col;g.lineWidth=i?1.7:1.9;g.lineJoin='round';g.beginPath();
   g.stroke(paths(c,path=>{
     const n=Math.ceil((R-L)*1.7),peak=mod(at+c.rise,rr);
     // Retain the true onset and peak, even between adjacent samples.
     let prev=0;
     for(let j=0;j<=n;j++){
       const time=rr*j/n;
       if(prev<at&&at<=time)path.lineTo(X(at),Y(c.voltage(0)));
       if(prev<peak&&peak<=time)path.lineTo(X(peak),Y(c.peak));
       path.lineTo(X(time),Y(c.value(time)));prev=time
     }
   }));
   disk(g,X(t),Y(v),3,col);
 }
 line(g,X(t),1,X(t),Y1+13,'#fffde7c7',1.1);
 $('apTrace').setAttribute('aria-valuemax',Math.round(rr));
 $('apTrace').setAttribute('aria-valuenow',Math.round(t));
 const slowing=apState.slow!=null;
 $('apSlow').setAttribute('aria-pressed',slowing);
 read('apSlow',slowing?'退出慢放':'慢放');read('pairedSlow',slowing?'退出慢放':'慢放');
}
function apScrub(e){
 const b=$('apTrace').getBoundingClientRect();
 seekAt((e.clientX-b.left-33)/(b.width-42))
}
function apReset(){
 apPair(apPairs[0]);apState.slow=null;apState.memoPanel=1;ionReset();
}
function apExplain(){
 refreshProbes(tm);
 const rows=apState.cells.map((c,i)=>'<tr><td style="color:'+apColors[i]+'">'+(i?'B · ':'A · ')+apTitle(i)+'</td><td>'+c.vmax.toFixed(1)+'</td><td>'+c.ddr.toFixed(1)+'</td><td>'+c.min.toFixed(0)+'</td></tr>').join('');
 $('apDetails').innerHTML='<table><tr><th>'+epLang('取样','Site')+'</th><th>dV/dt max<br>V/s</th><th>DDR<br>mV/s</th><th>MDP<br>mV</th></tr>'+rows+'</table>';
 $('apHelp').showModal();$('apHelp').querySelector('.article').scrollTop=0;
 drawUpstroke()
}
function drawUpstroke(){
 const box=chartBox('apRise');if(!box)return;
 const {g,w,h}=box,cells=apState.cells;
 const span=cells.some(c=>cellProfiles[c.kind].slow)?16:2;
 const X=t=>39+(w-63)*t/span,Y=v=>10+(40-v)/140*(h-34);
 for(const v of [-90,-60,-30,0,30]){
   line(g,X(0),Y(v),X(span),Y(v),'#2b4156');
   txt(g,31,Y(v),v,muted,'right',10)
 }
 txt(g,6,h-10,'mV');
 for(let j=0;j<=4;j++){
   const t=span*j/4;
   line(g,X(t),Y(40),X(t),Y(-100),'#243b50');
   txt(g,X(t),h-10,j===4?t+' ms':t,muted,'center',11)
 }
 cells.forEach((c,i)=>{
   g.beginPath();g.lineWidth=2;g.strokeStyle=apColors[i];
   g.setLineDash(i?[6,3]:[]);
   for(let j=0;j<=500;j++){const t=span*j/500;g.lineTo(X(t),Y(c.voltage(t)))}
   g.stroke();g.setLineDash([]);
   disk(g,X(c.rise),Y(c.peak),3,apColors[i])
 })
}
function apToggle(){

 if(state.panel===7){setPanel(apState.memoPanel??1);return}
 apState.memoPanel=state.panel;
 const pre=byPart[pickedU.value];
 closeInfo();
 if(comboOn()&&(!layers.electric||!layers.wall)){
   layers.electric=layers.wall=true;updateCombination()
 }
 if(state.view===0){state.view=1;layerControls()}
 if(state.mode===3)apPair(apPairs[1]);
 if(pre){apSet(0,pre);apArm(0)}
 setPanel(7)
}
function apPanelMode(p){
 const active=p===7;

 if(state.mode===3)showSystem();
 if(active&&!ionUI.on)ionMode(true);
 if(!active&&ionUI.on)ionMode(false);
 $('monitor').classList.toggle('isAP',active);
 $('apToggle').setAttribute('aria-pressed',active);
 read('apToggle',active?'返回':'动作电位');
 $('apPins').hidden=$('apTarget').hidden=!active;
 if(!active&&apState.slow!=null){
   state.speed=apState.slow;apState.slow=null;choose('[data-speed]','speed',state.speed)
 }
}
function initEP(){
 initIon();

 new ResizeObserver(()=>{if($('apHelp').open)drawUpstroke()}).observe($('apRise'));
 $('apToggle').onclick=apToggle;
 const plot=$('apTrace');
 plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);apScrub(e)};
 plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))apScrub(e)};
 plot.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.stopPropagation();e.preventDefault();fineStep(e.key==='ArrowLeft'?-1:1)
  }
 };
 $('apPlus').onclick=()=>fineStep(1);$('apMinus').onclick=()=>fineStep(-1);
 $('apSlow').onclick=()=>{
   if(state.loop>=0)cancelRange();
   if(apState.slow!=null){state.speed=apState.slow;apState.slow=null}
   else{apState.slow=state.speed;state.speed=.02;setRunning(true)}
   choose('[data-speed]','speed',state.speed);invalidate()
 };
 $('apExplain').onclick=apExplain;
 for(const pair of apPairs){
  const btn=document.createElement('button');
  btn.onclick=()=>apPair(pair);$('apPairs').append(btn)
 }
 $('apTable').innerHTML='<span>ms</span>'+apColumns.map(k=>'<span>'+k+'</span>').join('');
 for(let i=0;i<2;i++){
   const id=i?'B':'A',box=document.createElement('div'),pin=document.createElement('div');
   box.style.setProperty('--probe',apColors[i]);box.className='apProbe';
   box.innerHTML='<div class="apSelect"><button>'+id+'</button><select aria-label="'+id+'"></select></div><div class="apStats"><b></b><span></span></div>';
   $('apSites').append(box);
   pin.className='apMarker'+(i?' flip':'');pin.style.setProperty('--probe',apColors[i]);
   pin.innerHTML='<b>'+id+'</b>';$('apPins').append(pin);
   const arm=box.querySelector('button'),select=box.querySelector('select'),metrics=[];
   box.onclick=()=>{apArm(i);invalidate()};
   select.onchange=()=>{apSet(i,select.value);apArm(i)};
   $('apTable').insertAdjacentHTML('beforeend','<b style="--probe:'+apColors[i]+'">'+id+'</b>');
   for(let j=0;j<5;j++){
     const button=document.createElement('button');
     button.onclick=()=>apJump(i,j);$('apTable').append(button);metrics.push(button)
   }
   apNodes.push({box,pin,arm,select,metrics,vm:box.querySelector('b'),status:box.querySelector('span')})
 }
 apReset()
}


const ionUI={on:false,detail:false,sim:[],key:null,follow:true,zoom:false,aligned:false,permeability:false,renderKey:'',slow:null};
const ionInfo={
 na:['I_Na','快钠','Fast Na⁺','#64d4ff','Na⁺','Naᵥ1.5',
 '快反应细胞的 0 期由 Na⁺ 快速内流主导。通道随后失活，复极后才逐渐恢复可用。点「0 期放大」观察上升支。',
 'Fast Na⁺ entry drives phase 0. Channels inactivate, then regain availability with repolarization. Zoom in to resolve the spike.'],
 cal:['I_Ca,L','L 型钙','L-type Ca²⁺','#ffa67d','Ca²⁺','Caᵥ1.2 / 1.3',
 '工作心肌的 L 型钙内流参与维持平台，并触发肌浆网释钙。窦房结中央和典型房室结细胞的 0 期主要由它驱动。',
 'L-type Ca²⁺ entry sustains the muscle plateau and triggers Ca²⁺ release. It drives the upstroke in central SA and typical AV nodal cells.'],
 cat:['I_Ca,T','T 型钙','T-type Ca²⁺','#ffcf89','Ca²⁺','Caᵥ3',
 'T 型钙通道在较负的电位下即可激活，短暂的 Ca²⁺ 内流参与结区舒张期除极。与 L 型钙通道比较其开放时机。',
 'T-type Ca²⁺ channels activate at more negative potentials. Brief Ca²⁺ entry contributes to nodal diastolic depolarization.'],
 to:['I_to,f','快速瞬时外向钾','Fast transient K⁺','#cba3ff','K⁺','Kᵥ4.3',
 'Kv4.3 与 KChIP2 组成的通道可在开放前失活。点通道图比较预开放闭合、导通与失活。瞬时 K⁺ 外流参与 1 期早期复极。',
 'Kv4.3 with KChIP2 can inactivate before opening. Select the diagram to compare closed, conducting and inactivated states.'],
 kur:['I_Kur','超快速延迟整流钾','Ultra-rapid K⁺','#a1c0ff','K⁺','Kᵥ1.5',
 '超快速延迟整流钾电流是人心房工作肌的重要特征之一，参与早期复极并影响平台形态。',
 'Ultrarapid delayed rectifier K⁺ current contributes to early repolarization and shapes the human atrial plateau.'],
 kr:['I_Kr','快速延迟整流钾','Rapid K⁺','#67e6d1','K⁺','Kᵥ11.1 · hERG',
 '快速延迟整流钾通道在去极化时激活，也会迅速失活。复极时从失活中恢复，K⁺ 外流增强，促进 3 期复极。',
 'Rapid delayed rectifiers activate and inactivate on depolarization. Recovery from inactivation boosts outward K⁺ current in phase 3.'],
 ks:['I_Ks','缓慢延迟整流钾','Slow K⁺','#b6e48b','K⁺','Kᵥ7.1 / KCNE1',
 '缓慢延迟整流钾通道在平台期逐渐激活，参与复极。增强交感活动可增加这一外向电流。',
 'Slow delayed rectifiers activate gradually during the plateau and contribute to repolarization. Sympathetic stimulation enhances this current.'],
 k1:['I_K1','内向整流钾','Inward rectifier','#72dcad','K⁺','Kir2',
 '内向整流描述电流与电压的关系。复极末期仍可有 K⁺ 外流。接近钾平衡电位时，即使通透性很高，净电流也会减小。',
 'Inward rectification still allows K⁺ efflux late in phase 3. Near the K⁺ equilibrium potential, high permeability can coexist with little current.'],
 f:['I_f','起搏电流','Pacemaker','#e0b0ff','Na⁺ / K⁺','HCN',
 'HCN 通道受超极化激活，可同时通过 Na⁺ 和 K⁺。当舒张期膜电位低于混合反转电位时，Na⁺ 内流超过 K⁺ 外流，净内向电流促进 4 期除极。',
 'Hyperpolarization activates HCN channels. At diastolic potentials below reversal, Na⁺ influx exceeds K⁺ efflux, producing a net inward current that supports phase 4.'],
 ach:['I_K,ACh','乙酰胆碱敏感钾','ACh-sensitive K⁺','#e8d67f','K⁺','GIRK · Kir3',
 '在手动实验的「自主神经」中增强迷走活动。乙酰胆碱通过 M₂ 受体促进结区和心房的 GIRK 通道开放。此处仅显示超过静息水平的增量。',
 'Increase vagal drive under Manual → Autonomic. Acetylcholine promotes GIRK opening via M₂ receptors in nodes and atria. This trace shows only the increment above rest.']
};
const ionTag=k=>{const parts=ionInfo[k][0].split('_');return parts[0]+'<sub>'+parts[1]+'</sub>'};
const ionLabel=k=>epLang(ionInfo[k][1],ionInfo[k][2]);
function ionSimulations(){
 if(ionUI.sim.some((s,i)=>s.c!==apState.cells[i])||!ionUI.sim.length){
   ionUI.sim=apState.cells.map(c=>ionSim(c,apState.model))
 }
 return ionUI.sim
}
function ionFocus(t){
 const slot=apState.slot,s=ionSimulations()[slot],c=s.c,u=c.elapsed(t),phase=c.phase(u);
 const def=[cellProfiles[c.kind].slow?'cal':'na','to','cal',u>c.d90&&s.rows.k1?'k1':'kr',s.rows.f?'f':'k1'][phase];
 const k=ionUI.follow||!s.rows[ionUI.key]?def:ionUI.key;
 return {s,c,k,u,phase,slot}
}
function ionNote(){
 const {k}=ionFocus(mod(state.clock)*tm.rr);
 if(k==='to')return epLang('短暂的 K⁺ 外流参与 1 期早期复极。','Brief K⁺ efflux contributes to early repolarization in phase 1.');
 return epLang(ionInfo[k][6],ionInfo[k][7])
}
function ionReset(){
 if(ionUI.on)ionMode(false);
 Object.assign(ionUI,{sim:[],key:null,follow:true,zoom:false,aligned:false,permeability:false,renderKey:'',slow:null})
}
function ionRestoreSpeed(){
 if(ionUI.slow!=null){
   state.speed=ionUI.slow;ionUI.slow=null;
   choose('[data-speed]','speed',state.speed)
 }
}
function ionMode(on){
 if(on&&apState.slow!=null){
   state.speed=apState.slow;apState.slow=null;choose('[data-speed]','speed',state.speed)
 }
 if(!on)ionRestoreSpeed();
 ionUI.on=on;ionUI.renderKey='';ionUI.zoom=false;
 $('ionPanel').hidden=!on;
 $('monitor').classList.toggle('isIon',on);
 document.querySelector('main').classList.toggle('ionWide',on);
 const parent=on?$('pairedAP'):$('apPanel'),anchor=on?$('pairedFoot'):document.querySelector('.apActions');
 if(!on&&apState.slow!=null){state.speed=apState.slow;apState.slow=null;choose('[data-speed]','speed',state.speed)}
 parent.insertBefore($('apTrace').parentElement,anchor);parent.insertBefore($('apTable'),anchor);
 read('apToggle','返回');
 read('monitorTitle',on?'电位与通道':'动作电位');
 $('apPanel').scrollTop=0;
 resize();invalidate()
}
// Caption, mechanistic interpretation and sources for the pinned channel.
const gateGuide={
 to:['Kv4.3 · KChIP2','闭合态失活','Closed-state inactivation',
 '用 Kv4.3–KChIP2 示意快速瞬时外向钾电流 I<sub>to,f</sub>。KChIP2 与胞内 N 端相互作用。预开放的闭合通道可以直接失活，无须先导通。模型也保留开放后进入失活的途径。失活后须先恢复可用性，才可再次激活。图中的内门收拢代表非导通构象。具体构象主要参考 Kv4.2 的结构研究，不能由电流反推某个 Kv4.3 分子的路径。未单独模拟慢恢复成分。',
 'Kv4.3 with KChIP2 represents fast transient outward current. KChIP2 interacts with the cytoplasmic N-terminus. A pre-open closed channel can inactivate before conducting. The model also allows inactivation after opening. Channels must recover before reactivation. The inner gate is schematic, informed by Kv4.2 structures. A macroscopic trace cannot resolve individual Kv4.3 paths. The slow component is omitted.',
 ['Kv4.3 / KChIP2','https://pmc.ncbi.nlm.nih.gov/articles/PMC1665034/'],['Kv4.2 / KChIP2','https://pmc.ncbi.nlm.nih.gov/articles/PMC9271590/']],
 na:['Naᵥ1.5 · IFM','快速失活','Fast inactivation',
 '去极化激活快钠通道。胞内 III–IV 连接区的 IFM 基序结合孔道侧方的受体位点，通过变构作用促进通道不导通。复极有利于恢复。图中 IFM 位于侧面，未把该基序画成进入中央孔道的塞子。模型仅计算快速失活。',
 'Depolarization activates cardiac sodium channels. The IFM motif on the cytoplasmic III–IV linker docks in a lateral receptor pocket, allosterically favoring a nonconducting pore. Repolarization favors recovery. Only fast inactivation is modeled.',
 ['Naᵥ1.5','https://pmc.ncbi.nlm.nih.gov/articles/PMC12107192/']],
 cal:['Caᵥ1.2 / 1.3 · CaM','电压与钙依赖性失活','Voltage and Ca²⁺ feedback',
 'L 型钙通道包含电压依赖性失活和钙依赖性失活。胞内钙调蛋白 CaM 感受局部钙变化。模型用内向驱动力和电压门控产生的局部钙输入代理量驱动第二个可用度变量。CaM 的亮度表示反馈强弱。没有求解实际局部钙浓度、肌浆网释钙或结合位点。',
 'L-type availability includes voltage-dependent and calcium-dependent components. Calmodulin (CaM) senses local Ca²⁺. In this model, voltage-gated inward drive serves as a proxy for the local Ca²⁺ stimulus. CaM brightness indicates feedback strength. Local concentration, SR release and binding sites are unresolved.',
 ['Caᵥ1.2 / CaM','https://pubmed.ncbi.nlm.nih.gov/37047381/']],
 cat:['Caᵥ3','低阈值激活','Low-threshold activation',
 'T 型钙通道在较负电位就能激活，随去极化迅速失活，较负电位促进恢复。这里用电压依赖的可用度表示失活，不指定分子结构的运动轨迹。',
 'T-type channels activate at relatively negative voltages, inactivate rapidly and recover at negative potentials. Voltage-dependent availability represents inactivation without prescribing a molecular trajectory.',
 ['Caᵥ3','https://pmc.ncbi.nlm.nih.gov/articles/PMC13377093/']],
 kr:['Kᵥ11.1 · hERG','选择性滤器失活','Filter inactivation',
 'hERG 激活相对慢，去极化时可迅速发生与选择性滤器相关的失活。复极时失活恢复可快于去激活，因而出现明显的外向尾电流。图中胞外侧滤器的色变表示可用度，胞内侧单独表示激活门。',
 'hERG activation is relatively slow. Depolarization rapidly favors inactivation involving the selectivity filter. During repolarization, recovery can outpace deactivation, allowing a prominent outward tail current. The outer filter and inner activation gate are shown separately.',
 ['hERG','https://pubmed.ncbi.nlm.nih.gov/39209832/']],
 ks:['Kᵥ7.1 · KCNE1','缓慢激活','Slow activation',
 'KCNQ1 与辅助亚基 KCNE1 共同构成典型心肌慢延迟整流钾通道。去极化时缓慢激活，随复极去激活。模型采用两个等效激活因子，未设置独立的快速失活过程。',
 'KCNQ1 and KCNE1 support the cardiac slow delayed rectifier. Activation develops slowly during depolarization and reverses during repolarization. Two effective activation factors are used without a separate fast inactivation gate.',
 ['IKs','https://pubmed.ncbi.nlm.nih.gov/27261821/']],
 kur:['Kᵥ1.5','快速激活 · 慢失活','Fast activation, slow inactivation',
 '人心房肌中的 Kv1.5 快速激活，持续去极化时可逐渐失活。模型采用两个时间尺度的失活变量，两者都远慢于激活。单次动作电位中外流减弱还与去激活、驱动力减小有关。',
 'Atrial Kv1.5 activates rapidly. Two availability factors represent inactivation during prolonged depolarization. Both change much more slowly than activation. Deactivation and reduced driving force also decrease outward current during a beat.',
 ['Kv1.5','https://pubmed.ncbi.nlm.nih.gov/9815079/'],['IKur · kinetics','https://pmc.ncbi.nlm.nih.gov/articles/PMC5425383/']],
 k1:['Kir2.x','电压依赖性阻滞','Voltage-dependent block',
 '胞内 Mg²⁺ 和多胺（PA）可阻滞通道，使较正电位下的外向电流减小。电位变负可解除阻滞。模型合并两种阻滞作用。图中游离阻滞物与通道蛋白分离。接近钾反转电位时，即使阻滞解除，净流量也很小。',
 'Intracellular Mg²⁺ and polyamines (PA) suppress outward current at positive potentials. Negative voltages relieve block. Their combined effect is modeled. Near K⁺ reversal, net flux can be small even with substantial relief of block.',
 ['Kir2.1','https://pubmed.ncbi.nlm.nih.gov/38683369/']],
 f:['HCN · cAMP','超极化激活','Hyperpolarization gating',
 'HCN 受超极化激活，去极化时去激活。胞内环核苷酸结合域（CNBD）结合 cAMP 后，激活曲线向较正电位偏移。模型用神经驱动近似激活电压的偏移，未计算实际 cAMP 浓度。分别画出 Na⁺ 和 K⁺ 的通量，净电流取两者的代数和。',
 'Hyperpolarization activates HCN, and depolarization deactivates it. cAMP binding at the cyclic nucleotide-binding domain (CNBD) shifts activation toward more positive voltages. Autonomic drive approximates a cAMP-related shift in activation voltage. Na⁺ and K⁺ fluxes are drawn separately. Their algebraic sum gives net current.',
 ['HCN','https://pubmed.ncbi.nlm.nih.gov/35125083/']],
 ach:['GIRK · Gβγ','受体调控与整流','Receptor gating and block',
 '乙酰胆碱激活 M₂ 受体，经 Gβγ 促进 GIRK 开放。图中 Gβγ 位于胞内侧。孔内的多胺（PA）代表内向整流相关的阻滞。这里只计算高于参考迷走张力的增量。零增量无法判断实际通道是否关闭。模型不解析 G 蛋白反应动力学。',
 'M₂ receptor signaling promotes GIRK opening through Gβγ. The diagram separates cytoplasmic Gβγ from the pore block associated with polyamines (PA). This track only shows the increment above reference vagal tone. Zero increment provides no information about resting channel closure. G-protein kinetics are omitted.',
 ['M₂ / Gβγ','https://pubmed.ncbi.nlm.nih.gov/17684011/'],['Kir3.1 / Kir3.4','https://pubmed.ncbi.nlm.nih.gov/16109731/']]
};
function dominantGate(k,d){
 if(k==='ach'&&!d.drive)return 'base';
 if(k==='ach')return d.block>d.open?'block':'open';
 const a={open:d.open,inact:d.inact,block:d.block,pre:d.pre,shut:d.shut};
 return Object.keys(a).reduce((x,y)=>a[y]>a[x]?y:x)
}
const gateRecovering=d=>d.change<-.0001&&d.inact<.90;
const nearZero=j=>Math.abs(j)<.0005;
function gatePercent(x){
 if(x>0&&x<.0005)return '<0.1%';
 if(x<1&&x>.9995)return '>99.9%';
 return (x*100).toFixed(1)+'%'
}
function ionStatus(k,d){
 const id=dominantGate(k,d),l=epLang;
 if(id==='base')return l('无增量','No Δ');
 if(k==='ach')return id==='block'?l('Δ 阻滞','Δ block'):l('Δ 导通','Δ open');
 if(id==='block')return l('阻滞','Block');
 if(id==='pre')return l('预开放','Pre');
 if(id==='inact')return gateRecovering(d)?l('恢复中','Recov.'):l('失活','Inact.');
 if(id==='open')return k==='k1'?l('解阻','Free'):l('导通','Open');
 return l('闭合','Closed')
}
function overviewState(k,d){
 if(dominantGate(k,d)==='pre')return epLang('闭合','Closed');
 return ionStatus(k,d)
}
function classicPore(ctx,d,f){
 const box=chartBox('ionPore');if(!box)return;
 const {w,h,g}=box,{c,u,k}=ctx;
 const col=ionInfo[k][3],cx=w*.5,cy=h*.51;
 const half=clamp(h*.135,9,19),id=dominantGate(k,d),mixed=k==='f';
 const shut=id==='shut'||id==='pre',block=id==='block',inactive=id==='inact';
 const gap=block?5:inactive?2:shut?.6:6+7*Math.sqrt(d.open);
 const outside=cy-half,inside=cy+half;
 const grad=g.createLinearGradient(0,0,0,h);
 grad.addColorStop(0,'#0b1b2a');grad.addColorStop(.51,'#132839');grad.addColorStop(1,'#0d2330');g.fillStyle=grad;g.fillRect(0,0,w,h);
 g.fillStyle='#254359';g.fillRect(0,outside+1,w,2*half-2);
 for(let x=4;x<w;x+=8){
   if(Math.abs(x-cx)<gap+17)continue;
   for(const sign of [-1,1]){
     const y=cy+half*sign;
     line(g,x-1,y,x-2,cy+sign*1.4,'#6e8899',1);
     line(g,x+1,y,x+2,cy+sign*1.4,'#6e8899',1);
     disk(g,x,y,3.1,'#48728b');disk(g,x-.6,y-.65,1.85,'#86afc5')
   }
 }
 g.fillStyle='#102333';g.fillRect(cx-gap-13,outside-2,gap*2+26,half*2+4);
 const q=outside-6,b=inside+6;
 for(const sign of [-1,1]){
   g.save();g.translate(cx,0);g.scale(sign,1);
   const protein=g.createLinearGradient(gap,0,gap+20,0);
   protein.addColorStop(0,col);protein.addColorStop(.27,col+'b8');protein.addColorStop(1,col+'47');
   g.strokeStyle=col;g.lineWidth=1;g.fillStyle=protein;g.beginPath();
   g.moveTo(gap+6,q);g.bezierCurveTo(gap+2,q+3,gap,cy-6,gap,cy);
   g.bezierCurveTo(gap,cy+5,gap+3,b,gap+7,b);
   g.bezierCurveTo(gap+25,b+2,gap+18,cy+5,gap+18,cy);
   g.bezierCurveTo(gap+18,cy-9,gap+25,q-4,gap+6,q);
   g.fill();g.stroke();g.restore()
 }
 // The central pore represents a typical state. Minority flux gets its own path.
 const warm='#ffac83';
 if(inactive){
   const y=k==='kr'?outside+3:k==='na'?inside:cy;
   for(const side of [-1,1]){
     const x=cx+side*gap;
     line(g,x+side*8,y+(k==='to'?-6:0),cx,y,warm,4)
   }
   if(k==='na')line(g,cx+8,b+2,cx+17,b-4,warm,3);
 }else if(block){
   disk(g,cx,cy+3,5.5,warm);disk(g,cx-1,cy+1,2,'#ffdfb2')
 }else if(shut)line(g,cx-6,cy,cx+6,cy,col,3);
 if(id==='base'){
   g.fillStyle='#102333';g.fillRect(cx-30,q-3,60,b-q+6);
   txt(g,cx,cy,epLang('无增量','No Δ'),'#a7c2d3','center',11)
 }
 const flowX=id==='open'?cx:cx+Math.min(44,w*.26);
 if(id!=='open'&&(!nearZero(d.current)||(mixed&&d.p>.0005))){
   // Isolate ensemble arrows so they never appear to cross bare lipid.
   g.fillStyle='#102333';g.fillRect(flowX-14,q-4,28,b-q+8);
   for(const sign of [-1,1])line(g,flowX+14*sign,q-4,flowX+14*sign,b+4,'#405e74',1);
   txt(g,flowX,Math.max(22,q-12),epLang('群体','Flux'),'#adcadc','center',9)
 }
 txt(g,7,11,epLang('细胞外','Outside'),'#a7c2d3','left',11);
 txt(g,7,h-10,epLang('细胞内','Inside'),'#a7c2d3','left',11);

 txt(g,w-7,h-10,epLang('单搏详解 ↗','Review ↗'),col,'right',10,580);
 function flux(x,current,color,token,shift){
   const inward=current<0;
   const show=!nearZero(current);
   const y0=inward?outside-9:inside+9,y1=inward?inside+9:outside-9;
   if(show){
     line(g,x,y0,x,y1,color+'ba',1.3);
     line(g,x-3.3,y1+(inward?-5:5),x,y1,color,1.5);
     line(g,x+3.3,y1+(inward?-5:5),x,y1,color,1.5);
     const time=state.clock*c.rr,pace=state.speed<=.003?.8:state.speed<.1?8:350;
     for(let i=0;i<2;i++){
       const r=mod(time/pace+shift+i*.5);
       disk(g,x,mix(y0,y1,r),clamp(2+Math.abs(current)*2,2,4),color)
     }
   }
   const label=token+(show?(inward?' ↓':' ↑'):'');
   txt(g,mixed?(shift?w-6:cx+1):w-6,11,label,color,mixed&&!shift?'left':'right',11,650)
 }
 if(mixed){
   flux(flowX-Math.max(3,gap*.42),d.p*.25*ionGHK(c.voltage(u),'Na')/ionScale.f,'#74ceff','Na⁺',0);
   flux(flowX+Math.max(3,gap*.42),d.p*ionGHK(c.voltage(u),'K')/ionScale.f,'#86efba','K⁺',.24)
 }else flux(flowX,d.current,col,ionInfo[k][4],.16)
}

function drawIonPore(ctx,d,f,target='ionPore'){
 if(target==='ionPore'&&!ionUI.detail)return classicPore(ctx,d,f);
 const box=chartBox(target);if(!box)return;
 const {g,w,h}=box,{c,k,u}=ctx,large=target!=='ionPore',l=epLang;
 const id=dominantGate(k,d),col=ionInfo[k][3],warm='#ffae7f',cool='#82e5cc';
 const kir=k==='ach'||k==='k1',filter=k==='kr'&&id==='inact';
 const passing=id==='open',inner=passing||id==='block'||filter;
 const lane=large?88:Math.max(45,Math.min(63,w*.24));
 const W=w-lane,cx=W*.50,cy=h*.49;
 const s=Math.min((W-8)/140,(h-15)/68,large?2.65:1.68);
 const head=large?13:10,ink='#adcadc';
 const gradient=g.createLinearGradient(0,0,0,h);
 gradient.addColorStop(0,'#0e2435');gradient.addColorStop(.52,'#102032');gradient.addColorStop(1,'#0b1c29');
 g.fillStyle=gradient;g.fillRect(0,0,w,h);
 {
 g.save();g.translate(cx,cy);g.scale(s,s);
 function capsule(x,y,width,height,angle,light,dark){
   g.save();g.translate(x,y);g.rotate(angle);
   const gr=g.createLinearGradient(-width/2,0,width/2,0);
   gr.addColorStop(0,dark);gr.addColorStop(.38,light);gr.addColorStop(1,dark);
   g.beginPath();g.roundRect(-width/2,-height/2,width,height,width/2);
   g.fillStyle=gr;g.fill();g.lineWidth=.65;g.strokeStyle=light;g.stroke();g.restore()
 }
 const edge=W/s/2;
 g.fillStyle='#1d384d';g.fillRect(-edge,-13,edge*2,26);
 for(const side of [-1,1]){
   g.save();g.scale(side,1);
   for(let x=34;x<edge-1;x+=5.6)for(const sign of [-1,1]){
     line(g,x-1,12*sign,x-1.5,1*sign,'#55758b',1.15);
     line(g,x+1,12*sign,x+.7,1*sign,'#55758b',1.15);
     disk(g,x,13*sign,2.36,'#55839c');disk(g,x-.45,12.55*sign,1.23,'#94bfd0')
   }
   if(id==='base'){g.restore();continue}
   g.fillStyle='#091b2b';g.fillRect(0,-14,31,28);
   // Each visible side is a stylized cut through the channel, not a subunit count.
   if(!kir){
     const shift=k==='f'?1-d.a:(k==='to'?d.pre+d.open+d.inact:d.a);
     capsule(25,0,9,34,-.15,col+'99','#223f59');
     capsule(22,6-12*shift,6,27,.09,col,'#344e69');
     for(let i=0;i<3;i++)disk(g,22+(i-1)*.55,6-12*shift+(i-1)*6,1.2,'#fff2bf')
   }else capsule(22,1,12,37,-.13,col,'#21475a');
   capsule(15,-9,8,19,-.55,col,'#2f4a63');
   // Highlight the pore wall itself. No shared movable inactivation body.
   const angle=inner?-.05:id==='pre'?.36:.48;
   const inactive=id==='inact'&&!filter;
   capsule(inner?13:id==='pre'?8:9,5,9,31,angle,inactive?warm:col,inactive?'#784454':'#2c415a');
   capsule(filter?2.6:7.2,-11,5.2,11,filter?.05:-.12,filter?warm:'#b9eef4','#477281');
   if(k==='ks')capsule(33,0,6,38,-.08,cool,'#246865');
   if(kir) capsule(17,21,15,14,.33,col,'#21475a');
   if(k==='f')capsule(19,23,16,12,-.34,'#bda6ef','#4e4075');
   g.restore()
 }
 if(k==='to'){
   // A fixed off-axis N-terminal interaction, never a moving pore blocker.
   line(g,-20,12,-27,22,'#bca7ec',2);
   capsule(-30,22,19,13,-.12,cool,'#295361');
   capsule(-26,19,13,4,-.3,'#e6d4ff','#675193')
 }else if(k==='na'){
   const z=16+11*(1-d.inact);
   line(g,23,12,z+4,18+5*(1-d.inact),'#e9aa89',1.8);
   capsule(z,18+5*(1-d.inact),13,6,-.36,warm,'#8a4f5c')
 }else if(k==='cal'){
   line(g,-17,12,-25,21,'#9cdad9',1.8);
   for(const x of [-28,-20])disk(g,x,22,5.1,mixColorCa(d.ca));
   line(g,-27,22,-20,22,cool,1.8)
 }else if(id==='block'){
   // A free intracellular blocker, not attached to the pore wall.
   capsule(0,7,7,16,.08,warm,'#9b5b45')
 }
 if(k==='ach'&&id!=='base'){
   capsule(-31,19,14,11,-.2,cool,'#206758');capsule(-37,24,9,6,.35,cool,'#206758')
 }
 g.restore();
 function mixColorCa(av){return 'rgba(112,240,206,'+(.35+.65*(1-av))+')'}
 if(id==='base'){
   g.fillStyle='#102332';g.fillRect(cx-32*s,cy-15*s,64*s,30*s);
   g.save();g.strokeStyle='#638395';g.setLineDash([4,4]);g.strokeRect(cx-32*s,cy-15*s,64*s,30*s);g.restore();
   txt(g,cx,cy,l('无增量','No Δ'),ink,'center',head+2,550)
 }
 const tag={to:'KChIP2',cal:'CaM',na:'IFM',k1:id==='block'?'Mg²⁺ / PA':'',ach:id==='base'?'':'Gβγ',ks:'KCNE1',kr:l('滤器','Filter'),f:'CNBD'}[k];
 if(k==='ach'&&id==='block'){
   line(g,cx+3*s,cy+7*s,W-14,cy+21*s,'#b2cddb98',.85);
   txt(g,W-5,cy+21*s-3,'PA',warm,'right',head,600)
 }
 const left=['to','cal','ach','f'].includes(k);
 if(tag){
   const x=cx+(left?-1:1)*s*(k==='k1'?4:k==='na'?16+11*(1-d.inact):k==='kr'?7:k==='f'?19:k==='cal'?24:k==='ks'?33:29);
   const y=cy+s*(k==='kr'?-11:k==='ks'?6:k==='k1'?7:20);
   const tx=left?5:W-5,ty=k==='kr'?Math.max(23,cy-23*s):Math.min(h-18,cy+22*s);
   line(g,x,y,tx+(left?10:-10),ty+4,'#b2cddb98',.85);
   txt(g,tx,ty-2,tag,['na','k1'].includes(k)||filter?warm:cool,left?'left':'right',head,600)
 }
 txt(g,5,9,l('胞外','Outside'),ink,'left',head);
 txt(g,W-5,9,k==='ach'?l('增量','Added Δ'):l('主要状态','Dominant'),col,'right',head,600);
 txt(g,5,h-9,l('胞内','Inside'),ink,'left',head);
 txt(g,W-4,h-9,ionInfo[k][5],col,'right',head,620);
 }
 // The separate flux lane is a population sum. A minority of conducting
 // channels can carry net current even when the most common state is closed.
 line(g,W,4,W,h-4,'#304c61');
 txt(g,W+lane/2,10,l('群体通量',large?'Total flux':'Flux'),ink,'center',head);
 function flux(x,j,color,token){
   const moving=!nearZero(j),dy=Math.min(h*.23,large?55:26);
   const a=cy+(j<0?-dy:dy),b=cy*2-a,sign=j<0?-1:1;
   if(moving){
     line(g,x,a,x,b,color+'99',1.6);
     for(const r of [-1,1])line(g,x,b,x+r*4,b+6*sign,color,1.7);
     const phase=mod((u/(state.speed<.01?.85:state.speed<.1?9:260)));
     disk(g,x,mix(a,b,phase),2.25+1.7*clamp(Math.abs(j)),color)
   }else line(g,x-4,cy,x+4,cy,ink,1.6);
   txt(g,x,h-10,token,color,'center',head,600)
 }
 if(k==='f'){
   flux(W+lane*.26,d.p*.25*ionGHK(c.voltage(u),'Na')/ionScale.f,'#74ceff','Na⁺');
   flux(W+lane*.75,d.p*ionGHK(c.voltage(u),'K')/ionScale.f,'#86efba','K⁺')
 }else flux(W+lane/2,d.current,col,ionInfo[k][4])
}
function gateRows(k,d){
 const l=epLang,cyan='#77e8d0',gray='#99bbd4',orange='#ffb48c',purple='#c4a8fc';
 if(k==='ach')return [[l('迷走增量','Vagal drive Δ'),d.drive,gray],[l('解除阻滞因子','Unblocked factor'),d.a,purple],[l('有效导通增量','Conducting Δ'),d.open,cyan]];
 if(k==='cal')return [[l('电压激活','Activation'),d.a,gray],[l('电压可用度','VDI availability'),d.h,orange],[l('钙反馈可用度','CDI availability'),d.ca,purple],[l('有效导通','Conducting'),d.open,cyan]];
 if(k==='k1')return [[l('解除阻滞','Unblocked'),d.open,cyan],[l('受阻滞','Blocked'),d.block,orange]];
 const rows=[[l(k==='to'?'静息闭合':'闭合','Closed'),d.shut,gray]];
 if(k==='to')rows.push([l('预开放闭合','Pre-open closed'),d.pre,purple]);
 rows.push([l('导通','Conducting'),d.open,cyan]);
 if(!['ks','f'].includes(k))rows.push([l('失活','Inactivated'),d.inact,orange]);
 return rows
}
function gateTitle(k,d){
 const id=dominantGate(k,d);
 if(id==='pre')return epLang('预开放闭合','Pre-open closed');
 if(id==='base')return epLang('无额外驱动','No added drive');
 if(id==='inact'&&gateRecovering(d))return epLang('失活恢复中','Recovering');
 if(id==='inact')return epLang('失活','Inactivated');
 if(k==='ach')return ionStatus(k,d);
 if(id==='block')return epLang('受阻滞','Blocked');
 if(id==='open'&&k==='k1')return epLang('解除阻滞','Unblocked');
 return ionStatus(k,d)
}
function gateText(k){
 const info=gateGuide[k],l=epLang;
 return '<h3>'+info[0]+' · '+l(info[1],info[2])+'</h3><p>'+l(info[3],info[4])+'</p>'+
 info.slice(5).concat([['Ion Channels in the Heart','https://pmc.ncbi.nlm.nih.gov/articles/PMC4516287/']]).map(([name,url])=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+name+' ↗</a>').join('　')
}
function gateDetail(){
 const ctx=ionFocus(mod(state.clock)*tm.rr),{c,k,s}=ctx,l=epLang,dlg=$('gateDetail'),r=s.rows[k];
 const slider=$('gateScrub');
 slider.max=c.rr-.001;slider.value=ctx.u;
 $('gateHeading').innerHTML=ionTag(k)+'　'+ionLabel(k);
 $('gateText').innerHTML=gateText(k);
 read('gatePrompt',l('单搏回看 · 不改变主画面时间','One-beat review · main clock held'));
 read('gateSide',k==='ach'?l('相对静息的增量','Increment above rest'):k==='cal'?l('独立门控因子 · 不相加','Separate factors · non-additive'):l('通道群状态估计','Estimated population'));
 read('gateHint',k==='ach'?l('图示新增迷走驱动下的通道。零增量时不推断基础构象。各因子相乘得到有效导通增量。','The diagram refers to the added drive only. Multiply drive by the unblocked factor. Resting conformation is unspecified.'):l('左图示意占比最大的状态，右侧箭头表示整个通道群的离子流。少数通道导通也可产生电流。','The diagram depicts the predominant state. Flux arrows include all conducting channels, even a minority.'));
 read('gateAxis',l('距局部激动起点的时间 (ms)','Time from local activation (ms)'));
 read('gateLimits',l('功能示意图，未按原子结构或亚基数量绘制。数值取自动作电位钳教学模型。','Functional schematic. Geometry and subunit counts are illustrative. Values come from the AP-clamp teaching model.'));
 const render=()=>{
   const u=+slider.value,d=ionRead(s,k,u);slider.style.setProperty('--percent',100*u/c.rr+'%');
   read('gateNumbers','AT + '+u.toFixed(2)+' ms   ·   '+c.voltage(u).toFixed(1)+' mV   ·   Erev '+ionReverse(k).toFixed(1)+' mV');
   read('gateCurrent',gateTitle(k,d)+'   ·   '+l('净电流 ','Net ')+(nearZero(d.current)?'≈ 0':(d.current>0?'+':'')+d.current.toFixed(3))+' a.u.');
   $('gateBars').innerHTML=gateRows(k,d).map(([name,value,color])=>'<div><span>'+name+'</span><b style="color:'+color+'">'+gatePercent(value).replace('<','&lt;')+'</b><i><em style="width:'+100*clamp(value)+'%;background:'+color+'"></em></i></div>').join('');
   drawIonPore({...ctx,u},d,null,'gateCanvas')
 };
 const stops=[[l('起点','Start'),0],[l('电流峰','Peak |I|'),r.peak]];
 if(k==='to')stops.splice(1,0,[l('预开放','Pre-open'),s.t[r.pop.pre.indexOf(Math.max(...r.pop.pre))]]);
 if(r.pop||r.avail)stops.push([l('失活最多','Max inactivation'),s.t.reduce((best,u)=>ionRead(s,k,u).inact>ionRead(s,k,best).inact?u:best,0)]);
 stops.push([l('复极','Repolarization'),c.d90],[l('搏末','End'),c.rr-.001]);
 $('gateStops').replaceChildren();
 for(const [name,t] of stops){
   const btn=document.createElement('button');btn.textContent=name;
   btn.disabled=t===r.peak&&!r.active&&name===stops[1][0];
   btn.onclick=()=>{slider.value=t;render()};$('gateStops').append(btn)
 }
 slider.oninput=render;
 dlg.showModal();$('gateDetail').querySelector('.article').scrollTop=0;render();
 const obs=new ResizeObserver(render);obs.observe($('gateCanvas'));
 dlg.addEventListener('close',()=>obs.disconnect(),{once:true})
}
function ionSetKey(k){
 ionUI.follow=false;ionUI.key=k;invalidate()
}
function ionSetTime(u){
 const c=apState.cells[apState.slot];
 seekAt(mod(u+c.at,c.rr)/c.rr)
}
function ionWindow(c){
 const slow=cellProfiles[c.kind].slow;
 if(ionUI.zoom===2)return [-2,28];
 return ionUI.zoom?(slow?[-2,18]:[-.5,3.5]):[-Math.min(8,c.rr*.02),c.rr-Math.min(8,c.rr*.02)]
}
function ionPhaseJump(n){
 const {c,s}=ionFocus(mod(state.clock)*tm.rr);
 const slow=cellProfiles[c.kind].slow;
 const u=[Math.min(c.rise*.96,s.rows[slow?'cal':'na'].peak),Math.max(c.rise+.05,Math.min(c.notchEnd-.1,s.rows.to?.peak||3)),
          mix(c.notchEnd,c.p3,.37),c.d50,mix(c.end,c.rr,.44)][n];
 ionUI.zoom=n===1?2:n===0;
 ionUI.follow=true;
 ionSetTime(u)
}
function ionPrepare(ctx){
 const {s,c}=ctx;
 const sig=[apState.lang,c.kind,apState.slot,ionUI.permeability,ionUI.zoom,ionUI.aligned].join('/');
 if(ionUI.renderKey===sig)return;
 ionUI.renderKey=sig;
 const P=ionUI.permeability;
 $('ionCurr').textContent=epLang('电流','Current');
 $('ionPerm').textContent=epLang('通透性','Permeability');
 $('ionCurr').setAttribute('aria-pressed',!P);
 $('ionPerm').setAttribute('aria-pressed',P);
 const other=apState.slot?'A':'B';
 $('ionScale').textContent=(P?epLang('相对通透性 · 点线为 1','Relative P · dotted = 1'):epLang('↑ 外向　↓ 内向 · 分行定标','↑ Out  ↓ In · row scales'))+
     (ionUI.aligned?epLang('　虚线 '+other+' · AT 对齐','   Dashed '+other+' · AT aligned'):'');
 $('ionZoom').textContent=ionUI.zoom?epLang('全周期','Full beat'):epLang('0 期放大','Zoom 0');
 $('ionZoom').setAttribute('aria-pressed',!!ionUI.zoom);
 $('ionAlign').textContent=epLang('对齐 AT','Align AT');
 $('ionAlign').title=epLang('按各自激动后的相同时间对比曲线和通透性条','Compare curves and bars at equal times since local activation');
 $('ionAlign').setAttribute('aria-pressed',ionUI.aligned);
 $('ionBasis').textContent=ionUI.aligned?epLang('相对通透性 · 已对齐','Relative P · aligned'):epLang('相对通透性 · 同时刻','Relative P · same time');
 $('ionFollow').textContent=epLang('自动跟随','Auto');
 $('ionFollow').title=epLang('随动作电位分期切换重点通道','Follow key channels through each phase');
 $('ionPeak').textContent=epLang('峰值','Peak');
 $('ionKeys').replaceChildren();
 const head=document.createElement('span');head.textContent='Vₘ   (mV)';$('ionKeys').append(head);
 const keys=Object.keys(s.rows);
 $('ionKeys').style.setProperty('--n',keys.length);
 ionUI.btns=keys.map(k=>{
   const btn=document.createElement('button');
   btn.style.setProperty('--tint',ionInfo[k][3]);
   btn.dataset.current=k;
   btn.innerHTML='<b>'+ionTag(k)+'</b><span></span>';
   btn.title=ionLabel(k)+' · '+ionInfo[k][5];
   btn.onclick=()=>ionSetKey(k);$('ionKeys').append(btn);
   return btn
 });
 $('ionPhases').replaceChildren();
 for(const n of cellProfiles[c.kind].slow?[0,3,4]:[0,1,2,3,4]){
   const btn=document.createElement('button');
   btn.textContent=epLang(n+' 期','P'+n);btn.dataset.phase=n;
   btn.title=epLang('定位到局部动作电位第 '+n+' 期','Seek to local phase '+n);
   btn.onclick=()=>ionPhaseJump(n);$('ionPhases').append(btn)
 }
}
function ionFrame(f){
 const ctx=ionFocus(f.t),{s,c,k,u,phase,slot}=ctx;
 // Return to the full cycle once the local upstroke leaves the zoom window.
 const [a,b]=ionWindow(c);
 if(ionUI.zoom&&u>b+.001&&u<c.rr+a-.001)ionUI.zoom=false;
 ionPrepare(ctx);
 const data={};
 for(const key of Object.keys(s.rows))data[key]=ionRead(s,key,u);
 for(const btn of ionUI.btns){
   const id=btn.dataset.current,el=btn.lastElementChild;
   writeAttr(btn,'aria-pressed',id===k);
   writeText(el,overviewState(id,data[id]));el.classList.toggle('lit',data[id].open>.035)
 }
 for(const b of $('ionPhases').children)writeAttr(b,'aria-pressed',Number(b.dataset.phase)===phase);
 $('ionFollow').setAttribute('aria-pressed',ionUI.follow);
 $('ionSlow').textContent=ionUI.slow==null?epLang('极慢放','0.002×'):epLang('退出慢放','End slow');
 $('ionSlow').title=epLang('0.002× 极慢放，便于观察 0 期','Play at 0.002× to inspect phase 0');
 $('ionSlow').setAttribute('aria-pressed',ionUI.slow!=null);
 const v=c.voltage(u),d=data[k],col=ionInfo[k][3];
 $('ionTime').textContent='AT + '+u.toFixed(u<10?2:1)+' ms';
 $('ionCard').style.setProperty('--tint',col);
 const name=ionTag(k);
 if(ionUI.name!==name){$('ionName').innerHTML=name;ionUI.name=name}
 read('ionState',ionUI.detail?gateTitle(k,d):overviewState(k,d));
 const title=epLang('点击查看门控详解，箭头表示群体通量','Review gating and population flux')+' · '+epLang(gateGuide[k][1],gateGuide[k][2]);
 $('gateOpen').title=title;$('gateOpen').setAttribute('aria-label',title);
 read('gateLink',ionUI.detail?epLang('经典简图','Classic'):epLang('详细门控','Detailed'));
 $('gateLink').setAttribute('aria-pressed',ionUI.detail);
 $('gateLink').title=epLang('原位切换，点击图形可回看一搏','Switch in place. Click the diagram to review one beat.');

 const net=k==='f'?epLang('净','Net '):'';
 const direction=d.current<0?epLang('内向','inward'):epLang('外向','outward');
 $('ionFlow').textContent=nearZero(d.current)?epLang('电流近零','≈ 0'):net+direction+epLang('电流',' current');
 $('ionPeak').disabled=!s.rows[k].active;
 $('ionPeak').title=ionUI.permeability?epLang('定位到通透性最大值','Go to peak permeability'):epLang('定位到电流绝对值最大处','Go to peak current magnitude');
 for(let i=0;i<2;i++){
   const bar=$(i?'ionB':'ionA'),sim=ionUI.sim[i],r=ionRead(sim,k,ionUI.aligned?u:sim.c.elapsed(f.t));
   bar.style.setProperty('--tint',apColors[i]);
   bar.children[1].firstElementChild.style.width=(r?r.p/1.5*100:0)+'%';
   bar.children[2].textContent=r?r.p.toFixed(3):'—';
   bar.title=apTitle(i)+' · '+(r?epLang('本通道有效相对通透性','Effective relative permeability'):epLang('此取样未纳入该通道','Channel omitted for this site'))
 }
 drawIonPlot(ctx,data);drawIonPore(ctx,d,f)
}

function drawIonPlot(ctx,data){
 const box=chartBox('ionPlot');if(!box)return;
 const {w,h,g}=box,{s,c,u,k}=ctx,keys=Object.keys(s.rows);
 const [a,b]=ionWindow(c),now=u>b?u-c.rr:u;
 const row=(h-15)/(keys.length+1.85),top=1.85*row,R=w-6,L=4,X=t=>L+(R-L)*(t-a)/(b-a);
 const P=ionUI.permeability,col=apColors[ctx.slot];
 const cv=$('ionPlot');
 cv.setAttribute('aria-valuemin',a);cv.setAttribute('aria-valuemax',b);
 cv.setAttribute('aria-valuenow',now.toFixed(2));
 const slow=cellProfiles[c.kind].slow;
 const spans=slow?[0,c.rise,c.end,c.rr]:[0,c.rise,c.notchEnd,c.p3,c.end,c.rr];
 const fill=['#ffca6a24','#b58cca17','#e597661a','#46d5ba18','#516c9017'];
 for(let i=1;i<spans.length;i++){
   const l=X(spans[i-1]),r=X(Math.min(b,spans[i]));
   if(l>=r)break;
   const n=slow?[0,3,4][i-1]:i-1;
   g.fillStyle=fill[n];g.fillRect(l,0,r-l,h-15);
   if(r-l>26)txt(g,(l+r)/2,7,n,'#afbeca','center',10)
 }
 const spacing=b/(w<235?3:4),dec=10**Math.floor(Math.log10(spacing));
 const delta=[1,1.5,2,2.5,3,4,5,6,8,10].find(x=>x*dec>=spacing)*dec;
 for(let t=0;t<=b;t+=delta){
   const x=X(t);
   line(g,x,0,x,h-15,'#294151',.8);
   if(R-x>29)txt(g,x,h-6,+t.toFixed(2),'#9ab2c5','center',10)
 }
 txt(g,R,h-6,'ms','#9ab2c5','right',10);
 const ref=ionUI.aligned?ionUI.sim[1-ctx.slot]:null,refColor=apColors[1-ctx.slot];
 const paths=ionPaths(ionUI.sim,ctx.slot,w,h,a,b,P,ionUI.aligned);
 const path=(sim,values,Y,color,base)=>{
   const stroke=paths(values,p=>{
     const x=sim.t;
     let tStart=x.length-1;while(tStart>0&&x[tStart-1]>=c.rr+a)tStart--;
     p.moveTo(L,Y(nowSample(x,values,c.rr+a)));
     for(let j=tStart;j<x.length-1;j++)p.lineTo(X(x[j]-c.rr),Y(values[j]));
     for(let j=0;j<x.length&&x[j]<=b;j++)p.lineTo(X(x[j]),Y(values[j]));
     p.lineTo(R,Y(nowSample(x,values,b)))
   });
   if(sim===ref)g.setLineDash([4,3]);
   g.lineWidth=sim===ref?1.2:values===sim.v?1.65:1.3;g.strokeStyle=color;g.lineJoin='round';g.stroke(stroke);
   g.setLineDash([]);
   if(base!=null){
     const area=paths(stroke,p=>{p.addPath(stroke);p.lineTo(R,base);p.lineTo(L,base);p.closePath()});
     g.fillStyle=color+'39';g.fill(area)
   }
 };
 function nowSample(x,values,t){
   let i=0,j=x.length-1;
   while(j-i>1){const mid=(j+i)>>1;if(x[mid]>t)j=mid;else i=mid}
   return mix(values[i],values[j],(t-x[i])/(x[j]-x[i]))
 }
 const Y=v=>mix(top-3,9,(v+100)/144);
 line(g,L,Y(0),R,Y(0),'#496175',.8);
 path(s,s.v,Y,col);
 if(ref)path(ref,ref.v,Y,refColor+'d0');
 line(g,X(now),0,X(now),h-15,'#f6f5cfb0',1.1);disk(g,X(now),Y(c.voltage(u)),3,col);
 keys.forEach((id,i)=>{
   const r=s.rows[id],color=ionInfo[id][3],y=top+row*i;
   if(id===k){g.fillStyle=color+'16';g.fillRect(L,y,R-L,row)}
   const baseline=y+row*(P?.91:.5);
   const Z=v=>baseline-row*(P?.82*v/1.5:.46*v);
   line(g,L,baseline,R,baseline,'#476071',.75);
   if(P){g.setLineDash([2,3]);line(g,L,Z(1),R,Z(1),'#385165',.8);g.setLineDash([])}
   path(s,P?r.perm:r.cur,Z,color,baseline);
   if(ref?.rows[id]){
     const r2=ref.rows[id];
     path(ref,P?r2.perm:r2.cur,Z,refColor+'d0');
     if(id===k){
       const v2=ionRead(ref,id,u);
       disk(g,X(now),Z(P?v2.p:v2.current),2,refColor)
     }
   }
   disk(g,X(now),Z(P?data[id].p:data[id].current),id===k?3:2.1,color)
 })
}
function ionHelp(){
 const {k}=ionFocus(mod(state.clock)*tm.rr);
 const sims=ionUI.sim,keys=[...new Set(sims.flatMap(s=>Object.keys(s.rows)))];
 $('ionCompare').innerHTML='<tr><th>'+epLang('通道','Channel')+'</th><th>A · '+apTitle(0)+'</th><th>B · '+apTitle(1)+'</th></tr>'+
 keys.map(id=>'<tr class="'+(id===k?'current':'')+'"><td style="color:'+ionInfo[id][3]+'">'+ionTag(id)+'　'+ionLabel(id)+'</td>'+
 sims.map(sim=>'<td>'+(sim.rows[id]?sim.rows[id].density.toFixed(2):'—')+'</td>').join('')+'</tr>').join('');
 $('gateHelpFocus').innerHTML=gateText(k);
 $('ionHelp').showModal();$('ionHelp').querySelector('.article').scrollTop=0
}
function initIon(){
 $('gateOpen').onclick=gateDetail;
 $('gateLink').onclick=()=>{ionUI.detail=!ionUI.detail;invalidate()};
 $('soloAP').onclick=()=>ionMode(false);
 $('pairedGuide').onclick=apExplain;
 $('pairedSlow').onclick=()=>{ionRestoreSpeed();$('apSlow').click()};
 $('ionOpen').onclick=()=>ionMode(true);
 $('ionAlign').onclick=()=>{ionUI.aligned=!ionUI.aligned;invalidate()};
 $('ionCurr').onclick=()=>{ionUI.permeability=false;invalidate()};
 $('ionPerm').onclick=()=>{ionUI.permeability=true;invalidate()};
 $('ionFollow').onclick=()=>{
   if(ionUI.follow)ionSetKey(ionFocus(mod(state.clock)*tm.rr).k);
   else {ionUI.follow=true;invalidate()}
 };
 $('ionPeak').onclick=()=>{
   const {s,k}=ionFocus(mod(state.clock)*tm.rr),r=s.rows[k];
   ionSetKey(k);
   const time=ionUI.permeability?s.t[r.perm.indexOf(Math.max(...r.perm))]:r.peak;
   ionUI.zoom=time<=s.c.rise*1.1?true:time<=26?2:false;
   ionSetTime(time)
 };
 $('ionZoom').onclick=()=>{
   if(ionUI.zoom){ionUI.zoom=false;invalidate()}
   else ionPhaseJump(0)
 };
 $('ionPrev').onclick=()=>fineStep(-.1);
 $('ionNext').onclick=()=>fineStep(.1);
 $('ionSlow').onclick=()=>{
   if(ionUI.slow!=null){ionRestoreSpeed();invalidate();return}
   if(state.loop>=0)cancelRange();
   if(apState.slow!=null){state.speed=apState.slow;apState.slow=null}
   ionUI.slow=state.speed;state.speed=.002;choose('[data-speed]','speed',state.speed);setRunning(true)
 };
 $('ionGloss').onclick=ionHelp;
 const el=$('ionPlot');
 function scrub(e){
   const bounds=el.getBoundingClientRect(),[a,b]=ionWindow(apState.cells[apState.slot]);
   ionSetTime(mix(a,b,clamp((e.clientX-bounds.left-4)/(bounds.width-10))))
 }
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);scrub(e)};
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))scrub(e)};
 el.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();e.stopPropagation();fineStep(e.key==='ArrowLeft'?-.1:.1)
   }
 };
 new ResizeObserver(()=>{if(ionUI.on)invalidate()}).observe(el)
}



// Keep a focused interval or a paused AP phase in view when timing changes.
function retainInspection(prev,next){
 const beat=Math.floor(state.clock),t=mod(state.clock)*prev.rr;
 const focus=state.loop>=0?state.loop:lab.focus;
 if(focus>=0){
   const local=focus===4?recoveryLoopTime(t,prev):t;
   const j=beat-Number(local>=prev.rr);
   const span=m=>windowFor(m,m.beats[mod(j,m.cycles)],focus);
   const a=span(prev),b=span(next);
   const anchors=w=>w.mid==null?[w.a,w.b]:[w.a,w.mid,w.b];
   const x=anchors(a),y=anchors(b),i=x.length===3&&local>x[1]?1:0;
   const frac=clamp((local-x[i])/Math.max(.00001,x[i+1]-x[i]));
   state.clock=j+mix(y[i],y[i+1],frac)/next.rr;
 }else if(!state.run&&state.panel===7){
   refreshProbes(prev);
   const c=apState.cells[apState.slot],u=c.elapsed(t),n=c.phase(u);
   refreshProbes(next);
   const d=apState.cells[apState.slot];
   const edges=v=>[0,v.rise,v.notchEnd,v.p3,v.end,v.rr];
   const x=edges(c),y=edges(d),frac=clamp((u-x[n])/(x[n+1]-x[n]));
   state.clock=beat+mod(d.at+mix(y[n],y[n+1],frac),next.rr)/next.rr
 }
}
function bookPage(i){
 const pages=all('#pages>section');
 $('pages').scrollTop=0;
 pages.forEach((el,j)=>el.hidden=i!==j);
 all('#contents button').forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j));
 $('bookNumber').textContent=(i+1)+' / '+pages.length;
 $('bookPrev').disabled=i===0;$('bookNext').disabled=i===pages.length-1;
 $('bookPrev').onclick=()=>bookPage(i-1);$('bookNext').onclick=()=>bookPage(i+1);
 const item=$('contents').children[i];
 if(item&&$('help').open)$('contents').scrollLeft=item.offsetLeft-$('contents').offsetLeft-8
}
