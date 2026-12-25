// Adult transthoracic imaging windows. Maps name, probe orientation, target, reference flow and available PW samples.
const windowsTTE=[
 ['长轴','胸骨旁长轴','左胸骨缘，长轴方向'],
 ['短轴','胸骨旁短轴','沿心底向心尖逐层扫查'],
 ['心尖','心尖窗','从心尖向心底扫查'],
 ['剑突下','剑突下窗','经肝脏观察心脏和静脉'],
 ['胸骨上','胸骨上窝','观察主动脉弓和纵隔血管'],
 ['补充窗','右侧补充窗','右胸骨旁与右侧肋间']
];
const slices=[
 ['plax',0,'左心长轴','PLAX','沿左室长轴辨认近场的右室、室间隔、二尖瓣、主动脉根部和左房。',0,[],-13,1,'室间隔与左室后壁'],
 ['asc',0,'升主动脉长轴','PLAX · Ao','向上扫查，沿主动脉瓣环、主动脉窦、窦管交界至近段升主动脉追踪管壁。',0,[],7,1,'主动脉根部'],
 ['rvin',0,'右室流入道','RVIT','向右髋方向倾斜。近场为右室，远场为右房，三尖瓣位于两者之间。',2,[],-1,1,'三尖瓣运动'],
 ['rvot',0,'右室流出道','RVOT','向前、向头侧扫查右室流出道、肺动脉瓣和肺动脉干。比较射血期与舒张期的肺动脉瓣运动。',3,[3],3,1,'肺动脉瓣运动'],
 ['pab',1,'肺动脉分叉','PSAX · PA','观察肺动脉干和左右肺动脉，右肺动脉从升主动脉后方通过。',3,[],16,1,'肺动脉干'],
 ['avx',1,'主动脉瓣层','PSAX · AV','观察主动脉根部及周边右室流出道。改变倾斜角度，寻找随心动移动的瓣叶。',3,[],0,1,'主动脉瓣与左房'],
 ['co',1,'冠状动脉开口','PSAX · 冠脉','主动脉根部横断。注意右冠状动脉起始段和左冠状动脉主干及其分支。',0,[],0,0,'主动脉窦'],
 ['mvx',1,'二尖瓣层','PSAX · MV','舒张时二尖瓣前后叶分开，形成鱼口样开口。此层较乳头肌层更靠心底。',1,[],5,0,'二尖瓣前后叶'],
 ['pm',1,'乳头肌层','PSAX · PM','比较左右心室横断面，观察左室腔内的乳头肌、左室向心收缩和壁厚改变。',0,[],13,0,'左室内径与室壁'],
 ['apex',1,'心尖层','PSAX · Apex','向心尖继续倾斜。左室腔变小，乳头肌消失，观察心尖向心性运动。',0,[],2,0,'心尖室壁'],
 ['a4',2,'心尖四腔','A4C','右心在画面左侧。比较房室瓣环，三尖瓣隔叶附着点较二尖瓣更靠近心尖。',1,[1,2],19,1,'二尖瓣运动'],
 ['a5',2,'心尖五腔','A5C','由四腔向前倾斜，显露左室流出道、主动脉瓣和主动脉根部。流出道射血频谱位于零线下方。',0,[0,1,2],4,1,'主动脉瓣运动'],
 ['a2',2,'心尖两腔','A2C','左室和左房纵切，辨认左室下壁与前壁。可见二尖瓣和左心耳入口。',1,[1],1,1,'二尖瓣运动'],
 ['a3',2,'心尖三腔','A3C · APLAX','又称心尖长轴。显示左室、左房、二尖瓣前叶与主动脉瓣的连续关系。',0,[0,1],-11,1,'流出道与主动脉瓣'],
 ['rvf',2,'右室聚焦四腔','A4C · RV','以右室为中心，显示右室游离壁、心尖和三尖瓣环。M 型线沿三尖瓣外侧瓣环方向。',2,[2],-25,1,'三尖瓣环纵向运动'],
 ['rv2',2,'右心两腔','RV · A2C','右心专用斜切面。沿三尖瓣口观察右室、右房和下腔静脉入口。',2,[2],-6,1,'三尖瓣运动'],
 ['cs',2,'冠状窦切面','A4C · CS','从四腔向后倾斜，在房室沟内追踪冠状窦开口及其向右房的走行。',2,[],1,1,'房室交界与冠状窦'],
 ['la4',2,'心房聚焦四腔','A4C · LA','以心房为中心观察左右心房、房间隔及肺静脉入口。',1,[1,2],14,1,'左房与二尖瓣环'],
 ['la2',2,'左房聚焦两腔','A2C · LA','沿左房长轴寻找二尖瓣环和肺静脉入口，观察心房收缩。',1,[1],-2,1,'左房长轴'],
 ['s4',3,'剑下四腔','SC · 4C','斜向观察四个心腔，比较胸骨旁窗与剑突下窗的方向。模型未包含肝实质。',2,[],0,1,'右室前壁与室间隔'],
 ['ias',3,'房间隔聚焦','SC · IAS','观察两房之间的房间隔和卵圆窝区域。注意模型对房间隔形态作了简化。',2,[],0,0,'房间隔'],
 ['bic',3,'双腔静脉','SC · Bicaval','沿右房寻找上下腔静脉入口，比较血管和右房的连接。',2,[],0,1,'右房与房间隔'],
 ['ivc',3,'下腔静脉与肝静脉','SC · IVC','沿长轴追踪下腔静脉入右房和肝静脉汇入。可开启呼吸联动观察管径变化。',2,[],8,1,'下腔静脉管径'],
 ['ivcx',3,'下腔静脉横断','SC · IVC SAX','横断面比较腹主动脉与下腔静脉，开启呼吸联动观察下腔静脉形变。',2,[],-13,0,'下腔静脉短径'],
 ['abd',3,'腹主动脉长轴','SC · Abd Ao','追踪膈下腹主动脉及前方分支。倾斜探头观察分支汇合位置。',0,[],0,1,'腹主动脉管壁'],
 ['srvo',3,'剑下右室流出道','SC · RVOT','经肝窗显示右室流出道、肺动脉瓣和近段肺动脉，作为胸骨旁窗的补充。',3,[3],9,1,'右室流出道'],
 ['sav',3,'剑下短轴 · 大血管','SC · AV','向心底扫查，辨认主动脉根部与右室流出道。',3,[],2,1,'主动脉根部'],
 ['smv',3,'剑下短轴 · 二尖瓣','SC · MV','从剑下短轴的大血管层移向心尖，观察二尖瓣口的开闭。',1,[],3,0,'二尖瓣前后叶'],
 ['spm',3,'剑下短轴 · 乳头肌','SC · PM','由右侧向左心扫查，比较左右心室短轴和乳头肌。',0,[],3,0,'左室室壁'],
 ['sap',3,'剑下短轴 · 心尖','SC · Apex','沿剑下短轴继续扫向心尖，观察无乳头肌的末端左室腔。',0,[],1,0,'心尖室壁'],
 ['arch',4,'主动脉弓长轴','SSN · Arch','依次追踪升主动脉、弓上三支、主动脉峡部与降主动脉，弓下可见右肺动脉横断面。',0,[],1,1,'主动脉弓管壁'],
 ['ssax',4,'主动脉弓短轴','SSN · SAX','弓部横断，左头臂静脉位于浅方，右肺动脉在深方横向走行。',0,[],0,1,'主动脉弓短径'],
 ['svc',4,'头臂静脉汇合','SSN · SVC','沿左右头臂静脉汇合处追踪上腔静脉。注意静脉与动脉的交叉。',2,[],-15,1,'上腔静脉'],
 ['crab',4,'肺静脉蟹形切面','SSN · Crab','右肺动脉深面是左房。左右上、下肺静脉从两侧汇入，形似蟹足。',1,[],1,1,'左房前后径'],
 ['rps',5,'右胸骨旁升主动脉','RPS · Ao','右胸骨旁高位长轴延伸显示升主动脉，补充观察左胸骨旁难以显示的管段。',0,[],0,1,'升主动脉管壁'],
 ['lat',5,'右侧肋间下腔静脉','右侧 · IVC','从右侧肋间以肝脏为声窗，追踪下腔静脉与肝静脉。可对比剑下长轴。',2,[],-5,1,'下腔静脉管径']
].map(([key,win,name,code,hint,ref,gates,angle,color,track],idx)=>({key,win,name,code,hint,ref,gates,angle,color,track,idx}));
// Only catalog entries are valid preset keys, including when read from a URL.
const byKey=Object.setPrototypeOf(Object.fromEntries(slices.map(v=>[v.key,v])),null);
const currentSlice=()=>byKey[us.slice];
const remembered=windowsTTE.map((_,i)=>slices.find(v=>v.win===i).key);
const cavalView=()=>['ivc','ivcx','lat','bic'].includes(us.slice);
const inFlow=()=>us.gate===1||us.gate===2;
const scanAngle=()=>us.angle*Math.PI/180;
const keysEcho=['LVOT','MV','TV','RVOT'];
const anatomyMap={
  PV:'肺动脉瓣',PA:'肺动脉干',RPA:'右肺动脉',LPA:'左肺动脉',RVOT:'右室流出道',LVOT:'左室流出道',IVS:'室间隔',IAS:'房间隔',CS:'冠状窦',LAA:'左心耳',IVC:'下腔静脉',SVC:'上腔静脉',HV:'肝静脉',Liver:'肝脏',AAo:'升主动脉',DAo:'降主动脉',Arch:'主动脉弓',AbAo:'腹主动脉',BCT:'头臂干',LCCA:'左颈总动脉',LSA:'左锁骨下动脉',LBCV:'左头臂静脉',RBCV:'右头臂静脉',ALPM:'前外侧乳头肌',PMPM:'后内侧乳头肌',RCA:'右冠状动脉',LM:'左冠状动脉主干',LAD:'前室间支',LCx:'回旋支',RUPV:'右上肺静脉',RLPV:'右下肺静脉',LUPV:'左上肺静脉',LLPV:'左下肺静脉',AML:'二尖瓣前叶',PML:'二尖瓣后叶',RCC:'右冠瓣',LCC:'左冠瓣',NCC:'无冠瓣',Spine:'椎体',FO:'卵圆窝',CT:'腹腔干',SMA:'肠系膜上动脉'
};
Object.assign(echoNames,anatomyMap);
function choosePlane(key,fromGallery=false){
 const v=byKey[key];if(!v)return;
 us.slice=key;remembered[v.win]=key;
 us.pick='';us.angle=v.angle;us.gate=v.gates[0]??v.ref;
 us.color=us.prefColor?1:0;
 us.wave=us.prefWave>=3?us.prefWave:v.gates.length?us.prefWave:us.prefWave===1?1:2;
 us.spectral=null;us.mscan=null;
 loadBeam(key);
 if(fromGallery)$('gallery').close();
 echoSettings();invalidate()
}
function advancePlane(k){choosePlane(slices[mod(currentSlice().idx+k,slices.length)].key)}
function selectTrace(id){
 if(us.wave===2&&id!==2)interruptMotionTrace();
 if(id===0&&!us.points?.[us.gate]){
   const valid=us.points?.findIndex(x=>!!x);if(valid>=0)us.gate=valid
 }
 us.wave=us.prefWave=id;us.spectral=null;echoSettings()
}
function selectProbe(gate){
 if(us.wave>=3)return;
 if(us.wave!==1&&!us.points?.[gate])return;
 us.gate=gate;if(us.wave===2){interruptMotionTrace();us.wave=us.prefWave=0;}
 us.spectral=null;echoSettings()
}
function renderCatalog(){
 const q=$('viewSearch').value.toLowerCase().replace(/\s+/g,'');
 let total=0;
 all('#galBody section').forEach((section,i)=>{
   let count=0;
   for(const b of section.querySelectorAll('button')){
     const v=byKey[b.dataset.plane];
     b.hidden=!(us.filter<0||us.filter===i)||!!q&&!([document.documentElement.lang==='en'?englishText(v.name)+' '+englishText(v.hint):'',windowsTTE[i][1],v.name,v.hint,v.code,v.key,v.track,us.terms?.[v.key]||[]].join('').toLowerCase().replace(/\s+/g,'').includes(q));
     if(!b.hidden)count++;b.setAttribute('aria-pressed',v.key===us.slice)
   }
   section.hidden=!count;total+=count
 });
 $('emptyResult').hidden=total!==0;
 choose('[data-filter]','filter',us.filter);
 read('matches','共 '+total+' 个切面');$('galBody').scrollTop=0
}
function initCatalog(){
 const pad=x=>('0'+x).slice(-2);
 $('totalPlanes').textContent=slices.length;
 us.terms={avx:'心底 大动脉短轴 大血管短轴',mvx:'鱼口 二尖瓣口',pm:'乳头肌水平',a2:'二腔 A2 二腔心',a3:'三腔心 心尖长轴',a4:'四腔心',a5:'五腔心',rvin:'RV inflow',co:'LM RCA LAD LCx',rvot:'PV PA',s4:'剑下四腔心 肋下四腔',ivc:'IVC HV 腔静脉 肝静脉',arch:'弓部 主动脉长轴',bic:'上下腔静脉 右房双腔静脉',crab:'四支肺静脉',la4:'肺静脉',cs:'冠状静脉窦'};
 
 $('galTabs').innerHTML='<button data-filter="-1">全部</button>';
 windowsTTE.forEach(([short,name,desc],j)=>{
   $('galTabs').insertAdjacentHTML('beforeend',`<button data-filter="${j}">${short}</button>`);
   let cards=slices.filter(s=>s.win===j).map(s=>`<button data-plane="${s.key}" title="${s.hint}"><i style="background-position:${s.idx%6*20}% ${Math.floor(s.idx/6)*20}%"></i><span><small>${pad(s.idx+1)}　${s.code}</small><b>${s.name}</b></span></button>`).join('');
   $('galBody').insertAdjacentHTML('beforeend',`<section><div><b>${name}</b><span>${desc}</span></div><div class="plaques">${cards}</div></section>`)
 });
 $('galBody').insertAdjacentHTML('beforeend','<p id="emptyResult" hidden>此分组中没有匹配的切面，可切到全部或换用结构名称。</p>');
 all('[data-window]').forEach(b=>b.onclick=()=>choosePlane(remembered[+b.dataset.window]));
 all('[data-plane]').forEach(b=>b.onclick=()=>choosePlane(b.dataset.plane,true));
 all('[data-filter]').forEach(b=>b.onclick=()=>{us.filter=+b.dataset.filter;renderCatalog()});
 $('openAtlas').onclick=()=>{
   $('viewSearch').value='';us.filter=-1;renderCatalog();$('gallery').showModal();
   $('galBody').scrollTop=0;
 };
 $('viewSearch').oninput=renderCatalog;
 $('respEcho').onclick=()=>{$('breathing').click();echoSettings()};
 document.addEventListener('keydown',e=>{
    if(state.mode!==4||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return;
    if(e.code==='BracketRight'||e.code==='BracketLeft'){e.preventDefault();advancePlane(e.code==='BracketRight'?1:-1)}
 });
 $('mAngle').oninput=e=>{if(us.wave===3)dopplerLab.angle=+e.target.value;else us.angle=+e.target.value;us.spectral=null;echoSettings()};
 $('resetM').onclick=()=>{if(us.wave===3)dopplerLab.angle=0;else us.angle=currentSlice().angle;us.spectral=null;echoSettings()};
 const query=location.hash.slice(1).toLowerCase();
 choosePlane(byKey[query]?query:'a4');
}
function echoSettings(){
 const v=currentSlice(),has=true;
 choose('[data-window]','window',v.win);
 choose('[data-color]','color',us.color);
 choose('[data-gate]','gate',us.gate);choose('[data-wave]','wave',us.wave);
 for(const b of all('[data-gate]'))b.hidden=false;
 const cf=document.querySelector('[data-color="1"]');
 cf.disabled=false;cf.title='按血流在探头方向的投影着色';
 const pw=document.querySelector('[data-wave="0"]');
 pw.disabled=false;pw.title='沿当前声束显示脉冲多普勒速度分量';
 $('sampleGroup').hidden=us.wave>=2||!has;
 $('mControl').hidden=us.wave!==2&&us.wave!==3;
 $('reference').hidden=us.wave!==1||has;
 read('reference','参考 · '+gateTitles[us.gate]);
 const lineAngle=us.wave===3?dopplerLab.angle:us.angle;
 $('mAngle').value=lineAngle;$('mAngle').style.setProperty('--percent',((lineAngle+38)*100/76)+'%');
 $('echoLabel').setAttribute('aria-pressed',us.labels);
 $('barScale').hidden=!us.color;$('respEcho').hidden=!cavalView();
 dopplerLabUI();beamStatus();
 invalidate()
}
function echoOverlay(f,g,z){
 const point=us.gatePoint;
 if(us.wave>=3){advancedDopplerOverlay(f,g,z);return}
 if(us.wave===2){
   const a=scanAngle(),x=Math.sin(a),y=Math.cos(a);
   g.setLineDash([6,4]);line(g,x*23,y*23,x*453,y*453,'#86ffdfcf',1.3/z);
   g.setLineDash([]);disk(g,x*449,y*449,3/z,'#92ffe0')
 }else if(point&&us.wave===0){
   const [x,y]=point,blocked=acousticWindow.enabled&&!us.gateQuality;
   g.setLineDash([5,5]);line(g,0,14,x*1.34,y*1.34,blocked?'#f5a777ce':'#9effddce',1.35/z);g.setLineDash([]);
   g.save();g.translate(x,y);g.rotate(-Math.atan2(x,y));
   for(const side of [-1,1])line(g,-10,side*6,10,side*6,blocked?'#f5a777':'#fff7a6',2/z);
   g.restore()
 }
}
function echoDescription(f){
 if(beam.custom)return beam.hit?'自由切面 · 拖动三维探头平移，拖动扇面边缘旋转。点声像图可在三维中定位同一点。':'当前声束未扫到模型。可减小偏移、增加深度或点「探头复位」。';
 let v=currentSlice(),info='扫查目标 · '+v.hint;
 if(us.wave===1&&!v.gates.length)info='下图显示同步的'+gateTitles[us.gate]+'流量，取自循环模型。'+v.hint.split('。')[0]+'。';
 return info
}
function updateEchoInfo(f){
 if(cavalView()){
   read('respEcho',f.tm.breath?'✓ '+respName(f):'呼吸联动');
   $('respEcho').setAttribute('aria-pressed',f.tm.breath)
 }
}
function echoLabelTip(sel,f){
 const k=sel.toLowerCase(),P=f.p;let v=echoNames[sel];
 if(['AV','MV','TV','PV'].includes(sel))v+=' · '+(P[k]>0?'前向流 '+Math.round(P[k])+' mL/s':'关闭');
 else if(['LV','RV','LA','RA'].includes(sel))v+=' · '+P['v'+k].toFixed(1)+' mL';
 else if(['Ao','AAo','Arch','DAo','AbAo'].includes(sel))v+=' · 主动脉压 '+P.ao.toFixed(1)+' mmHg';
 else if(['PA','RPA','LPA'].includes(sel))v+=' · 肺动脉压 '+P.pa.toFixed(1)+' mmHg';
 else if(['RVOT','LVOT'].includes(sel))v+=' · '+P[sel==='LVOT'?'av':'pv'].toFixed(0)+' mL/s';
 return v
}

