// Normal coupled circulation by default; retain separate mechanism switches for teaching.
function initMechanicalControls(){
 const settings=$('settings'),panel=$('mechanicsPanel');
 // Hidden ranges can be deferred, but any opening route must refresh before
 // the browser paints the newly visible details (including the Measure entry).
 panel.addEventListener('toggle',()=>{if(settings.open&&panel.open)syncMechanicalControls()});
 new MutationObserver(()=>{if(settings.open&&panel.open)syncMechanicalControls()}).observe(settings,{attributes:true,attributeFilter:['open']});
 $('mechanicsOpen').onclick=()=>{
   $('hdPreferences').close();selectMeasures(0);showAllParams();
   const d=$('settings');$('mechanicsPanel').open=true;d.showModal();syncMechanicalControls();
   $('mechanicsPanel').querySelector('summary').focus();
   d.addEventListener('close',()=>$('hdOpenSettings').focus({preventScroll:true}),{once:true})
 };
 for(const [id,bit] of [['periToggle',1],['septalToggle',2]])$(id).onclick=()=>{
   if(!setMechanicalMode(bodySim,(bodySim.mechanicsMode??0)^bit))return;
   if(state.loop>=0)cancelRange();
   inputBody()
 };
}
function mechanicsCaption(mode){
 return epLang(['旧 V2 机械','仅心包约束','仅室间隔传力','心包＋室间隔'][mode],['Legacy V2 mechanics','Pericardium only','Septum only','Pericardium + septum'][mode])
}
let mechanicsLabelsLang=null;
function syncMechanicalControls(){
 const l=epLang,mode=bodySim.mechanicsMode||0,lang=document.documentElement.lang;
 const changed=mechanicsLabelsLang!==lang;
 if(changed){
 read('mechanicsTitle',l('双心室机械耦合 · 教学对照','Biventricular mechanics · teaching comparison'));
 read('mechanicsExplanation',l('心包容积约束和室间隔传力默认均开启，并纳入主循环。可单独关闭进行教学对照。两者影响心腔压力、充盈和射血，不改变原胸内压。','Pericardial restraint and septal transfer are both on by default in the main circulation. Disable them independently for teaching comparisons. They alter chamber pressure, filling and ejection, not thoracic pressure.'));
 read('mechanicsLimit',l('系数与虚拟位移是教学近似，不是实测组织力学。实时切换更新静息参照并重算当前待播放搏，保留已发生的循环、药物与时间轴；重新实验由所选机制的已收敛静息状态开始。关闭两项后重新实验可复现旧 V2 的机械方程。P–V 静息环及导线匹配当前机制，导线为固定其他腔室条件下的示意关系。','Coefficients and virtual displacement are illustrative, not measured tissue mechanics. Live switches update the reference and recompute the pending beat, retaining prior circulation, drugs and timeline. Replay starts from the converged resting state of the selected mechanics. Disable both and replay for the original V2 mechanics. P–V rest loops and guides match the mode; guides are conditional on the other chambers.'));
 mechanicsLabelsLang=lang;
 }
 for(const [id,bit,cn,en] of [['periToggle',1,'心包约束','Pericardial restraint'],['septalToggle',2,'室间隔传力','Septal transfer']]){
   const el=$(id),pressed=String(!!(mode&bit));
   if(el.getAttribute('aria-pressed')!==pressed)el.setAttribute('aria-pressed',pressed);
   if(changed)read(id,l(cn,en))
 }
 // No telemetry consumer exists while the containing dialog/detail is hidden.
 if(!$('settings').open||!$('mechanicsPanel').open)return;
 const b=tm.data;
 if(!mode||!b.pericardial){read('mechanicsStatus',l('两项均关闭 · 原 V2 机械方程','Both off · original V2 mechanics'));return}
 const rangeOf=a=>{let lo=Infinity,hi=-Infinity;for(const x of a){lo=Math.min(lo,x);hi=Math.max(hi,x)}return lo.toFixed(2)+' – '+hi.toFixed(2)};
 let lines=[];
 if(mode&1)lines.push(l('本搏心包附加压','Pericardial excess pressure')+' '+rangeOf(b.pericardial)+' mmHg');
 if(mode&2)lines.push(l('本搏室间隔虚拟容积位移（正值朝右室）','Virtual septal volume shift (positive toward RV)')+' '+rangeOf(b.septalShift)+' mL');
 read('mechanicsStatus',lines.join(' · '))
}
