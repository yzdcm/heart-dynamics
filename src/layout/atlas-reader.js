let guidePage=0,guideScroll=0;
const guideGroups={
 start:['入门与操作','Getting started'],
 beat:['沿一次心搏','One heartbeat'],
 systems:['调节与测量','Regulation & measurement'],
 lab:['药理与资料','Lab & sources']
};
function renderGuide(){
 const en=isEnglish(),nav=$('contents'),picker=$('guideChapterPicker');
 nav.replaceChildren();picker.replaceChildren();
 $('guidePickerLabel').textContent=en?'Chapter':'章节';
 let group=null,box=null,options=null;
 all('#pages>section').forEach((section,i)=>{
  for(const h of section.querySelectorAll('.article>h2'))
   h.id='atlasChapter'+i+(h.parentElement.lang==='en'?'En':'Zh');
  if(group!==section.dataset.group){
   group=section.dataset.group;
   const title=guideGroups[group][en?1:0],heading=document.createElement('div');
   heading.className='guideGroupTitle';heading.textContent=title;
   box=document.createElement('div');box.className='guideGroup';box.setAttribute('role','group');box.setAttribute('aria-label',title);
   box.append(heading);nav.append(box);
   options=document.createElement('optgroup');options.label=title;picker.append(options);
  }
  const b=document.createElement('button'),n=document.createElement('span'),label=section.dataset[en?'en':'zh'],number=String(i+1).padStart(2,'0');
  b.type='button';b.dataset.chapter=section.id;
  n.textContent=number;n.setAttribute('aria-hidden','true');
  b.append(n,label);
  b.onclick=()=>{bookPage(i);$('pages').focus({preventScroll:true})};
  box.append(b);options.append(new Option(number+'  '+label,String(i)))
 });
 $('bookPrev').textContent=en?'‹ Previous':'‹ 上一节';
 $('bookNext').textContent=en?'Next ›':'下一节 ›';
 bookPage(guidePage)
}
$('guideChapterPicker').onchange=e=>bookPage(Number(e.target.value));
function revealGuideChapter(){
 const nav=$('contents'),b=nav.querySelector('button[aria-pressed=true]');
 if(!b||!$('help').open||!nav.getClientRects().length)return;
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
 $('guideChapterPicker').value=String(i);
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

