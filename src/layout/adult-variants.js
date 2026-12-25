// Presets describe an isolated adult physiology contrast; neither changes an
// individual into a different age within a single beat nor simulates disease.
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
   beam.unit=2.4*(populationExample(key)?.length??1);if(beam.home)syncBeam();
   rxCleanUI()
 }
 inputBody()
}
function initAdultVariantControls(){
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
     key==='smallerAdult'?epLang('较小体型','smaller adult'):epLang('高大体型','taller adult')):'';
   for(const opt of select.options)if(Object.hasOwn(bodyScenes,opt.value)){
     const name=epLang(...bodyScenes[opt.value]);opt.textContent=short?short+' · '+name:name
   }
 }
}
let adultControlsMemo=null;
function syncAdultVariantControls(){
 const el=$('adultVariantSelect'),key=adultVariantKey(bodySim.adultVariant),tag=document.documentElement.lang+'/'+key;
 if(adultControlsMemo===tag&&el.value===key)return;
 fillAdultVariantSelect(el,key);adultControlsMemo=tag;
 el.setAttribute('aria-label',epLang('健康人群预设','Healthy population preset'));
 const l=epLang,p=populationExample(key);
 if(p){
   const bsa=Math.sqrt(p.stature*p.weight/3600);
   read('adultVariantStatus',p.stature+' cm · '+p.weight+' kg · BSA '+bsa.toFixed(2)+' m² · '+p.bpm+' bpm · '+p.breaths+l(' 次呼吸/分',' breaths/min'));
   read('adultVariantHint',(p.age!=null?
    l('心脏主要结构已形成，仍在生长。3D 沿用共同四腔示意外形；循环容积和超声标尺按体型变化，不是儿童解剖或影像重建；儿童药理、S₃ 和定量冠脉未标定。','Established four-chamber anatomy, still growing. The 3D view shares a schematic four-chamber shape. Circuit volumes and the echo length scale change; this is not a pediatric anatomy or imaging reconstruction. Pediatric drugs, S₃ and quantitative coronaries are uncalibrated.'):
    l('按体型比较绝对搏出量与体表面积指数；不是按性别定义人群，也不代表每位同体型成人。','Compare absolute stroke volume with its body-size index. These examples do not define sex or predict individuals.'))+' '+
    l('切换体型会从该人群静息重新开始，清除原实验药物和历史。','Switching body size starts a new resting subject and clears the former run’s drugs and history.'))
 }else{
   const caption=key==='olderSedentary'?l('同容积下左室被动舒张压 ×1.40。','LV passive filling pressure ×1.40 at matched volume.'):
     key==='olderEndurance'?l('训练组保留参考成人的舒张曲线（×1.00）。','Training retains the reference curve (×1.00).'):
     l('参考曲线 ×1.00：80 bpm，静息呼吸 14 次/分。','Reference curve ×1.00: 80 bpm, 14 breaths/min at rest.');
   read('adultVariantStatus',caption);
   read('adultVariantHint',l('参考成人与两种老年对照仅改变左室被动压力尺度，三者之间切换保留原实验。选择不同体型则清除药物和历史，从新的人群静息开始。','The reference and two older examples differ only in passive LV pressure; switching between those three retains the current run. A different body size clears drugs and history and starts a new resting subject.'))
 }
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
 if($('scenario').options.length)syncPopulationShortcuts()
}
