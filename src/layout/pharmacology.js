// One small launch button in the state strip. The lab occupies the response pane;
// only the intervention state persists when the user returns to another monitor.
const rxNames={
 epi:['肾上腺素','Epinephrine','EPI',0,'低暴露时 β₂ 舒血管较明显。提高浓度，比较 α₁ 收缩作用。','At low exposure β₂ dilation predominates. Increase exposure to compare α₁ constriction.'],
 ne:['去甲肾上腺素','Norepinephrine','NE',1,'α₁ 升压与 β₁ 兴奋并存。切到手动，比较去除反射后的心率。','α₁ raises pressure while β₁ stimulates the heart. Switch to Manual to remove reflexes.'],
 iso:['异丙肾上腺素','Isoproterenol','ISO',0,'β₁ 加快起搏、增强收缩，β₂ 降低体循环阻力。','β₁ increases rate and contractility. β₂ lowers systemic resistance.'],
 phe:['去氧肾上腺素','Phenylephrine','PE',1,'以 α₁ 缩血管为主。自动模式可见升压后的反射性减速。','α₁ constriction raises pressure. Watch for reflex slowing in Auto.'],
 atr:['阿托品','Atropine','ATR',3,'阻断 M₂，解除迷走对结区的抑制。本实验不模拟小量时的短暂减速。','M₂ block removes vagal braking. Transient low-exposure slowing is not modeled.'],
 pro:['普萘洛尔','Propranolol','PRO',0,'竞争阻断 β₁ 和 β₂。切到运动，比较交感驱动和实际心率。','Competitive β₁ and β₂ block. Compare sympathetic drive and heart rate during exercise.'],
 met:['美托洛尔 · β₁','Metoprolol · β₁','MET',0,'β₁ 偏选择性阻断；高暴露也占据 β₂。比较两受体占有。','Preferential β₁ blockade; higher exposure also occupies β₂. Compare binding at both sites.'],
 esm:['艾司洛尔 · β₁','Esmolol · β₁','ESM',0,'β₁ 偏选择性，短时程示例。对照 MET 停泵后的消除。','Preferential β₁ block with short model kinetics. Compare washout with MET.'],
 car:['卡维地洛 · α₁+β','Carvedilol · α₁+β','CAR',1,'α₁、β₁、β₂ 同时阻断。关注 α₁ 净激活和阻力；虚拟暴露并非实际给药途径。','α₁, β₁ and β₂ blockade. Compare α₁ activation and vascular resistance; virtual exposure, not a real administration route.'],
 pin:['吲哚洛尔 · β+ISA','Pindolol · β+ISA','PIN',0,'非选择 β 部分激动。低、高交感或合用 ISO 时可有不同净作用；虚拟暴露。','Nonselective β partial agonism. Net effect changes with tone or ISO co-exposure; virtual exposure.'],
 ace:['醋丁洛尔 · β₁+ISA','Acebutolol · β₁+ISA','ACE',0,'β₁ 偏选择性伴弱部分激动；不模拟活性代谢物。仅虚拟暴露。','Preferential β₁ block with mild partial agonism; active metabolite omitted. Virtual exposure only.'],
 ici:['ICI 118,551 · 研究','ICI 118,551 · research','ICI',2,'研究工具，偏 β₂ 拮抗，高暴露也可占据 β₁。仅建竞争作用，不模拟逆激动或实际用药。','Research tool, preferential β₂ antagonism with β₁ binding at high exposure. Competition only; no inverse agonism or clinical use.']
};
const rxSiteNames=['β₁','α₁','β₂','M₂'],rxPalette=['#cca6ff','#ffb36a','#72ccff','#60e4c1'];
const rxUI={byTarget:false,key:'ne',way:0,level:.5,site:1,tab:0,restore:[0,0],seen:0,notice:null,point:null,showMap:true,long:false};
const rxList=()=>bodySim.start?.rx||[];
const rxName=id=>rxNames[id][epLang(0,1)];
const rxShown=()=>state.panel===3&&bodySim.page===3;
const rxLimitLabel=()=>rxList().some(x=>x.rate)?epLang('直达平台','Equilibrate'):epLang('洗脱至稳态','Wash out');
const rxJumpHint=()=>epLang('按现有泵速求药代极限，未输注的药物将洗脱。另起观察时间窗，逐搏检验循环稳态，短暂外推不作为稳态样本。','Apply the kinetic limit at current rates. Non-infused agents wash out. Start a new observation window; exclude transient extrapolations from steady-state samples.');
const rxNote=()=>rxNames[rxUI.key][epLang(4,5)];
const rxFmt=n=>!Number.isFinite(n)?'—':n===0?'0':Math.abs(n)<.001?n.toExponential(2):Math.abs(n)<.1?n.toFixed(4):Math.abs(n)<100?n.toFixed(2):n.toPrecision(4);
const rxPc=v=>v<=0?'0%':v>=1?'100%':v<.001?(100*v).toExponential(1)+'%':v>.99?(100*v).toFixed(v>.99999?5:v>.999?4:3)+'%':(100*v).toFixed(v<.1?1:0)+'%';
function rxPP(v){const p=100*v;return Math.abs(p)>0&&Math.abs(p)<.1?(p>0?'+':'')+p.toExponential(1):signed(p,1)}
const rxSliderCache=new Map();
function rxSlider(id){
 if(rxSliderCache.has(id))return rxSliderCache.get(id);
 const {min,max}=rxDoseBounds(id),low=[],high=[];
 // Keep the old 0.1 … 4 slider integer indices 1 … 40. At either end
 // use 1-2-5 decade ticks, including exact bounds.
 for(let e=Math.round(Math.log10(min));e<=Math.round(Math.log10(max));e++)for(const a of [1,2,5]){
   const x=Number((a*Math.pow(10,e)).toPrecision(12));
   if(x>=min&&x<.1)low.push(x);
   if(x>4&&x<=max)high.push(x)
 }
 if(low[0]!==min)low.unshift(min);
 if(high[high.length-1]!==max)high.push(max);
 const values=[...low,...Array.from({length:40},(_,i)=>(i+1)/10),...high],from=1-low.length,to=40+high.length;
 const result={values,from,to,at:i=>values[Math.round(i)-from],index:x=>values.reduce((best,v,i)=>Math.abs(Math.log(v/x))<Math.abs(Math.log(values[best]/x))?i:best,0)+from};
 rxSliderCache.set(id,result);return result
}
function rxClampLevel(id,x){
 const {min,max}=rxDoseBounds(id);return Number.isFinite(x)?clamp(x,min,max):.5
}
function rxEditDose(){
 const {min,max}=rxDoseBounds(rxUI.key),l=epLang;
 $('rxExactValue').min=min;$('rxExactValue').max=max;$('rxExactValue').value=rxUI.level;
 read('rxExactTitle',l('精确设置教学暴露','Set exact model exposure'));
 read('rxExactLabel',rxUI.way?l('目标平台 Cp∞ · U/L*','Target plateau Cp∞ · U/L*'):rxUI.byTarget?l('目标 ΔCp · U/L*','Target ΔCp · U/L*'):l('单次注入量 · U','Bolus amount · U'));
 read('rxExactHelp',l('范围 ','Range ')+min+' – '+max+l('。仅为归一化教学单位；扩展大值只用于观察饱和，不是人体剂量。','. Normalized teaching units only. High values illustrate saturation, not human doses.'));
 read('rxExactApply',l('应用设置','Apply setting'));read('rxExactCancel',l('取消','Cancel'));
 $('rxExactDialog').showModal();$('rxExactValue').focus();$('rxExactValue').select()
}
const rxClock=t=>t<60?t.toFixed(1)+' s':Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function rxCompareCaption(a){
 if(!a.start.rx?.length)return '';
 const pumps=a.start.rx.filter(x=>x.rate),ext=rxExtended(pumps.map(rxPlateau));
 const parts=[];
 if(pumps.length)parts.push(epLang('当前人的输注目标 ','Current subject targets ')+pumps.map(x=>rxNames[x.id][2]+' '+rxFmt(rxPlateau(x).ce)).join(' + ')+' U/L*');
 if(ext)parts.push(epLang('扩展教学暴露（非人体剂量）','Extended model exposure (not human dosing)'));
 const wash=a.start.rx.filter(x=>!x.rate&&rxPresent(x));
 if(wash.length)parts.push(epLang('按完全洗脱后比较：','Compared after complete washout: ')+wash.map(x=>rxNames[x.id][2]).join(' + '));
 return parts.length?' · '+parts.join(' · '):''
}
function rxVisibility(){
 const on=rxShown();$('monitor').classList.toggle('rxOn',on);
 $('rxOpen').setAttribute('aria-pressed',on);
 $('rxOverlay').hidden=!on||!rxUI.showMap||state.mode===4;
 if(!on||!rxUI.showMap||state.mode===4||pediatricPopulation(bodySim.adultVariant))$('rxVasc').hidden=true;
 if(pediatricPopulation(bodySim.adultVariant))$('rxOverlay').hidden=true;
 if($('rxDrug'))rxSync();
}
function rxCleanUI(full=false){
 if(full)Object.assign(rxUI,{byTarget:false,key:'ne',level:.5,way:0,site:1,showMap:true,long:false,restore:[0,0],tab:0});
 Object.assign(rxUI,{point:null,notice:null,seen:0});rxLanguage()
}
function rxSelect(id){
 rxUI.key=id;rxUI.site=rxNames[id][3];rxUI.notice=null;rxUI.point=null;
 const existing=rxList().find(x=>x.id===id);
 if(existing?.rate){rxUI.way=1;rxUI.level=rxPlateau(existing).ce}
 rxUI.level=rxClampLevel(id,rxUI.level);
 $('rxDrug').value=id;rxSync();invalidate()
}
function rxBoundary(){
 cancelRange();stopSounds();sound.next=null;sound.loopLast=null;
 // Place an intervention at the next P onset instead of rewriting a portion of the current beat.
 // mod() can turn 1 - 2^-53 into 0. An intervention just before P must
 // finish the pending beat rather than overwrite its pre-dose history.
 if(state.clock-Math.floor(state.clock)>1e-7){commitBody(tm,trace);state.clock=Math.floor(state.clock)+1}
 bodySim.track=null;bodySim.ghost=null;bodySim.pointer=null
}
function rxSessionEvent(items,kind,id){
 const a=bodySim,sec=a.start.sec;
 if(!a.rxSession)a.rxSession={origin:sec,base:rxCapture(a.start),events:[],revision:0};
 const z=a.rxSession;
 z.atLimit=false;z.revision++;z.events.push({sec,kind,id,items:items.map(x=>({...x}))});
 if(z.events.length>100)z.events.shift();
 a.start.rx=items;rxUI.notice=null;rxUI.point=null;
 recalc();rxVisibility()
}
let rxActBusy=false;
function rxAct(kind){
 if(rxActBusy||pediatricPopulation(bodySim.adultVariant))return;
 rxActBusy=true;
 try{
   const id=rxUI.key;
   // If a partial beat will be completed, validate the exact prospective
   // state rather than committing an invalid dose or advancing time.
   const list=state.clock-Math.floor(state.clock)>1e-7?(tm.nextBody.rx||[]):rxList();
   const plan=rxDoseAction(list,id,kind,rxUI.level,bodySim.adultVariant,rxUI.byTarget);
   if(plan.error){
     if(plan.error==='inactive')return;
     const messages={
       invalid:['数值无效：请输入当前药物范围内的有限正值。','Invalid value: enter a finite positive value within this drug’s range.'],
       blocked:['同类药仍有残留。请先清药（不会静默丢弃微量暴露）。','Another drug in this class remains. Clear it first; trace exposure is not silently discarded.'],
       limit:['累计注入及活动泵的保守暴露上界超限。请降低输入、停泵或等待消除。','Combined bolus and active-pump exposure bound exceeded. Lower the input, stop the pump, or wait for clearance.']
     };
     rxUI.notice=messages[plan.error];rxSync();return
   }
   rxBoundary();rxSessionEvent(plan.items,kind,id)
 }finally{rxActBusy=false}
}
function rxClear(){
 if(!bodySim.rxSession)return;
 rxBoundary();delete bodySim.start.rx;bodySim.rxSession=null;rxCleanUI();recalc();
 rxUI.notice=['已移除药物，循环由当前状态继续调整。','Drugs removed. The circulation continues from its current state.'];rxSync()
}
function rxSettle(){
 const a=bodySim;
 if(!a.start.rx?.length){jumpSteady();return}
 rxBoundary();
 // Infinite-time PK limit is not a fictitious bolus steady state. Keep the underlying
 // posture and effort, isolate the trial clock and start fresh hemodynamic traces.
 const sceneAge=a.start.sec-a.onset;
 const limit=rxList().filter(x=>x.rate>0).map(rxPlateau),z=a.rxSession;
 z.origin=a.start.sec;z.events=[];z.atLimit=true;
 z.events.push({sec:z.origin,kind:'limit',id:rxUI.key,items:limit.map(x=>({...x}))});z.revision++;
 a.start.rx=limit;a.history=[];a.ecg=[];
 if(a.scene==='strain'&&sceneAge<13)a.onset=a.start.sec-13;
 a.history.push({...a.start.hemo,s:a.start.s,v:a.start.v,sec:a.start.sec});
 rxUI.point=null;rxUI.notice=null;
 recalc();jumpSteady();
 rxUI.notice=null;rxSync()
}
function rxChooseMode(tab){
 rxUI.tab=tab;rxUI.seen=0;
 for(let i=0;i<2;i++){
  $('rxPage'+i).hidden=i!==tab;$('rxView'+i).setAttribute('aria-pressed',i===tab)
 }
 rxSync();invalidate()
}
function rxShowLab(){
 if(rxShown()){
   const [p,q,paired]=rxUI.restore;
   selectResponse(q);setPanel(p,paired)
 }else{
   rxUI.restore=[state.panel,bodySim.page===3?0:bodySim.page,state.panel===7?ionUI.on:undefined];openResponse(3)
 }
}
function rxLegend(site){
 return [
   epLang('窦房结 · 房室结 · 心肌','SA / AV nodes · myocardium'),
   epLang('小动脉与静脉收缩','Arteriolar & venous constriction'),
   epLang('骨骼肌血管舒张','Skeletal muscle vasodilation'),
   epLang('窦房结 · 房室结 · 心房','SA / AV nodes · atria')
 ][site]
}
function initRx(){
 $('rxPane').innerHTML=`
 <div class="rxHead"><label for="rxDrug"><b id="rxHeadline"></b><small id="rxTime"></small></label>
 <button id="rxHelp"></button><button id="rxClose" aria-label="Close">×</button></div>
 <div class="rxControls">
   <div class="rxRow"><select id="rxDrug"></select><div class="rxSegment"><button id="rxBolus"></button><button id="rxPump"></button></div></div>
   <div class="rxRow"><label id="rxIntensity" for="rxLevel"></label><input id="rxLevel" min="1" max="40" value="5" step="1" type="range"><button type="button" id="rxDose" aria-haspopup="dialog"></button><button id="rxGive"></button></div>
   <div class="rxRow rxTools"><button id="rxAdvance">+10 s</button><button id="rxLimit"></button><button id="rxStop"></button><button id="rxClear"></button><span id="rxUnits"></span></div>
   <div id="rxSizeRow" hidden><button id="rxMatchCp" type="button" aria-pressed="false"></button><span id="rxSizeText"></span></div>
   <div id="rxActive" hidden></div>
 </div>
 <dialog id="rxExactDialog" aria-labelledby="rxExactTitle">
  <form id="rxExactForm" style="padding:20px;display:grid;gap:12px">
   <b id="rxExactTitle"></b>
   <label for="rxExactValue" id="rxExactLabel"></label>
   <input type="number" id="rxExactValue" inputmode="decimal" step="any" required style="max-width:100%">
   <p id="rxExactHelp" style="white-space:normal;margin:0"></p>
   <div style="display:flex;justify-content:flex-end;gap:8px">
    <button type="button" id="rxExactCancel"></button><button type="submit" id="rxExactApply"></button>
   </div>
  </form>
 </dialog>
 <div class="rxRow rxNumbers" id="rxMetrics"></div>
 <div class="rxRow rxSwitch"><div class="rxSegment"><button id="rxView0"></button><button id="rxView1"></button></div><button id="rxMap"></button></div>
 <div id="rxPage0">
  <div class="rxRow rxConc"><span><i></i><span id="rxCpText"></span> <b id="rxCp"></b></span><span><i></i><span id="rxCeText"></span> <b id="rxCe"></b></span><small>U/L*</small></div>
  <div id="rxPlotWrap"><canvas id="rxPlot" role="img"></canvas><output id="rxProbe" hidden></output></div>
  <div class="rxRow rxXAxis"><small id="rxScale"></small><small id="rxPred"></small><button id="rxZoom"></button></div>
 </div>
 <div id="rxPage1" hidden>
   <div class="rxGrid rxTableHead"><span id="rxReceptor"></span><span id="rxBarTitle"></span><span id="rxOccTitle"></span><span id="rxActTitle"></span></div>
   <div id="rxSites"></div>
   <div class="rxRow rxLegend"><span id="rxNative"></span><span id="rxAgonism"></span><span id="rxAntagonism"></span></div>
 </div>
 <div id="rxOrgan"><canvas id="rxGlyph" aria-hidden="true"></canvas><div><b id="rxTarget"></b><div id="rxMechanism"></div></div></div>
 <div id="rxStatus" role="status"></div>`;
 $('monitor').querySelector('header').prepend($('rxPane').querySelector('.rxHead'));
 $('rxDrug').innerHTML=Object.keys(rxNames).map(id=>'<option value="'+id+'"></option>').join('');
 $('rxSites').innerHTML=rxSiteNames.map((x,i)=>'<button class="rxGrid" data-rx-site="'+i+'" style="--c:'+rxPalette[i]+'"><b>'+x+'</b><span class="rxTrack"><i></i><i></i><i></i></span><span></span><strong></strong></button>').join('');
 $('rxMetrics').innerHTML=['HR','MAP','CO','SVR','PR'].map((key,i)=>'<div><small>'+key+' <em>'+['bpm','mmHg','L/min','WU','ms'][i]+'</em></small><b>—</b><span>—</span></div>').join('');
 $('rxMatchCp').onclick=()=>{
   rxUI.byTarget=!rxUI.byTarget;rxUI.notice=null;rxUI.point=null;rxSync();invalidate()
 };
 $('rxOpen').onclick=rxShowLab;$('rxClose').onclick=rxShowLab;
 $('rxDrug').onchange=e=>rxSelect(e.target.value);
 $('rxLevel').oninput=e=>{const x=rxSlider(rxUI.key).at(Number(e.target.value));if(Number.isFinite(x)){rxUI.level=x;rxUI.notice=null;rxSync();invalidate()}};
 $('rxDose').onclick=rxEditDose;
 $('rxExactCancel').onclick=()=>$('rxExactDialog').close();
 $('rxExactForm').onsubmit=e=>{
   e.preventDefault();const input=$('rxExactValue'),x=input.valueAsNumber,{min,max}=rxDoseBounds(rxUI.key);
   if(!Number.isFinite(x)||x<min||x>max){input.reportValidity();return}
   rxUI.level=x;rxUI.notice=null;$('rxExactDialog').close();rxSync();invalidate()
 };
 $('rxBolus').onclick=()=>{rxUI.way=0;rxUI.notice=null;rxSync();invalidate()};
 $('rxPump').onclick=()=>{rxUI.way=1;rxUI.notice=null;rxSync();invalidate()};
 $('rxGive').onclick=()=>rxAct(rxUI.way?'pump':'inject');
 $('rxStop').onclick=()=>rxAct('stop');$('rxClear').onclick=rxClear;
 $('rxAdvance').onclick=advanceBody;$('rxLimit').onclick=rxSettle;
 $('rxActive').onclick=e=>{const b=e.target.closest('[data-rx-id]');if(b)rxSelect(b.dataset.rxId)};
 $('rxHelp').onclick=()=>{openAtlasGuide();bookPage(all('#pages>section').findIndex(x=>x.id==='rxChapter'))};
 $('rxMap').onclick=()=>{rxUI.showMap=!rxUI.showMap;rxVisibility();invalidate()};
 all('[data-rx-site]').forEach((el,n)=>el.onclick=()=>{rxUI.site=n;rxSync();invalidate()});
 for(let i=0;i<2;i++)$('rxView'+i).onclick=()=>rxChooseMode(i);
 $('rxZoom').onclick=()=>{rxUI.long=!rxUI.long;rxUI.seen=0;invalidate()};
 const plot=$('rxPlot');
 plot.onpointermove=e=>{const r=plot.getBoundingClientRect();rxUI.point=e.clientX-r.left;invalidate()};
 plot.onpointerdown=plot.onpointermove;
 plot.onpointerleave=plot.onpointercancel=()=>{rxUI.point=null;$('rxProbe').hidden=true;invalidate()};
 rxLanguage()
}

function rxLanguage(){
 const l=epLang;
 const labels={
  rxHeadline:['药理实验','Drug lab'],rxClose:['×','×'],rxTab:['药理','Drugs'],rxHelp:['原理与边界 ↗','Model guide ↗'],
  rxBolus:['单次注射','Bolus'],rxPump:['持续输注','Infusion'],rxStop:['停泵','Stop'],rxClear:['清药','Clear'],
  rxUnits:['教学单位','Model units'],rxView0:['浓度曲线','Kinetics'],rxView1:['受体作用','Receptors'],
  rxCpText:['血浆 Cp','Plasma Cp'],rxCeText:['效应室 Ce','Effect Ce'],rxReceptor:['靶点','Site'],rxBarTitle:['受体占位','Binding'],
  rxOccTitle:['本药占有','Drug occ.'],rxActTitle:['总激活','Activation'],rxNative:['内源','Endogenous'],
  rxAgonism:['激动剂占位','Agonist occ.'],rxAntagonism:['阻滞剂占位','Blocker occ.']
 };
 for(const [id,val] of Object.entries(labels))read(id,l(...val));
 for(const opt of $('rxDrug').options)writeText(opt,rxName(opt.value));
 $('rxDrug').value=rxUI.key;
 $('rxDrug').setAttribute('aria-label',l('选择实验药物','Select a study drug'));
 $('rxClose').setAttribute('aria-label',l('返回监测','Back to monitoring'));
 $('rxPlot').setAttribute('aria-label',l('横轴为模拟时间，纵轴为归一化浓度。实线为给药记录，虚线为预测。','Simulated time versus normalized concentration. Solid lines show history, dashes show prediction.'));
 $('rxHelp').title=l('查看药理原理、实验步骤、模型参数与参考资料','See equations, assumptions, experimental steps and sources');
 $('rxClear').title=l('移除全部模拟药物，保留当前循环状态','Remove all drugs and keep the current circulation');
 $('rxUnits').title=l('Cp∞ 是维持所设泵速时预计的血浆平台，不是当前浓度。当前值见「血浆 Cp」和「效应室 Ce」。U 为任意教学单位，L* 为标准化容积，不能换算为临床剂量。','Cp∞ is the plasma plateau expected if the selected pump rate is maintained, not the current concentration. See Plasma Cp and Effect Ce for current values. U is an arbitrary model unit; L* is a standardized volume. Do not convert to clinical doses.');
 $('rxLimit').title=rxJumpHint();
 $('rxOccTitle').title=l('选中药物的受体占有比例。不论是完全激动、部分激动还是中性拮抗，均计入占有。','Fraction bound by the selected drug, whether full agonist, partial agonist, or neutral antagonist.');
 $('rxActTitle').title=l('总激活＝内源占位＋各药占位×内在效能 ε（0～1）。占有不等于激活。','Total activation = endogenous binding + sum of drug binding × efficacy ε (0–1). Occupancy is not activation.');
 $('rxAntagonism').title=l('粉色斜纹按阻滞剂药物类别显示占位；有 ISA 的部分激动剂仍贡献激活。','Pink stripes show blocker-class binding. Blockers with ISA still contribute activation.');
 rxUI.level=rxClampLevel(rxUI.key,rxUI.level);
 rxChooseMode(rxUI.tab)
}
function rxSync(){
 if(!$('rxDrug'))return;
 const l=epLang,id=rxUI.key,list=rxList(),a=bodySim,z=a.rxSession;
 const active=list.filter(rxPresent);
 const short=active.map(x=>rxNames[x.id][2]).join('+');
 $('rxOpen').classList.toggle('rxLive',!!active.length);
 read('rxOpenName',short&&!rxShown()?short:l('药理实验','Drug lab'));
 $('rxOpen').title=pediatricPopulation(a.adultVariant)?l('儿童药理未建模；仅展示范围说明','Pediatric pharmacology is not modeled; view scope'):active.length?active.map(x=>rxName(x.id)+(x.rate?l(' · 输注中',' · Infusing'):l(' · 消除中',' · Clearing'))).join(' / '):l('在当前生理状态下给药','Test a drug in the current body state');
 $('rxOpen').setAttribute('aria-label',l('药理实验','Drug lab')+(short?' · '+short:''));
 $('replayCase').title=l('保留体位与设置，从无药静息重新实验','Replay the scenario from drug-free rest');
 if(!rxShown())return;
 const unavailable=pediatricPopulation(a.adultVariant);
 $('rxPane').classList.toggle('populationDrugUnavailable',unavailable);
 if(unavailable){
   $('rxGive').disabled=true;$('rxStatus').classList.add('rxWarn');
   read('rxStatus',l('此人群未建立儿童药代与受体反应模型，不能用成人参数推算。给药和预演均已停用；切回成人可继续药理实验。','Pediatric kinetics and receptor responses are not modeled. Adult parameters cannot be substituted. Administration and previews are off; switch to an adult for the drug lab.'));
   read('rxTime',l('儿童药理未建模','Pediatric drugs not modeled'));return
 }
 const x=list.find(item=>item.id===id);
 const pump=rxUI.way===1,plan=rxSizePlan(id,rxUI.level,a.adultVariant,rxUI.byTarget);
 const {rate,amount,delta,vc}=plan;
 const blocked=active.some(t=>t.id!==id&&!!rxAgents[t.id].block===!!rxAgents[id].block);
 const top=pump?rate:amount;
 $('rxBolus').setAttribute('aria-pressed',!pump);$('rxPump').setAttribute('aria-pressed',pump);
 const slider=rxSlider(id),pos=slider.index(rxClampLevel(id,rxUI.level));
 $('rxLevel').min=slider.from;$('rxLevel').max=slider.to;$('rxLevel').value=pos;
 $('rxLevel').style.setProperty('--percent',100*(pos-slider.from)/(slider.to-slider.from)+'%');
 read('rxIntensity',pump?l('泵速','Rate'):rxUI.byTarget?l('折算量','Amount'):l('注入量','Amount'));
 const fmtLevel=x=>x>=.1&&x<=4&&Math.abs(x*10-Math.round(x*10))<1e-9?x.toFixed(1):rxFmt(x);
 read('rxDose',(pump?top.toPrecision(3):fmtLevel(top))+(pump?' U/min':' U'));
 read('rxUnits',pump?l('目标 Cp∞ ','Target Cp∞ ')+fmtLevel(rxUI.level)+' U/L*':l('教学单位','Model units'));
 const txt=pump?l('目标平台 Cp∞ ','Target Cp∞ ')+fmtLevel(rxUI.level)+' U/L*':l('初始血浆浓度增量 ','Initial rise in Cp ')+rxFmt(delta)+' U/L*';
 const size=populationExample(a.adultVariant),senior=isOlderExample(a.adultVariant);
 $('rxSizeRow').hidden=!size&&!senior;
 $('rxMatchCp').hidden=pump||!size;
 read('rxMatchCp',rxUI.byTarget?l('按 ΔCp','Set ΔCp'):l('按总量','Set amount'));
 $('rxMatchCp').setAttribute('aria-pressed',rxUI.byTarget);
 $('rxMatchCp').setAttribute('aria-label',rxUI.byTarget?l('当前按 ΔCp，点按切换为总量','Setting ΔCp. Switch to amount'):l('当前按总量，点按切换为 ΔCp','Setting amount. Switch to ΔCp'));
 $('rxMatchCp').title=l('切换总量 U 或目标浓度增量 U/L*。保留输入数值，下一次注射生效。','Switch amount or target ΔCp. Keep the input number. Applies to the next bolus.');
 read('rxSizeText',senior?l('等体型 · 窦房结正向 β 驱动 ×','Matched size · sinus β gain ×')+(a.olderResponse?'0.80':'1.00'):
   size?size.weight+' kg · '+(pump?'CL ×'+Math.pow(vc,.75).toFixed(2)+' · Cp∞ '+rxFmt(rxUI.level):'Vc ×'+vc.toFixed(2)+' · ΔCp '+rxFmt(delta))+' U/L*':'');
 $('rxSizeText').title=l('按预设体重缩放。修改测量体重不会改写药代。','Scaled to preset mass. Measurement edits do not change kinetics.');
 $('rxDose').setAttribute('data-predicted-cp',String(pump?rxUI.level:delta));
 $('rxLevel').title=txt+' · '+l('两端为对数刻度；点击数值精确设置。','Log tails; click the value for exact input.');
 $('rxDose').title=txt+' · '+l('精确设置（教学单位）','Exact setting (model units)');
 $('rxDose').setAttribute('aria-label',$('rxDose').title);
 $('rxLevel').setAttribute('aria-valuetext',txt+' · '+$('rxDose').textContent);
 read('rxGive',pump?(x?.rate?l('调速','Update'):l('开泵','Start')):l('注射','Inject'));
 $('rxGive').title=txt+l('，从 P 波起点施加。',' at P onset.');
 const sizeOverflow=!pump&&rxAboveCeiling(id,delta);
 $('rxGive').disabled=blocked||sizeOverflow;
 $('rxGive').setAttribute('aria-describedby','rxStatus');
 $('rxStop').disabled=!x?.rate;$('rxClear').disabled=!z;
 $('rxLimit').disabled=!list.length||(rxEquilibrated(list)&&!!a.track?.ready);
 read('rxLimit',list.length?rxLimitLabel():l('直达平衡态','Equilibrate'));
 $('rxActive').hidden=!active.length;
 const chips=active.map(t=>'<button data-rx-id="'+t.id+'" aria-pressed="'+(t.id===id)+'">'+rxNames[t.id][2]+' · '+(t.rate?l('泵入 ','Pump ')+t.rate.toPrecision(3)+' U/min':l('消除中','Clearing'))+'</button>').join('');
 if($('rxActive').innerHTML!==chips)$('rxActive').innerHTML=chips;
 read('rxMap',state.mode===4?l('超声已联动','Echo linked'):l('靶点定位','Show sites'));
 $('rxMap').disabled=state.mode===4;$('rxGlyph').hidden=!rxUI.showMap&&state.mode!==4;$('rxMap').setAttribute('aria-pressed',rxUI.showMap&&state.mode!==4);
 const ref=z?.base,vals={hr:tm.hr,map:tm.hemo.map,co:tm.hemo.co,svr:tm.hemo.svr,pr:tm.pr};
 Array.from($('rxMetrics').children).forEach((el,i)=>{
   const k=Object.keys(vals)[i],d=[0,0,2,1,0][i],v=vals[k],r=ref?.[k];
   const delta=Number.isFinite(v)&&Number.isFinite(r)?Number(v.toFixed(d))-Number(r.toFixed(d)):0;
   writeText(el.children[1],Number.isFinite(v)?v.toFixed(d):'—');
   writeText(el.children[2],Number.isFinite(r)&&Number.isFinite(v)?'Δ '+signed(delta,d):'—');
   el.title=l('给药前最后完成搏 ','Last completed pre-dose beat ')+(Number.isFinite(r)?r.toFixed(d):'—')+l('。机械模式等设置变化也会影响 Δ。','. Changes to mechanics or other settings can also alter Δ.')+(k==='svr'&&tm.coronarySummary?l('。定量冠床开启，SVR 指非冠外周床；模式切换也会改变 Δ。','. Quantitative coronaries enabled: SVR is the noncoronary bed; changing modes can also alter Δ.'):'');
 });
 const ok=a.track?.ready&&rxEquilibrated(list),extended=(pump?rxUI.level:delta)>4||rxExtended(list);
 let note=rxUI.notice?l(...rxUI.notice):
 blocked?l('同类药须先清药。每轮可合用一种激动剂和一种阻断剂。','Clear the other drug first. One agonist and one blocker per run.'):
 tm.extrapolated?l('超出模型示例范围，数值仅供观察方向。','Outside the model range. Interpret direction only.'):
 z?.atLimit&&ok?(list.length?l('已达输注平台及循环稳态','Infusion and circulation settled'):l('已洗脱，循环已达稳态','Washed out and settled')):
 z?.atLimit&&!ok?l('药代已达极限。循环尚未达到稳态判据。','Kinetic limit reached. Circulation is still settling.'):
 !state.run&&list.length?l('已暂停。播放或点 +10 s 继续观察。','Paused. Play or advance 10 s to observe the response.'):
 !z?(pump?txt:l('虚线预演单次注射。点「注射」后，从下一搏观察。','Dashed preview. Inject and watch the next beats.')):
 !x&&active.length?l('切换选项不改变已给的药。点药物标签可查看其浓度。','Selecting a drug does not administer it. Pick an active tag to inspect it.'):
 state.lock?l('固定心率对照，其他效应保留。','Rate locked. Other effects remain.'):
 l('Δ 相对首剂前最后完成搏；也含同期其他生理变化。占有和激活在每搏起点更新。','Δ from the last completed pre-dose beat; other simultaneous physiology may affect it. Binding updates at P onset.');
 if(sizeOverflow)note=l('该体型的初始浓度增量将超过模型上限。请减小总量或切至按 ΔCp。','The initial increment exceeds the model limit for this size. Reduce the amount or set ΔCp.');
 else if(extended)note=l('扩展教学暴露，不代表人体剂量或可靠的极端生理反应。','Extended model exposure: not a human dose or a reliable extreme physiological response.')+' '+note;
 read('rxStatus',note);
 $('rxStatus').classList.toggle('rxWarn',!!(sizeOverflow||blocked||tm.extrapolated||rxUI.notice||extended));
 const binding=tm.rx||rxPD([],tm.control.s,tm.control.v);
 const rows=$('rxSites').children;
 for(let j=0;j<4;j++){
  const r=binding.sites[j],el=rows[j],c=el.children;
  el.setAttribute('aria-pressed',j===rxUI.site);
  [r.endo,r.stim,r.block].forEach((n,i)=>{c[1].children[i].style.width=(n*100)+'%'});
  writeText(c[2],rxPc(r.share[id]||0));writeText(c[3],rxPc(r.active));
  const e=rxEfficacy(id,j),cAct=r.activation[id]||0;
  el.title=rxLegend(j)+' · '+l('内源 ','Endogenous ')+rxPc(r.endo)+' · '+l('激动剂占位 ','Agonist binding ')+rxPc(r.stim)+' · '+l('阻滞剂占位 ','Blocker binding ')+rxPc(r.block)+' · '+l('未结合 ','Free ')+rxPc(r.free)+' · '+l('所选药效能 ','Selected drug ε ')+(rxAgents[id].k[j]?e.toFixed(2):'—')+' · '+l('本药激活贡献 ','Selected contribution ')+rxPc(cAct)
 }
 const n=rxUI.site,r=binding.sites[n],epsilon=rxEfficacy(id,n),partial=epsilon>0&&epsilon<1;
 $('rxTarget').style.color=rxPalette[n];
 read('rxTarget',rxSiteNames[n]+'  '+rxLegend(n)+(partial?' · ISA ε='+epsilon.toFixed(2):'')+(rxUI.tab?'':'  ·  '+l('激活 ','Active ')+rxPc(r.active)));
 const effect=[l('左室主动应力指数（固定标尺） ','LV active stress index (fixed scale) ')+tm.lvStrength.toFixed(2)+'×',l('血管直接阻力系数 ','Direct vascular factor ')+binding.resistance.toFixed(2)+'×',l('血管直接阻力系数 ','Direct vascular factor ')+binding.resistance.toFixed(2)+'×',l('房室结传导 ','AV node ')+Math.round(tm.nodal)+' ms'][n];
 const share=r.active&&r.external?r.external/r.active:0;
 const deltaText=l('净激活 ','Net ')+rxPP(r.delta)+' pp';
 const breakdown=partial?l('本药激活贡献 ','Drug activation ')+rxPc(r.activation[id]||0):
   r.external?l('药物占激活 ','Drug share ')+rxPc(share):r.block?l('阻滞剂占位 ','Blocker bound ')+rxPc(r.block):'';
 read('rxMechanism',rxUI.tab?[effect,deltaText,breakdown].filter(Boolean).join(' · '):rxNote());
 $('rxMechanism').title=l('净激活比较同一神经驱动的有药与无药总激活（pp 为百分点）；部分激动的内在效能介于 0 与 1。若单药效能高于内源激活，则净激动；若低于，则净拮抗。合用时也与激动剂竞争。','Net activation compares total activation at the same neural drive with/without drug (pp = percentage points). Partial efficacy lies between 0 and 1. When efficacy exceeds drug-free activation, a single partial agonist raises total activation; when lower, it reduces total activation. It also competes with a co-administered agonist.');
 rxUI.seen=0
}


// The same analytic propagator drives the preview, past drug events, cursor and worker.
// No clock in this view advances independently of the beat solver.
function rxCanvas(el){
 const w=el.clientWidth,h=el.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
 if(w<2||h<2)return null;
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){
   el.width=Math.round(w*d);el.height=Math.round(h*d)
 }
 const g=el.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 return {g,w,h}
}
function rxCircle(g,x,y,r,fill,stroke=null,width=1){
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
function rxDrawPlot(now,live){
 const c=rxCanvas($('rxPlot'));if(!c)return;
 const {g,w,h}=c,id=rxUI.key,z=bodySim.rxSession,l=epLang;
 const [,tb,f,te]=rxAgents[id].t;
 let events=(z?.events||[]).map(e=>({t:e.sec-z.origin,x:e.items.find(d=>d.id===id)}));
 const preview=!events.some(e=>e.x);
 read('rxZoom',rxUI.long?l('看起效','Onset'):l('看全程','Long view'));
 $('rxZoom').setAttribute('aria-pressed',!!rxUI.long);
 $('rxZoom').disabled=false;
 if(preview){
   const plan=rxSizePlan(id,rxUI.level,bodySim.adultVariant,rxUI.byTarget);
   if(!plan||(!rxUI.way&&rxAboveCeiling(id,plan.delta))){
     // No invented trace or tooltip for an input the experiment rejects.
     // If observations already exist the live trace below remains available.
     $('rxProbe').hidden=true;$('rxZoom').disabled=true;
     read('rxScale',l('浓度 (U/L*)','Conc. (U/L*)'));
     read('rxPred',l('超出模型范围，不预演','Outside model range; no preview'));return
   }
   const x=rxEmpty(id,plan.vc);
   if(rxUI.way)x.rate=plan.rate;
   else{x.fast=f*plan.delta;x.slow=(1-f)*plan.delta}
   events=[{t:0,x}];now=0
 }else events=events.filter((e,i,a)=>e.x&&(i===0||!a[i-1].x||a[i-1].x.rate!==e.x.rate||z.events[i].id===id));
 const base=events[0].t;
 now=Math.max(0,now-base);
 const second=rxUI.long?Math.ceil(tb*5*Math.pow(rxBodyScale(bodySim.adultVariant),.25)/60)*60:Math.min(300,Math.max(60,Math.ceil(te*5/30)*30));
 const span=second*Math.max(1,Math.ceil((now+second*.12)/second));
 const mins=span>=240,unit=mins?60:1;
 const start=35,edge=w-7,top=10,btm=h-17;
 const X=t=>start+(t/span)*(edge-start);
 const curves=[],marks=[];let peak=0;
 for(let i=0;i<events.length;i++){
   const a=events[i],b=events[i+1],begin=a.t-base,end=b?b.t-base:span;
   const n=Math.max(1,Math.ceil((end-begin)/span*170));
   marks.push(begin);
   const ts=Array.from({length:n+1},(_,j)=>j/n*(end-begin));
   // Include the early effect-site peak at both minute and multi-hour scales.
   if(n>4)for(let u=.05;u<end-begin;u*=1.38)ts.push(u);
   if(now>=begin&&now<=end)ts.push(now-begin);
   const pts=ts.sort((a,b)=>a-b).map(t=>{
     const x=rxAdvance(a.x,t),cp=x.fast+x.slow;
     peak=Math.max(peak,cp,x.ce);
     return [begin+t,cp,x.ce]
   });
   curves.push(pts)
 }
 const nominal=Math.max(peak,Number.MIN_VALUE*100)/4,pow=Math.pow(10,Math.floor(Math.log10(nominal)));
 const step=peak===0?1:pow*([1,2,5,10].find(x=>x>=nominal/pow)||10);
 const ymax=step*Math.max(1,Math.ceil(peak/step-1e-12)),Y=x=>btm-(btm-top)*x/ymax;
 const col=['#ffc476','#75e4e5'];
 g.font='10px "Segoe UI",sans-serif';g.lineWidth=1;g.strokeStyle='#243b4b';g.fillStyle='#9eb5c6';
 const divs=h<90?2:4;
 for(let i=0;i<=divs;i++){
   const y=Y(ymax*i/divs);g.textAlign='right';const label=ymax*i/divs;g.fillText(label>0&&label<.001?label.toExponential(1):+label.toPrecision(4),start-5,y+3);
   g.beginPath();g.moveTo(start,y);g.lineTo(edge,y);g.stroke()
 }
 for(let i=0;i<=4;i++){
   const x=X(span*i/4);g.textAlign=i===4?'right':'center';g.fillText(+(span*i/4/unit).toFixed(2),x,h-3);
   g.beginPath();g.moveTo(x,top);g.lineTo(x,btm);g.stroke()
 }
 if(!preview){
  g.fillStyle='#6dcde00b';g.fillRect(start,top,X(now)-start,btm-top);
  for(const t of marks){g.fillStyle='#f7be6b77';g.fillRect(X(t),top,1,btm-top);g.fillRect(X(t)-2,top-3,5,3)}
 }
 g.save();
 for(let k=0;k<2;k++){
   const path=new Path2D();
   for(const pts of curves)for(const p of pts)path.lineTo(X(p[0]),Y(p[k+1]));
   g.strokeStyle=col[k];g.lineWidth=1.8;
   for(let j=0;j<2;j++){
     g.save();g.beginPath();g.rect(j?X(now):start-1,0,j?edge-X(now)+1:X(now)-start+1,h);g.clip();
     g.globalAlpha=j?.77:1;g.setLineDash(j?[4,3]:[]);g.stroke(path);g.restore()
   }
 }
 g.restore();
 if(!preview){
   g.fillStyle='#e2f3ff66';g.fillRect(X(now),top,1,btm-top);
   [live.fast+live.slow,live.ce].forEach((n,i)=>rxCircle(g,X(now),Y(n),3,col[i],'#09202d'))
 }
 const output=$('rxProbe');output.hidden=rxUI.point===null;
 if(!output.hidden){
   const t=clamp((rxUI.point-start)/(edge-start),0,1)*span;
   const e=events.slice().reverse().find(q=>q.t<=t+base)||events[0];
   const v=rxAdvance(e.x,Math.max(0,t+base-e.t));
   g.fillStyle='#ebfbff99';g.fillRect(X(t),top,1,btm-top);
   [v.fast+v.slow,v.ce].forEach((n,i)=>rxCircle(g,X(t),Y(n),3,col[i]));
   writeText(output,(preview?l('预演 ','Preview '):t>now?l('预测 ','Pred. '):'')+rxClock(t)+'   Cp '+rxFmt(v.fast+v.slow)+'   Ce '+rxFmt(v.ce));
   output.style.left=X(t)>w*.55?'4px':'auto';output.style.right=X(t)>w*.55?'auto':'4px'
 }
 read('rxScale',l('时间','Time')+' ('+(mins?'min':'s')+') · '+l('浓度','Conc.')+' (U/L*)');
 read('rxPred',preview?l('虚线为预演','Dashed preview'):l('虚线为预测','Dashes predict'))
}
function rxDrawTarget(f,signal){
 const c=rxCanvas($('rxGlyph'));if(!c)return;
 const {w,h,g}=c,j=rxUI.site,r=signal.sites[j],col=rxPalette[j],x=w*.5,y=h*.5;
 const radius=Math.min(x,y)-3;
 const p=mod(f.t/tm.rr),pulse=Math.exp(-Math.pow((p-.32)*7,2));
 if(j===1||j===2){
   // Peripheral lumen schematic. Never paint systemic vascular effects onto the coronaries.
   const scale=Math.pow(signal.resistance,-.25),lumen=radius*.65*scale*(.97+.055*pulse);
   rxCircle(g,x,y,radius,col+'20',col+'99',1.1);
   rxCircle(g,x,y,radius*.87,col+'33');
   rxCircle(g,x,y,lumen,'#431f30',col,1.2);
   for(let i=0;i<4;i++){
    const a=i*2.4+p*.44,rr=lumen*(.23+.132*i);
    g.beginPath();g.ellipse(x+rr*Math.cos(a),y+rr*Math.sin(a),lumen*.265,lumen*.155,a+1,0,Math.PI*2);
    g.fillStyle='#f28c89';g.fill()
   }
 }else{
   const pulseNode=Math.exp(-Math.pow((f.t-30)/55,2));
   rxCircle(g,x,y,radius*.83,col+'17',col+'44');
   rxCircle(g,x,y,radius*(.32+.17*r.active+.20*pulseNode),col+'55',col,1.2);
   rxCircle(g,x,y,2.6,col)
 }
 const data=[[r.endo,'#91abba'],[r.stim,col],[r.block,'#ff95b0']];
 let a=-Math.PI/2;
 for(const [value,color] of data){
   g.beginPath();g.arc(x,y,radius+1,a,a+Math.PI*2*value);g.strokeStyle=color;g.lineWidth=2.3;g.stroke();
   a+=Math.PI*2*value
 }
}
function rxDrawOverlay(f,signal){
 const canvas=$('rxOverlay'),n=rxUI.site,isVessel=n===1||n===2;
 const id=rxUI.key,sites=rxAgents[id].k;
 const j=!isVessel?n:sites[0]?0:-1;
 const vasc=$('rxVasc');
 vasc.hidden=state.mode===4||!rxUI.showMap||!(isVessel||Math.abs(signal.resistance-1)>.0001);
 if(!vasc.hidden)rxDrawVessel(vasc,signal,f);
 canvas.hidden=!rxUI.showMap||state.mode===4||j<0;
 if(canvas.hidden)return;
 const c=rxCanvas(canvas);if(!c)return;
 const {g,w,h}=c,r=signal.sites[j],color=rxPalette[j],targets=[SA,AV,...(j===0?[anato[4][2],anato[14][2]]:[anato[1][2],anato[10][2]])];
 const muted=isVessel?.74:1;
 const scale=Math.max(.75,Math.min(1.5,Math.min(w,h)/515));
 const strength=Math.min(1,r.block+r.stim);
 targets.forEach((pt,i)=>{
   const [x,y]=project(pt);if(x<0||y<0||x>w||y>h)return;
   const time=[0,tm.pe*.74,tm.pr+85,tm.pr+65][i],phase=mod((f.t-time)/tm.rr);
   const radius=(i>1?16:9)*scale,glow=radius*(1.65+strength);
   const bg=g.createRadialGradient(x,y,0,x,y,glow);
   bg.addColorStop(0,color+'99');bg.addColorStop(1,color+'00');
   g.globalAlpha=muted*(.46+.5*strength);rxCircle(g,x,y,glow,bg);
   g.globalAlpha=muted*.85;rxCircle(g,x,y,radius,null,color,1.4*scale);
   g.globalAlpha=muted*(1-phase)*(.28+.71*strength);
   rxCircle(g,x,y,radius*(1.03+phase),null,color,1.5*scale);
   if(r.blockInactive>.001){
    g.globalAlpha=.55+.45*r.blockInactive;g.strokeStyle='#ff9ab5';g.lineWidth=2.5*scale;
    g.beginPath();g.moveTo(x-radius*.85,y+radius*.85);g.lineTo(x+radius*.85,y-radius*.85);g.stroke()
   }
   if(i===0){
    g.globalAlpha=.98;rxCircle(g,x+radius+8,y-13,11,'#0b1a2c',color);
    g.fillStyle=color;g.font='bold 12px Segoe UI';g.textAlign='center';g.fillText(rxSiteNames[j],x+radius+8,y-9)
   }
 });
 g.globalAlpha=1
}
function rxFrame(f){
 if(!rxShown()||pediatricPopulation(bodySim.adultVariant))return;
 if(rxUI.running!==state.run){rxUI.running=state.run;rxSync()}
 const dt=f.t/1000,z=bodySim.rxSession,id=rxUI.key,now=bodySim.start.sec+dt;
 const time=z?Math.max(0,now-z.origin):0;
 const x=rxAdvance(rxList().find(t=>t.id===id)||rxEmpty(id),dt);
 const s=tm.rx||rxPD([],tm.control.s,tm.control.v);
 if(!rxUI.seen||performance.now()-rxUI.seen>65||!state.run||rxUI.point!==null){
   read('rxTime',z?(z.atLimit?(rxList().length?epLang('平台后 +','Plateau +'):epLang('洗脱后 +','Off +')):'t ')+rxClock(time):epLang('静脉给药','IV model'));
   read('rxCp',rxFmt(x.fast+x.slow));read('rxCe',rxFmt(x.ce));
   if(!rxUI.tab)rxDrawPlot(time,x);
   rxDrawTarget(f,s);rxUI.seen=performance.now()
 }
 rxDrawOverlay(f,s)
}


// A peripheral schematic lives in the view footer, outside the coronary anatomy.
// Its resting lumen is dotted. The fourth-root relation is illustrative only.
function rxDrawVessel(canvas,signal,f){
 const c=rxCanvas(canvas);if(!c)return;
 const {g,w,h}=c,ratio=signal.resistance;
 const color=ratio>1.002?rxPalette[1]:ratio<.998?rxPalette[2]:'#bcd0de';
 const cy=h/2,span=Math.min(81,w*.43),rest=8.4,r=rest*Math.pow(ratio,-.25);
 g.save();g.fillStyle='#0a1625ed';g.beginPath();g.roundRect(.5,.5,w-1,h-1,9);g.fill();
 g.strokeStyle='#314358';g.stroke();
 const tube=(rad,fill)=>{
   g.beginPath();g.moveTo(6,cy-rad);g.lineTo(span,cy-rad);
   g.bezierCurveTo(span-2,cy-rad*.38,span-2,cy+rad*.38,span,cy+rad);
   g.lineTo(6,cy+rad);g.bezierCurveTo(9,cy+rad*.35,9,cy-rad*.35,6,cy-rad);
   g.closePath();g.fillStyle=fill;g.fill()
 };
 tube(13,color+'99');tube(r,'#542335');
 g.strokeStyle=color;g.lineWidth=1.1;g.stroke();
 g.save();g.clip();
 const pulse=.16*Math.sin(Math.PI*2*(f.t/tm.rr-.25));
 for(let i=0;i<6;i++){
   const x=5+mod(i/6+f.t/tm.rr+pulse)*(span-4),y=cy+(i%2?.4:-.35)*r;
   g.fillStyle=i%2?'#ffb392':'#e76f6c';g.beginPath();g.ellipse(x,y,3.8,2.1,-.3,0,Math.PI*2);g.fill()
 }
 g.restore();g.strokeStyle='#f5ece291';g.lineWidth=1;g.setLineDash([2,2]);
 for(const sign of [-1,1]){g.beginPath();g.moveTo(8,cy+sign*rest);g.lineTo(span-2,cy+sign*rest);g.stroke()}
 g.setLineDash([]);
 g.textAlign='center';g.textBaseline='middle';
 const x=(span+w)/2;
 g.fillStyle='#c3d6e7';g.font='10px "Segoe UI","Microsoft YaHei",sans-serif';
 g.fillText(epLang('外周血管 · 直接效应','Peripheral vessels'),x,cy-7,w-span-4);
 g.fillStyle=color;g.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';
 g.fillText(epLang('阻力 ','R ')+'×'+ratio.toFixed(2),x,cy+7,w-span-4);
 g.restore()
}

