// Respiratory tempo belongs to the simulation, not the animation transport.
function respRateAt(f){
 const r=f.tm.resp;
 return Math.round(60*(r.steps?respiratorySegment(r,f.t/1000).hz:r.hz))
}
function respRateForScene(a,scene){return a.respRateByScene?.[respBand(scene)]??null}
function setRespRate(value){
 const a=bodySim,r=tm.resp;
 const key=respBand(a.scene);
 if(value!=null&&!Number.isFinite(value))return;
 const next=value==null?null:clamp(Math.round(value),...respBands[key]);
 if(next===a.respRate)return;
 const f=frame(state.clock,tm),sec=f.t/1000;
 if(next==null)delete a.respRateByScene[key];else a.respRateByScene[key]=next;
 a.respRate=next;a.ghost=null;
 const hz=respiratoryHz(a);
 if(r.amp&&sec>0){
   // A scrub back in time replaces later edits, not earlier pressure samples.
   // Coalesce slider changes made at exactly the same instant.
   const steps=r.steps?r.steps.filter(s=>s.sec<sec):[{sec:0,phase:r.phase,hz:r.hz}];
   if(steps[steps.length-1].hz!==hz)steps.push({sec,phase:respPhase(f),hz});
   if(steps.length>1)a.start.respSteps=steps;else delete a.start.respSteps
 }else delete a.start.respSteps;
 recalc()
}
function placeRespControl(){
 const el=$('respPopover');
 if(el.hidden)return;
 const r=$('respRateBtn').getBoundingClientRect(),gap=9;
 const x=clamp(r.right-el.offsetWidth,gap,Math.max(gap,innerWidth-el.offsetWidth-gap));
 const above=r.top-el.offsetHeight-gap;
 const y=above>=gap?above:Math.max(gap,Math.min(r.bottom+gap,innerHeight-el.offsetHeight-gap));
 el.style.left=x+'px';el.style.top=y+'px'
}
function closeRespControl(focus=false){
 const btn=$('respRateBtn');
 $('respPopover').hidden=true;btn.setAttribute('aria-expanded','false');
 if(focus)btn.focus({preventScroll:true})
}
function initRespControl(){
 document.body.insertAdjacentHTML('beforeend',`
 <section id="respPopover" role="dialog" aria-labelledby="respLabel" hidden>
   <div class="respRow"><label for="respRate" id="respLabel"></label><button id="closeResp" type="button">×</button></div>
   <div class="respRow"><span id="respContext"></span><output id="respRateVal" for="respRate"></output></div>
   <div class="respRow respScope"><span id="respSource"></span><span id="respScope"></span></div>
   <div class="respScale"><span id="respMin"></span><input type="range" min="12" max="20" step="1" value="14" id="respRate" aria-describedby="respContext respScope respHelp"><span id="respMax"></span></div>
   <div class="respRow"><small id="respHelp"></small><button id="respDefault" type="button"></button></div>
 </section>`);
 const btn=$('respRateBtn'),box=$('respPopover'),slider=$('respRate');
 btn.onclick=()=>{
   if(!box.hidden){closeRespControl();return}
   box.hidden=false;delete box.dataset.status;btn.setAttribute('aria-expanded','true');
   syncRespControl();placeRespControl();slider.focus({preventScroll:true})
 };
 $('closeResp').onclick=()=>closeRespControl(true);
 slider.oninput=()=>setRespRate(slider.valueAsNumber);
 $('respDefault').onclick=()=>{setRespRate(null);slider.focus({preventScroll:true})};
 box.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();closeRespControl(true)}};
 const outside=e=>{if(!box.hidden&&!box.contains(e.target)&&!btn.contains(e.target))closeRespControl()};
 document.addEventListener('pointerdown',outside,true);
 document.addEventListener('focusin',outside);
 window.addEventListener('resize',placeRespControl);
 window.addEventListener('scroll',placeRespControl,{passive:true})
}
function syncRespControl(){
 const rate=bodySim.respRate,manual=rate!=null,btn=$('respRateBtn'),box=$('respPopover');
 const key=document.documentElement.lang+(manual?'-manual':'-auto');
 if(btn.dataset.status!==key){
   btn.dataset.status=key;btn.classList.toggle('overridden',manual);
   read('respRateBtnLabel',epLang('频率','Rate'));
   btn.title=epLang('调节呼吸频率','Adjust breathing rate');btn.setAttribute('aria-label',btn.title)
 }
 if(box.hidden)return;
 const scene=bodySim.scene,profile=respBand(scene),[lo,hi]=respBands[profile];
 const n=rate??Math.round(60*tm.resp.hz);
 const stateKey=[key,scene,n,tm.breath,tm.resp.strain].join('/');
 if(box.dataset.status===stateKey)return;
 box.dataset.status=stateKey;
 const unit=epLang(' 次/分',' breaths/min');
 read('respLabel',epLang('呼吸频率','Breathing rate'));
 const context=scene==='strain'?epLang('Valsalva 恢复期','Valsalva recovery'):
   profile==='sleep'?epLang('安静睡眠（NREM 示例）','Quiet NREM example'):
   profile==='deep'?epLang('慢深呼吸（按节律）','Paced deep breathing'):
   profile==='exercise'?epLang('动态运动','Dynamic exercise'):epLang('安静清醒','Quiet wakefulness');
 read('respContext',context);
 read('respSource',manual?epLang('本场景组手动值','Manual for this group'):epLang('跟随场景','Scenario default'));
 read('respScope',epLang('演示范围，非诊断阈值','Demo range, not clinical limits'));
 read('respMin',String(lo));read('respMax',String(hi));
 const slider=$('respRate');
 slider.min=lo;slider.max=hi;
 syncRange('respRate',n,unit);slider.setAttribute('aria-valuetext',n+unit);
 read('respHelp',tm.resp.strain?epLang('用力结束后生效','Applies after strain'):
   !tm.breath?epLang('开启呼吸联动后生效','Enable breathing to apply'):
   epLang('按模拟时间计算','Per simulated minute'));
 read('respDefault',epLang('恢复默认','Use default'));$('respDefault').disabled=!manual;
 $('respDefault').title=epLang('恢复当前场景的自动呼吸频率','Resume this scenario’s automatic rate');
 $('closeResp').setAttribute('aria-label',epLang('关闭','Close'));
 placeRespControl()
}
