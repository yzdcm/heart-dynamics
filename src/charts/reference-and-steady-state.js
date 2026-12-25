// Separate experimental clock. Compare three non-overlapping time-weighted blocks.
const steadLimits={hr:2,map:2,sv:2,co:.18,svr:.45,cvp:.45};
const steadKeys=['hr','sbp','dbp','map','sv','co','ef','edv','cvp','svr','pap','pr'];
const steadyCorKeys=['corLeft','corRight','corTone'];
function steadyKey(a){return JSON.stringify([!!a.olderResponse&&isOlderExample(a.adultVariant),a.rxSession?.revision||0,a.mechanicsMode||0,adultVariantKey(a.adultVariant),a.coronaryMode||'relative',corEnabled(a.coronaryMode)?state.dominance:null,a.scene,a.auto,a.onset,a.vent,a.respRate,a.effort,a.auto?null:a.hand])}
function steadyReset(a){
 a.track={key:steadyKey(a),rows:[],phase:0,born:a.start.sec,ready:false};
}
function steadyAdd(a,m){
 // A beat spanning two respiratory rates is a transition, not steady data.
 if(m.resp.steps||!rxEquilibrated(a.start.rx)||m.extrapolated){steadyReset(a);a.track.born=m.nextBody.sec;return}
 if(!a.track||a.track.key!==steadyKey(a))steadyReset(a);
 const b=a.track,dt=m.rr/1000,rate=m.breath?m.resp.hz:0;
 b.phase+=dt*rate;
 const cor=m.coronarySummary,extra=cor?{corLeft:cor.left,corRight:cor.right,corTone:cor.tone}:{};
 const keys=cor?[...steadKeys,...steadyCorKeys]:steadKeys;
 b.rows.push({...m.hemo,...extra,pr:m.pr,sec:m.nextBody.sec,phase:b.phase,dt,rate});
 while(b.rows.length>1&&b.rows[0].sec<m.nextBody.sec-65)b.rows.shift();
 b.ready=false;
 if(a.scene==='strain'&&m.control.t<30)return;
 const blocks=[],width=rate?(rate>.15?2:1):6;
 for(let i=0;i<3;i++){
   const end=(rate?b.phase:m.nextBody.sec)-i*width,begin=end-width;
   let sum=0,covered=0,avg=Object.fromEntries(keys.map(k=>[k,0]));
   if(begin<(rate?0:b.born)-1e-7)return;
   for(const row of b.rows){
     const x=rate?row.phase:row.sec;
     const span=Math.max(0,Math.min(x,end)-Math.max(begin,x-row.dt*(rate?row.rate:1)));
     const w=span/(rate?row.rate||1:1);
     if(w<=0)continue;
     covered+=span;
     if(keys.some(k=>!Number.isFinite(row[k])))return;
     sum+=w;for(const k of keys)avg[k]+=w*row[k]
   }
   if(sum<1||covered<width-1e-7)return;
   for(const k of keys)avg[k]/=sum;
   blocks.push(avg)
 }
 if(!Object.entries(steadLimits).every(([k,d])=>{const v=blocks.map(r=>r[k]);return Math.max(...v)-Math.min(...v)<=d}))return;
 // Model-specific convergence thresholds, not human reference ranges.
 if(cor&&!steadyCorKeys.every(k=>{
   const values=blocks.map(r=>r[k]),mean=values.reduce((s,x)=>s+x,0)/values.length;
   const limit=k==='corTone'?.03:Math.max(2.5,.02*Math.abs(mean));
   return Math.max(...values)-Math.min(...values)<=limit
 }))return;
 b.ready=true;b.avg=blocks[0]
}
function steadyLabel(){
 const a=bodySim;
 if(!a.track||a.track.key!==steadyKey(a))steadyReset(a);
 const rest=!a.mechanicalReferenceChanged&&a.rest.referenceStatus?.converged===true&&!corEnabled(a.coronaryMode)&&!a.start.rx?.length&&a.scene==='rest'&&a.auto&&!a.vent&&a.onset===0&&a.track.born===0&&a.start.sec<18;
 const ok=(rest||a.track.ready)&&!tm.extrapolated;
 const label=tm.extrapolated?epLang('外推','Outside range'):ok?(tm.breath?epLang('周期稳态','Periodic'):epLang('已达稳态','Steady')):a.scene==='strain'?epLang('瞬态 / 恢复','Transient'):epLang('调节中','Settling');
 const btn=$('steadyBtn');btn.classList.toggle('settled',ok);
 read('steadyState',label);read('steadyAction',epLang('稳态对比','Compare'));
 btn.title=epLang('查看稳态判据与不同状态的对照。暂停时判定也暂停。','Compare states and review criteria. Pausing also holds the assessment.')
}
function steadyTrial(input){
 // Even a direct caller cannot have its current subject, controls, clock or drug
 // history replaced by startExperiment. A/B arms share only immutable inputs.
 const a={...input,hand:{...input.hand},respRateByScene:{...input.respRateByScene}};
 const items=a.start?.rx??[];
 if(a.adultVariant!=null&&!Object.hasOwn(adultVariantProfiles,a.adultVariant))return null;
 if(!Array.isArray(items)||items.length>2||items.some(x=>!x||!Object.hasOwn(rxAgents,x.id)||!['fast','slow','ce','rate'].every(k=>Number.isFinite(x[k])&&x[k]>=0)))return null;
 const active=items.filter(rxPresent);
 if(new Set(items.map(x=>x.id)).size!==items.length||(active.length===2&&!!rxAgents[active[0].id].block===!!rxAgents[active[1].id].block))return null;
 const sustained=items.filter(x=>x.rate>0).map(x=>rxComparePump(x,a.adultVariant,a.pkFixedRate));
 if(sustained?.some(x=>!x))return null;
 if(pediatricPopulation(a.adultVariant)&&(sustained?.length||corEnabled(a.coronaryMode)))return null;
 startExperiment(false,a);
 // A matched arm may only claim a settled initial reference if the combined
 // circulation/cell convergence check verified it.
 if(a.rest.referenceStatus?.converged!==true)return null;
 if(sustained?.length)a.start.rx=sustained;
 while(a.start.sec<100){
  const m=solveBody(a,true),u=m?.nextBody;
  if(!u||!Number.isFinite(u.sec)||u.sec<=a.start.sec||u.sec>100+1e-9||!Number.isFinite(u.hemo?.map)||!u.z?.length||!u.z.every?.(Number.isFinite)||
    (m.ecCarry?.end&&(!m.ecCarry.end.length||!m.ecCarry.end.every?.(Number.isFinite))))return null;
  commitBody(m,null,a);
  if(a.track?.ready&&a.start.sec>=30)return a.track.avg
 }
 return null
}
function steadyCompare(){
 const a=bodySim,d=$('steadyDialog'),lang=epLang;
 const scenes=Object.keys(bodyScenes).filter(k=>k!=='strain'&&(a.auto||k!=='sleep'));
 const cache={};
 // Each arm starts from its matching drug-free reference. Solve independent copies at
 // the selected limiting exposures without advancing the live patient or pump.
 const pumps=(a.start.rx||[]).filter(x=>x.rate>0),ids=pumps.map(x=>x.id);
 const allPumps=ids.join(','),arms=[$('rxArmA'),$('rxArmB')];
 const method=$('rxMatchMethod');method.value='cp';
 read('rxMethodName',lang('跨体型输注对照','Across body sizes'));
 method.options[0].textContent=lang('相同目标 Cp∞ · 泵速随清除率变','Match Cp∞ · adjust rate');
 method.options[1].textContent=lang('相同泵速 · 比较 Cp∞','Match pump rate · compare Cp∞');
 const armLabel=key=>key?key.split(',').map(id=>rxNames[id][2]).join(' + '):lang('无药','No drug');
 $('rxArms').hidden=!pumps.length;
 $('rxPaired').hidden=pumps.length<2;
 read('rxMatched',lang('同状态 · 无药对照','Match state · no-drug control'));
 read('rxPaired',lang('同状态 · 单药与合用','Match state · single vs pair'));
 const options=Array.from(new Set(['',...ids,allPumps]));
 for(const [i,el] of arms.entries()){
   el.replaceChildren(...options.map(k=>new Option(armLabel(k),k)));
   el.value=allPumps;el.setAttribute('aria-label',(i?'B':'A')+lang(' 组药物平台',' drug plateau'))
 }
 const names=k=>lang(...bodyScenes[k]);
 const respSetting=k=>respRateForScene(a,k);
 const settings=Object.keys(a.respRateByScene).length
   ?lang('各场景组保留手动呼吸设定','Manual rates follow their scenario groups')
   :lang('呼吸频率随场景','Scenario-specific breathing rates');
 const opts=scenes.map(k=>'<option value="'+k+'">'+names(k)+'</option>').join('');
 const pick=['steadyA','steadyB'].map(id=>$(id));
 pick.forEach(el=>el.innerHTML=opts);
 pick[0].value='rest';pick[1].value=['rest','strain'].includes(a.scene)?'stand':a.scene;
 const variants=[$('adultArmA'),$('adultArmB')];
 read('adultArmCaption',lang('健康人群预设（与急性场景独立）','Population preset (independent of acute scenario)'));
 for(const [i,el] of variants.entries()){
   fillAdultVariantSelect(el,a.adultVariant);
   el.setAttribute('aria-label',(i?'B':'A')+lang(' 组人群预设',' population preset'))
 }
 read('steadyTitle',lang('生理状态的稳态对比','Steady-state comparison'));
 read('steadyContext',(a.auto?lang('自动调节','Auto'):lang('当前手动设定','Current manual settings'))+'  ·  '+lang('运动负荷 ','Effort ')+a.effort+'%  ·  '+lang('呼吸联动','Breathing')+' '+(a.vent?lang('开','on'):lang('关','off'))+' · '+settings+' · '+mechanicsCaption(a.mechanicsMode??0)+' · '+adultVariantName(a.adultVariant)+rxCompareCaption(a));
 read('steadyAbout',lang('两组分别从共用机械模式和各自人群预设的收敛静息状态独立推演，沿用当前调节模式和设置。显示末段时间加权均值，差值按未取整的 B − A 计算。CI、SVI 采用各预设自身的体表面积，不受测量滑杆影响。深呼吸始终开启呼吸联动。Valsalva 属于短暂刺激，仅观察恢复过程。','Each run starts independently from the converged resting circulation of its own population preset under the selected mechanics and retains current controls. Final time-weighted means and B − A are shown; differences are computed before display rounding. CI and SVI use each preset’s own BSA, independent of measurement edits. Deep breathing always cycles. Valsalva is transient and excluded.'));
 read('steadyHow',lang('如何判断稳态','How stability is assessed'));
 read('steadyRules',lang('连续比较 3 段均值，每段 6 秒。开启呼吸时每段取 2 个完整呼吸周期，呼吸频率 ≤ 9 次/分时取 1 个。三段间 HR、MAP、SV 的极差分别不超过 2 bpm、2 mmHg、2 mL，CO、SVR、CVP 分别不超过 0.18 L/min、0.45 WU、0.45 mmHg。初始静息同时核实细胞与循环收敛；任一未核实则不报告该组。对比推演至少 30 秒，100 秒仍未收敛或超出范围则不报告。以上为教学模型的数值判据。','Compare three consecutive 6 s means, or two full breaths per block (one at ≤9 breaths/min). Max ranges for HR, MAP and SV are 2 bpm, 2 mmHg and 2 mL. CO, SVR and CVP limits are 0.18 L/min, 0.45 WU and 0.45 mmHg. Initial rest requires verified convergence of both the cell and circulation. Trials run for 30–100 s. Unverified initial references, unsettled or extrapolated results are withheld. These are numerical teaching criteria.'));
 if(corEnabled(a.coronaryMode)){
   $('steadyAbout').textContent+=lang(' 两组沿用同一冠脉实验模式；SVR 为非冠外周床阻力。改换优势型是解剖对照，不是体内瞬时变化；受移交的供血区连同其模型储血重新分配，循环总量不变，重新评定稳态。',' Both arms retain the selected coronary mode; SVR denotes noncoronary bed resistance. A dominance change compares anatomies, not a physiological event: the transferred territory carries its modeled blood storage, conserving circuit volume, and stability is assessed anew.');
   $('steadyRules').textContent+=lang(' 定量冠脉实验另要求左右冠净流量的三段均值极差各不超过 2.5 mL/min 或其平均值的 2%（取较大者），冠床阻力系数极差不超过 0.03。',' Quantitative coronary modes also require each artery’s net-flow block means to span no more than the greater of 2.5 mL/min and 2% of their mean, and coronary tone to span no more than 0.03.')
 };
 const units=['bpm','mmHg','mmHg','mmHg','mL','L/min','%','mL','mmHg','WU','mmHg','ms'];
 const labels=['HR','SBP','DBP','MAP','SV','CO','LVEF','LVEDV','CVP','SVR','mPAP','PR'];
 function render(){
   const [x,y]=pick.map(el=>el.value);
   const get=(k,arm,variant)=>{
     const key=k+'/'+arm.value+'/'+variant.value+'/'+method.value;
     if(!Object.hasOwn(cache,key)){
       const drugSet=arm.value.split(','),rx=pumps.filter(x=>drugSet.includes(x.id));
       cache[key]=steadyTrial({...a,pkFixedRate:method.value==='rate',adultVariant:adultVariantKey(variant.value),start:{...a.start,rx},scene:k,respRate:respSetting(k),track:null})
     }
     return cache[key]
   };
   const p=get(x,arms[0],variants[0]),q=get(y,arms[1],variants[1]);
   read('steadyBetaNote',variants.some(v=>isOlderExample(v.value))?lang('老年组 · 正向窦房结 β 驱动 ×','Older presets · positive sinus β gain ×')+(a.olderResponse?'0.80':'1.00'):'');
   $('steadyBetaNote').hidden=!variants.some(v=>isOlderExample(v.value));
   for(const el of variants)el.title=adultVariantName(el.value);
   const missing=[];
   const header=(k,arm,variant)=>{
     const group=arm===arms[0]?'A':'B';
     const pop=populationExample(variant.value);
     const title=names(k)+'<br><small>'+adultVariantName(variant.value)+'</small>';
     if(!pumps.length)return title;
     if(!arm.value||pop?.age)return title+'<br><small>'+(arm.value?lang('药理未标定','PK not modeled'):armLabel(''))+'</small>';
     return title+arm.value.split(',').map(id=>{
       const x=rxComparePump(pumps.find(y=>y.id===id),variant.value,method.value==='rate');
       if(!x){missing.push(group+' · '+rxNames[id][2]+lang('：此泵速在该体型下的 Cp∞ 超出模型上限；改选相同目标或降低原泵速。',': this rate exceeds the preset’s modeled Cp∞ limit; match Cp∞ or lower the source rate.'));return '<br><small>'+rxNames[id][2]+' · '+lang('超出上限','Above model limit')+'</small>'}
       return '<br><small>'+rxNames[id][2]+' · '+x.rate.toPrecision(3)+' U/min<br>Cp∞ '+rxFmt(x.ce)+' U/L*'+(rxExtended([x])?'<br>'+lang('扩展教学暴露','Extended model exposure'):'')+'</small>'
     }).join('')
   };
   const surface=variants.map(v=>Math.sqrt(170*65/3600)*(populationExample(v.value)?.volume??1));
   const values=(l,u,x,y,n)=>[l+' <small>'+u+'</small>',Number.isFinite(x)?x.toFixed(n):'—',Number.isFinite(y)?y.toFixed(n):'—',Number.isFinite(x)&&Number.isFinite(y)?signed(y-x,n):'—'];
   const indexed=(k,i,r)=>r?r[k]/surface[i]:NaN;
   const indexRows=[values('BSA','m²',...surface,2),values('CI','L/min/m²',indexed('co',0,p),indexed('co',1,q),2),values('SVI','mL/m²',indexed('sv',0,p),indexed('sv',1,q),1)];
   $('steadyRows').innerHTML=htmlTable([lang('指标','Metric'),header(x,arms[0],variants[0]),header(y,arms[1],variants[1]),'Δ B − A'],steadKeys.map((k,i)=>{
    const n=k==='co'?2:1;
    return [labels[i]+' <small>'+units[i]+'</small>',p?p[k].toFixed(n):'—',q?q[k].toFixed(n):'—',p&&q?signed(q[k]-p[k],n):'—']
   }).concat(indexRows));
   for(const [i,r] of [p,q].entries()){
     if(r)continue;
     const group=i?'B':'A';
     if(pediatricPopulation(variants[i].value)&&(!!arms[i].value||corEnabled(a.coronaryMode)))missing.push(group+lang('：儿童与青少年未标定药理和定量冠脉；请选择无药、相对冠脉。',': pediatric drugs and quantitative coronary flow are not modeled; use no drug and relative coronary flow.'));
     else if(!missing.some(s=>s.startsWith(group+' · ')))missing.push(group+lang('：初始参考未核实、未达到稳态或超出生理模型范围。',': unverified resting reference, unsettled, or outside physiological model range.'))
   }
   read('steadyMissing',missing.sort().join(' '))
 }
 function pair(first){
   const k=a.scene==='strain'?'rest':a.scene;
   pick[0].value=pick[1].value=k;arms[0].value=first;arms[1].value=allPumps;
   variants[0].value=variants[1].value=adultVariantKey(a.adultVariant);render()
 }
 $('rxMatched').onclick=()=>pair('');
 $('rxPaired').onclick=()=>pair(ids.find(id=>!rxAgents[id].block)||ids[0]);
 [...pick,...arms,...variants,method].forEach(el=>el.onchange=render);d.showModal();render()
}


function jumpSteady(){
 const a=bodySim;
 if(a.start.rx?.length&&!rxEquilibrated(a.start.rx)){rxSettle();return}
 if(a.track?.ready)return;
 cancelRange();stopSounds();
 const end=a.start.sec+100;
 let m=tm,n=0;
 // A brief excursion outside the example band is not a numerical failure
 // or proof of non-convergence. Keep the original stimulus and let feedback
 // recover, if it can. The steady tracker excludes out-of-range windows.
 // Stop on non-finite state / a clock that cannot advance, or the same
 // bounded 100-second budget; retain the outside-range status if ongoing.
 while(!a.track?.ready&&a.start.sec<end){
   const u=m.nextBody;
   if(!u||!Number.isFinite(u.sec)||u.sec<=a.start.sec||!Number.isFinite(u.hemo.map)||!u.z.every(Number.isFinite)||
      (m.ecCarry?.end&&!m.ecCarry.end.every(Number.isFinite)))break;
   commitBody(m,n?profiles(m):trace);n++;m=solveBody()
 }
 state.clock=Math.floor(state.clock)+n+mod(state.clock);
 publishBeat(m);previous=performance.now();invalidate();
 if(!a.track?.ready&&!m.extrapolated)read('steadyState',epLang('未收敛','Unsettled'))
}
function intervalLabels(m){
 $('ecgTimes').innerHTML=[['P',m.pe],['PR',m.pr],['QRS',m.qr],['QT',m.qt],['RR',m.rr]].map(([s,x])=>'<span>'+s+' <b>'+Math.round(x)+'</b></span>').join('')+'<small>ms</small>';
 $('ecgTimes').title=epLang('QT 按当前 RR 即时估算，未模拟变频后的适应迟滞。','QT is estimated from the current RR; rate-adaptation lag is not simulated.');
 const delta=m.hr-m.baseHr;
 if(!m.extrapolated)read('effect',state.lock?epLang('已固定至基准','Locked'):delta?'Δ '+(delta>0?'+':'')+delta+' bpm':m.breath?epLang('呼吸','Resp.'):'' );
 const ready=bodySim.track?.ready;
 $('jumpSteady').disabled=!!ready;
 read('jumpSteady',bodySim.start.rx?.length?rxLimitLabel():epLang('直达稳态','Settle now'));
 $('jumpSteady').title=bodySim.start.rx?.length?rxJumpHint():epLang('保持当前输入，逐搏快进至稳态，最多推演 100 秒；短暂外推不算稳态样本。','Advance up to 100 simulated seconds with current inputs; transient extrapolations are not steady samples.');
}
// The axes depend on panel settings, not playback time.
let axisSignature;
function axisNotes(){
 const signature=[document.documentElement.lang,state.panel,lab.focus,lab.plot,bodySim.page,us.wave,bodySim.rest?.referenceStatus?.converged===true].join('/');
 if(axisSignature===signature)return;
 axisSignature=signature;
 const l=epLang, time=l('时间','Time')+' (ms)',v=l('电压','Voltage')+' (mV)';
 const timing=lab.focus===0||lab.focus===1?l('心电 (mV) / 激活度 (0–1)','ECG (mV) / activation (0–1)'):lab.focus===2||lab.focus===3?l('流量 (mL/s) / 开度 (0–1)','Flow (mL/s) / opening (0–1)'):l('上 · 相对张力 / 下 · 开度 (0–1)','Tension (rel.) / opening (0–1)');
 const labels=[
 [time,v],[time,timing],lab.plot?[l('容积','Volume')+' (mL)',l('压力','Pressure')+' (mmHg)']:[time,l('压力','Pressure')+' (mmHg)'],
 [l('时间','Time')+' (s)',bodySim.rest?.referenceStatus?.converged===true?l('各行指标，虚线为静息值','Row units, dashed = rest'):l('各行指标，静息参考未核实','Row units, resting reference unverified')],
 [time,l('流量','Flow')+' (mL/s)'],[time,l('相对血流 (均值 1×)','Relative flow (mean 1×)')],
 [time,l('各行单位见左侧','Units at left')],[time,l('膜电位','Vm')+' (mV)']];
 const fmt=pair=>'X · '+pair[0]+'     Y · '+pair[1];
 read('axisRead',fmt(labels[state.panel===8?7:state.panel]));
 $('axisRead').hidden=state.panel===3&&bodySim.page!==0||state.panel===6||state.panel===7||state.panel===8;
 for(const [id,i] of Object.entries({ecg:0,beat:0,septTrace:0,apRise:7,chron:1,wiggers:2,trendPlot:3,flowplot:4,perfCanvas:5,wigChart:6,apTrace:7})){
   const el=$(id);if(el&&el.title!==fmt(labels[i]))el.title=fmt(labels[i])
 }
 const echoY=us.wave===2?l('深度 (近至远)','Depth (near to far)'):us.wave?l('流量 (mL/s)','Flow (mL/s)'):l('速度 (cm/s)','Velocity (cm/s)');
 const caps={doppler:echoY,pcg:l('相对振幅','Relative amplitude'),ionPlot:l('相对电流或通透性，见各行','Relative current or permeability by row')};
 for(const [key,y] of Object.entries(caps))if($(key))$(key).title=fmt([time,y])
}
