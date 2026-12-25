// Every track shares the same P-onset origin and one physical time coordinate.
const wig=$('wigChart');
const wigColors={ecg:'#87efcf',ao:'#ffbb69',lv:'#ff778a',la:'#80c4ff',vol:'#63d5ef',lcor:'#ff7997',rcor:'#c2a6ff',sound:'#ecd597'};
const wigNotes=[
 '心房除极后收缩，房室瓣开放，心室完成充盈。',
 'QRS 后心室压力迅速上升。房室瓣关闭产生第一心音，左室容积暂时不变。',
 '主动脉瓣开放，左室容积下降。心肌收缩压迫壁内血管，左冠前向血流减少。',
 '主动脉瓣关闭，第二心音出现。左室压力快速下降，冠脉灌注开始恢复。',
 '二尖瓣开放，左室迅速充盈。左冠灌注通常在舒张早期较旺盛。',
 '房室压差减小，充盈放缓。心率加快时，这一阶段可明显缩短。'
];
function wigLayout(w,h){
 const L=w<365?77:w<530?88:101,R=w-10;
 const top=26,base=h-20,dy=(base-top)/100;
 return {L,R,top,base,y:p=>top+dy*p}
}
function wigSound(m,j){
 let group=sound.bank.get(m);if(!group){group=new Map();sound.bank.set(m,group)}
 const key=j*10+sound.site;
 if(!group.has(key))group.set(key,pcgSample(m,j,sound.site));
 return group.get(key)
}
function syncWigControls(beat,rr,t){
 read('wigLead',leadNames[lead]+' 导联');
 const evt=nextLeftEvent(beat,t);
 $('wigStep').disabled=!evt;
 $('wigStep').title=evt?epLang('跳至'+(evt.key==='mv'?'二尖瓣':'主动脉瓣')+(evt.open?'开放':'关闭'),'Go to '+(evt.key==='mv'?'MV':'AV')+(evt.open?' opening':' closure'))+' · '+Number(evt.local.toFixed(1))+' ms':epLang('本搏无瓣膜事件','No transitions this beat');
 wig.setAttribute('aria-valuemax',Number(rr.toFixed(1)));wig.setAttribute('aria-valuenow',Number(t.toFixed(1)));
}
function drawWiggers(f){
 if(hdViewportBudget?.mask&8){syncWigControls(f.h,f.tm.rr,f.t);return}
 const box=chartBox('wigChart');if(!box)return;
 const {g,w,h}=box,{tm:m,j,p,t,h:beat}=f,{L,R,top,base,y}=wigLayout(w,h);
 if(R-L<40||h<120)return;
 const {n,rr,dt,data}=m,o=j*n,X=q=>L+(R-L)*clamp(q/rr),now=X(t);
 const small=w<365||h<335,fs=small?10:w>590?12:11;
 const C=wigColors,paths=wigPaths(m,j,w,h,lead,sound.site);
 const stamp=(x,v,s,col=muted,align='left',size=fs,wt=500)=>txt(g,x,v,s,col,align,size,wt);
 const vertical=(x,color)=>line(g,x,top,x,base,color,1);
 const label=(pos,title,value,color)=>{
   stamp(5,y(pos),title,color);
   if(value!==null)stamp(L-7,y(pos),value,color,'right',fs,600)
 };
 g.fillStyle='#101f2c';g.fillRect(0,0,L-1,h);
 const timing=[];
 for(const seg of beat.steps){
   const systole=seg.phase===1||seg.phase===2,last=timing.at(-1);
   if(last&&last.systole===systole)last.b=seg.b;else timing.push({a:seg.a,b:seg.b,systole})
 }
 for(const seg of timing){
   const a=X(seg.a),b=X(seg.b),title=seg.systole?'收缩':'舒张',col=seg.systole?'#ffb27b':'#81e1ca';
   g.fillStyle=col+'0b';g.fillRect(a,0,b-a,base);
   if(b-a>29)stamp((a+b)/2,12,title,col,'center',fs,550)
 }
 stamp(5,12,'左心周期','#c4d9e6');
 // Draw actual local flow transitions, including openings before atrial contraction.
 for(const ev of beat.leftEvents)vertical(X(ev.local),'#b7cfe249');
 for(const z of [0,16,44,59,74,86,100])line(g,1,y(z),R,y(z),'#38526699',.85);
 function track(a,b,min,max,fun,color,width=1.65,dashes=[]){
   const sy=v=>mix(y(b)-3,y(a)+3,clamp((v-min)/(max-min)));
   const count=Math.max(180,Math.ceil((R-L)*1.7));
   g.beginPath();g.setLineDash(dashes);g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';
   g.stroke(paths(a+':'+color,path=>{
     for(let i=0;i<=count;i++){const u=i/count;path.lineTo(mix(L,R,u),sy(fun(u)))}
   }));
   g.setLineDash([]);disk(g,now,sy(fun(t/rr)),2.65,color)
 }
 const value=k=>u=>at(data[k],Math.min(data[k].length-1,o+u*n));
 const ecg=u=>sample(trace[lead],u*rr,rr);
 label(5.2,leadNames[lead],ecg(t/rr).toFixed(2),C.ecg);label(11,'心电 · mV',null,muted);
 if(senseU.value.x===2)recoveryBand(g,m,X,y(0),y(16)-y(0),.1);
 const negative=lead===3||lead===6||lead===7;
 track(3.4,16,negative?-1.45:-.60,negative?.70:1.68,ecg,C.ecg);
 for(const [str,when] of [['P',m.pe*.47],['QRS',m.q+m.qr*.42],['T',m.tw]]){
   const x=X(when);stamp(x,y(2.4),str,str==='T'&&recoveryU.value.x>=0?recoveryColor:'#bbcfdc','center',fs-1)
 }
 const cap=Math.max(100,Math.ceil(Math.max(beat.lvMax,beat.aoMax)/20)*20);
 label(19.8,'压力 · mmHg',null,muted);
 for(const [k,title,pos] of [['ao','主动脉',26],['lv','左室',33],['la','左房',40]]){
   label(pos,title,String(Math.round(p[k])),C[k]);track(17,44,-4,cap,value(k),C[k],k==='lv'?1.95:1.55,k==='la'?[4,2]:[])
 }
 const vmin=Math.floor(beat.vlvMin/10)*10-5,vmax=Math.ceil(beat.vlvMax/10)*10+5;
 label(49,'左室',String(Math.round(p.vlv)),C.vol);label(55,'容积 · mL',null,muted);
 track(44,59,vmin,vmax,value('vlv'),C.vol);
 const rows=beatPerfusion(m,j),qmax=Math.max(2,rows[0].max,rows[1].max);
 for(let i=0;i<2;i++){
    const {key,mean}=rows[i],fn=value(key);
    label(63.5+6.6*i,i?'右冠':'左冠',(p[key]/mean).toFixed(2)+'×',C[key]);
    track(59,74,0,qmax,u=>fn(u)/mean,C[key],1.55,i?[4,2]:[])
 }
 const wave=wigSound(m,j),third=s3Event(beat);
 // Reserve the time axis for actual events. The quiet status stays in the left-hand legend.
 if(!third&&y(86)-y(74)>=23){
   label(77.5,'心音',null,C.sound);
   stamp(5,y(83),s3MissingLabel(beat),muted,'left',Math.min(10,fs-1))
 }else if(!third)label(80,s3MissingLabel(beat),null,C.sound);
 else label(80,'心音',null,C.sound);
 const amp=(y(86)-y(74))*.53;
 g.strokeStyle=C.sound;g.lineWidth=1;g.beginPath();
 g.stroke(paths(wave,path=>{
   for(let i=0;i<wave.length;i++)path.lineTo(X(i*.5),y(80)-amp*clamp(wave[i],-.99,.99))
 }));
 for(const [s,k] of [['S₁','mv'],['S₂','av']])if(beat[k].hasClose)stamp(X(beat[k].off)-3,y(77.5),s,C.sound,'right',fs,600);
 if(third){
   line(g,X(third.off),y(74),X(third.off),y(86),'#71edcf8a');
   stamp(X(third.off)-3,y(77.5),'S₃','#85edcf','right',fs,620)
 }
 const strips=[['mv','二尖瓣'],['av','主动脉瓣'],['tv','三尖瓣'],['pv','肺动脉瓣']];
 for(let i=0;i<4;i++){
   const [k,title]=strips[i],col=i<2?'#6edec2':'#85bdf1',yy=y(86+(i+.5)*3.5);
   const height=clamp((base-top)*.022,4,12);
   const open=f.leaf[k]>0;
   stamp(5,yy,title,open?col:'#a3b5c3','left',Math.min(fs,Math.max(9,(base-top)*.032)));
   stamp(L-7,yy,open?'开':'闭',open?col:muted,'right',Math.min(fs,10));
   g.fillStyle='#243647';g.fillRect(L,yy-height/2,R-L,height);
   // processSolution gives positive aperture exactly on forward-flow
   // samples. Use every [begin,end) run, including carry-over at t=0.
   g.fillStyle=col;
   for(const {begin,end} of beat[k].spans){
     const left=X(begin*dt);
     g.fillRect(left,yy-height/2,X(end*dt)-left,height)
   }
 }
 vertical(now,'#fff4c0d9');disk(g,now,top,3,'#ffdf95');
 stamp(L,base+11,'0',muted,'center');stamp(R,base+11,String(Math.round(rr)),muted,'right');
 stamp(clamp(now,L+34,R-46),base+11,Number(t.toFixed(1))+' ms','#ffde9c','center',fs,600);
 syncWigControls(beat,rr,t);
}
function wigScrub(e){
 const b=wig.getBoundingClientRect(),{L,R}=wigLayout(b.width,b.height);
 seekAt((e.clientX-b.left-L)/(R-L))
}
wig.onpointerdown=e=>{wig.setPointerCapture(e.pointerId);wigScrub(e)};
wig.onpointermove=e=>{if(wig.hasPointerCapture(e.pointerId))wigScrub(e)};
wig.onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();e.stopPropagation();fineStep(e.key==='ArrowRight'?1:-1)
};
$('wigLead').onclick=()=>{lead=(lead+1)%12;read('currentLead',leadNames[lead]+' 导联');resizeChart();invalidate()};
function nextLeftEvent(h,t){
 return h.leftEvents.find(e=>e.local>t+1e-6)||h.leftEvents[0]
}
$('wigStep').onclick=()=>{
 const f=frame(state.clock,tm),next=nextLeftEvent(f.h,f.t);
 if(next)seekAt(next.local/tm.rr)
};


