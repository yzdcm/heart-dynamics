let guidePage=0,guideScroll=0;
function renderGuide(){
 const en=isEnglish(),nav=$('contents');
 nav.replaceChildren();
 all('#pages>section').forEach((section,i)=>{
  for(const h of section.querySelectorAll('.article>h2'))
   h.id='atlasChapter'+i+(h.parentElement.lang==='en'?'En':'Zh');
  const b=document.createElement('button'),n=document.createElement('span');
  b.type='button';n.textContent=String(i+1).padStart(2,'0');n.setAttribute('aria-hidden','true');
  b.append(n,section.dataset[en?'en':'zh']);
  b.onclick=()=>{bookPage(i);$('pages').focus({preventScroll:true})};
  nav.append(b)
 });
 $('bookPrev').textContent=en?'‹ Previous':'‹ 上一节';
 $('bookNext').textContent=en?'Next ›':'下一节 ›';
 bookPage(guidePage)
}
function revealGuideChapter(){
 const nav=$('contents'),b=nav.children[guidePage];
 if(!b||!$('help').open)return;
 const r=b.getBoundingClientRect(),n=nav.getBoundingClientRect();
 if(r.left<n.left)nav.scrollLeft+=r.left-n.left-6;
 else if(r.right>n.right)nav.scrollLeft+=r.right-n.right+6;
 if(r.top<n.top)nav.scrollTop+=r.top-n.top-6;
 else if(r.bottom>n.bottom)nav.scrollTop+=r.bottom-n.bottom+6
}
function bookPage(i){
 const pages=all('#pages>section'),scroller=$('pages');
 if(!pages[i])return;
 const changed=i!==guidePage;
 guidePage=i;
 pages.forEach((el,j)=>el.hidden=i!==j);
 all('#contents button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 scroller.setAttribute('aria-labelledby','atlasChapter'+i+(isEnglish()?'En':'Zh'));
 if(changed){guideScroll=0;scroller.scrollTop=0}
 $('bookNumber').textContent=(i+1)+' / '+pages.length;
 $('bookPrev').disabled=i===0;$('bookNext').disabled=i===pages.length-1;
 revealGuideChapter()
}
function openAtlasGuide(){
 if(!$('contents').children.length)renderGuide();
 $('help').showModal();$('pages').scrollTop=guideScroll;revealGuideChapter()
}
function closeAtlasGuide(){
 if(!$('help').open)return;
 guideScroll=$('pages').scrollTop;$('help').close()
}
$('help').addEventListener('cancel',()=>{guideScroll=$('pages').scrollTop});
for(const [id,delta] of [['bookPrev',-1],['bookNext',1]])
 $(id).onclick=()=>{bookPage(guidePage+delta);if($(id).disabled)$('pages').focus({preventScroll:true})};
$('pages').addEventListener('keydown',e=>{
 if(e.target!==$('pages')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();bookPage(guidePage+(e.key==='ArrowLeft'?-1:1))}
});
$('help').addEventListener('click',e=>{
 const b=e.target.closest('[data-guide-isovol]');
 if(!b)return;
 const f=frame(state.clock,tm),phase=f.h.steps.find(s=>s.phase===1&&s.b>s.a);
 if(!phase){
   b.closest('.guidePractice').querySelector('[role=status]').textContent=epLang(
    '当前搏没有单独标出的等容收缩段。可切到静息平卧后再试。',
    'This beat has no separate isovolumetric contraction phase. Try again at supine rest.');
   return
 }
 closeAtlasGuide();
 if(state.mode!==5)switchMode(5);
 const pv=b.dataset.guideIsovol==='pv';
 if(pv)lab.plot=1;
 setPanel(pv?2:6);seekPhase(phase);
 const focus=pv?document.querySelector('[data-plot="1"]'):$('wigChart');
 focus.focus({preventScroll:true});focus.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
});
$('heart').addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||!e.shiftKey||e.altKey||e.ctrlKey||e.metaKey)return;
 const delta={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key];
 if(!delta)return;
 e.preventDefault();e.stopPropagation();
 if(state.mode===4)$('faceCam').value='custom';
 cameraState.yaw+=delta[0];cameraState.pitch=clamp(cameraState.pitch+delta[1],-1.37,1.37);invalidate()
});

