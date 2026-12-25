// Inspector of the SAME solved beat that feeds the ventricular pressure terms.
const ecUI={tab:0,key:'ical',zoom:false,returnTo:0,layout:null};
const ecIonText=['I_Na','I_CaL','I_to','I_Kr','I_Ks','I_K1','I_NaK','I_NaCa','I_bNa','I_bCa','I_pCa','I_pK'];
const ecIonInfo=[
 ['快钠电流','Fast sodium'],['L 型钙电流','L-type calcium'],['瞬时外向钾','Transient outward K⁺'],
 ['快速延迟整流钾','Rapid delayed rectifier'],['缓慢延迟整流钾','Slow delayed rectifier'],
 ['内向整流钾','Inward rectifier'],['钠钾泵','Na⁺/K⁺ pump'],['钠钙交换','Na⁺/Ca²⁺ exchange'],
 ['背景钠','Background Na⁺'],['背景钙','Background Ca²⁺'],['膜钙泵','Sarcolemmal Ca²⁺ pump'],['平台钾','Plateau K⁺']
];
function initEC(){
 const root=$('ecLab');
 root.innerHTML=`<div class="ecRow ecTop"><div id="ecTabs"><button data-ec="0"></button><button data-ec="1"></button><button data-ec="2"></button><button data-ec="3"></button></div><button id="ecGuide"></button></div>
 <div class="ecSummary" id="ecSummary"></div>
 <div class="ecSchema"><canvas id="ecSketch" aria-hidden="true"></canvas></div>
 <div class="ecRow ecActions"><span id="ecCaption"></span><select id="ecCurrent" hidden></select><button id="ecZoom" hidden></button><span id="ecPoint"></span></div>
 <div class="ecPlot"><canvas id="ecReadout" tabindex="0" role="slider" aria-valuemin="0" aria-orientation="horizontal"></canvas></div>
 <div id="ecNote"></div>`;
 $('ecToggle').onclick=()=>{
  if(state.panel===8){
   const back=ecUI.returnTo;setPanel(back===7&&![2,3,5].includes(state.mode)?0:back)
  }else{
   ecUI.returnTo=state.panel;cancelRange();setPanel(8)
  }
  invalidate()
 };
 $('ecCurrent').innerHTML=ecCurrents.map(k=>'<option value="'+k+'"></option>').join('');
 $('ecCurrent').onchange=e=>{ecUI.key=e.target.value;ecUI.layout=null;invalidate()};
 $('ecZoom').onclick=()=>{
  ecUI.zoom=!ecUI.zoom;ecLanguage();
  if(ecUI.zoom&&!state.run)seekAt((tm.q+1)/tm.rr);
  invalidate()
 };
 $('ecSummary').innerHTML=['APD₉₀','Ca²⁺','TnC','σ','LV'].map(k=>'<button type="button"><small>'+k+'</small><b></b><span></span></button>').join('');
 all('#ecSummary button').forEach((btn,i)=>btn.onclick=()=>{
  const {ec:c}=tm;
  const at=i===0?ecAPDEnd(tm):ecPeakTime([null,c.cai,c.tn,c.force,tm.data.lv][i],tm);
  // The solver has not observed a complete APD90 if its endpoint is outside
  // this beat. Never jump to the unrelated upstroke in that case.
  if(at===null)return;
  ecUI.zoom=false;ecLanguage();seekAt(at/tm.rr)
 });
 $('ecGuide').onclick=()=>{openAtlasGuide();bookPage(all('#pages>section').findIndex(el=>el.id==='ecChapter'))};
 all('[data-ec]').forEach((el,i)=>el.onclick=()=>{ecUI.tab=i;ecUI.zoom=false;ecLanguage();invalidate()});
 const g=$('ecReadout');
 const go=e=>{
  const d=ecEnsureLayout(tm,g.clientWidth,g.clientHeight);if(!d)return;
  const x=e.clientX-g.getBoundingClientRect().left;
  seekAt(mix(d.lo,d.hi,clamp((x-d.L)/(d.R-d.L)))/tm.rr)
 };
 g.onpointerdown=e=>{g.setPointerCapture(e.pointerId);go(e)};
 g.onpointermove=e=>{if(g.hasPointerCapture(e.pointerId))go(e)};
 g.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   const d=ecEnsureLayout(tm,g.clientWidth,g.clientHeight);if(!d)return;
   const {lo,hi}=d;
   seekAt(clamp(e.key==='Home'?lo:e.key==='End'?hi:mod(state.clock)*tm.rr+(e.key==='ArrowLeft'?-1:1)*(ecUI.zoom?.5:2),lo,hi)/tm.rr)
 };
 $('resetAll').addEventListener('click',()=>{Object.assign(ecUI,{tab:0,key:'ical',zoom:false,returnTo:0,layout:null});ecLanguage()});
 ecLanguage()
}
// Build the current layout synchronously for a trusted input arriving before
// the next RAF (after a tab, viewport, language or beat change). The layout
// only reads dimensions and beat data; it does not clear or draw the canvas.
function ecEnsureLayout(m,w,h){
 if(!m?.ec||!w||!h||state.panel!==8)return null;
 let a=ecUI.layout;
 if(!a||a.m!==m||a.w!==w||a.h!==h)ecUI.layout=a=ecChartLayout({w,h},m);
 return a
}
function ecAPDEnd(m){
 const c=m.ec;
 if(!c?.capture||!Number.isFinite(c.apd)||!Number.isFinite(c.upstrokeTime))return null;
 const t=c.upstrokeTime+c.apd;
 return t>=0&&t<m.rr?t:null
}
function ecAPDHint(m){
 return ecAPDEnd(m)!==null?'APD₉₀ '+Math.round(m.ec.apd)+' ms · '+epLang('定位到本搏复极终点','Seek to this beat’s 90% repolarization endpoint'):
  m.ec?.capture?epLang('本搏未完成 APD₉₀，跨搏复极终点尚未测得，不能定位。','APD₉₀ incomplete in this beat; the endpoint in another beat has not been measured. Seeking is unavailable.'):
  epLang('本搏未捕获动作电位，不能测定 APD₉₀ 或定位。','No captured action potential in this beat; APD₉₀ and its endpoint are unavailable.')
}
function ecPeakTime(a,m){
 let j=0;for(let i=1;i<m.n;i++)if(a[i]>a[j])j=i;
 return j*m.dt
}
function ecLanguage(){
 const l=epLang,t=ecUI.tab;
 ecUI.layout=null;
 read('ecToggle',state.panel===8?l('兴奋–收缩 · 返回','E–C coupling · back'):l('兴奋–收缩','E–C coupling'));
 $('ecToggle').title=l('心室肌 · 从跨膜电流到心室压力','Ventricular myocyte · from membrane currents to pressure');
 $('ecToggle').setAttribute('aria-label',state.panel===8?l('返回上一个监测面板','Return to previous panel'):$('ecToggle').title);
 $('ecToggle').setAttribute('aria-pressed',state.panel===8);
 if(state.panel===8)read('monitorTitle',l('心室肌耦联','E–C coupling'));
 if(!$('ecCurrent'))return;
 all('[data-ec]').forEach((b,i)=>{
  writeText(b,l(['全程','膜电流','钙循环','肌丝'][i],['Overview','Currents','Ca²⁺','Filaments'][i]));
  b.setAttribute('aria-pressed',t===i)
 });
 read('ecGuide',l('原理 ↗','Guide ↗'));
 const opt=$('ecCurrent');
 for(const [i,e] of Array.from(opt.options).entries())writeText(e,ecIonText[i]+'  ·  '+l(...ecIonInfo[i]));
 opt.value=ecUI.key;opt.hidden=t!==1;
 opt.setAttribute('aria-label',l('选择跨膜电流','Choose a membrane current'));
 $('ecZoom').hidden=t!==1&&t!==2;$('ecZoom').setAttribute('aria-pressed',ecUI.zoom);
 read('ecZoom',ecUI.zoom?l('整搏','Full beat'):l('放大起始','Zoom onset'));
 $('ecCaption').hidden=t===1;
 read('ecCaption',[l('同一搏 · 点击峰值定位','One beat · select a peak'),'',l('肌浆网释放与回摄','SR release and uptake'),l('薄肌丝调控与横桥循环','Thin filaments and crossbridges')][t]);
 $('ecReadout').setAttribute('aria-label',l('从 P 波开始的模拟时间，左右方向键调整','Time from P onset. Use the arrow keys to move.'));
 const titles=[l('动作电位复极 90% 时程','Duration to 90% repolarization'),l('胞质游离钙峰值','Peak cytosolic calcium'),l('肌钙蛋白 C 结合峰值','Peak troponin C occupancy'),l('细胞主动应力峰值，示意标定','Peak active stress, illustrative calibration'),l('左心室收缩期峰压','Peak LV pressure')];
 all('#ecSummary button').forEach((e,i)=>{e.title=titles[i];writeText(e.lastElementChild,['ms','µM','%','kPa','mmHg'][i])});
 if(typeof tm!=='undefined'&&tm?.ec){
   const btn=$('ecSummary').firstElementChild,unavailable=ecAPDEnd(tm)===null;
   btn.disabled=unavailable;btn.title=ecAPDHint(tm);
   btn.setAttribute('aria-label',btn.title)
 }
}
function ecDrawSketch(c,i){
 const z=chartBox('ecSketch');if(!z)return;
 const {g,w,h}=z,mid=h*.52,fg='#85e2d8',amber='#ffbc66',rose='#ff91a5',mauve='#d3b4ff',l=epLang;
 const chan=clamp(-c.ical[i]/2),open=clamp(c.rel[i]*85),bound=c.tn[i],pull=c.strong[i];
 const disk2=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
 const fill=(x,y,b,d,r,col)=>{g.fillStyle=col;g.beginPath();g.roundRect(x,y,b,d,r);g.fill()};
 const scale=Math.min(1.35,w/428,(h-15)/53);
 for(let j=0;j<4;j++){
  const x=w*(j+.5)/4;
  if(j<3){const a=w*(j+1)/4;line(g,a-6,mid-5,a+5,mid-5,'#51788e',1.25);line(g,a+1,mid-8,a+5,mid-5,'#51788e',1.25);line(g,a+1,mid-2,a+5,mid-5,'#51788e',1.25)}
  g.save();g.translate(x,mid-7);g.scale(scale,scale);
  if(j===0){
   for(let a of [-1,1])for(let k=1;k<=5;k++){
    const dx=a*(5+k*4.5);line(g,dx,-6,dx,3,'#296079',2.8);disk2(dx,-7,1.7,'#71b7d5');disk2(dx,4,1.7,'#71b7d5')
   }
   for(let a of [-1,1])fill(a*(4+3*chan)-3,-12,6,21,3,chan>.15?amber:'#ab82cb');
   for(let k=0;k<4;k++)disk2([1,-6,6,1][k],[-17,-14,-18,13][k],2.2,k===3&&chan<.05?'#463625':amber);
   if(chan>.01){g.globalAlpha=.3+.7*chan;line(g,0,-10,0,8,amber,1.7);disk2(0,3,2.4,amber)}
  }else if(j===1){
   fill(-25,-16,50,18,7,'#214159');
   for(let k=0;k<10;k++)disk2(-19+9*(k%5),-11+7*Math.floor(k/5),1.8,k<c.sr[i]*2.2?amber:'#436077');
   for(const a of [-1,1])fill(-8+a*(5+3*open)-3,-3,6,9,2,'#87e6d5');
   fill(9,-3,9,10,4,'#ba9cec');line(g,13,13,13,0,mauve,1.4);line(g,10,4,13,0,mauve,1.4);
   for(let k=0;k<5;k++)if(k<clamp(c.cai[i]/1.2)*5)disk2(-15+5*k,10+(k%2)*5,2,amber)
  }else if(j===2){
   for(let k=0;k<9;k++)disk2(-24+k*6,5+(k%2)*3,4,'#59778c');
   line(g,-26,6-8*c.open[i],26,6-8*c.open[i],rose,2.4);
   for(let k=0;k<4;k++){
     const a=-21+14*k;
     disk2(a,-5,5.4,k<Math.round(bound*5)?'#917540':'#405165');
     disk2(a,-5,2.8,k<Math.round(bound*5)?amber:'#1c3046')
   }
  }else{
   const shift=8*pull;fill(-28+shift,-12,49,4,2,rose);fill(-22,11,50,5,2,mauve);
   for(let k=0;k<5;k++){
    const x0=-18+k*10,engaged=k<Math.round(5*pull),col=engaged?fg:'#7e8ba3';
    const ax=x0+(engaged?-6+shift:4),ay=engaged?-6:4;
    line(g,x0,12,ax,ay,col,2.5);disk2(ax,ay,2.7,col)
   }
  }
  g.restore();
  txt(g,x,h-8,[l('L 型钙通道','L-type Ca²⁺'),'RyR2 / SERCA',l('肌钙蛋白 C','Troponin C'),l('肌球蛋白横桥','Crossbridges')][j],[amber,fg,rose,mauve][j],'center',w<385?9.5:11,550)
 }
}


function ecChartLayout(z,m){
 const {w,h}=z,c=m.ec,l=epLang,t=ecUI.tab,zoom=ecUI.zoom;
 const lo=zoom?Math.max(0,m.q-4):0,hi=zoom?Math.min(m.rr,m.q+(t===1?14:72)):m.rr;
 const L=w<370?98:112,R=w-8,base=h-20,top=4;
 const X=ms=>L+(R-L)*(ms-lo)/(hi-lo),i0=Math.max(0,Math.floor(lo/m.dt)),i1=Math.min(m.n-1,Math.ceil(hi/m.dt));
 const rows=[],colors=['#a796fb','#ffbd72','#f497ad','#6fdbc0','#8ccfff','#d3b0ff'];
 function row(label,a,units,color,k=1,low=0,high=0){
  const col=colors[color],path=new Path2D();
  for(let j=i0;j<=i1;j++){const v=a[j]*k;if(v<low)low=v;if(v>high)high=v}
  if(high-low<.000001)high=low+1;
  rows.push({a,label,k,col,low,high,path,units})
 }
 row(l('膜电位','Vm'),c.vm,'mV',0,1,-90,45);
 if(t===0){
  row(l('胞质钙','Ca²⁺ᵢ'),c.cai,'µM',1,1,0,1);
  row(l('Ca–TnC','Ca–TnC'),c.tn,'%',2,100,0,100);
  row(l('强横桥','Strong XB'),c.strong,'%',3,100,0,100);
  row(l('主动应力','Stress'),c.force,'kPa',5,1,0,110);
  row(l('左室压','LV press.'),m.data.lv,'mmHg',4,1,0,120)
 }else if(t===1){
  row('I_stim',c.istim,'pA/pF',4);
  row('Σ I_ion',c.inet,'pA/pF',3);
  row(ecIonText[ecCurrents.indexOf(ecUI.key)],c[ecUI.key],'pA/pF',1);
  row('dV/dt',c.inet.map((v,j)=>-v-c.istim[j]),'mV/ms',2)
 }else if(t===2){
  row('I_CaL',c.ical,'pA/pF',5);
  row('RyR2',c.rel,'mM/s',3,1000);
  row(l('胞质钙','Ca²⁺ᵢ'),c.cai,'µM',1);
  row('SERCA',c.up,'mM/s',4,1000);
  row(l('肌浆网钙','Ca²⁺ SR'),c.sr,'mM',2)
 }else{
  row('Ca–TnC',c.tn,'%',2,100,0,100);
  row(l('薄肌丝开放','Permissive'),c.open,'%',1,100,0,100);
  row(l('弱横桥','Weak XB'),c.weak,'%',4,100,0,100);
  row(l('强横桥','Strong XB'),c.strong,'%',3,100,0,100);
  row(l('主动应力','Stress'),c.force,'kPa',5);
  row(l('右室压','RV press.'),m.data.rv,'mmHg',4)
 }
 const dy=(base-top)/rows.length;
 for(const [id,r] of rows.entries()){
  const a=r.a,b=top+dy*id;
  r.b=b;r.Y=v=>b+dy-4-(dy-9)*(v-r.low)/(r.high-r.low);
  for(let j=i0;j<=i1;j++)r.path.lineTo(X(j*m.dt),r.Y(a[j]*r.k))
 }
 const peak=a=>a[Math.round(ecPeakTime(a,m)/m.dt)];
 const hasAPD=ecAPDEnd(m)!==null;
 const vals=[hasAPD?Math.round(c.apd):'—',peak(c.cai).toFixed(2),Math.round(100*peak(c.tn)),Math.round(peak(c.force)),Math.round(peak(m.data.lv))];
 all('#ecSummary button').forEach((e,j)=>writeText(e.children[1],String(vals[j])));
 const apdBtn=$('ecSummary').firstElementChild;
 apdBtn.disabled=!hasAPD;apdBtn.title=ecAPDHint(m);
 apdBtn.setAttribute('aria-label',apdBtn.title);
 writeText(apdBtn.lastElementChild,hasAPD?'ms':c.capture?l('未完成','Incomplete'):l('未捕获','No AP'));
 $('ecReadout').setAttribute('aria-valuemax',m.rr.toFixed(1));
 const tips=[
  l('从 P 波起点计时。橙色为胞质游离钙，紫色为细胞主动应力。拖动各轨道可逐点对照。','From P onset. Orange is free cytosolic calcium. Violet is active cell stress. Drag a trace to compare.'),
  l('dV/dt = −(Σ I_ion + I_stim)。外向为正，曲线为每个采样间隔的平均电流密度。','dV/dt = −(Σ I_ion + I_stim). Outward is positive. Currents are interval means.'),
  l('L 型钙内流触发 RyR2 释放。SERCA 将钙泵回肌浆网。两项通量按肌浆网容积计。','L-type entry triggers RyR2. SERCA returns calcium to the SR. Both fluxes refer to SR volume.'),
  l('Ca²⁺ 与 TnC 结合后，薄肌丝允许横桥形成。强结合横桥产生主动应力。','Ca²⁺ binds TnC, permitting crossbridge binding. Strong crossbridges generate active stress.')
 ];
 read('ecNote',m.extrapolated||!c.capture?l('本搏超出模型适用范围。仅供观察变化方向。','Outside the example range. Interpret qualitatively.'):tips[t]);
 return {w,h,m,lo,hi,X,L,R,base,top,rows,dy}
}
function ecFrame(f){
 const z=chartBox('ecReadout'),m=f.tm,c=m.ec;if(!z||!c)return;
 const {w,h,g}=z,a=ecEnsureLayout(m,w,h);if(!a)return;
 const {lo,hi,L,R,X,top,base,rows,dy}=a,inside=f.t>=lo&&f.t<=hi;
 const fs=w<375?10:11,j=clamp(Math.floor(f.t/m.dt),0,m.n-1);
 ecDrawSketch(c,j);
 writeText($('ecPoint'),f.t.toFixed(1)+' ms');
 $('ecReadout').setAttribute('aria-valuenow',f.t.toFixed(1));
 for(let i=0;i<=4;i++){
   const t=mix(lo,hi,i/4),x=X(t);
   line(g,x,top,x,base,'#263949');
   txt(g,x,h-9,ecUI.zoom?t.toFixed(1):Math.round(t),muted,i===4?'right':'center',10)
 }
 txt(g,4,h-9,epLang('P 起点 · ms','From P · ms'),muted,'left',10);
 g.save();g.beginPath();g.rect(L,top,R-L,base-top);g.clip();
 g.fillStyle='#9685f514';g.fillRect(X(m.q),top,X(m.q+m.qr)-X(m.q),base-top);
 g.setLineDash([3,4]);line(g,X(m.q),top,X(m.q),base,'#a796fb8a');g.setLineDash([]);
 for(const r of rows){
   if(r.low<0)line(g,L,r.Y(0),R,r.Y(0),'#486179');
   g.strokeStyle=r.col;g.lineWidth=1.45;g.stroke(r.path)
 }
 g.restore();
 if(inside)line(g,X(f.t),top,X(f.t),base,'#e3fcffd9',1.1);
 for(const {a,label,units,b,Y,k,col,low,high} of rows){
   line(g,0,b,L,b,'#253749');line(g,L,b,R,b,'#1c3040');
   const v=mix(a[j],a[Math.min(j+1,m.n-1)],clamp(f.t/m.dt-j))*k,small=dy<39;
   txt(g,4,b+dy*.28,label,col,'left',fs,600);
   txt(g,4,b+dy*.7,(Math.abs(v)<.0005?'0':Math.abs(v)<1?v.toFixed(3):Math.abs(v)<10?v.toFixed(2):v.toFixed(1))+' '+units,'#dfebf4','left',small?9.5:fs,500);
   const fmt=n=>Math.abs(n)<.00001?'0':Math.abs(n)<.5?String(+n.toPrecision(2)):String(+n.toFixed(Math.abs(n)<10?1:0));
   txt(g,L-4,b+7,fmt(high),'#8aa2b6','right',9);
   txt(g,L-4,b+dy-6,fmt(low),'#8aa2b6','right',9);
   if(inside)disk(g,X(f.t),Y(v),2.8,col)
 }
}

