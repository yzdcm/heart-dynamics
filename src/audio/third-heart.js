// S3 is a soft, low-frequency teaching sample, shared between PCG and speaker.
const s3UI={mode:1}; // 0 off, 1 filling-dependent (default), 2 enhanced teaching example
function s3Event(h,site=0){
 const f=h?.s3;
 if(!s3UI.mode||!f||f.reason||s3UI.mode===1&&!f.audible)return null;
 const amp=[.77,1,.43,.15,.18][site]*(s3UI.mode===2?1.22:f.weight);
 return {id:4,off:f.off,amp}
}
// Informational legend only: a missing annotation is not a beat event or a clinical finding.
function s3MissingLabel(h){
 if(!s3UI.mode)return epLang('S₃ 关闭','S₃ off');
 const f=h?.s3;
 if(f?.reason==='age')return epLang('S₃ 未标定','S₃ uncalibrated');
 if(!f||f.reason)return epLang('S₃ 未判定','S₃ unassessed');
 return epLang('S₃ 低于门槛','S₃ below gate')
}
function s3Language(){
 const l=epLang;
 const label=l('听诊区、音量与第三心音','Site, volume and third heart sound');
 $('siteToggle').title=label;$('siteToggle').setAttribute('aria-label',label);
 read('s3Title',l('生理性第三心音','Physiologic S₃'));
 for(const [i,b] of all('[data-s3]').entries()){
  b.setAttribute('aria-pressed',i===s3UI.mode);
  writeText(b,l(['关闭','随充盈','增强示教'][i],['Off','Auto','Enhanced'][i]))
 }
 read('s3About',l('参照年轻成人的左室示例。静音也能在 Wiggers 心音行和 PCG 看 S₃；增强示教仍需可辨认的 E 峰及减速段。','Reference young adult LV. Look for S₃ in the Wiggers heart-sound row or PCG, even on mute. Enhanced mode still requires distinct early filling and deceleration.'));
 read('listenHint',l('S₁、S₂ 随关瓣，S₃ 随快速充盈减速。慢放保留音高，暂停时静音。','S₁ and S₂ mark closures. S₃ follows early filling deceleration. Slow playback preserves pitch. Pause mutes audio.'));
 const help=l('S₃ 默认随充盈。用「心音」旁的箭头或设置的生理页改模式并查看本搏判定；无需打开声音。','S₃ defaults to filling-dependent. Use the arrow next to Sound or Physiology settings to select a mode and inspect this beat; audio can stay muted.');
 for(const id of ['wigChart','pcg'])$(id).setAttribute('aria-description',help);
 $('s3Jump').title=l('暂停并定位到 Wiggers 图中的第三心音','Pause at S₃ on the Wiggers diagram');
 $('s3Desc').hidden=!s3UI.mode;
 if(typeof tm!=='undefined'&&tm?.beats)s3Refresh(tm.beats[0])
}
function s3Refresh(h){
 if(!s3UI.mode)return;
 const f=h.s3,e=s3Event(h),l=epLang;
 $('s3Jump').hidden=!e;
 read('s3Jump',l('定位 S₃ ↗','Find S₃ ↗'));
 read('s3Reading',e?'A₂ → S₃   '+Math.round(f.delta)+' ms':
  f?.reason==='age'?l('此预设的 S₃ 未标定，不代表生理上没有 S₃','S₃ is not calibrated for this preset; this does not imply physiological absence'):
  f?.reason==='pair'?l('缺少完整关瓣对','Incomplete closure pair'):
  f?.reason==='pWindow'?l('接近或跨越下一 P 波，未判定 S₃','S₃ not assessed near/across next P'):
  f?.reason==='s2Window'?l('超出本示教与第二心音的间隔窗','Outside teaching S₂ timing window'):
  f?.reason==='noOpening'?l('本搏未找到射血后的二尖瓣开放','No post-ejection mitral opening this beat'):
  f?.reason?l('未识别到独立的快速充盈减速段','Distinct early-filling deceleration not resolved'):
  l('本搏充盈减速较弱','Filling deceleration too weak'));
 read('s3Flow',f&&!f.reason?l('E 峰 ','E peak ')+Math.round(f.peak)+' mL/s · '+l('减速 ','Slowing ')+f.dec.toFixed(1)+' L/s²':'');
 $('s3Reading').classList.toggle('present',!!e)
}
function s3Set(mode){
 s3UI.mode=mode;stopSounds();sound.bank=new WeakMap();
 s3Language();showPcg();invalidate()
}
// Only an explicit Find request moves the viewport. Mode changes and playback never scroll it.
function revealS3OnChart(){
 const c=$('wigChart');c.focus({preventScroll:true});
 const viewport=window.visualViewport,top=viewport?.offsetTop||0,height=viewport?.height||innerHeight;
 const row=()=>{const b=c.getBoundingClientRect();return b.top+wigLayout(b.width,b.height).y(80)};
 const outside=y=>y<top+12||y>top+height-12;
 if(outside(row())){
   c.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
   const y=row();if(outside(y))window.scrollBy({top:y-top-height*.55,behavior:'instant'})
 }
}
function initS3(){
 for(const [i,b] of all('[data-s3]').entries())b.onclick=()=>s3Set(i);
 $('s3Jump').onclick=()=>{
   const event=s3Event(frame(state.clock,tm).h);if(!event)return;
   showSoundMenu(false);setPanel(6);seekAt(event.off/tm.rr);revealS3OnChart()
 };
 $('resetAll').addEventListener('click',()=>s3Set(1));
 s3Language()
}
function s3DopplerMark(g,f,d,X,W,R,h){
 if(!s3UI.mode||probeKeys[us.gate]!=='mv')return;
 const m=f.tm;
 for(const [b,base] of [[m.prev,m.prev?-m.prev.rr:0],[m,0]]){
  if(!b||b.seed)continue;
  const e=s3Event(b.beats[0]);if(!e)continue;
  const t=base+e.off,x=X(t);
  if(x<W+3||x>=R-3||t>f.t||t<d.start)continue;
  g.save();g.setLineDash([3,3]);line(g,x,13,x,h-16,'#87e3e599');g.restore();
  txt(g,clamp(x,W+10,R-10),8,'S₃','#91ede3','center',10,620)
 }
}

