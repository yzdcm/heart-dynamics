// Size only CSS tracks. The existing camera and plot renderers remain responsible
// for their own projection, DPI and drawing buffers; no canvas is CSS-scaled here.
const viewSplits=(()=>{
 const main=document.querySelector('main'),stage=main.querySelector('.stage'),monitor=$('monitor');
 const twins=$('twins'),echo=$('echo'),space=$('space'),scan=$('soundField'),dock=$('dock');
 const graph=echo.querySelector('.dopplerBox'),single=monitor.querySelector('.single');
 const display=monitor.querySelector('.display'),beat=single.querySelector('.beatwrap');
 const narrow=matchMedia('(max-width:930px)');
 const stored=new Map(),parts=[];
 let active=null,pending=0;
 const reset=document.createElement('button');
 reset.id='paneReset';reset.hidden=true;
 reset.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5a8 8 0 1 1-2.6 7M5 1v5H.8"/><rect x="6" y="8" width="8" height="6" rx="1"/><path d="M10 8v6"/></svg><span></span>';
 $('expand').before(reset);
 const group=()=>main.classList.contains('ionWide')?'ion':main.classList.contains('linked')?'echo':'model';
 const large=()=>main.classList.contains('large')?'-wide':'';
 const px=n=>Math.round(n)+'px';
 const side=(val,total,min,max,key)=>({key,axis:'x',val,total,min,max,ratio:true});
 const row=(val,min,max,key,reverse=false)=>({key,axis:'y',val,min,max,reverse});
 const stacked=()=>twins.getBoundingClientRect().width<=510;
 const area=(n)=>n.getBoundingClientRect();
 function put(el,prop,value){
   if(el.style[prop]===value)return false;
   el.style[prop]=value;
   return true
 }
 function split(id,parent,cn,en,measure,write){
   const el=document.createElement('div');
   el.className='paneGrip';el.id=id;el.tabIndex=0;el.hidden=true;
   el.setAttribute('role','separator');parent.append(el);
   const part={el,cn,en,measure,write};
   parts.push(part);
   el.addEventListener('pointerdown',e=>{
     if(active||e.button!==0||!e.isPrimary)return;
     const s=measure();
     if(!s)return;
     e.preventDefault();e.stopPropagation();
     el.focus({preventScroll:true});
     el.setPointerCapture(e.pointerId);
     active={part,s,id:e.pointerId,origin:s.axis==='x'?e.clientX:e.clientY,before:stored.get(s.key)};
     document.body.dataset.resizing=s.axis;el.classList.add('moving')
   });
   function slide(e){
     if(!active||active.part!==part||active.id!==e.pointerId)return;
     const {s,origin}=active;
     const delta=(s.axis==='x'?e.clientX:e.clientY)-origin;
     if(!delta&&active.before===stored.get(s.key))return;
     adjust(s,s.val+(s.reverse?-delta:delta))
   }
   el.addEventListener('pointermove',slide);
   el.addEventListener('pointerup',e=>{if(active?.id===e.pointerId){slide(e);finish()}});
   for(const event of ['pointercancel','lostpointercapture'])el.addEventListener(event,e=>{
     if(active?.id===e.pointerId&&active.part===part)finish()
   });
   el.addEventListener('dblclick',()=>{const s=measure();if(s){stored.delete(s.key);schedule()}});
   el.addEventListener('keydown',e=>{
     const s=measure();if(!s||e.ctrlKey||e.altKey||e.metaKey)return;
     const arrows=s.axis==='x'?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];
     if(e.key==='Home'||e.key==='Enter'){stored.delete(s.key);schedule()}
     else if(e.key==='Escape'&&active){
       const {before}=active;
       if(before==null)stored.delete(s.key);else stored.set(s.key,before);
       finish()
     }else if(arrows.includes(e.key)){
       const step=(e.shiftKey?32:8)*(s.reverse?-1:1);
       adjust(s,s.val+(e.key===arrows[1]?step:-step))
     }else return;
     e.preventDefault();e.stopPropagation()
   })
 }
 function finish(){
   if(!active)return;
   const {part,id}=active;active=null;
   if(part.el.hasPointerCapture(id))part.el.releasePointerCapture(id);
   part.el.classList.remove('moving');delete document.body.dataset.resizing;
   schedule()
 }
 function adjust(s,n){
   const bounded=clamp(n,s.min,s.max);
   stored.set(s.key,s.ratio?bounded/s.total:bounded);
   schedule()
 }
 // The main columns have different default ratios in echo, ion and zoom views.
 // Keeping independent settings also leaves the built-in expand button useful.
 split('mainSplit',main,'模型与监测区','Model and monitor',()=>{
   if(narrow.matches)return;
   const w=area(stage).width,total=w+area(monitor).width,k=group();
   const lo=k==='echo'?520:k==='ion'?360:large()?378:442;
   const right=k==='ion'?(innerWidth>1240?755:515):355;
   return side(w,total,lo,total-right,'columns-'+k+large())
 },n=>put(main,'gridTemplateColumns',n==null?'':px(n)+' minmax(0,1fr)'));
 // In the mobile layout the transport sits between the two panels. Each one
 // gets its own lower edge, without moving or disabling the page's scroll area.
 split('stageSplit',stage,'模型视窗高度','Model height',()=>{
   if(!narrow.matches)return;
   const min=echo.hidden?455:stacked()?750:525;
   return row(area(stage).height,min,Math.max(1300,innerHeight*1.5),'stage-'+(echo.hidden?'model':stacked()?'stack':'echo'))
 },n=>put(stage,'height',n==null?'':px(n)));
 split('monitorSplit',monitor,'监测视窗高度','Monitor height',()=>{
   if(!narrow.matches)return;
   const min=Math.max(parseFloat(getComputedStyle(monitor).minHeight)||0,monitor.classList.contains('isIon')?760:580);
   return row(area(monitor).height,min,Math.max(1560,innerHeight*1.8),'monitor-'+group()+large())
 },n=>put(monitor,'height',n==null?'':px(n)));
 split('spectrumSplit',twins,'超声视窗与下方曲线','Ultrasound and lower plot',()=>{
   if(echo.hidden)return;
   const h=area(graph).height;
   return row(h,74,Math.min(320,h+area(twins).height-(stacked()?376:202)),'spectrum-'+(stacked()?'stack':'row'),true)
 },n=>put(echo,'gridTemplateRows',n==null?'':'auto minmax(0,1fr) auto auto '+px(n)+' auto'));
 split('echoSplit',twins,'三维定位与超声图','3D locator and scan',()=>{
   if(echo.hidden)return;
   if(stacked()){
     const total=area(twins).height;
     return {...row(area(space).height,174,total-197,'twins-stack'),total,ratio:true}
   }
   const total=area(twins).width;
   return side(area(space).width,total,223,total-252,'twins-row')
 },(n,s)=>{
   const value=n==null?'':px(n)+' minmax(0,1fr)';
   const a=put(twins,'gridTemplateColumns',s?.axis==='x'?value:'');
   return put(twins,'gridTemplateRows',s?.axis==='y'?value:'')||a
 });
 split('beatSplit',single,'监测图与单搏心电图','Monitor and single-beat ECG',()=>{
   if(!single.offsetHeight)return;
   const h=area(beat).height,k=monitor.classList.contains('isIon')?'ion':monitor.classList.contains('isAP')?'ap':'plots';
   const minPlot=k==='ion'?(parseFloat(getComputedStyle($('ionPanel')).minHeight)||230):k==='ap'?235:176;
   return row(h,44,Math.min(245,h+area(display).height-minPlot),'beat-'+k+($('pcgBar').hidden?'':'-pcg'),true)
 },n=>put(beat,'height',n==null?'':px(n)));
 split('dockSplit',dock,'心脏与下方信息区','Heart and detail strip',()=>{
   if(dock.hidden||stage.classList.contains('picking'))return;
   const compact=area(stage).width<640||!!large()||group()==='ion';
   const h=area(dock).height;
   return row(h,compact?103:70,Math.min(170,h+$('viewer').clientHeight-264),'dock-'+(compact?'narrow':'wide'),true)
 },n=>put(dock,'height',n==null?'':px(n)));
 function schedule(){
   if(!pending)pending=requestAnimationFrame(apply)
 }
 function apply(){
   pending=0;
   let changed=false;
   for(const p of parts){
     const {el}=p,s=p.measure();
     const visible=!!s&&s.max>s.min+1;
     if(active?.part===p&&(!visible||active.s.key!==s.key))finish();
     if(el.hidden===visible)el.hidden=!visible;
     const saved=visible?stored.get(s.key):null;
     const next=saved==null?null:clamp(s.ratio?saved*s.total:saved,s.min,s.max);
     if(p.write(next,s))changed=true;
     if(!visible)continue;
     const text=epLang(p.cn,p.en);
     const attrs={'aria-orientation':s.axis==='x'?'vertical':'horizontal','aria-label':text,
       'aria-valuemin':Math.round(Math.min(s.min,s.val)),'aria-valuemax':Math.round(Math.max(s.max,s.val)),
       'aria-valuenow':Math.round(next??s.val),'aria-valuetext':px(next??s.val),
       title:text+epLang(' · 拖动调整，双击或按回车恢复',' · Drag to resize; double-click or press Enter to reset')};
     for(const key in attrs)if(el.getAttribute(key)!==String(attrs[key]))el.setAttribute(key,attrs[key])
   }
   const compact=!!main.style.gridTemplateColumns&&stage.clientWidth<640;
   if(stage.classList.contains('compactStage')!==compact){stage.classList.toggle('compactStage',compact);changed=true}
   const manual=!!twins.style.gridTemplateColumns||!!main.style.gridTemplateColumns;
   space.classList.toggle('compactPane',manual&&!echo.hidden&&space.clientWidth<326);
   scan.classList.toggle('compactPane',manual&&!echo.hidden&&scan.clientWidth<350);
   dock.classList.toggle('customHeight',!!dock.style.height);
   reset.hidden=!stored.size;
   const caption=epLang('重置视窗','Reset panes');
   if(reset.lastChild.textContent!==caption)reset.lastChild.textContent=caption;
   const desc=epLang('恢复所有视窗的默认布局，保留实验设置','Restore the default layout without changing the experiment');
   if(reset.title!==desc){reset.title=desc;reset.setAttribute('aria-label',desc)}
   if(changed){
     preservePaneCamera=true;
     try{resize()}finally{preservePaneCamera=false}
   }
 }
 function restore(){
   finish();stored.clear();
   main.classList.remove('large');monitor.classList.remove('large');$('expand').setAttribute('aria-pressed','false');
   if(pending)cancelAnimationFrame(pending);
   apply()
 }
 reset.onclick=restore;
 const observer=new ResizeObserver(schedule);
 for(const el of [main,stage,monitor,display,beat,dock,twins,graph])observer.observe(el);
 const modes=new MutationObserver(schedule);
 for(const el of [main,monitor,stage,echo,dock,$('pcgBar'),document.documentElement]){
   modes.observe(el,{attributes:true,attributeFilter:['class','hidden','lang']})
 }
 narrow.addEventListener('change',schedule);
 window.addEventListener('blur',finish);
 apply();
 return {reset:restore}
})();
