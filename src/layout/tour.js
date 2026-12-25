;// Read-only tour. Only an explicit language choice changes an app preference.
(()=>{
 const steps=[
 ['#viewport','先转动心脏','Explore the heart','拖动心脏转个角度，也可以聚焦模型后按 Shift 加方向键。用缩放按钮、滚轮或双指放大，点标注高亮结构。','Drag the heart to turn it, or focus it and use Shift plus an arrow key. Use the zoom buttons, wheel or a pinch. Select a label to highlight a structure.'],
 ['.playback','放慢一搏','Slow down a beat','点 0.25×，先盯住一扇瓣膜。暂停后，用播放键两侧的按钮在心动周期的不同阶段之间切换。','Choose 0.25× and watch one valve open and close. Pause, then use the buttons beside Play to move between phases of the beat.'],
 ['#monitor > header','对照同一时刻的信号','Connect motion to signals','在右侧切换 Wiggers、12 导联和压力容积。专科项目在「其他监测」里；当前模块的常用项目也可直接打开。暂停时，心脏和曲线游标停在同一刻。','Switch between Wiggers, 12-lead and P–V. Find specialized views under More, or use the shortcut for the current module. Pause to hold the heart and cursor at the same instant.'],
 ['.deckTabs','尝试改变身体状态','Try a different scenario','在自动调节下换一种体位，或用手动实验调节神经驱动。点紫色注射器可在当前状态下做药理实验。','Choose a scenario in Auto or adjust neural drive in Manual. Select the purple syringe to test a drug in that state.'],
 ['#modes','选择下一个观察主题','Choose a different view','想看心脏怎么给自己供血，点「冠脉循环」。想看电激动怎么走，点「传导系统」。也可以去「超声心动图」，对照左侧的探头和右侧的切面。','Choose Coronaries to see how the heart supplies itself, or Conduction to follow activation. In Echo, match the probe on the left to the scan on the right.'],
 ['#hdOpenSettings','新版设置，从这里打开','Settings, all in one place','点顶栏醒目的齿轮「设置」。通用（默认）：语言、画质、预计算与布局；生理：呼吸、冠脉、S₃、双室耦合与人群；心超：声窗与高级多普勒。扫描面板也有「心超设置」捷径。','Open the bright Settings gear in the header. General (default): language, detail, beat preparation and layout. Physiology: breathing, coronary models, S₃, coupling and population. Echo: acoustic windows and advanced Doppler. The scan also has an Echo settings shortcut.'],
 ['#resetAll','随时回到起点','Return to the starting view','「恢复默认」会还原视角、基准心率和所有调节参数。现在只需记住它的位置。','Reset restores the original view, baseline heart rate and simulation settings. You can leave them unchanged for now.'],
 ['#manual','需要帮助时，打开图谱说明','Find help as you explore','这里可以按主题查阅操作说明和模型假设，也可以重看本次引导。现在试着用慢放观察一次关瓣吧。','The Atlas guide has instructions by topic, model assumptions and a link to replay this tour. Try watching a valve close in slow motion.']
 ];
 const key='cardiacQuickTourSeen';
 const spot=document.createElement('div'),card=document.createElement('aside'),again=document.createElement('button');
 spot.id='walkSpot';card.id='walk';again.id='tourAgain';
 card.hidden=spot.hidden=true;
 card.setAttribute('aria-labelledby','wtTitle');
 card.innerHTML='<div class="wtRow"><b id="wtLabel"></b><button id="wtLang"></button></div><div id="wtLine"></div><div aria-live="polite"><h3 id="wtTitle"></h3><p id="wtInfo"></p></div><div class="wtRow"><button id="wtSkip"></button><button id="wtBack"></button><button id="wtNext"></button></div>';
 document.body.append(spot,card);
 $('dismiss').before(again);
 let step=-1,anchor=null,frame=0;
 function place(){
   if(card.hidden||!anchor)return;
   const r=anchor.getBoundingClientRect(),w=innerWidth,h=innerHeight,b=card.offsetHeight,a=card.offsetWidth;
   const fit=(n,max)=>Math.max(12,Math.min(max,n));
   let x=r.right-a,y=r.bottom+12;
   if(step>=0){
     Object.assign(spot.style,{left:r.left-3+'px',top:r.top-3+'px',width:r.width+6+'px',height:r.height+6+'px'});
     x=r.left+(r.width-a)/2;
     if(r.right+a+26<w||r.left>a+26){
       x=r.right+a+26<w?r.right+14:r.left-a-14;y=r.top+(r.height-b)/2
     }else if(h-r.bottom<b+25&&r.top>h-r.bottom)y=r.top-b-14
   }else if(w<620){x=(w-a)/2;y=h-b-14}
   card.style.left=fit(x,w-a-12)+'px';card.style.top=fit(y,h-b-12)+'px'
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(place)}
 function paint(){
   const en=isEnglish(),t=(zh,eng)=>en?eng:zh;
   again.textContent=t('重看引导','Replay tour');
   if(card.hidden)return;
   const row=steps[step],intro=step<0;
   anchor=document.querySelector(intro?'#manual':row[0]);
   if(step===2&&document.querySelector('.panelnav').offsetWidth)anchor=document.querySelector('.panelnav');
   if(!anchor||!anchor.getClientRects().length)anchor=$('manual');
   spot.hidden=intro;
   $('manual').classList.toggle('walkHint',intro);
   $('wtLabel').textContent=t('快速入门','QUICK TOUR')+(intro?'':'   '+(step+1)+' / '+steps.length);
   $('wtLang').textContent=t('English','中文');
   $('wtTitle').textContent=intro?t('从一次心跳开始','Start with one heartbeat'):t(row[1],row[2]);
   $('wtInfo').textContent=intro?t('先认一扇瓣膜，再看它什么时候打开。引导会带你转动心脏、慢放一搏，再对照心电图；也可以跳过，之后从「图谱说明」重看。','Pick one valve and see when it opens. This tour shows how to turn the heart, slow one beat and line it up with the ECG. Skip now and replay anytime in the Atlas guide.'):t(row[3],row[4]);
   $('wtLine').innerHTML=intro?'':steps.map((_,i)=>'<i class="'+(i<=step?'done':'')+'"></i>').join('');
   $('wtSkip').textContent=intro?t('直接探索','Explore on my own'):t('退出引导','Exit tour');
   $('wtBack').hidden=step<=0;
   $('wtBack').textContent=t('上一步','Back');
   $('wtNext').textContent=intro?t('开始引导','Start tour'):step===steps.length-1?t('完成','Finish'):t('下一步','Next');
   place();schedule()
 }
 function go(i){
   if(i>=steps.length)return finish();
   step=i;card.hidden=false;paint();
   anchor.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
   place();$('wtNext').focus({preventScroll:true})
 }
 function finish(){
   if(card.hidden)return;
   card.hidden=spot.hidden=true;$('manual').classList.remove('walkHint');
   try{localStorage.setItem(key,'1')}catch{}
   if(card.contains(document.activeElement)||document.activeElement===document.body)$('manual').focus({preventScroll:true})
 }
 again.onclick=()=>{closeAtlasGuide();go(0)};
 $('wtLang').onclick=()=>changeLanguage(!isEnglish());
 $('wtNext').onclick=()=>go(step+1);
 $('wtBack').onclick=()=>go(step-1);
 $('wtSkip').onclick=finish;
 $('manual').addEventListener('click',finish);
 document.addEventListener('keydown',e=>{
   if(card.hidden||document.querySelector('dialog[open]'))return;
   if(e.key==='Escape'){e.stopPropagation();finish()}
   else if(card.contains(e.target)){
     e.stopPropagation();
     if(e.key==='ArrowRight')go(step+1);
     if(e.key==='ArrowLeft'&&step>0)go(step-1)
   }
 },true);
 document.addEventListener('pointerdown',e=>{
   if(!card.hidden&&step<0&&!card.contains(e.target)&&!e.target.closest('#langChoice'))finish()
 },true);
 new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const watch=new ResizeObserver(schedule);
 [card,$('viewport'),$('monitor'),$('manual'),$('hdOpenSettings')].forEach(el=>watch.observe(el));
 window.addEventListener('resize',schedule);
 document.addEventListener('scroll',schedule,true);
 try{card.hidden=localStorage.getItem(key)==='1'}catch{card.hidden=false}
 paint()
})();

