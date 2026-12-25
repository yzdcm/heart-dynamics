// Presets describe an isolated adult physiology contrast; neither changes an
// individual into a different age within a single beat nor simulates disease.
const adultVariantNames={
 reference:['参考成人','Reference adult'],
 olderSedentary:['健康老年 · 久坐','Healthy older · sedentary'],
 olderEndurance:['健康老年 · 耐力训练','Healthy older · lifelong endurance']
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
function setAdultVariant(a,key,dominance=state.dominance){
 if(!Object.hasOwn(adultVariantProfiles,key))throw Error('invalid adult physiology preset');
 if(adultVariantKey(a.adultVariant)===key)return false;
 a.adultVariant=key;setMechanicalReference(a,dominance);
 // Reference changes recompute the pending beat from the same start state.
 // No blood, clock, exposure or existing history is replaced here.
 a.mechanicalReferenceChanged=true;a.track=null;a.ghost=null;
 return true
}
function initAdultVariantControls(){
 const el=$('adultVariantSelect');
 el.onchange=()=>{
   if(!setAdultVariant(bodySim,el.value))return;
   if(state.loop>=0)cancelRange();
   inputBody()
 };
 syncAdultVariantControls()
}
let adultControlsMemo=null;
function syncAdultVariantControls(){
 const el=$('adultVariantSelect'),key=adultVariantKey(bodySim.adultVariant),tag=document.documentElement.lang+'/'+key;
 if(adultControlsMemo===tag&&el.value===key)return;
 fillAdultVariantSelect(el,key);adultControlsMemo=tag;
 el.setAttribute('aria-label',epLang('成人正常生理对照预设','Adult physiology comparison preset'));
 const caption=key==='olderSedentary'?epLang('示例：同容积下左室被动舒张压 ×1.40。','Example: LV passive filling pressure ×1.40 at matched volume.'):
   key==='olderEndurance'?epLang('训练组保留参考成人的舒张曲线（×1.00）。','The training example retains the reference curve (×1.00).'):
   epLang('参考曲线 ×1.00，不指认具体年龄或体型。','Reference curve ×1.00, no assigned age or body size.');
 read('adultVariantStatus',caption);
 read('adultVariantHint',epLang('仅改变左室被动压力尺度；不是人群预测、病理或当下运动。切换保留循环、时间和药物；重新实验从所选静息基线开始并清除药物。','Changes only LV passive pressure scaling; not population prediction, disease or acute exercise. Switching retains circulation, time and drug state; replay starts from the selected resting baseline and clears drugs.'));
}
