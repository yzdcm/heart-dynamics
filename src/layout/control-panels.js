const bodyScenes={
 rest:['静息平卧','Supine rest'],sit:['坐位','Sitting'],stand:['主动起立','Standing up'],raise:['被动抬腿','Leg raise'],
 exercise:['动态运动','Exercise'],deep:['缓慢深呼吸','Deep breathing'],sleep:['安静睡眠','Quiet sleep'],strain:['Valsalva 动作','Valsalva']
};
const handRanges=[
 ['fillHand','recruit','静脉动员','Venous shift',-110,110,5,'改变体静脉有效充盈量，总血量不变','Effective systemic venous filling at constant total volume'],
 ['fillHand','cd','心室顺应性','Ventricular C',75,130,5,'双室被动舒张顺应性系数','Passive diastolic compliance factor for both ventricles'],
 ['vesselHand','svr','SVR','SVR',70,140,5,'体循环阻力系数','Systemic resistance factor'],
 ['vesselHand','pvr','PVR','PVR',70,145,5,'肺循环阻力系数','Pulmonary resistance factor'],
 ['vesselHand','ca','动脉顺应性','Arterial C',70,135,5,'体动脉顺应性系数，渐变生效','Systemic arterial compliance factor, applied gradually'],
 ['muscleHand','inotropy','心室收缩力','Contractility',75,130,5,'叠加于神经作用的心室主动弹性系数','Ventricular active elastance factor after autonomic effects'],
 ['muscleHand','relax','主动舒张速度','Relaxation',80,130,5,'心室主动张力衰减速度系数','Rate factor for active ventricular tension decay']
];
const signed=(x,d=0)=>(+x.toFixed(d)>0?'+':'')+(+x.toFixed(d)).toFixed(d);
const tonePct=x=>signed(x*100)+'%';
function syncRange(k,x,unit){
 const el=$(k);el.value=x;
 el.style.setProperty('--percent',100*(x-el.min)/(el.max-el.min)+'%');
 read(el.getAttribute('data-value')||k+'Val',x+unit)
}
function syncMeasures(){
 for(const k in person){
   $(k).setAttribute('data-value',k+'Value');
   syncRange(k,person[k],k==='diam'?' mm':k==='weight'?' kg':' cm')
 }
}
function setHandBank(i){
 bodySim.bank=i;$('handBank').value=i;
 all('.handGroup').forEach((g,j)=>g.hidden=j!==i)
}
function selectResponse(page){
 if(page===3&&state.panel===3&&bodySim.page!==3)rxUI.restore=[3,bodySim.page];
 bodySim.page=page;
 all('[data-response]').forEach((el,i)=>el.setAttribute('aria-pressed',i===page));
 ['historyPane','feedbackPane','neuralPane','rxPane'].forEach((id,i)=>$(id).hidden=i!==page);
 rxVisibility();invalidate()
}
function openResponse(page){
 selectResponse(page);setPanel(3);invalidate();
 if(window.innerWidth<=930)$('monitor').scrollIntoView({block:'center',behavior:'smooth'})
}
function inputBody(){recalc()}
function switchScenario(scene){
 const a=bodySim;
 delete a.start.respSteps;
 a.scene=scene;a.respRate=respRateForScene(a,scene);a.ghost=null;a.onset=a.start.sec;
 if(state.loop>=0)cancelRange();
 inputBody()
}
function replayExperiment(){
 cancelRange();startExperiment();rxCleanUI();state.clock=0;recalc()
}
function changeBodyMode(auto){
 const a=bodySim;
 if(auto===a.auto)return;
 // A drug-free mode switch replays the stimulus. Preserve active exposure and filling during pharmacology trials.
 const ghost=a.history.filter(row=>row.sec>=a.onset).map(row=>({...row,sec:row.sec-a.onset}));
 a.ghost=a.scene!=='sleep'&&ghost.length>=3?ghost:null;
 if(!auto&&a.scene==='sleep'){a.scene='rest';a.respRate=respRateForScene(a,'rest')}
 a.auto=auto;
 if(a.start.rx?.length){
  a.ghost=null;cancelRange();a.track=null;recalc()
 }else replayExperiment()
}
function toggleVent(){
 const a=bodySim;
 if(a.scene==='deep'){a.vent=false;switchScenario('rest');return}
 if(tm.resp.strain)return;
 delete a.start.respSteps;
 a.vent=!a.vent;a.ghost=null;recalc()
}
function advanceBody(){
 cancelRange();stopSounds();
 const finish=bodySim.start.sec+10;
 let m=tm,count=0;
 do{commitBody(m,count?profiles(m):trace);m=solveBody();count++}while(bodySim.start.sec<finish&&count<50);
 state.clock=Math.floor(state.clock)+count;
 publishBeat(m);previous=performance.now();invalidate()
}
function initDeck(){
 initRespControl();initMechanicalControls();initAdultVariantControls();
 $('jumpSteady').onclick=jumpSteady;
 $('steadyBtn').onclick=steadyCompare;
 for(const [k,names] of Object.entries(bodyScenes))$('scenario').add(new Option(names[0],k));
 syncPopulationShortcuts();
 for(const [box,k,cn,en,min,max,step,hint] of handRanges){
   $(box).insertAdjacentHTML('beforeend','<label title="'+hint+'"><b>'+cn+'</b><input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+(k==='recruit'?0:100)+'" id="hand_'+k+'"><output for="hand_'+k+'" id="hand_'+k+'Val"></output></label>');
   $('hand_'+k).oninput=e=>{bodySim.hand[k]=+e.target.value/(k==='recruit'?1:100);inputBody()}
 }
 $('autoMode').onclick=()=>changeBodyMode(true);$('handMode').onclick=()=>changeBodyMode(false);
 $('scenario').onchange=e=>{
   const value=e.target.value;
   if(value.startsWith('pop:')){$('scenario').value=bodySim.scene;changePopulationFromUI(value.slice(4))}
   else switchScenario(value)
 };
 $('pvGuide').onclick=()=>{bodySim.pv=(bodySim.pv+1)%3;setPVGuide();invalidate()};
 $('outputView').onclick=()=>selectMeasures(0);$('loadView').onclick=()=>selectMeasures(1);
 $('workEffort').oninput=$('effort').oninput=e=>{bodySim.effort=+e.target.value;bodySim.ghost=null;inputBody()};
 $('handBank').onchange=e=>setHandBank(+e.target.value);
 $('replayCase').onclick=replayExperiment;$('advanceBody').onclick=advanceBody;
 $('toBody').onclick=()=>openResponse(0);
 const plot=$('trendPlot');
 const inspect=e=>{bodySim.pointer=e.clientX-plot.getBoundingClientRect().left;invalidate()};
 plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);inspect(e)};
 plot.onpointermove=inspect;
 plot.onpointerleave=plot.onpointercancel=()=>{bodySim.pointer=null;invalidate()};
 plot.onpointerup=e=>{if(e.pointerType!=='mouse')plot.onpointerleave()};
 $('trendSet').onchange=()=>{bodySim.pointer=null;invalidate()};
 all('[data-response]').forEach(el=>el.onclick=()=>selectResponse(+el.dataset.response));
 syncMeasures()
}
function syncDeck(){
 syncRespControl();syncMechanicalControls();syncAdultVariantControls();
 steadyLabel();intervalLabels(tm);
 const a=bodySim,h=tm.hemo,c=tm.control,auto=a.auto;
 $('autoMode').setAttribute('aria-pressed',auto);$('handMode').setAttribute('aria-pressed',!auto);
 $('scenario').value=a.scene;$('scenario').querySelector('[value="sleep"]').disabled=!auto;
 $('bodyAuto').hidden=!auto;$('bodyHand').hidden=auto;
 $('exerciseDose').hidden=a.scene!=='exercise';
 $('breathing').disabled=tm.resp.strain;$('respEcho').disabled=tm.resp.strain;
 $('breathing').setAttribute('aria-pressed',tm.breath);
 $('handLock').hidden=auto;$('autoHR').hidden=!auto;
 $('hr').disabled=auto;$('hr').parentNode.hidden=auto;
 read('autoBP',Math.round(h.sbp)+'/'+Math.round(h.dbp));read('autoCO',h.co===null?'—':h.co.toFixed(2));
 read('autoSym',tonePct(c.s));read('autoVag',tonePct(c.v));
 read('autoTime',a.scene==='strain'?(c.t<12?epLang('用力','Strain'):epLang('恢复','Recovery'))+' · '+c.t.toFixed(1)+' s':'MAP '+Math.round(h.map)+' mmHg');
 syncRange('effort',a.effort,'%');syncRange('workEffort',a.effort,'%');
 $('workOption').hidden=a.scene!=='exercise';if(a.bank===4&&a.scene!=='exercise')a.bank=0;
 setPVGuide();
 if(tm.extrapolated){
   $('effect').hidden=false;read('effect',epLang('⚠ 模型外推','⚠ Extrapolated'));
   $('effect').title=epLang('极端手动组合，仅供观察变化方向。','Extreme manual combination. Interpret direction only.');
 }
 $('effect').classList.toggle('bodyWarning',!!tm.extrapolated);
 setHandBank(a.bank);
 for(const [,k] of handRanges)syncRange('hand_'+k,Math.round(a.hand[k]*(k==='recruit'?1:100)),k==='recruit'?' mL':'%');
 for(const k of ['sym','vagus']){
   const val=state[k];$(k+'Meter').value=val*100;read(k+'Read',tonePct(val))
 }
 selectResponse(a.page);syncMeasures();renderFeedback(tm);
 const ref=epLang('较静息的模型驱动变化，负值表示撤除。','Change in model drive relative to rest. Negative values indicate withdrawal.');
 $('autoSym').parentNode.title=$('autoVag').parentNode.title=ref;
 $('toBody').setAttribute('aria-pressed',state.panel===3&&a.page===0);
}
function responseNote(m){
 const a=bodySim,c=m.control;
 if(a.page===3)return pediatricPopulation(a.adultVariant)?epLang('此人群未建立儿童药理模型。','Pediatric pharmacology is not modeled.'):rxNote();
 if(m.rx&&a.page===2)return epLang('交感和迷走读数为神经驱动。下游结区传导、心率和收缩增益还受药物调节。','Drives show neural input. Conduction, heart rate and contractility also include drug action.');
 if(a.page===2)return state.lock?epLang('教学对照只固定心率，传导和心肌仍受神经影响。','Rate held for comparison. Nodal and myocardial effects remain active.'):epLang('正负号表示相对静息的驱动变化。交感增强收缩、加快舒张，迷走主要作用于结区与心房。','Signed drive relative to rest. Sympathetic activity accelerates contraction and relaxation. Vagal effects favor nodes and atria.');
 if(!a.auto)return epLang('反射和中枢指令已关闭。心脏神经与血管分别设置，机械和局部血流效应仍保留。','Reflexes off. Set cardiac drive and vessels separately. Mechanical and local effects persist.');
 if(a.scene==='strain')return c.t<12?epLang('胸压升高短暂推高动脉压，随后回流减少，压力反射开始代偿。','Raised chest pressure briefly lifts BP. Venous return then falls and baroreflex compensation builds.'):epLang('解除加压后动脉压短暂下降，回流恢复可使血压反跳，心率减慢。','Release briefly lowers BP. Restored return can cause a pressure overshoot and reflex slowing.');
 if(a.scene==='exercise')return epLang('运动上调压力反射工作点。肌泵增加回流，活动肌舒血管，外周总阻力下降。','Exercise resets pressure control. The muscle pump aids return. Local dilation lowers SVR.');
 if(a.scene==='stand'||a.scene==='sit')return epLang('血液向下肢重新分布。充盈下降和动脉压波动引发心率与血管张力的代偿。','Gravity shifts blood to the legs. Changes in filling and BP alter heart rate and vascular tone.');
 if(a.scene==='raise')return epLang('静脉血向胸腔转移，右心回流先增加，左心随后响应。比较两侧每搏量。','Venous blood shifts centrally. Right heart filling increases first, followed by left heart output.');
 if(a.scene==='sleep')return epLang('以非快速眼动睡眠为例，交感驱动减弱，迷走增强，压力工作点下移。','Quiet non-REM sleep is represented by reduced sympathetic drive, greater vagal tone and a lower pressure operating point.');
 if(m.breath)return epLang('吸气时胸腔压降低，右心回流增加，心脏迷走驱动通常减弱。观察左右心输出的时间差。','Inspiration lowers thoracic pressure, increases right-sided filling and usually withdraws vagal tone. Compare the two outputs.');
 return epLang('选择体位或运动，观察心率先变、血管张力随后改变。切换模式会从静息重演同一刺激。','Select a posture or exercise to compare fast cardiac and slower vascular responses. Switching modes replays from rest.')
}
function renderFeedback(m){
 const a=bodySim,c=m.control,l=m.load,h=m.hemo,u=a.start.hemo,refOK=a.rest.referenceStatus?.converged===true;
 const captions=[
  [epLang('上一搏动脉压','Prior MAP'),Math.round(u.map)+' mmHg',a.auto?epLang('工作点 ','Target ')+Math.round(c.set):epLang('反馈关闭','Open loop')],
  [epLang('右房跨壁压','RA transmural'),u.tmRA.toFixed(1)+' mmHg',refOK?epLang('静息 ','Rest ')+a.ref.tmRA.toFixed(1):epLang('静息未核实','Rest unverified')],
  [epLang('心脏自主神经','Cardiac drive'),epLang('交感 ','Symp. ')+tonePct(c.s),epLang('迷走 ','Vagal ')+tonePct(c.v)],
  [epLang('回流与射血','Return / output'),h.vr.toFixed(1)+' L/min','CO '+(h.co===null?'—':h.co.toFixed(1))],
  [m.coronarySummary?epLang('非冠外周阻力','Noncoronary R'):epLang('体循环阻力','Systemic R'),h.svr.toFixed(1)+' WU',refOK?'Δ '+signed(h.svr-a.ref.svr,1):epLang('参考未核实','Ref. unverified')]
 ];
 const rows=captions.map(r=>'<div><span>'+r[0]+'</span><b>'+r[1]+'</b><span>'+r[2]+'</span></div>').join('');
 if(m.rx){
  const [b1,a1,b2,m2]=m.rx.sites;
  const part=(tag,r)=>tag+' '+signed(r.delta*100,1)+' pp';
  captions.splice(3,0,[epLang('受体净激活','Receptor Δ'),part('β₁',b1),part('M₂',m2)]);
  captions[5][2]='×'+m.rx.resistance.toFixed(2)+epLang(' 药物效应',' drug effect')
 }
 const reason=!a.auto?epLang('手动输入 · 保留心脏及血流联动','Manual inputs · mechanics retained'):
   epLang('动脉与心肺感受器 → 自主神经 → 心脏与血管','Arterial & cardiopulmonary input → autonomic output');
 const text=a.auto?epLang('压力偏差 ','MAP error ')+signed(c.set-u.map,1)+' mmHg · '+epLang('反射性静脉动员 ','Reflex venous shift ')+signed(c.vein)+' mL':epLang('动脉压和充盈不再反向改变神经驱动。','Pressure and filling no longer adjust neural drive.');
 $('feedbackPane').innerHTML='<b>'+reason+'</b>'+rows+'<small>'+text+'</small>'
}
const trendFields=[
 [['hr','HR','bpm',0,16,'#7dedca'],['map','MAP','mmHg',0,12,'#ffbe78'],['sv','SV','mL',1,14,'#7fcbff'],['co','CO','L/min',2,1.7,'#d8acff']],
 [['edv','LVEDV','mL',0,15,'#7fcbff'],['edp','LVEDP','mmHg',1,5,'#dfa7ff'],['cvp','CVP','mmHg',1,2,'#78e9cf'],['svr','SVR','WU',1,4,'#ffbc72']],
 [['map','MAP','mmHg',0,12,'#ffbc72'],['s','Δ S','%',0,40,'#c79aff'],['v','Δ V','%',0,40,'#76ebd3'],['hr','HR','bpm',0,16,'#89cfff']],
 [['sbp','SBP','mmHg',0,14,'#ff9c82'],['dbp','DBP','mmHg',0,12,'#75cfff'],['map','MAP','mmHg',0,12,'#ffbe78'],['pap','mPAP','mmHg',1,5,'#d8acff']],
 [['vr','VR','L/min',2,1.7,'#83d8ff'],['rvsv','RVSV','mL',1,15,'#7fcbff'],['sv','LVSV','mL',1,15,'#ff9c82'],['co','CO','L/min',2,1.7,'#76ebd3']]
];
function drawResponse(f){
 const a=bodySim,m=f.tm;
 $('toBody').setAttribute('aria-pressed',a.page===0);
 if(a.page!==0)return;
 const box=chartBox('trendPlot');if(!box)return;
 const {w,h,g}=box,small=w<385;
 const fields=trendFields[+$('trendSet').value];
 const last=m.nextBody.sec,first=Math.max(0,a.onset-3,last-40),span=Math.max(12,last-first);
 const series=a.history.filter(r=>r.sec>=first-2).concat({...m.hemo,s:m.control.s,v:m.control.v,sec:last});
 const ghost=(a.ghost||[]).filter(r=>r.sec>=first-2&&r.sec<=first+span);
 const other=ghost.length>1?epLang(a.auto?'灰线为手动':'灰线为自动',a.auto?'Grey = manual':'Grey = auto')+'  ·  ':'';
 const L=small?87:109,R=w-(small?47:58),height=(h-17)/4;
 const x=sec=>mix(L,R,(sec-first)/span);
 const inspect=a.pointer!=null&&a.pointer>=L&&a.pointer<=R;
 const point=inspect?series.filter(r=>r.sec>=first).reduce((near,r)=>Math.abs(x(r.sec)-a.pointer)<Math.abs(x(near.sec)-a.pointer)?r:near):series.at(-1);
 const label=inspect?epLang('取样 ','Sample '):other;
 read('elapsed',label+(point.sec-a.onset).toFixed(1)+' s');
 $('elapsed').classList.toggle('inspect',inspect);
 for(let j=0;j<=4;j++){
   const t=first+span*j/4,xx=x(t);
   line(g,xx,2,xx,h-18,'#213443');
   txt(g,xx,h-8,Math.round(t-a.onset)+' s',muted,'center',10);
 }
 if(a.onset>=first&&a.onset<=last)line(g,x(a.onset),0,x(a.onset),h-17,'#ffcd7866');
 if(a.scene==='strain'&&a.onset+12<=last&&a.onset+12>=first){
   const at=x(a.onset+12);
   line(g,at,0,at,h-17,'#ffcd78a8');txt(g,at-3,9,epLang('解除','Release'),goldColor,'right',10)
 }
 if(a.rxSession){
    let prev=Infinity;
    for(const e of a.rxSession.events.slice().reverse()){
      if(e.sec<first||e.sec>last)continue;
      const xx=x(e.sec),left=xx>R-44;
      g.setLineDash([3,3]);line(g,xx,0,xx,h-17,'#dfbaffc0');g.setLineDash([]);
      if(prev-xx<56)continue;
      const name=e.kind==='limit'?'PK':rxNames[e.id][2]+(e.kind==='stop'?' ■':e.kind==='inject'?' ↑':' ▶');
      txt(g,xx+(left?-4:4),9,name,'#e5ccff',left?'right':'left',10,650);prev=xx
    }
 }
 if(inspect)line(g,x(point.sec),0,x(point.sec),h-17,'#ffdb86');
 fields.forEach(([k,label,unit,d,half,color],i)=>{
    const val=r=>Number.isFinite(r[k])?r[k]*(k==='s'||k==='v'?100:1):null;
    const top=i*height,mid=top+height/2,now=val(point);
    const refOK=a.rest.referenceStatus?.converged===true;
    // A verified rest has zero neural drive by design. Otherwise do not
    // plot a dashed reference or a delta from unverified initial values.
    const base=refOK?(k==='s'||k==='v'?0:val(a.ref)):null;
    const samples=series.concat(ghost).map(val).filter(x=>x!==null);
    const center=base??(samples.length?(Math.min(...samples)+Math.max(...samples))*.5:0);
    const radius=Math.max(half,...samples.map(x=>Math.abs(x-center)*1.16));
    const y=r=>mid-(val(r)-center)*(height/2-3)/radius;
    line(g,0,top,w,top,'#233643');
    if(base!==null){g.setLineDash([3,4]);line(g,L,mid,R,mid,'#495767');g.setLineDash([])}
    g.save();g.beginPath();g.rect(L,top,R-L,height);g.clip();
    for(const group of [ghost,series]){
      g.lineWidth=group===series?1.85:1.4;g.strokeStyle=group===series?color:'#8c9aaa';g.beginPath();
      let connected=false;
      for(const row of group){
        if(val(row)===null){connected=false;continue}
        if(connected)g.lineTo(x(row.sec),y(row));else g.moveTo(x(row.sec),y(row));
        connected=true
      }
      g.stroke()
    }
    g.restore();if(now!==null)disk(g,x(point.sec),y(point),inspect?3.2:2.6,inspect?goldColor:color);
    txt(g,7,mid-7,label+' · '+unit,muted,'left',small?10:11,480);
    txt(g,7,mid+7,now===null?'—':now.toFixed(d),color,'left',small?12:14,650);
    txt(g,w-6,mid,now===null||base===null?'—':signed(now-base,d),color,'right',small?10.5:12,570);
 })
}
function showLoads(m){
 const b=m.hemo,unit='mmHg';
 $('extraMeasures').textContent=epLang('SVR 为体循环阻力，PVR 为肺循环阻力。mPAP 与 LAP 分别为肺动脉和左房均压。RVSV 为右室每搏量。IVRT 为主动脉瓣关闭至二尖瓣开放的时长。','SVR and PVR are systemic and pulmonary resistance. mPAP and LAP are mean pulmonary artery and left atrial pressures. RVSV is right ventricular stroke volume. IVRT spans aortic closure to mitral opening.');
 if(m.coronarySummary)$('extraMeasures').textContent+=epLang(' 定量冠床开启时 SVR 专指非冠外周床模型阻力，不是 (MAP−RAP)/CO。',' With the quantitative coronary beds on, SVR denotes noncoronary model-bed resistance, not (MAP−RAP)/CO.');
 if(m.beats[0].ivrtAcross)$('extraMeasures').textContent+=epLang(' 此处为最近一次已完成的跨搏 IVRT。',' This is the most recent completed cross-beat IVRT.');
 if(!m.beats[0].comparable||!m.beats[0].rvComparable)$('extraMeasures').textContent+=epLang(' 射血时窗不完整、多段或与充盈重叠时，不报告相应心室的每搏指标。',' For incomplete, multiple or overlapping ejections, the affected ventricle’s stroke indices are withheld.');
 const rows=[
  ['CVP',b.cvp,unit,'mPAP',b.pap,unit],
  ['LVEDP',b.edp,unit,'LAP',b.lap,unit],
  ['SVR',b.svr,'WU','PVR',b.pvr,'WU'],
  [epLang('动脉顺应性','Arterial C'),m.load.ca*1.29*(populationExample(m.adultVariant)?.volume??1)/(populationExample(m.adultVariant)?.pressure??1),'mL/mmHg','RVSV',b.rvsv,'mL'],
  ['LV +dP/dt',b.rise,'mmHg/s','LV −dP/dt',-b.fall,'mmHg/s'],
  ['IVRT',b.ivrt,'ms',epLang('静脉回流','Venous return'),b.vr,'L/min']
 ];
 $('loadRows').innerHTML=htmlTable([epLang('负荷与泵功能','Load and pump'),epLang('数值','Value'),epLang('肺循环等','Other indices'),epLang('数值','Value')],rows.map(([x,v,u,y,z,w],i)=>[x,valWith(v,u,i===4||i===5?0:i===3?2:1),y,valWith(z,w,i===4?0:1)]));
 $('loadNotes').textContent=epLang('LVEDV 与二尖瓣关闭时的左室压 LVEDP 是前负荷的间接指标。后负荷受主动脉压、阻力及顺应性等共同影响。这里的 SVR、PVR 是模型血管床阻力，单位为伍德单位。CVP 用右房均压近似。压力变化速率受负荷影响。','LVEDV and LV pressure at mitral closure are preload surrogates. Afterload depends on pressure, resistance and compliance. SVR and PVR are model bed resistances in Wood units. Mean RA pressure approximates CVP. Pressure derivatives are load dependent.')
}


function zoneTrace(i){return lab.sources[i]??=profiles(tm,i)}
function selectMeasures(i){
 $('inMeasures').hidden=!i;$('outMeasures').hidden=!!i;
 $('bodyDefault').hidden=!!i;
 $('outputView').setAttribute('aria-pressed',!i);$('loadView').setAttribute('aria-pressed',!!i);
 $('settings').scrollTop=0;
}
function setPVGuide(){
 const i=bodySim.pv,refOK=bodySim.rest?.referenceStatus?.converged===true;
 read('pvGuide',i===1&&!refOK?epLang('静息未核实','Rest unverified'):epLang(['静息对照',bodySim.mechanicsMode?'条件性导线':'充盈与张力','隐藏参考'][i],['Rest overlay',bodySim.mechanicsMode?'Conditional guides':'P–V guides','Hide guides'][i]));
 $('pvGuide').title=i===1?(refOK?epLang('灰线为所选机械模式的无药静息环。','Grey loop: drug-free rest with the selected mechanics.'):epLang('静息参考的细胞或循环收敛未核实，暂不绘制参考环。','Cell/circulation convergence of the resting reference is unverified; the reference loop is withheld.')):i===2&&bodySim.mechanicsMode?epLang('导线随所选机械耦合变化；另一室取本搏平均容积并保持舒张，两房取平均容积。不等于临床 EDPVR / ESPVR。','Conditional guides use the selected mechanical coupling at mean atrial and opposite ventricular volumes, with the other ventricle passive. Not clinical EDPVR / ESPVR.'):'';

 $('pvGuide').setAttribute('aria-pressed',!!i)
}
const conditionalGuideMemo=new WeakMap();
function conditionalPVGuides(m,side){
 let pair=conditionalGuideMemo.get(m);
 if(!pair){pair=[];conditionalGuideMemo.set(m,pair)}
 if(pair[side])return pair[side];
 const pop=populationExample(m.adultVariant),kV=pop?.volume??1,kP=pop?.pressure??1;
 const b=m.data,mean=k=>b[k].reduce((x,y)=>x+y,0)/b[k].length/kV,cd=m.load.cd,thor=m.hemo.thor/kP,lvPassiveScale=m.load.lvPassiveScale??1;
 const ra=mean('vra'),la=mean('vla'),other=mean(side?'vlv':'vrv'),out=new Float64Array(4);
 // Conditional pressure-volume relation, not a fitted independent chamber
 // elastance curve. Keep other chambers at their beat-mean volume and the
 // opposite ventricle passive while exploring this chamber.
 return pair[side]=[0,1].map(active=>Float64Array.from({length:294},(_,i)=>{
   const V=i+7,rv=side?V:other,lv=side?other:V;
   const rt=side?active*m.rvStrength:0,lt=side?0:active*m.lvStrength;
   const prv=passivePressure(rv,true,cd)+.407*rt*(rv-7)+thor;
   const plv=passivePressure(lv,false,cd)*lvPassiveScale+2.45*lt*(lv-7)+thor;
   mechanicalLoads(m.mechanicsMode,ra,rv,la,lv,prv,plv,cd,rt,lt,out,lvPassiveScale);
   return side?prv+out[0]+out[3]:plv+out[0]+out[2]
 }))
}
function drawPVGuide(g,m,side,v,x,y,L,R,top,bot){
 if(bodySim.pv===1&&bodySim.rest?.referenceStatus?.converged!==true)return;
 g.save();g.beginPath();g.rect(L,top,R-L,bot-top);g.clip();
 g.lineWidth=1.25;g.setLineDash([4,3]);
 if(bodySim.pv===1){
   const r=bodySim.rest.data;
   g.strokeStyle='#acbeca';g.beginPath();
   for(let j=0;j<r[v].length;j+=3)g.lineTo(x(r['v'+v][j]),y(r[v][j]));
   g.closePath();g.stroke()
 }else{
   const pop=populationExample(m.adultVariant),kV=pop?.volume??1,kP=pop?.pressure??1;
   for(const active of [0,1]){
     g.strokeStyle=active?'#ffcb78':'#7be5c2';g.beginPath();
     for(let V=7;V<=300;V++){
       const P=m.mechanicsMode?conditionalPVGuides(m,side)[active][V-7]:
          passivePressure(V,side,m.load.cd)*(side?1:(m.load.lvPassiveScale??1))+active*(side?.407*m.rvStrength:2.45*m.lvStrength)*(V-7)+m.hemo.thor/kP;
       g.lineTo(x(V*kV),y(P*kP))
     }
     g.stroke()
   }
 }
 g.restore()
}


