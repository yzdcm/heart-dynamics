let chart=null,lead=1,trace=[],ecgGrid=document.createElement('canvas'),ecgData,ecgCtx,oneCtx;
const dpi=()=>Math.min(2,Math.max(1,window.devicePixelRatio||1));
function canvasSetup(c,w,h){
 const d=dpi();c.width=Math.round(w*d);c.height=Math.round(h*d);
 let ctx=c.getContext('2d');ctx.setTransform(d,0,0,d,0,0);return ctx;
}
function line(g,x,y,x1,y1,color,width=1){
 g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke();
}
function disk(g,x,y,r,color){
 g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
}
function resizeChart(){
 const w=ecan.clientWidth,h=ecan.clientHeight,bw=one.clientWidth,bh=one.clientHeight;
 if(w<1||h<1){
   oneCtx=canvasSetup(one,bw,bh);chart={w:0,h:0,bw,bh};return
 }
 const cols=$('monitor').classList.contains('large')&&w>550?4:2,rows=12/cols;
 const cw=w/cols,rh=h/rows,lab=w<375?31:35,amp=Math.min(rh*.326,(cw-lab)/(cols===4?4.45:6.35));
 const xscale=amp*2.5/1000,dx=xscale*200,dy=amp*.5;
 ecgCtx=canvasSetup(ecan,w,h);oneCtx=canvasSetup(one,bw,bh);
 let g=canvasSetup(ecgGrid,w,h);
 g.fillStyle='#0a171f';g.fillRect(0,0,w,h);
 for(let col=0;col<cols;col++){
  let left=col*cw;
  for(let i=0;i<rows;i++){
    const y=i*rh,j=i+col*rows,sel=j===lead;
    if(sel){g.fillStyle='#1234369a';g.fillRect(left,y,cw,rh)}
    let baseline=y+rh*(j===3||j===6||j===7?.382:.601);
    g.save();g.beginPath();g.rect(left,y,cw,rh);g.clip();
    if(dx>=8.3){
      for(let n=0;n*dx/5<cw;n++)if(n%5)line(g,left+n*dx/5,y,left+n*dx/5,y+rh,'#6abcb60e',.62);
      for(let n=-23;n<=23;n++)if(n%5)line(g,left,baseline+n*dy/5,left+cw,baseline+n*dy/5,'#6abcb60e',.62);
    }
    for(let n=0;n*dx<cw;n++)line(g,left+n*dx,y,left+n*dx,y+rh,'#558d9240',.6);
    for(let n=-6;n<7;n++)line(g,left,baseline+n*dy,left+cw,baseline+n*dy,'#558d9240',.6);
    g.restore();
    g.fillStyle=sel?'#90ffdf':'#bbd9dd';g.font='600 '+(w<375?'11.5':w<560?'12':'14')+'px "Segoe UI",sans-serif';
    g.textBaseline='middle';g.fillText(leadNames[j],left+8,y+rh*.49);
    if(sel)g.fillRect(left,y+rh*.27,2,rh*.5);
  }
 }
 for(let j=1;j<cols;j++)line(g,cw*j,0,cw*j,h,'#2c454e',1.3);
 chart={w,h,cw,rh,amp,lab,xscale,bw,bh,cols,rows};
 $('paper').textContent='25 mm/s  ·  10 mm/mV';
}
function sample(arr,t,rr){
 // Equivalent to ((phase % 1) + 1) % 1. Keep the +1 rounding step,
 // including tiny negative offsets and samples that round onto the beat.
 const phase=t/rr,shift=phase-Math.trunc(phase)+1;
 const n=arr.length,a=(shift-Math.trunc(shift))*n,i=a|0;
 return mix(arr[i],arr[i+1===n?0:i+1],a-i);
}
function traceLine(g,arr,rr,t0,scale,x0,x1,y,amp,color,thickness){
 const len=x1-x0;if(len<=0)return;
 let n=Math.ceil(len*2.5);
 g.strokeStyle=color;g.lineWidth=thickness;g.lineCap='round';g.lineJoin='round';g.beginPath();
 for(let k=0;k<=n;k++){let u=k/n*len;g.lineTo(x0+u,y-amp*sample(arr,t0+u/scale,rr))}
 g.stroke()
}
// Mark the same time interval on ECG tracks, including a wrapped T tail.
function recoveryBand(g,m,x,y,h,opacity){
 const end=m.q+m.qt,old=m.prev??m,carryEnd=old.recovery[0][1]-old.rr;
 g.save();g.fillStyle=recoveryColor;g.globalAlpha=opacity;
 g.fillRect(x(m.tStart),y,x(Math.min(end,m.rr))-x(m.tStart),h);
 if(carryEnd>0)g.fillRect(x(0),y,x(carryEnd)-x(0),h);
 g.restore()
}
function chartFrame(f){
 if(!chart)return;
 const {w,h,cw,rh,amp,lab,xscale,bw,bh,cols,rows}=chart;
 let g=ecgCtx;
 const paintECG=w&&!(hdViewportBudget?.mask&2);
 if(paintECG)g.drawImage(ecgGrid,0,0,w,h);
 const {rr,pa,pr,qr,tw}=f.tm;
 for(let j=0;paintECG&&j<12;j++){
   const col=Math.floor(j/rows),Y=(j%rows)*rh,base=Y+rh*(j===3||j===6||j===7?.382:.601);
   let x0=col*cw+lab,x1=(col+1)*cw-7,xp=mix(x0,x1,.843),v=trace[j];
   let trail=g.createLinearGradient(x0,0,xp,0);
   trail.addColorStop(0,'#74e3ccab');trail.addColorStop(.39,'#80efd0f5');trail.addColorStop(1,'#91ffe1');
   // Draw the measured RR history, keeping earlier QRS complexes in place on rate changes.
   let edge=xp,local=f.t,arr=v,period=rr;
   for(let b=0;edge>x0+.001;b++){
     const start=Math.max(x0,edge-local*xscale);
     traceLine(g,arr,period,local-(edge-start)/xscale,xscale,start,edge,base,amp,trail,w>520?1.55:1.31);
     edge=start;
     const old=bodySim.ecg[b];
     if(old){period=old.rr;arr=old.leads[j]}
     local=period;
   }
   traceLine(g,v,rr,f.t,xscale,xp,x1,base,amp,'#6ceac75c',1.16);
   line(g,xp,Y,xp,Y+rh,'#81ddc333',1);
   disk(g,xp,base-amp*sample(v,f.t,rr),2.09,'#b0ffec');
 }
 if(hdViewportBudget?.mask&4)return;
 g=oneCtx;g.clearRect(0,0,bw,bh);
 const a=state.panel===7?33:6,b=bw-(state.panel===7?9:6),frac=(b-a)/rr,cursor=a+f.e*frac;
 const amp2=bh*(lead===6||lead===7?.407:lead===8?.34:.354),base2=bh*(lead===3||lead===6||lead===7?.403:lead===8?.56:.712);
 let bg=g.createLinearGradient(0,0,0,bh);bg.addColorStop(0,'#11222b00');bg.addColorStop(.5,'#143b3c59');bg.addColorStop(1,'#12333620');
 g.fillStyle=bg;g.fillRect(a,0,cursor-a,bh);
 if(senseU.value.x===2)recoveryBand(g,f.tm,t=>a+t*frac,0,bh,.085);
 line(g,0,base2,bw,base2,'#3854648a',1);
 txt(g,bw-5,bh-6,epLang('时间 ms · 电压 mV','Time ms · voltage mV'),muted,'right',9);
 let labels=[['P',f.tm.pe*.505],['QRS',pr+qr*.42],['T',tw+pa]];
 g.textAlign='center';g.textBaseline='middle';g.font='600 11px "Segoe UI",sans-serif';
 for(let [k,t] of labels){
   let x=clamp(a+t*frac,11,bw-11);
   let highlight=k==='P'?f.electrical===0:k==='QRS'?f.electrical===2:recoveryU.value.x>=0;
   g.fillStyle=highlight?(k==='T'?recoveryColor:'#b3ffed'):'#8aa3b5';g.fillText(k,x,7);
   g.setLineDash([2,4]);line(g,x,16,x,bh-2,'#52738273',.85);g.setLineDash([])
 }
 traceLine(g,trace[lead],rr,-pa,frac,a,cursor,base2,amp2,'#77ebcf',1.92);
 traceLine(g,trace[lead],rr,f.t,frac,cursor,b,base2,amp2,'#669790',1.72);
 const y=base2-amp2*sample(trace[lead],f.t,rr);
 line(g,cursor,14,cursor,bh,'#a1f6db88',1.1);disk(g,cursor,y,7,'#69f0cd38');disk(g,cursor,y,3.2,'#b6ffea');
}
ecan.addEventListener('pointerdown',ev=>{
 if(!chart)return;const b=ecan.getBoundingClientRect();
 lead=clamp(Math.floor((ev.clientY-b.top)/chart.rh),0,chart.rows-1)+clamp(Math.floor((ev.clientX-b.left)/chart.cw),0,chart.cols-1)*chart.rows;
 $('currentLead').textContent=leadNames[lead]+' 导联';resizeChart();invalidate();
});
function moveTrace(ev){
 if(!chart)return;
 const p=clamp((ev.clientX-one.getBoundingClientRect().left-(state.panel===7?33:6))/(chart.bw-(state.panel===7?42:12)),0,.9999);
 seekAt(mod(p-tm.pa/tm.rr));
}
one.onpointerdown=e=>{one.setPointerCapture(e.pointerId);moveTrace(e)};
one.onpointermove=e=>{if(one.hasPointerCapture(e.pointerId))moveTrace(e)};
function valvePortrait(c,val,k){
 const g=c.getContext('2d'),size=c.width,r=44;
 g.setTransform(size/100,0,0,size/100,size/2,size/2);
 g.clearRect(-50,-50,100,100);
 const {sl,N,rot,id}=val,isBlue=id==='tv'||id==='pv';
 const bg=g.createRadialGradient(-6,-5,3,2,1,47);
 bg.addColorStop(0,isBlue?'#09243c':'#3f1823');bg.addColorStop(.78,isBlue?'#244662':'#713b43');bg.addColorStop(1,'#182331');
 disk(g,0,0,47,bg);
 g.strokeStyle=isBlue?'#79b8d7':'#e99189';g.lineWidth=2.1;g.stroke();
 disk(g,0,0,42,'#060c1988');
 for(let i=0;i<N;i++){
   let a0=rot+TAU*i/N,a1=rot+TAU*(i+1)/N,m=(a0+a1)/2,al=Math.cos(m),be=Math.sin(m),u=r*Math.cos(a0),v=r*Math.sin(a0),x=r*Math.cos(a1),y=r*Math.sin(a1);
   const gp=g.createLinearGradient(al*44,be*44,0,0);
   gp.addColorStop(0,isBlue?'#528199':'#a9706d');gp.addColorStop(.28,isBlue?'#c7dce0':'#f3d3b8');gp.addColorStop(.82,'#f7e2c4');gp.addColorStop(1,'#b17d71');
   g.beginPath();g.arc(0,0,r,a0,a1);
   const distance=mix(sl?0:i===0?1.2:-1.2,sl?25.5:25,k),mx=distance*al,my=distance*be;
   let bend=mix(N===2?(i===0?.06:-.06):0,N===2?.51:.26,k);
   g.quadraticCurveTo((x+mx)/2+al*bend*44,(y+my)/2+be*bend*44,mx,my);
   g.quadraticCurveTo((mx+u)/2+al*bend*44,(my+v)/2+be*bend*44,u,v);
   g.closePath();g.fillStyle=gp;g.fill();g.lineWidth=1.9;g.strokeStyle='#74595a';g.stroke();
   g.beginPath();
   g.arc(0,0,38,a0+.1,a1-.1);g.lineWidth=1.9;g.strokeStyle='#fff0d566';g.stroke()
 }
}
const vc=[],status=[],valveFlows=[];
for(let [i,val] of valves.entries()){
 let b=document.createElement('button');b.className='valve';b.innerHTML='<canvas width="156" height="156" aria-hidden="true"></canvas><span><strong>'+val.label+'</strong><small>关闭</small><em></em></span>';
 b.onclick=()=>openInfo({name:val.label+' · '+['TV','PV','MV','AV'][i],text:val.desc,val,i});b.title='查看'+val.label+'的瓣叶运动';
 $('valves').appendChild(b);vc.push(b.querySelector('canvas'));status.push(b.querySelector('small'));valveFlows.push(b.querySelector('em'));
}
function paintValves(f){
 for(let [i,v] of valves.entries()){
   const k=f.leaf[v.id];
   if(vc[i].k!==k){
     valvePortrait(vc[i],v,k);vc[i].k=k;
     const tag=status[i];tag.className=k>0?'open':'closed';
     tag.textContent=k<=0?'关闭':k>.80?'开放':f.dir[v.id]>.03?'开启中':f.dir[v.id]<-.03?'闭合中':'部分开放';
   }
   const q=Math.round(f.p[v.id]); writeText(valveFlows[i],q+' mL/s');
   if(state.info?.val===v)valvePortrait($('bigValve'),v,k);
 }
}

// Additional linked displays. All playheads are in ms relative to P onset.
const rightColor='#75d2ff',leftColor='#ff9481',goldColor='#ffce78',mint='#77eacd',muted='#a6bdcd';
const lab={focus:-1,plot:0,anchor:0,cache:new Map(),sources:[]};
const msNumber=x=>Math.abs(x)<5&&Math.abs(x-Math.round(x))>.06?x.toFixed(1):Math.round(x),ms=x=>Number.isFinite(x)?msNumber(x)+' ms':'—', fixed=x=>x.toFixed(1);
const ratefmt=k=>Math.round(k*100)+'%';
function writeText(node,v){if(node.textContent!==v)node.textContent=v}
const read=(s,v)=>writeText($(s),v);
function writeAttr(node,key,v){if(node.getAttribute(key)!==String(v))node.setAttribute(key,v)}
function setHidden(node,hidden){if(node.hidden!==hidden)node.hidden=hidden}
function windowFor(m,h,focus){
 if(focus===5)return {a:0,b:m.rr};
 if(focus===4)return {a:m.tStart-10,b:m.q+m.qt+8};
 const pair=[[0,m.la],[m.q,m.rv],[h.mv.off,h.tv.off],[h.av.off,h.pv.off]][focus];
 if(!pair)return {a:0,b:m.rr,mid:0};
 const [x,y]=pair;
 const leftSpace=[0,16,48,44][focus],rightSpace=[Math.min(m.pr-2,m.pe+30)-m.la,m.qr+38,37,42][focus];
 return {x,y,a:Math.max(0,Math.min(x,y)-leftSpace),b:Math.min(m.rr,Math.max(x,y)+rightSpace),mid:(x+y)*.5}
}
function chartBox(id){
 const c=$(id),w=c.clientWidth,h=c.clientHeight;
 if(!w||!h)return;
 let g=c.getContext('2d');
 if(c.width!==Math.round(w*dpi())||c.height!==Math.round(h*dpi()))g=canvasSetup(c,w,h);
 g.fillStyle='#0b1721';g.fillRect(0,0,w,h);
 return {g,w,h}
}
function txt(g,x,y,str,color=muted,align='left',s=11,weight=450){
 g.fillStyle=color;g.textBaseline='middle';g.textAlign=align;
 g.font=weight+' '+s+'px "Segoe UI","Microsoft YaHei UI",sans-serif';g.fillText(str,x,y)
}
// Immutable chart geometry, scoped to a single beat/viewport per monitor.
// Markers, amplitudes, labels and scrubbing are still drawn at each frame.
function traceCache(){
 let model,layout;
 const series=new Map();
 function get(id,build){
   if(!series.has(id)){
     const path=new Path2D();
     build(path);
     series.set(id,path)
   }
   return series.get(id)
 }
 return (source,...settings)=>{
   const key=settings.join('/');
   if(model!==source||key!==layout){model=source;layout=key;series.clear()}
   return get
 }
}
const timingPaths=traceCache(),pressurePaths=traceCache(),perfusionPaths=traceCache();
const septalPaths=traceCache(),wigPaths=traceCache(),apPaths=traceCache(),ionPaths=traceCache();
function drawGraph(g,x0,x1,y,r,fn,col,base=true,stroke=1.7,paths,id){
 if(base)line(g,x0,y,x1,y,'#375263',.8);
 g.strokeStyle=col;g.lineWidth=stroke;g.lineJoin='round';
 const plot=path=>{
   const n=Math.ceil((x1-x0)*1.33);
   for(let i=0;i<=n;i++){let z=i/n;path.lineTo(mix(x0,x1,z),y-fn(z)*r)}
 };
 if(paths)g.stroke(paths(id,plot));
 else{g.beginPath();plot(g);g.stroke()}
}
function cursor(g,x,y,top,bottom){
 line(g,x,top,x,bottom,'#b8ffe5a0',1.2);disk(g,x,y,3,mint)
}
function grid(g,w,h,L,R,a,b,t){
 const xf=x=>mix(L,R,(x-a)/(b-a)),div=w<380?4:5;
 for(let i=0;i<=div;i++){
   const x=mix(L,R,i/div);
   line(g,x,4,x,h-19,'#203543',.85);
   txt(g,x,h-9,Math.round(mix(a,b,i/div))+'',muted,'center',11);
 }
 txt(g,9,h-9,'ms');
 if(t>=a&&t<=b)line(g,xf(t),4,xf(t),h-19,'#a1f6dc96',1.1);
 return xf
}
function timeline(f){
 const box=chartBox('chron');if(!box)return;
 const {g,w,h}=box,{tm:m,t}=f;
 const detail=lab.focus,hb=f.h,paths=timingPaths(m,f.j,w,h,lab.focus,lead);
 const {a,b,x,y}=windowFor(m,hb,detail),L=w<368?54:64,R=w-16;
 const W=R-L,xf=grid(g,w,h,L,R,a,b,t),H=h-18;
 const vlines=[0,m.la,m.q,m.rv,hb.mv.off,hb.tv.off,hb.av.off,hb.pv.off];
 if(detail<0){
   const txtH=H<205?10.5:12;
   const row=H/8;
   for(let j=0;j<8;j++){
     const top=j*row,base=top+row*.875,sc=row*.71;
     const col=[0,3,5,7].includes(j)?rightColor:leftColor;
     let on=m.starts[j],off=j===0?m.raEnd:j===1?m.pe:m.q+m.qr;
     txt(g,8,top+row*.5,['右心房','左心房','左心室','右心室','二尖瓣','三尖瓣','主动脉瓣','肺动脉瓣'][j],col,'left',txtH,530);
     if(j===4)line(g,5,top,w-5,top,'#547283',.8);
     if(j<4){
       g.fillStyle='#edbd522b';g.fillRect(xf(on),top+2,xf(off)-xf(on),row-3);
       line(g,xf(on),top+1,xf(on),base,goldColor,1.3);
       if(senseU.value.x===2){
         const [a,b]=j<2?m.ta[j]:m.recovery[j-2];
         const end=Math.min(m.rr,b),old=m.prev??m;
         const carryEnd=(j<2?old.ta[j]:old.recovery[j-2])[1]-old.rr;
         g.fillStyle='#44edcd27';g.fillRect(xf(a),top+2,xf(end)-xf(a),row-3);
         if(carryEnd>0)g.fillRect(L,top+2,xf(carryEnd)-L,row-3);
         const recovering=(t>=a&&t<end)||t<carryEnd;
         if(recovering||t>=on&&t<off){
           g.fillStyle=recovering?recoveryColor:goldColor;
           g.fillRect(L-5,top+3,3,row-6)
         }
       }
       const arr=m.tension[j];
       const fn=u=>at(arr,Math.min((f.j+u)*m.n,arr.length-1))/Math.max(1.36,m.atrStrength,m.lvStrength,m.rvStrength);
       drawGraph(g,L,R,base,sc,fn,col,true,1.65,paths,arr);
       disk(g,xf(t),base-sc*fn(t/m.rr),2.7,mint)
     }else{
       const id=['mv','tv','av','pv'][j-4],arr=m.aperture[id];
       let fn=u=>at(arr,Math.min((f.j+u)*m.n,arr.length-1));
       g.fillStyle=col+'29';for(let i=0;i<W;i++){let v=fn(i/W);if(v>.01)g.fillRect(L+i,base-sc*v,1,sc*v)}
       drawGraph(g,L,R,base,sc,fn,col,true,1.45,paths,arr);
       disk(g,xf(t),base-sc*f.leaf[id],2.7,mint)
     }
   }
 }else{
   const isA=detail===0,isV=detail===1,isE=detail<2;
   const [A,B]=[['右房','左房'],['左室','右室'],['二尖瓣','三尖瓣'],['主动脉瓣','肺动脉瓣']][detail];
   const c1=isA?rightColor:leftColor,c2=isA?leftColor:rightColor;
   const lo=Math.min(x,y),hi=Math.max(x,y);
   g.fillStyle='#ffe08018';g.fillRect(xf(lo),1,xf(hi)-xf(lo),H-1);
   for(let [start,color] of [[x,c1],[y,c2]]){g.setLineDash([3,3]);line(g,xf(start),23,xf(start),H-1,color);g.setLineDash([])}
   const fs=w<370?11:12;
   txt(g,9,13,A+' '+ms(x),c1,'left',fs,550);txt(g,w-9,13,B+' '+ms(y),c2,'right',fs,550);
   txt(g,w/2,13,isE?'除极起始':'前向流终止',goldColor,'center',fs);
   const z1=detail*2,z2=z1+1,ids=detail===2?['mv','tv']:['av','pv'];
   const middle=24+(H-24)*.54,top=27,btm=H-4;
   const fn=(arr,u)=>at(arr,Math.min(arr.length-1,f.j*m.n+mix(a,b,u)/m.dt));
   const u=(t-a)/(b-a),now=xf(t);
   const addLine=(row0,row1,arr0,arr1,cap,title)=>{
     const base=row1-3,sc=(row1-row0-4)/cap;
     txt(g,6,(row0+row1)/2,title,muted,'left',11);
     for(let [arr,col] of [[arr0,c1],[arr1,c2]]){
       const fun=z=>fn(arr,z);drawGraph(g,L,R,base,sc,fun,col,true,1.8,paths,arr);
       if(u>=0&&u<=1)disk(g,now,base-sc*fun(u),3,col)
     }
   };
   if(isE){
     const h1=zoneTrace(z1)[lead],h2=zoneTrace(z2)[lead],sum=trace[lead];
     let min=0,max=0;
     for(let h3 of [h1,h2,sum])for(let i=Math.floor(a/m.dt);i<Math.min(h3.length,b/m.dt);i++){min=Math.min(h3[i],min);max=Math.max(h3[i],max)}
     const sc=(middle-top-9)/Math.max(.08,max-min),base=top+4+max*sc;
     txt(g,8,(top+middle)*.5,leadNames[lead]+' 合成',mint);
     for(let [ar,col] of [[h1,c1],[h2,c2],[sum,mint]]){
       if(ar!==sum)g.setLineDash([4,3]);
       drawGraph(g,L,R,base,sc,z=>fn(ar,z),col,ar===h1,ar===sum?1.9:1.3,paths,ar);g.setLineDash([]);
     }
     if(u>=0&&u<=1)disk(g,now,base-sc*fn(sum,u),3,mint);
     addLine(middle+2,btm,m.drives[z1],m.drives[z2],1.03,'激活度')
   }else{
     let q1=m.data[ids[0]],q2=m.data[ids[1]],cap=20;
     for(let r=0;r<200;r++)cap=Math.max(cap,fn(q1,r/200),fn(q2,r/200));
     addLine(top,middle,q1,q2,cap,'流量');
     addLine(middle+2,btm,m.aperture[ids[0]],m.aperture[ids[1]],1,'开度')
   }
   line(g,5,middle,w-5,middle,'#32465c',.8)
 }
}
function pressureGraph(f){
 const box=chartBox('wiggers');if(!box)return;
 const {g,w,h}=box,{tm:m,h:st,p}=f,{n,data:b}=m,paths=pressurePaths(m,f.j,w,h,lab.plot);
 const small=w<395;
 if(lab.plot===0){
   const L=32,R=w-18,mid=(h-18)/2;
   const axis=grid(g,w,h,L,R,0,m.rr,f.t);
   for(let side of [0,1]){
     const top=side*mid,base=top+mid-6,ht=mid-34;
     const cap=side?Math.max(30,Math.ceil(st.rvMax/10)*10):Math.max(150,Math.ceil(st.lvMax/25)*25);
     const list=side?[['ra','右房',mint],['rv','右室',rightColor],['pa','肺动脉',goldColor]]:[['la','左房',mint],['lv','左室',leftColor],['ao','主动脉',goldColor]];
     for(let i=0;i<3;i++){
       let y=base-i*ht/2;
       txt(g,L-5,y,Math.round(cap*i/2)+'',muted,'right',10);
       line(g,L,y,R,y,'#284351',.8)
     }
     list.forEach(([key,title,col],j)=>{
       let x=6+j*(w-(small?42:54))/3,fs=small?10.5:12;
       txt(g,x,top+12,title+' '+p[key].toFixed(1),col,'left',fs,540);
       drawGraph(g,L,R,base,ht/cap,z=>at(b[key],Math.min(b[key].length-1,(f.j+z)*n)),col,false,j===1?1.95:1.55,paths,key);
       disk(g,axis(f.t),base-ht*p[key]/cap,2.6,col)
     });
     txt(g,w-6,top+12,'mmHg',muted,'right',10)
   }
 }else{
   for(let side of [0,1]){
     const v=side?'rv':'lv',name=side?'右室':'左室',col=side?rightColor:leftColor;
     const L=w*side*.5+30,R=w*(side+1)*.5-13,top=40,bot=h-38;
     const cap=side?Math.max(30,Math.ceil(st.rvMax/10)*10):Math.max(150,Math.ceil(st.lvMax/25)*25);
     const vmax=Math.max(190,Math.ceil(st['v'+v+'Max']/30)*30+10);
     const xf=u=>mix(L,R,u/vmax),yf=u=>mix(bot,top,u/cap);
     for(let j=0;j<4;j++){
       const y=yf(j*cap/3),x=xf(j*(vmax-10)/3);
       line(g,L,y,R,y,'#263946');line(g,x,top,x,bot,'#263946');
       txt(g,L-4,y,Math.round(j*cap/3)+'',muted,'right',10);txt(g,x,bot+10,Math.round(j*(vmax-10)/3)+'',muted,'center',10);
     }
     txt(g,L-17,14,name+' '+Math.round(p['v'+v])+' mL',col,'left',12,550);
     txt(g,R,14,p[v].toFixed(1)+' mmHg',muted,'right',10);
     if(bodySim.pv)drawPVGuide(g,m,side,v,xf,yf,L,R,top,bot);
     const i0=f.j*n,i1=i0+n-1,vol=b['v'+v],pressure=b[v];
     const x0=xf(vol[i0]),y0=yf(pressure[i0]),x1=xf(vol[i1]),y1=yf(pressure[i1]);
     const gap=Math.hypot(x1-x0,y1-y0)>2;
     // The outline is open only for a visible end-to-start gap. Keep the
     // fill closed in both cases; the moving marker is not part of the path.
     const curve=paths(v,path=>{
       for(let i=i0;i<=i1;i++)path.lineTo(xf(vol[i]),yf(pressure[i]));
       if(!gap)path.closePath()
     });
     const area=gap?paths(v+'Area',p=>{p.addPath(curve);p.closePath()}):curve;
     g.beginPath();g.lineWidth=2;g.strokeStyle=col;g.stroke(curve);
     g.fillStyle=col+'18';g.fill(area);
     if(gap){
       g.save();g.setLineDash([2,2]);line(g,x1,y1,x0,y0,col,1.5);g.restore();
       txt(g,L,29,epLang('虚线 · 搏首尾差','Dash · end-to-start gap'),muted,'left',10)
     }
     let x=xf(p['v'+v]),y=yf(p[v]);disk(g,x,y,6,mint+'38');disk(g,x,y,3.4,mint);
     const sv=st[side?'rvComparable':'comparable']?st[side?'pv':'av'].sum:null;
     txt(g,(L+R)*.5,h-8,sv===null?epLang('每搏量不可比','SV unavailable'):epLang('每搏 ','SV ')+sv.toFixed(1)+' mL',col,'center',11.5,530)
   }
 }
 read('resp',m.breath?epLang(respName(f),respPhase(f)<.42?'Inspiration':'Expiration')+' · '+respRateAt(f)+'/min':m.resp?.strain?epLang('用力期','Strain'):'平稳胸压 · 同步单搏');
 read('interval','P₂ − A₂  '+ms(st.s2))
}
function respName(f){return respPhase(f)<.42?'吸气':'呼气'}
function htmlTable(head,rows){
 return '<table><thead><tr>'+head.map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function adjustTable(){
 const m=tm,h=m.beats[mod(Math.floor(state.clock),m.cycles)];
 $('eventTable').innerHTML=htmlTable(['部位','电激动','主动张力起点'],['右心房','左心房','左心室','右心室'].map((s,i)=>[s,ms(m.starts[i]),ms(m.contract[i])]));
 const when=(k,open)=>h[k].events.filter(e=>e.open===open).map(e=>Number(e.local.toFixed(1))+' ms').join(' / ')||'—';
 $('valveTable').innerHTML=htmlTable(['瓣口','前向流开始','前向流终止'],['mv','tv','av','pv'].map(k=>[valves.find(v=>v.id===k).label,when(k,true),when(k,false)]));
 $('valveTable').title=epLang('相对本搏 P 波，仅列实际前向流起止；— 表示本搏内没有该事件。','From P onset: only actual flow transitions in this beat. A dash means no transition.');
}
function compareTable(){
 const hr=tm.hr;
 const get=(sym,vagus,bias=0)=>timing({...state,bpm:hr,sym,vagus,bias,lock:true,breath:false,mechanicsMode:bodySim.mechanicsMode??0,adultVariant:adultVariantKey(bodySim.adultVariant)});
 const ms0=[get(0,0),get(1,0),get(0,1),get(tm.rx?.sympathetic??state.sym,tm.rx?.vagal??state.vagus,state.bias)];
 // A finite but unsettled reference is NOT a periodic beat. Withhold the
 // entire corresponding column; matched-rate gains also need a valid base.
 const refOK=m=>m.referenceStatus?.converged===true;
 const l=epLang,names=[l('基准','Reference'),l('交感增强','Sympathetic'),l('迷走增强','Vagal'),l('当前设定','Current')];
 const row=(title,fn)=>[title,...ms0.map(m=>refOK(m)?fn(m,m.beats[0]):'—')];
 const relGain=(m,k)=>{
   const base=ms0[0][k],v=m[k];
   return refOK(ms0[0])&&Number.isFinite(base)&&base>0&&Number.isFinite(v)?ratefmt(v/base):'—'
 };
 const unavailable=ms0.flatMap((m,i)=>refOK(m)?[]:[names[i]+' ('+(m.referenceStatus?.reason==='cell-unsettled'?l('细胞未收敛','cell unsettled'):m.referenceStatus?.reason==='circulation-unsettled'?l('循环未收敛','circulation unsettled'):l('收敛未核实','convergence unverified'))+')']);
 $('compareTitle').textContent=l('各组固定在 '+hr+' 次/分，使用同一静息负荷、同一人群预设及所选机械机制。各收缩增益相对本表同频基准归一化为100%；不改变压力标尺。','All groups use '+hr+' bpm, the same resting loads and population preset, and the selected mechanics. Each contraction gain is relative to its matched-rate reference (100%); pressure scaling is unchanged.');
 if(tm.rx)$('compareTitle').textContent+=l(' 当前列含心脏受体效应，不含药物的血管负荷变化。',' Current includes cardiac receptor effects at fixed vascular load.');
 if(unavailable.length)$('compareTitle').textContent+=l(' — 未核实周期稳态的组不报告数值：',' — No values for references without verified periodic convergence: ')+unavailable.join(' · ');
 $('comparisonTable').innerHTML=htmlTable([l('参数','Metric'),...names],[
   row('PR 间期',m=>ms(m.pr)),row('房室结传导时间',m=>ms(m.nodal)),row('房室结有效不应期',m=>ms(m.erp)),
   row(l('心房收缩相对增益','Relative atrial gain'),m=>relGain(m,'atrStrength')),row(l('左室主动应力相对增益','Relative LV active stress'),m=>relGain(m,'lvStrength')),row(l('右室主动应力相对增益','Relative RV active stress'),m=>relGain(m,'rvStrength')),
   row('左室主动张力衰减时长',m=>ms(m.ec.relax)),
   row('左室最大升压速率 <small>mmHg/s</small>',(m,h)=>Math.round(h.lvRise)),row('左室最大降压速率 <small>mmHg/s</small>',(m,h)=>Math.round(h.lvFall)),
   row('左室舒张末容积 <small>mL</small>',(m,h)=>h.comparable?fixed(h.lvEDV):'—'),row('左室收缩末容积 <small>mL</small>',(m,h)=>h.comparable?fixed(h.lvESV):'—'),
   row('每搏输出量 <small>mL</small>',(m,h)=>h.comparable?fixed(h.av.sum):'—'),row('左室射血分数',(m,h)=>h.comparable?ratefmt(h.av.sum/h.lvEDV):'—'),
   row('T₁ − M₁',(m,h)=>ms(h.s1)),row('P₂ − A₂',(m,h)=>ms(h.s2))])
}
function neuroSettings(m){
 for(let key of ['sym','vagus']){
   let u=$(key);u.value=bodySim.hand[key]*100;u.style.setProperty('--percent',u.value+'%');read(key+'Val',u.value+'%')
 }
 $('locked').setAttribute('aria-pressed',state.lock);read('locked',state.lock?'解除固定':'固定心率');
 const a=(label,val,c='')=>'<span>'+label+'<strong class="'+c+'">'+val+'</strong></span>';
 const gain=x=>x>1?'pos':x<1?'neg':'';
 $('strengths').innerHTML=[
  a(state.lock?'解除后预计':'实际心率',(state.lock?m.modulatedHr:m.hr)+' bpm'),a('房室结传导',ms(m.nodal)),
  a(epLang('心房主动弹性系数','Atrial elastance factor'),m.atrStrength.toFixed(2)+'×',gain(m.atrStrength)),a('结区不应期',ms(m.erp)),
  a(epLang('左室主动应力峰值','LV peak active stress'),Number.isFinite(m.lvStrength)?(m.lvStrength*ecRefStress).toFixed(1)+' kPa':'—'),
  a(epLang('右室主动应力峰值','RV peak active stress'),Number.isFinite(m.rvStrength)?(m.rvStrength*ecRefStress).toFixed(1)+' kPa':'—'),
  a('左室张力衰减',ms(m.ec.relax)),a('每搏量',m.beats[0].comparable?fixed(m.beats[0].av.sum)+' mL':'—')
 ].join('')
}

function setPanel(p,ionView){
 state.panel=p;apPanelMode(p,ionView);comboMonitor();rxVisibility();
 $('monitor').classList.toggle('isEC',p===8);ecLanguage();
 ['signals','timingPanel','pressurePanel','nervePanel','metricPanel','perfPanel','wigPanel','apPanel','ecLab'].forEach((id,i)=>$(id).hidden=i!==p);
 if(p!==1&&state.loop<4)cancelRange();
 choose('[data-panel]','panel',p);syncMonitorSelection();syncPanels();resize()
}
function syncPanels(){
 choose('[data-event]','event',lab.focus);
 choose('[data-plot]','plot',lab.plot);
 $('pvGuide').hidden=!lab.plot;
 $('toBody').setAttribute('aria-pressed',state.panel===3&&bodySim.page===0);
 $('breathing').setAttribute('aria-pressed',state.breath);

 $('overview').setAttribute('aria-pressed',lab.focus<0);
 $('loopRange').setAttribute('aria-pressed',state.loop>=0);
 read('loopRange',state.loop>=0?'退出循环':'区间慢放');
 lab.badges=-1;
}
function cancelRange(){
 if(state.loop>=0)stopSounds();
 state.loop=-1;lab.focus=-1;
 if(lab.restore!=null){state.speed=lab.restore;lab.restore=null;choose('[data-speed]','speed',state.speed)}
 syncPanels();invalidate()
}
function focusEvent(i){
 cancelRange();lab.focus=i;
 if(i<2){
   lead=i===0?6:10;read('currentLead',leadNames[lead]+' 导联');
   if(comboOn()){layers.electric=true;updateCombination()}
   if(state.mode!==2&&!comboOn()){state.mode=2;state.view=1;state.flow=false;closeInfo();center();layerControls()}
 }else if(comboOn()){layers.valve=true;if(state.view===0)state.view=1;updateCombination()}
 else if(!comboOn()&&(state.mode!==0||state.view===0)){state.mode=0;state.flow=true;state.view=1;closeInfo();center();layerControls()}
 const pos=windowFor(tm,tm.beats[mod(Math.floor(state.clock),tm.cycles)],i);
 seekAt(pos.mid/tm.rr,true);syncPanels()
}
function toggleRange(){
 if(state.loop>=0){cancelRange();return}
 if(lab.focus<0)focusEvent(1);
 const j=mod(Math.floor(state.clock),tm.cycles);
 state.loop=lab.focus;lab.restore=state.speed;state.speed=.02;choose('[data-speed]','speed',state.speed);
 const r=windowFor(tm,tm.beats[j],lab.focus);
 state.clock=Math.floor(state.clock)+r.a/tm.rr;
 syncPanels();setRunning(true)
}
function fineStep(dt){
 setRunning(false);
 if(state.loop>=0){
   advancePreviewClock(dt);invalidate();return
 }
 advanceBodyClock(dt);
 if(lab.focus>=0){
   const f=frame(state.clock,tm),pos=windowFor(tm,f.h,lab.focus);
   if(f.t<pos.a||f.t>pos.b)cancelRange()
 }
 invalidate()
}
function stepHints(){
 const l=epLang;
 const preview=l('在循环内只重复观察，不推进生理状态。','Inside a loop, replay inspection only; physiology does not advance.');
 for(const id of ['milliBack','apMinus','ionPrev']){
   const e=$(id);e.title=l('后退最多到本搏 P 波起点；不可倒退到上一搏。','Backward stops at current P onset; previous beats cannot be rewound.')+' '+preview;
   e.setAttribute('aria-description',e.title)
 }
 for(const id of ['milliNext','apPlus','ionNext']){
   const e=$(id);e.title=l('向前跨过 P 波起点时进入下一实际模拟搏。','Stepping forward across P onset advances one simulated beat.')+' '+preview;
   e.setAttribute('aria-description',e.title)
 }
}
function initPanels(){
 stepHints();
 new MutationObserver(stepHints).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 all('[data-panel]').forEach(b=>b.onclick=()=>setPanel(+b.dataset.panel));
 all('[data-event]').forEach(b=>b.onclick=()=>focusEvent(+b.dataset.event));
 all('[data-plot]').forEach(b=>b.onclick=()=>{lab.plot=+b.dataset.plot;syncPanels();invalidate()});

 for(let id of ['sym','vagus'])$(id).oninput=e=>{bodySim.hand[id]=+e.target.value/100;inputBody()};

 $('lockInfo').onclick=()=>$('lockHelp').showModal();
 $('locked').onclick=()=>{bodySim.hand.lock=!bodySim.hand.lock;inputBody()};
 $('effect').onclick=()=>{openResponse(2)};
 $('breathing').onclick=()=>{toggleVent()};
 $('milliBack').onclick=()=>fineStep(-1);$('milliNext').onclick=()=>fineStep(1);
 $('overview').onclick=cancelRange;$('loopRange').onclick=toggleRange;
 $('delaySetup').onclick=()=>{adjustTable();$('detail').showModal()};
 $('compare').onclick=()=>{compareTable();$('comparison').showModal()};
 all('[data-dismiss]').forEach(b=>b.onclick=()=>$(b.dataset.dismiss).close());
 all('dialog').forEach(el=>el.onclose=()=>{previous=performance.now();invalidate()});
 $('currentLead').onclick=()=>{lead=(lead+1)%12;read('currentLead',leadNames[lead]+' 导联');resizeChart();invalidate()};
 for(let id of ['chron','wiggers']){
   let c=$(id);
   function scrub(ev){
     if(id==='wiggers'&&lab.plot)return;
     const w=c.clientWidth,L=id==='chron'?(w<368?54:64):32,R=w-(id==='chron'?16:18);
     let pos=clamp((ev.clientX-c.getBoundingClientRect().left-L)/(R-L));
     let {a,b}=windowFor(tm,frame(state.clock,tm).h,lab.focus);
     seekAt(mix(a,b,pos)/tm.rr,state.loop<4)
   }
   c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);scrub(e)};
   c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))scrub(e)};
 }
}
// Phasic relative flow. The three axes show multiples of each trace's own mean.
const coronarySeries=[['lcor','左冠','#ff957e'],['rcor','右冠','#ffd070'],['cven','静脉回流','#74caff']];
const coronaryNotes=[
 '心房收缩时，左室舒张末压略升，左冠灌注通常较舒张早期减弱。',
 '二尖瓣关闭后，左室压力快速升高，壁内血管受压，左冠前向血流迅速减少。',
 '射血时，左室肌持续挤压壁内血管。右室压力较低，右冠仍有较多前向血流。',
 '主动脉瓣关闭后，左室压力迅速下降，壁内血管解除受压，左冠血流回升。',
 '舒张早期，主动脉仍维持较高压力，左室壁内阻力减小，左冠灌注通常较旺盛。',
 '舒张中后期，主动脉压力逐渐下降，左冠灌注随之减弱。'
];
function beatPerfusion(m,j){
 const h=m.beats[j];
 if(h.perfusion)return h.perfusion;
 const a=j*m.n,b=a+m.n;
 const rows=coronarySeries.map(([key,title,color])=>{
   const data=m.data[key];let sum=0,diastolic=0,max=0,peak=0;
   for(let i=a;i<b;i++){
     const v=data[i],t=(i-a)*m.dt;
     sum+=v;if(t<h.mv.off||t>=h.av.off)diastolic+=v;
     if(v>max){max=v;peak=t}
   }
   const mean=sum/m.n||1;
   return {key,title,color,mean,peak,max:max/mean,frac:Math.round(100*diastolic/(sum||1))}
 });
 return h.perfusion=rows
}
function drawPerfusion(f){
 syncCorUI(f.tm);
 const box=chartBox('perfCanvas');if(!box)return;
 const {g,w,h}=box,{tm:m,j}=f,rows=beatPerfusion(m,j),small=w<365,paths=perfusionPaths(m,j,w,h);
 const L=small?61:72,R=w-12,xf=t=>L+(R-L)*t/m.rr,top=24,bottom=h-21,H=(bottom-top)/3;
 if(m.coronarySummary){drawCorQuant(f,box,L,R,top,bottom,small);return}
 const A=xf(f.h.mv.off),B=xf(f.h.av.off),X=xf(f.t);
 g.fillStyle='#ff946817';g.fillRect(A,top,B-A,bottom-top);
 g.fillStyle='#57d9c710';g.fillRect(L,top,A-L,bottom-top);g.fillRect(B,top,R-B,bottom-top);
 for(const [u,v,label,col] of [[L,A,'舒张','#85dbd0'],[A,B,'收缩','#ffb189'],[B,R,'舒张','#85dbd0']]){
   if(v-u>30)txt(g,(u+v)/2,12,label,col,'center',11);
 }
 for(const x of [A,B])line(g,x,top,x,bottom,'#8da2bb70',1);
 const scale=Math.max(2.1,...rows.map(row=>row.max*1.07));
 for(const [i,r] of rows.entries()){
   const y=top+(i+1)*H-4,sc=(H-9)/scale,ratio=f.p[r.key]/r.mean;
   txt(g,7,y-H*.61,r.title,r.color,'left',small?11:12,600);
   txt(g,7,y-H*.26,ratio.toFixed(2)+'×','#dbe9f4','left',small?11:12);
   g.setLineDash([3,4]);line(g,L,y-sc,R,y-sc,'#8cacc665',1);g.setLineDash([]);
   drawGraph(g,L,R,y,sc,u=>at(m.data[r.key],j*m.n+u*(m.n-1))/r.mean,r.color,true,1.9,paths,r.key);
   disk(g,X,y-sc*ratio,3.6,r.color)
 }
 line(g,X,top,X,bottom,'#ffefbc',1.2);
 txt(g,L,h-9,'0',muted);
 txt(g,R,h-9,ms(m.rr),muted,'right');
 txt(g,(L+R)/2,h-9,ms(f.t)+' · '+phases[f.phase],goldColor,'center',11,550);
 read('perfShare','模拟舒张期占比 · 左冠 '+rows[0].frac+'%　右冠 '+rows[1].frac+'%');
 read('perfOrigin',['右冠发出 PDA 和 PLB','回旋支发出 PDA 和 PLB','右冠发出 PDA，回旋支发出 PLB'][state.dominance]);
 for(let k=0;k<2;k++)read('perfPeak'+k,rows[k].title+'峰值 '+ms(rows[k].peak));
}
const perfCanvas=$('perfCanvas');
function scrubPerf(e){
 const b=perfCanvas.getBoundingClientRect(),L=b.width<365?61:72;
 seekAt((e.clientX-b.left-L)/(b.width-L-12));
}
perfCanvas.onpointerdown=e=>{perfCanvas.setPointerCapture(e.pointerId);scrubPerf(e)};
perfCanvas.onpointermove=e=>{if(perfCanvas.hasPointerCapture(e.pointerId))scrubPerf(e)};
for(let k=0;k<2;k++)$('perfPeak'+k).onclick=()=>{
 const j=mod(Math.floor(state.clock),tm.cycles);
 const peaks=tm.coronarySummary?corQuantRows(tm).map(r=>r.peak):beatPerfusion(tm,j).map(r=>r.peak);
 seekAt(peaks[k]/tm.rr)
};
perfCanvas.onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
   e.stopPropagation();e.preventDefault();
   fineStep(e.key==='ArrowLeft'?-1:1)
 }
}

function drawLab(f){
 if(state.panel===8)ecFrame(f);
 if(state.panel===7)apFrame(f);
 if(state.panel===6)drawWiggers(f);
 if(state.panel===5)drawPerfusion(f);
 drawFlash(f);
 if(state.panel===1){
   if(lab.badges!==f.j){
     let nums=[tm.la,tm.lag,f.h.s1,f.h.s2];
     all('#milestones b').forEach((b,i)=>{
       const valid=Number.isFinite(nums[i]);
       b.innerHTML=valid?msNumber(nums[i])+'<small>ms</small>':'—';
       const button=b.closest('button');if(button)button.disabled=!valid
     });
     lab.badges=f.j;
   }
   timeline(f)
 }
 if(state.panel===2)pressureGraph(f);
 if(state.panel===3)drawResponse(f);
}
// The phase partition follows the main ejection window, not net chamber
// volume. In unusual manual/transient beats both modeled forward flows can
// coexist. Report the two rates honestly instead of teaching a standard phase.
function overlapNote(inflow,outflow,side){
 const chamber=side?epLang('右室','RV'):epLang('左室','LV');
 const net=inflow>outflow?epLang('净流入','net inflow'):
   inflow<outflow?epLang('净流出','net outflow'):epLang('净流量为零','zero net flow');
 return epLang(chamber+'流入瓣和流出瓣在模型中同时有前向血流（'+net+'）；这不是正常心动时相示例。',
   'Modeled '+chamber+' inflow and outflow overlap ('+net+'). Not a normal phase example.');
}
// A beat summary explains the existing RV SV gate, independently of the cursor.
// Use the exact sampled valve runs and the single pulmonary ejection window;
// their intersection quantifies the modeled co-flow, not a clinical cutoff.
function rightEjectionOverlapNote(f){
 const {h,tm:m}=f,{pv,tv}=h,run=pv.main;
 if(h.rvComparable||!pv.paired||!run)return '';
 let samples=0;
 for(const span of tv.spans)
   samples+=Math.max(0,Math.min(span.end,run.end)-Math.max(span.begin,run.begin));
 if(!samples)return '';
 const duration=Number((samples*m.dt).toFixed(1));
 return epLang('本搏右室射血窗内重叠 '+duration+' ms。不能只看容积变化来算流出量，右室每搏量不可比（仅模拟）。',
   'This beat: RV flows overlap for '+duration+' ms in the ejection window. Volume change alone does not give outflow; RV stroke volume is not comparable (simulation only).');
}
function note(f){
 const {h,p,t,tm:m}=f;
 const leftOverlap=p.mv>0&&p.av>0,rightOverlap=p.tv>0&&p.pv>0;
 let msg='';
 if(state.panel===7){
   refreshProbes(m);msg=apNote()
 }else if(state.loop===5){
   msg='下方单独显示心房电活动。Ta 波较小，通常被 QRS 波群遮盖。四腔时间条中金色为除极，青绿色为复极。'
 }else if(state.loop===4){
   msg='青绿色表示各处心肌正在复极。局部复极时刻取决于激动时刻与动作电位时程，本图的跨壁梯度为示例。'
 }else if(state.panel===1){
   const z=lab.focus;
   if(z===-1&&senseU.value.x===2)msg='四腔时间条中金色为除极，青绿色为复极。上四行曲线为主动张力，下四行为瓣口开度。';
   else if(z===-1)msg='金色区间标出除极，上四行曲线表示主动张力，下四行表示瓣口开度。点上方数值放大时差。';
   else if(z<2){
     const i=z*2,side=z?'左室':'右房',other=z?'右室':'左房';
     msg=side+'、'+other+'主动张力分别从 '+Math.round(m.contract[i])+' 和 '+ms(m.contract[i+1])+' 开始。虚线为电活动分量，实线为合成波形。'
   }else msg=(z===2?'二尖瓣 M₁ '+ms(h.mv.off)+'，三尖瓣 T₁ '+ms(h.tv.off):'主动脉瓣 A₂ '+ms(h.av.off)+'，肺动脉瓣 P₂ '+ms(h.pv.off))+'。前向流归零时记为关瓣。';
 }else if(state.panel===6){msg=wigNotes[f.phase]
 }else if(state.panel===5){
   msg='红、黄曲线表示左、右冠前向血流。心肌收缩挤压壁内血管，促进静脉回流。曲线按各自均值归一化。'
 }else if(state.panel===4){
   msg=measureNote(f)
 }else if(state.panel===2){
   msg=lab.plot&&bodySim.pv===2?epLang('青色虚线为被动充盈关系，金色为最大激活时的压力参考。均按本搏平均胸压绘制。','Dashed curves show passive filling (teal) and full activation (gold), at mean thoracic pressure.'):lab.plot&&bodySim.pv===1?epLang('灰色虚线为静息压力容积环。比较环的宽度、舒张末与收缩末容积。','Grey dashes show the resting loop. Compare loop width and end-diastolic and end-systolic volumes.'):'左室 '+fixed(p.vlv)+' mL，右室 '+fixed(p.vrv)+' mL。'+(m.breath?'呼吸影响回心血量及射血时程。':'开启呼吸联动可观察两侧动脉瓣关闭间隔的变化。')
 }else if(state.panel===3){
   msg=responseNote(m)
 }else if(state.mode===4)msg=measureNote(f);
 else if(state.mode===2){
   msg=t<m.la?'右心房已开始除极，兴奋正沿房间通路传播。':t<m.pe?'左心房开始除极，两房电活动共同形成 P 波。':t<m.pr?'兴奋经房室结延搁后进入希氏束。':t<m.rv?'左室已出现早期激动，右室尚未开始。':t<m.pr+m.qr?'心室激动在心内膜下迅速传播，向外扩展。':'选择「心动时序」可对照局部除极与机械收缩。'
 }else if(state.mode===3)msg='紫色交感支分布于结区和心肌，绿色迷走支主要调节结区与心房。';
 else if(state.mode===1)msg='左室壁内血管在收缩期受压，左冠脉灌注以舒张期为主。旋转心脏可查看后方的冠状窦。';
 else if(leftOverlap||rightOverlap)msg='';
 else if((p.av>0)!==(p.pv>0))msg=p.pv>0?'肺动脉瓣仍有前向血流，主动脉瓣已关闭或尚未开放。两侧压力和射血时序不同。':'当前仅左室向主动脉射血，两侧动脉瓣分别受各自的跨瓣压差和血流惯性影响。';
 else if((p.mv>0)!==(p.tv>0))msg=p.tv>0?'三尖瓣有前向血流，二尖瓣已关闭或尚未开放。':'二尖瓣有前向血流，三尖瓣已关闭或尚未开放。';
 else msg=['心房肌激动后收缩，完成心室舒张末期的补充充盈。','心室肌张力上升，房室瓣已闭，动脉瓣等待开放。','右室向肺动脉射血，左室向主动脉射血。心室容积下降，肌壁增厚。','动脉瓣已闭，心室压力下降，房室瓣等待开放。','心房压高于舒张中的心室压，血液迅速流入心室。','房室压差减小，心室继续充盈。心率增快时减慢充盈可消失。'][f.phase];
 if((state.panel===6||state.panel===1||state.panel===0&&state.mode===0)&&s3Event(h)&&t>=h.s3.off&&t<h.s3.off+95)
  msg=epLang('S₃ · 二尖瓣 E 峰已过，左室快速充盈正在减速。','S₃ · Mitral E has peaked. Early filling of the left ventricle is slowing.');
 if(leftOverlap)msg+=(msg?' ':'')+overlapNote(p.mv,p.av,0);
 if(rightOverlap)msg+=(msg?' ':'')+overlapNote(p.tv,p.pv,1);
 const rightBeatNote=rightEjectionOverlapNote(f);
 if(rightBeatNote)msg+=(msg?' ':'')+rightBeatNote;
 read('phaseText',msg);
 const phaseName=v=>{
   if(v===2)return '射血';
   if(v===0)return '房缩';
   if(v===4)return '快充';
   if(v===5)return '缓充';
   return phases[v]
 };
 const leftLabel=leftOverlap?epLang('左 · 流入与流出重叠','Left · flow overlap'):'左 · '+phaseName(f.phase);
 const rightLabel=rightOverlap?epLang('右 · 流入与流出重叠','Right · flow overlap'):'右 · '+phaseName(f.rightPhase);
 const caption='<span class="leftCh">'+leftLabel+'</span>　<span class="rightCh">'+rightLabel+'</span>';
 if(lab.last!==caption){$('phase').innerHTML=caption;lab.last=caption}
}

// Keep event labels tied to the moving anatomy, including during rotation.
const flashTags=[0,1].map(()=>{let el=document.createElement('span');$('flashLabels').appendChild(el);return el});
function drawFlash(f){
 const i=lab.focus,wrap=$('flashLabels');
 if(i<0||state.panel!==1||!state.labels||state.info){setHidden(wrap,true);return}
 const {t,tm:m,p}=f;
 const x1=i?1.58:-1.61,y=i===0?1.35:i===1?-1.66:i===2?-.85:1.10;
 const pts=[[x1,y,.26],[-x1,i===1?-2.08:y,.26]].map(project);
 const pad=size.w<520?39:56;
 if(pts.some(([x,y])=>x<pad||y<19||x>size.w-pad||y>size.h-19)||Math.abs(pts[0][0]-pts[1][0])<pad*1.8&&Math.abs(pts[0][1]-pts[1][1])<30){wrap.hidden=true;return}
 wrap.hidden=false;
 for(let j=0;j<2;j++){
   const tag=flashTags[j],n=2*i+j,[x,y]=pts[j];
   const name=['右房','左房','左室','右室','二尖瓣','三尖瓣','主动脉瓣','肺动脉瓣'][n];
   let val,active;
   if(i<2){
     active=t>=m.starts[n];
     val=!active?'待激动':t<m.contract[n]?'已激动':'张力上升'
   }else{
     const id=['mv','tv','av','pv'][n-4];
     active=p[id]<=0;
     val=active?'已闭':'前向流'
   }
   const str=name+' · '+val;
   writeText(tag,str);
   tag.className=active?'on':(n===0||n===3||n===5||n===7?'right':'left');
   tag.style.left=Math.round(x)+'px';tag.style.top=Math.round(y)+'px'
 }
}

// Object tags keep the selection registered to the animated meshes.
const regions3D={
 '右心房':1,'左心房':2,'右心室':3,'左心室':4,'心尖':5,'室间隔':6,'左室心肌':7,'右心耳':8,'左心耳':9,
 '三尖瓣':10,'肺动脉瓣':11,'二尖瓣':12,'主动脉瓣':13,
 '上腔静脉':14,'下腔静脉':15,'主动脉弓':16,'降主动脉':17,'肺动脉':18,'左肺动脉':19,'右肺动脉':20,
 '肺静脉':21,'左肺静脉':22,'右肺静脉':23,'主动脉根部':24,'左冠状动脉':25,'右缘支':26,
 '前室间支':31,'回旋支':32,'右冠状动脉':33,'后室间支':34,'心大静脉':35,'冠状窦':36,'心中静脉':37,'心小静脉':38,'左室后外侧支':39,
 '窦房结':40,'房室结':41,'心房内传播':42,'房间传导':43,'希氏束':44,'左束支':45,'右束支':46,'浦肯野纤维':47,
 '交感干':50,'迷走神经':51,'心丛':52,'心内神经节':53,'心室交感支':54,'心肌交感支':55
};
function setTag(o,id){
 if(!o||!o.geometry||!id)return;
 const attr=new Float32Array(o.geometry.attributes.position.count).fill(id);
 o.geometry.setAttribute('part',new T.BufferAttribute(attr,1));
}
major.children.forEach((obj,i)=>setTag(obj,majorVesselParts[i]));
for(const obj of majorIn.children){
 if(obj.userData.arterialRimBatch)continue;
 const t=major.children[obj.userData.vesselSlot].geometry.attributes.part.getX(0);
 setTag(obj,t)
}
// Same order as the paths in coronary.py. The 40 offset marks tributaries.
const coronaryParts=[31,32,33,34,35,36,37,38,72,72,39,71,71,71,73,26,73,73,
 75,75,76,75,75,78,71,71,71,71,71,72,66,66,73,66,73,72,74,74,79,79,79];
coron.children.forEach((obj,i)=>setTag(obj,coronaryParts[i]));
for(const [,,,seg] of netSegments)setTag(seg.obj,seg.tag);
for(let [i,[m]] of nerveMats.entries())for(let obj of nerves.children)if(obj.material===m){
  setTag(obj,i<=4?50:i===7||i===9?54:i===8||i===10?55:i===5||i===6?52:51)
}
function nearNode(group,centers){
 for(const o of group.children)if(o.geometry?.type==='SphereGeometry'){
    o.geometry.computeBoundingSphere();
    const pos=o.geometry.boundingSphere.center;
    for(const [p,id] of centers)if(pos.distanceTo(vec(p))<.07)setTag(o,id)
 }
}
nearNode(elect,[[SA,40],[AV,41]]);
nearNode(nerves,[[SA,40],[AV,41],[plex,52],[gang,53],[gang2,53],...nerves.children.filter(o=>o.geometry?.type==='SphereGeometry').map(o=>{o.geometry.computeBoundingSphere();let p=o.geometry.boundingSphere.center;return [p,p.x< -2.45?50:0]})]);
// Only entries with a teaching target get a second color. Node and relay
// selections use their own mesh tags without lighting an entire downstream organ.
const zoneStyles={
 supply:[1,'主要供血区',0x52e3cd],
 drain:[1,'主要回流区',0x70b9ff],
 activate:[2,'激动范围',0x68d7ff],
 endo:[2,'心内膜下分布',0x68d7ff],
 vagal:[3,'主要作用区',0x57edba],
 sympathetic:[3,'主要作用区',0xc29aff]
};
const zoneInfo={
 25:['supply','左主干经前室间支与回旋支供血，涵盖左室大部、室间隔前部及部分左房。'],
 26:['supply','右缘支沿心脏右缘向心尖走行，主要供应右室游离壁的一部分。'],
 31:['supply','前室间支又称左前降支，主要供应左室前壁、心尖及室间隔前部约 2/3。'],
 32:['supply','回旋支沿左房室沟走行，主要供应左室侧壁、部分后外侧壁及左房。'],
 33:['supply','右冠状动脉供应右房、右室大部，并经分支供应左室下壁和室间隔后部。'],
 34:['supply','后室间支沿后室间沟走行，主要供应两侧心室相邻的下壁和室间隔后部约 1/3。'],
 35:['drain','心大静脉收集前室间沟附近、心尖及部分左室侧壁的静脉血，汇入冠状窦。'],
 36:['drain','冠状窦汇集大部分心肌的静脉血，注入右房。部分右室前壁静脉可直接流入右房。'],
 37:['drain','心中静脉沿后室间沟走行，汇集邻近的心室下壁和室间隔后部的静脉血。'],
 38:['drain','心小静脉主要收集右心缘及右室膈面等处的静脉血，多汇入冠状窦。'],
 42:['activate','图示窦房结发出的兴奋在右房肌内扩展。金色线条表示优先传播方向。'],
 43:['activate','兴奋经房间传导通路由右房传至左房。蓝色显示主要受激的左房肌。'],
 45:['activate','左束支经分支与浦肯野纤维将兴奋传至左室心肌，包括室间隔左侧。'],
 46:['activate','右束支沿室间隔右侧下行，经浦肯野纤维网激动右室心肌。'],
 47:['endo','浦肯野纤维沿双侧心室内膜下分布。切换到剖面可观察心室内壁的分布。'],
 51:['vagal','迷走神经主要调节窦房结、房室结和心房肌。心室也受调节，图中只突出主要作用部位。'],
 54:['sympathetic','心室交感纤维作用于双侧心室肌，增强收缩并加快舒张。'],
 55:['sympathetic','交感纤维广泛作用于心房肌和心室肌。图中突出工作心肌，结区另有交感分支。']
};
function selectZone(id){
 const item=zoneInfo[id],style=item&&zoneStyles[item[0]],chip=$('zoneChip');
 const show=!!style&&(state.mode===style[0]||comboOn());
 chip.hidden=!show;zoneU.value.set(0,0,0,0);
 if(!show)return;
 const [,label,color]=style,c=rgb(color);
 zoneU.value.set(c.x,c.y,c.z,id);
 chip.style.setProperty('--zone','#'+color.toString(16).padStart(6,'0'));
 chip.textContent=label+'示意';
}


function setSelected(info){
 const title=info?.val?.label||info?.name?.split(' · ')[0];
 pickedU.value=regions3D[title]||0;selectZone(pickedU.value);
 if(comboOn())$('focusPick').value=String(pickedU.value);
 document.querySelector('.stage').classList.toggle('picking',!!info);
 for(let a of placed){
   const here=a.title===title;
   a.b.classList.toggle('active',here);
   a.b.setAttribute('aria-pressed',here);
   a.line.classList.toggle('selected',here);a.dot.classList.toggle('selected',here);
   a.dot.setAttribute('r',here?5:size.w<520?2.65:3.15)
 }
}


// The original Wiggers and directional overlays remain explicitly relative.
// The new coronary plot uses one signed physical scale for the model ports.
let corUIKey='';
let corReserveModel=null,corReserveData=null;
const corModeText=[
 ['相位示意（原模型）','Phasic guide (original)'],
 ['定量 · 基础阻力','Quantitative · basal R'],
 ['定量 · 需求调节','Quantitative · demand control'],
 ['定量 · 最大舒张示例','Quantitative · max dilation']
];
function corUILabel(id,zh,en){const el=$(id),v=epLang(zh,en);if(el.textContent!==v)el.textContent=v}
function syncCorUI(m){
 const mode=bodySim.coronaryMode||'relative',on=!!m.coronarySummary;
 const child=pediatricPopulation(bodySim.adultVariant),key=mode+'|'+document.documentElement.lang+'|'+child;
 if(corUIKey!==key){
   corUIKey=key;
   $('corMode').value=mode;corUILabel('corModeName','冠脉实验','Coronary lab');
   Array.from($('corMode').options).forEach((opt,i)=>{opt.textContent=epLang(...corModeText[i]);opt.disabled=child&&i!==0});
   corUILabel('corReserveBtn','定量明细','Details');
   corUILabel('corDetailTitle','同压冠脉储备与外功','Matched-pressure reserve & work');
   corUILabel('corDetailClose','关闭','Close');
   $('corReserveBtn').title=epLang('冻结本搏压力，独立重放基础阻力与最大舒张两个冠床；不改当前循环，不是临床 CFR。','Replay this beat’s pressures with basal and maximum-dilation beds independently; no live state change and not clinical CFR.');
   $('perfCanvas').setAttribute('aria-label',on?epLang('模型冠脉带符号流量，毫升每分钟。','Signed model coronary port flow, mL/min.'):epLang('左冠、右冠及心静脉相对血流。','Relative left, right and coronary venous flow.'));
   $('corReserveBtn').hidden=!on;
   read('corAxisNote',child?epLang('仅相对相位 · 儿童绝对流量未校准','Relative phase only · pediatric flow not calibrated'):on?epLang('净流量 · mL/min','Net flow · mL/min'):epLang('虚线为均值 1×','Dashed = mean 1×'));
 }
 if(!on)return;
 const s=m.coronarySummary,fmt=x=>Number.isFinite(x)?x.toFixed(1):'—';
 const total=s.left+s.right;
 read('corExplanation',epLang('同压对照独立重放当前搏内压力波形，比较基础阻力与最大舒张示例，不改变现场循环。只有静息参考状态可用作冠脉储备概念示范，其他状态仅为同压舒张容量比较。PV 外功是本搏 −∫P dV（瞬态不一定形成闭环），不是 PVA；需氧代理仅由心率及正净外功构成，不是实际耗氧、ATP 或临床指标。','The pressure replay independently compares basal resistance and example maximum dilation under the current beat’s pressure waveform, without changing the live circuit. Rest is a coronary reserve illustration; other states compare capacity under matched pressures only. PV work is −∫P dV (a transient beat need not close), not PVA; the demand proxy uses HR and positive net work, not measured oxygen, ATP, or a clinical index.'));
 read('corFlowRead',epLang('左＋右净入／静脉净出：','L + R net in / venous out: ')+fmt(s.left)+' + '+fmt(s.right)+' / '+fmt(s.venous)+' mL/min');
 read('corEnergyRead',epLang('每搏净 PV 外功（左／右）：','Net PV work/beat (L / R): ')+s.lvWork.toFixed(2)+' / '+s.rvWork.toFixed(2)+' J');
 read('corDemandRead',epLang('相对需氧代理 ','Relative demand proxy ')+s.demand.toFixed(2)+'× · '+epLang('冠床阻力 ','Coronary tone ')+s.tone.toFixed(2)+'×'+(mode==='auto'?' · '+epLang('目标 ','Target ')+fmt(s.target)+' mL/min':''));
 const r=corReserveModel===m?corReserveData:null;
 if(r)read('corReserveRead',epLang('同压最大/基础（左／右／总）：','Matched-pressure max/basal (L/R/total): ')+r.left.toFixed(2)+' / '+r.right.toFixed(2)+' / '+r.total.toFixed(2)+'×');
 else if(corReserveModel===m)read('corReserveRead',epLang('本搏储备不可比较','Reserve unavailable for this beat'));
 else read('corReserveRead',epLang('教学值：非测量；净外功非耗氧。','Illustrative values; work is not oxygen consumption.'));
}
function corQuantRows(m){
 if(m.corPlotRows)return m.corPlotRows;
 return m.corPlotRows=[['cArtL','左冠','#ff957e'],['cArtR','右冠','#ffd070'],['cVein','静脉回流','#74caff']].map(([key,title,color])=>{
   let tr=m.data[key],min=0,max=0,peak=0;
   for(let i=0;i<tr.length;i++){
     let q=tr[i]*60;if(q>max){max=q;peak=i*m.dt}min=Math.min(min,q)
   }
   return {key,title,color,min,max,peak}
 })
}
function drawCorQuant(f,{g,w,h},L,R,top,bottom,small){
 const {tm:m}=f,rows=corQuantRows(m),H=(bottom-top)/3,xf=t=>L+(R-L)*t/m.rr,X=xf(f.t);
 if(H<12)return;
 const low=Math.min(0,...rows.map(z=>z.min)),high=Math.max(10,...rows.map(z=>z.max));
 const sc=(H-10)/Math.max(10,(high-low)*1.08);
 const A=xf(f.h.mv.off),B=xf(f.h.av.off);
 g.fillStyle='#ff946817';g.fillRect(A,top,B-A,bottom-top);
 g.fillStyle='#57d9c710';g.fillRect(L,top,A-L,bottom-top);g.fillRect(B,top,R-B,bottom-top);
 for(const [i,r] of rows.entries()){
   const y=top+i*H+5+high*sc,ratio=f.p[r.key]*60;
   txt(g,4,top+i*H+H*.36,r.title,r.color,'left',small?10:11,600);
   txt(g,4,top+i*H+H*.72,ratio.toFixed(0),r.color,'left',11);
   g.setLineDash([3,4]);line(g,L,y,R,y,'#8cacc665',1);g.setLineDash([]);
   drawGraph(g,L,R,y,sc,u=>at(m.data[r.key],u*(m.n-1))*60,r.color,true,1.9,perfusionPaths(m,0,w,h),r.key);
   disk(g,X,y-sc*ratio,3,r.color)
 }
 line(g,X,top,X,bottom,'#ffefbc',1.2);
 txt(g,L,h-9,'0',muted);txt(g,R,h-9,ms(m.rr),muted,'right');
 txt(g,(L+R)/2,h-9,ms(f.t)+' · '+phases[f.phase],goldColor,'center',11,550);
 const s=m.coronarySummary;
 read('perfShare',epLang('净入 / 静脉净出 ','Net in / venous out ')+(s.left+s.right).toFixed(0)+' / '+s.venous.toFixed(0));
 read('perfOrigin',epLang('三维箭头为前向示意；负值表示净逆流。SVR 指非冠体循环床。','3D arrows show forward flow; negative = net reverse flow. SVR is the non-coronary bed.'));
 for(let k=0;k<2;k++)read('perfPeak'+k,(k?epLang('右冠','RCA'):epLang('左冠','LCA'))+' '+epLang('峰值 ','Peak ')+ms(rows[k].peak));
}
$('corMode').onchange=()=>{
 const mode=$('corMode').value;if(pediatricPopulation(bodySim.adultVariant)&&mode!=='relative'){$('corMode').value='relative';return}if(mode===(bodySim.coronaryMode||'relative'))return;
 bodySim.coronaryMode=mode;bodySim.track=null;bodySim.ghost=null;
 corReserveModel=null;corReserveData=null;
 if(state.loop>=0)cancelRange();
 recalc();syncCorUI(tm);invalidate();
};
$('corReserveBtn').onclick=()=>{
 if(!tm.coronarySummary)return;
 setRunning(false);corReserveModel=tm;corReserveData=corReserve(tm);syncCorUI(tm);$('corDetails').showModal();invalidate()
};

$('corDetailClose').onclick=()=>$('corDetails').close();
