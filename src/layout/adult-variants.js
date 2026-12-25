// Size changes start a new simulated subject. Same-size adult profiles may
// instead compare compliance/chronotropic response under matched conditions.
const adultVariantNames={
 reference:['参考成人','Reference adult'],
 olderSedentary:['健康老年 · 久坐','Healthy older · sedentary'],
 olderEndurance:['健康老年 · 耐力训练','Healthy older · lifelong endurance'],
 schoolChild:['健康学龄儿童 · 10 岁','School-age child · 10 years'],
 adolescent:['健康青少年 · 15 岁','Adolescent · 15 years'],
 smallerAdult:['健康成人 · 较小体型','Smaller-bodied adult'],
 tallerAdult:['健康成人 · 高大体型','Taller adult']
};
function adultVariantName(key){return epLang(...adultVariantNames[adultVariantKey(key)])}
function fillAdultVariantSelect(el,key){
 const lang=document.documentElement.lang;
 if(el.dataset.variantLang!==lang||el.options.length!==Object.keys(adultVariantProfiles).length){
   el.replaceChildren(...Object.keys(adultVariantProfiles).map(k=>new Option(adultVariantName(k),k)));
   el.dataset.variantLang=lang
 }
 const current=adultVariantKey(key);if(el.value!==current)el.value=current
}
function populationChange(oldKey,newKey){
 return oldKey!==newKey&&!!(populationExample(oldKey)||populationExample(newKey))
}
function setAdultVariant(a,key,dominance=state.dominance){
 if(!Object.hasOwn(adultVariantProfiles,key))throw Error('invalid physiology preset');
 const old=adultVariantKey(a.adultVariant);
 if(old===key)return false;
 a.adultVariant=key;
 if(populationChange(old,key)){
   // A different person is not an intervention on the same blood volume.
   // Begin at that subject's own drug-free rest; do not inherit a pump,
   // pending beat, respiratory segment, older history or baroreflex set point.
   const pop=populationExample(key);
   Object.assign(a,{auto:true,scene:'rest',effort:65,vent:true,respRate:null,respRateByScene:{},
     coronaryMode:'relative',hand:{...handDefaults,bpm:pop?.bpm??80},ghost:null,bank:0});
   startExperiment(false,a,dominance);
 }else{
   // The original three settings are same-size, matched-input compliance
   // comparisons; preserve the established V2.6 live intervention.
   setMechanicalReference(a,dominance);
   a.mechanicalReferenceChanged=true;a.track=null;a.ghost=null
 }
 return true
}
function changePopulationFromUI(key){
 const old=adultVariantKey(bodySim.adultVariant),fresh=populationChange(old,key);
 if(fresh&&bodySim.start?.rx?.length&&!window.confirm(epLang(
   '切换到另一位模拟人会清除本次药物与历史，并从静息重新开始。是否继续？',
   'Changing subject clears this run’s drugs and history and starts from rest. Continue?'))){
   $('adultVariantSelect').value=old;$('scenario').value=bodySim.scene;return
 }
 if(!setAdultVariant(bodySim,key))return;
 if(state.loop>=0)cancelRange();
 if(fresh){
   stopSounds();sound.next=null;sound.loopLast=null;state.clock=0;previous=performance.now();
   Object.assign(person,populationMeasures(key));us.param++;us.metrics=null;
   beam.unit=2.4*(populationExample(key)?.length??1);
   if(beam.home){
     syncBeam();
     // This is a different subject at the same physical depth. Refit the
     // locator to this subject's sector; ordinary free scanning stays fixed.
     if(state.mode===4)rememberProbeFraming()
   }
   rxUI.byTarget=false;rxCleanUI()
 }
 inputBody()
}
function initAdultVariantControls(){
 $('cohortScale').onchange=e=>{subjectScaleView=e.target.checked;syncAdultVariantControls();labelState='';invalidate()};
 $('cohortBeta').onchange=e=>{
   bodySim.olderResponse=e.target.checked;
   if(isOlderExample(bodySim.adultVariant)){
     // Only an older subject's live intervention changes. Unrelated subjects
     // must retain their tracking window, replay and paired trend history.
     bodySim.track=null;bodySim.ghost=null;if(state.loop>=0)cancelRange();inputBody()
   }
   adultControlsMemo=null;syncAdultVariantControls()
 };
 const el=$('adultVariantSelect');
 el.onchange=()=>changePopulationFromUI(el.value);
 syncAdultVariantControls()
}
function syncPopulationShortcuts(){
 const select=$('scenario'),lang=document.documentElement.lang,key=adultVariantKey(bodySim.adultVariant);
 let group=$('populationChoices');
 if(!group){group=document.createElement('optgroup');group.id='populationChoices';select.append(group)}
 group.label=epLang('切换人群','Switch population');
 const tag=lang+'/'+key;
 if(group.dataset.status!==tag){
   group.replaceChildren(...Object.keys(adultVariantProfiles).map(k=>new Option((k===key?'✓ ':'')+adultVariantName(k),'pop:'+k)));
   group.dataset.status=tag;
   select.title=epLang('当前人群：','Population: ')+adultVariantName(key);
   // Keep a chosen subject visible after returning to a posture: no extra
   // always-on buttons or second toolbar. Keep option values as scene IDs.
   const p=populationExample(key),short=p?(p.age!=null?p.age+epLang('岁',' y'):
     key==='smallerAdult'?epLang('较小体型','smaller adult'):epLang('高大体型','taller adult')):isOlderExample(key)?(key==='olderSedentary'?epLang('老年久坐','Older · inactive'):epLang('老年耐力','Older · trained')):'';
   for(const opt of select.options)if(Object.hasOwn(bodyScenes,opt.value)){
     const name=epLang(...bodyScenes[opt.value]);opt.textContent=short?short+' · '+name:name
   }
 }
}
let adultControlsMemo=null;
function syncAdultVariantControls(){
 const el=$('adultVariantSelect'),key=adultVariantKey(bodySim.adultVariant),tag=document.documentElement.lang+'/'+key+'/'+subjectScaleView+'/'+bodySim.olderResponse;
 if(adultControlsMemo===tag&&el.value===key)return;
 fillAdultVariantSelect(el,key);adultControlsMemo=tag;
 el.setAttribute('aria-label',epLang('健康人群预设','Healthy population preset'));
 const l=epLang,p=populationExample(key);
 const subject=p||{stature:170,weight:65,bpm:80,breaths:14};
 const age=developmentalExamples[key],vc=rxBodyScale(key);
 const human=subject.stature+' cm · '+subject.weight+' kg · '+Math.sqrt(subject.stature*subject.weight/3600).toFixed(2)+' m²';
 const desc=age?l('传导与动脉顺应性按年龄示例调整。沿用共有解剖，不是儿童解剖重建；儿童药理、S₃ 和绝对冠脉流量未标定。','Conduction and arterial compliance vary with age. This is not a pediatric anatomical reconstruction; pediatric drug effects, S₃ and absolute coronary flow are not calibrated.'):
  isOlderExample(key)?l('与参考成人同体型。左室被动压 ×','Same size as reference. Passive LV pressure ×')+adultVariantScale(key).toFixed(2)+l('。不按年龄换算剂量。','. No age-based dosing rule.'):
  l('成人体型示教。中央室容积 ×','Adult size example. Central volume ×')+vc.toFixed(2)+l('，清除率 ×',', clearance ×')+Math.pow(vc,.75).toFixed(2)+l('。教学单位不用于给药。','. Model units only.');
 read('adultVariantStatus',human+' · '+subject.bpm+' bpm · '+subject.breaths+l(' 次呼吸/分',' breaths/min'));
 read('adultVariantHint',desc+' '+l('切换体型将清除药物和历史，重新从静息开始。','A new body size clears drugs and history and restarts at rest.'));
 $('cohortScale').checked=subjectScaleView;$('cohortBeta').checked=bodySim.olderResponse===true;
 read('cohortScaleName',subjectScaleView?l('3D 同比例：开 · 长度 ×','3D common scale: on · length ×')+(p?.length??1).toFixed(3):l('3D 同比例：关 · 各体型单独适配','3D common scale: off · fit each subject to view'));
 read('cohortScaleInfo',l('开启时，各人群共用一个比例尺，长度按预设体表面积比的立方根缩放；关闭只改变三维取景。心超始终使用该人群的厘米标尺。','On: compare the shared anatomy at one scale; length follows the cube root of the preset BSA ratio. Off: only 3D framing changes. Echo always uses the subject’s centimeter scale.'));
 read('cohortBetaName',l('老年组 · 降低 β 增频反应','Older adults · reduced β rate response'));
 read('cohortBetaInfo',l('只作用于现场或 A/B 对照中的老年人。不改变其他人群。正向窦房结 β 驱动 ×0.80 是教学示例，非实测系数。关闭可单独比较舒张性。','Applies only to an older subject, live or in A/B. Other subjects are unchanged. The ×0.80 positive sinus β gain is illustrative, not a measured coefficient. Turn off to isolate filling mechanics.'));
 const source=$('adultVariantSources');
 let more=$('populationEvidence');
 if(source&&!more){more=document.createElement('p');more.id='populationEvidence';source.append(more)}
 if(more){
   more.hidden=!p;
   if(p){
     more.replaceChildren(document.createTextNode(l('本预设依据：','Sources for this preset: ')));
     const sources=p.age!=null?[['CMR · van der Ven','10.1093/ehjci/jez164'],['CMR · Xu','10.1016/j.jocmr.2025.101885'],['HR/RR · Wallis','10.1136/adc.2004.068718'],['BP · AAP','10.1542/peds.2017-1904']]:[['CMR · Luu','10.1186/s12968-021-00819-z']];
     for(const [i,[title,doi]] of sources.entries()){
       if(i)more.append(document.createTextNode(' · '));
       const link=document.createElement('a');link.href='https://doi.org/'+doi;
       link.rel='noopener noreferrer';link.target='_blank';link.textContent=title;more.append(link)
     }
   }
 }
 if(source){
   let extra=$('v28References');
   if(!extra){extra=document.createElement('p');extra.id='v28References';source.append(extra)}
   extra.replaceChildren();
   const links=age?[[l('儿童心电','Pediatric ECG'),'https://pmc.ncbi.nlm.nih.gov/articles/PMC1769212/'],[l('中心动脉压','Central BP'),'https://onlinelibrary.wiley.com/doi/10.1155/2018/1469651']]:[[l('药代体型缩放','PK scaling'),'https://www.ema.europa.eu/en/scientific-guidelines/modelling-simulation-questions-answers'],[l('年龄与 β 增频反应','Age and sinus β response'),'https://pubmed.ncbi.nlm.nih.gov/1638718/']];
   for(const [title,url] of links){
     if(extra.childNodes.length)extra.append(' · ');
     const a=document.createElement('a');a.href=url;a.rel='noopener noreferrer';a.target='_blank';a.textContent=title;extra.append(a)
   }
 }
 if($('scenario').options.length)syncPopulationShortcuts()
}
