// Optional coupled pressure-volume experiment. Existing rest overlay remains V2.
function initMechanicalControls(){
 $('mechanicsOpen').onclick=()=>{
   $('hdPreferences').close();selectMeasures(0);showAllParams();
   const d=$('settings');$('mechanicsPanel').open=true;d.showModal();
   $('mechanicsPanel').querySelector('summary').focus();
   d.addEventListener('close',()=>$('hdOpenSettings').focus({preventScroll:true}),{once:true})
 };
 for(const [id,bit] of [['periToggle',1],['septalToggle',2]])$(id).onclick=()=>{
   bodySim.mechanicsMode=(bodySim.mechanicsMode||0)^bit;
   bodySim.track=null;bodySim.ghost=null;
   if(state.loop>=0)cancelRange();
   inputBody()
 };
}
function syncMechanicalControls(){
 const l=epLang,mode=bodySim.mechanicsMode||0;
 read('mechanicsTitle',l('双心室机械耦合 · 可选实验','Biventricular mechanics · optional lab'));
 read('mechanicsExplanation',l('分别开启心包容积约束与室间隔传力。两者影响实际心腔压力和闭环充盈、射血；不改变原有胸内压输入。','Enable pericardial volume restraint and septal pressure transfer independently. Both alter chamber pressure and closed-loop filling/ejection without changing the existing thoracic-pressure input.'));
 for(const [id,bit,cn,en] of [['periToggle',1,'心包约束','Pericardial restraint'],['septalToggle',2,'室间隔传力','Septal transfer']]){
   $(id).setAttribute('aria-pressed',!!(mode&bit));read(id,l(cn,en))
 }
 read('mechanicsLimit',l('系数与虚拟位移为教学近似，未进行组织力学定标；不是心包病、超声应变或真实室间隔形变。关闭恢复原 V2 方程，但保留已经发生的循环变化；重新实验可由共同静息基线对照。P–V 参考线仍为未耦联的 V2。','Coefficients and virtual displacement are teaching approximations, not calibrated tissue mechanics, pericardial disease, strain, or measured septal motion. Off restores the original V2 equations but retains accumulated circulatory changes. Replay uses the common resting baseline. P–V guides remain uncoupled V2 references.'));
 const b=tm.data;
 if(!mode||!b.pericardial){read('mechanicsStatus',l('关闭 · 原 V2 方程','Off · original V2 equations'));return}
 const rangeOf=a=>{let lo=Infinity,hi=-Infinity;for(const x of a){lo=Math.min(lo,x);hi=Math.max(hi,x)}return lo.toFixed(2)+' – '+hi.toFixed(2)};
 let lines=[];
 if(mode&1)lines.push(l('本搏心包附加压','Pericardial excess pressure')+' '+rangeOf(b.pericardial)+' mmHg');
 if(mode&2)lines.push(l('本搏室间隔虚拟容积位移（正值朝右室）','Virtual septal volume shift (positive toward RV)')+' '+rangeOf(b.septalShift)+' mL');
 read('mechanicsStatus',lines.join(' · '))
}
