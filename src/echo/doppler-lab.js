// Optional teaching projections. These are velocities of the model, not sampled RF/IQ.
const dopplerLab={angle:0,bases:null};
const foldIndex=(v,limit)=>limit>0&&Number.isFinite(v)?Math.floor((v+limit)/(2*limit)):NaN;
const foldDoppler=(v,limit)=>!Number.isFinite(v)||!limit?v:v-2*limit*foldIndex(v,limit);
function effectivePRF(request,depth){
 return request?Math.min(request,1540/(2*depth/100)):0
}
function nyquistLimit(request,depth,mhz){
 return effectivePRF(request,depth)*1540*100/(4*mhz*1e6)
}
function pwNyquistLimit(){return nyquistLimit(+$('pwPRF').value,beam.depth,+$('dopplerMHz').value)}
function colorNyquistLimit(){return nyquistLimit(+$('colorPRF').value,beam.depth,+$('dopplerMHz').value)}
function dopplerLabUI(){
 const limit=colorNyquistLimit(),pw=pwNyquistLimit(),tag=$('colorNyquist');
 tag.hidden=!limit;tag.textContent=limit?'±'+limit.toFixed(1)+' cm/s':'';
 const open=$('dopplerLabOpen');
 open.textContent=us.wave===3?'CW':us.wave===4?'TDI':'D+';
 open.classList.toggle('active',us.wave>=3||!!limit||!!pw);
 open.setAttribute('aria-pressed',us.wave>=3||!!limit||!!pw);
 choose('[data-dlab]','dlab',us.wave);
 read('mLineLabel',us.wave===3?epLang('声束线','Beam line'):epLang('取样线','Sample line'));
 const f=x=>x?'±'+x.toFixed(1)+' cm/s':'—';
 const p=x=>x?(effectivePRF(x,beam.depth)/1000).toFixed(2)+' kHz':'—';
 read('dlabLimits','PW: '+p(+$('pwPRF').value)+' / '+f(pw)+' · '+epLang('彩流','Color')+': '+p(+$('colorPRF').value)+' / '+f(limit));
}
function initDopplerLab(){
 const dlg=$('dopplerLab');
 $('dopplerLabOpen').onclick=()=>{dopplerLabUI();dlg.showModal()};
 $('dopplerLabClose').onclick=()=>dlg.close();
 dlg.onclose=()=>{invalidate()};
 $('resetAll').addEventListener('click',()=>{dopplerLab.angle=0;us.spectral=null;dopplerLabUI();invalidate()});
 all('[data-dlab]').forEach(btn=>btn.onclick=()=>{selectTrace(+btn.dataset.dlab);dlg.close()});
 for(const id of ['pwPRF','colorPRF','dopplerMHz','tdiSide'])$(id).onchange=()=>{
   us.spectral=null;dopplerLabUI();invalidate()
 };
}
// Match the exact shape and tension inputs used for the rendered annular
// hinge, even at prior-beat samples. Distances use the existing model scale.
function dopplerPose(m,i){
 const d=m.data,u=m.tension;
 return [{x:clamp((137-d.vrv[i])/77,-.26,1.26),y:clamp((134-d.vlv[i])/78,-.26,1.26),
  z:.74*u[0][i]+.26*clamp((55-d.vra[i])/28,-.42,1.4),w:.74*u[1][i]+.26*clamp((59-d.vla[i])/30,-.42,1.4)},
  {x:u[3][i],y:u[2][i]}]
}
function cwRay(){const a=dopplerLab.angle*radian;return beam.d.clone().multiplyScalar(Math.cos(a)).addScaledVector(beam.u,Math.sin(a))}
const cwScratch={a:V(),c:V(),p:V(),d:V(),v:V(),perp:V()};
function cwTrackVelocity(track,gate,pose,tone,ray,flow){
 const b=track.bound??=bindFlowPoints(track),{a,c,p,d,v,perp}=cwScratch;
 const area=sampleArea(gate),radius=Math.sqrt(area/Math.PI)/beam.unit,speed=flow/area;
 let positive=NaN,negative=NaN,hit=false;
 // Inspect every segment of the main depicted valve flow track. Closest
 // point to the continuous ray has no selectable depth. The tube radius
 // follows the same illustrative area used for the velocity Q/A.
 applyDeformation(b,0,pose,tone,a);
 for(let j=1;j<track.line3.length;j++){
   applyDeformation(b,j*deformationStride,pose,tone,c);
   d.copy(c).sub(a);p.copy(a).sub(beam.o);
   const along=d.dot(ray),depth=p.dot(ray);
   v.copy(d).addScaledVector(ray,-along);perp.copy(p).addScaledVector(ray,-depth);
   const f=clamp(-perp.dot(v)/(v.lengthSq()||1e-30));perp.addScaledVector(v,f);
   const z=depth+f*along;
   if(z>=0&&perp.lengthSq()<=radius*radius&&d.lengthSq()>1e-12){
      hit=true;
      const vel=-along/d.length()*speed;
      if(vel>=0)positive=Number.isFinite(positive)?Math.max(positive,vel):vel;
      else negative=Number.isFinite(negative)?Math.min(negative,vel):vel
   }
   a.copy(c)
 }
 return {hit,positive,negative}
}
function cwData(m){
 const ray=cwRay(),v=Array.from({length:8},()=>new Float64Array(m.n).fill(NaN));
 for(let i=0;i<m.n;i++){
   const [shape,tone]=dopplerPose(m,i);
   for(let gate=0;gate<4;gate++){
      const flow=m.data[probeKeys[gate]][i];
      if(!Number.isFinite(flow)||Math.abs(flow)<1e-10)continue;
      const r=cwTrackVelocity(pwStations[gate].track,gate,shape,tone,ray,flow);
      v[gate*2][i]=r.positive;v[gate*2+1][i]=r.negative
   }
 }
 return {v,start:0,span:m.rr,dt:m.dt,lead:0,times:null,peaks:[]}
}
function tdiBasis(){
 if(!dopplerLab.bases)dopplerLab.bases=[0,Math.PI].map(a=>{
    const basis=new Float64Array(deformationStride),p=annulusAt(valves.find(v=>v.id==='mv'),a);
    restDeformation(basis,0,...p,0,0);return basis
 });
 return dopplerLab.bases[+$('tdiSide').value]
}
function tdiGeometry(shape,tone,basis=tdiBasis()){
 const p=applyDeformation(basis,0,shape,tone,V()),q=V().copy(p).sub(beam.o);
 const x=q.dot(beam.u)*beam.scale,y=q.dot(beam.d)*beam.scale,n=q.dot(beam.n);
 // Finite teaching gate; no point or trace is invented outside the scan.
 // n is in model space, NOT pixels. A fixed illustrative half-thickness
 // of .40 model units is 0.96 cm at the atlas scale, retaining both A4C
 // annular hinges without accepting an unrelated distant plane.
 const valid=Math.abs(n)<.40&&inSector(x,y,5);
 return {p,point:valid?[x,y]:null}
}
function tdiGatePoint(){return tdiGeometry(shapeU.value,toneU.value).point}
function tdiSampled(m){
 const basis=tdiBasis(),poses=Array.from({length:m.n},(_,i)=>tdiGeometry(...dopplerPose(m,i),basis));
 const result=new Float64Array(m.n).fill(NaN),ray=V(),d=V();
 for(let i=0;i<m.n;i++){
   const a=Math.max(0,i-1),b=Math.min(m.n-1,i+1),cur=poses[i];
   if(a===b||!cur.point||!poses[a].point||!poses[b].point)continue;
   ray.copy(beam.o).sub(cur.p).normalize();
   result[i]=d.copy(poses[b].p).sub(poses[a].p).dot(ray)*beam.unit*1000/((b-a)*m.dt)
 }
 return result
}
function tdiPeak(v,times,left,right,sign,tag){
 if(!(right>left))return null;
 let best=-1,hit=false;
 for(let i=1;i<times.length-1;i++){
   if(times[i]<left||times[i]>=right)continue;
   if(!Number.isFinite(v[i]))return null;
   hit=true;
   if(!(times[i-1]>=left&&times[i+1]<right)||!Number.isFinite(v[i-1])||!Number.isFinite(v[i+1]))continue;
   const x=sign*v[i];
   if(x>0&&x>sign*v[i-1]&&x>=sign*v[i+1]&&(best<0||x>sign*v[best]))best=i
 }
 // A discrete local maximum inside the completed phase, not a phase boundary.
 return hit&&best>=0?{i:best,t:times[best],value:v[best],tag,end:right}:null
}
function tdiData(m){
 const prev=m.prev&&!m.prev.seed?m.prev:null,prior=prev?.beats[0].av;
 const startIndex=prior?.paired?prior.main.end:0,lead=prior?.paired?prev.n-startIndex:0;
 const times=new Float64Array(lead+m.n),v=new Float64Array(lead+m.n);
 if(lead){
   v.set(tdiSampled(prev).subarray(startIndex));
   for(let i=0;i<lead;i++)times[i]=prev.startMs-m.startMs+(startIndex+i)*prev.dt
 }
 v.set(tdiSampled(m),lead);
 for(let i=0;i<m.n;i++)times[lead+i]=i*m.dt;
 const h=m.beats[0],mv=h.mv,av=h.av,peaks=[];
 // The sign of long-axis annular movement is expected to reverse between
 // systole and relaxation, only in reasonably apical alignment. Off-axis
 // traces still show velocity but need not make recognizable s/e/a waves.
 const basis=tdiBasis(),p=tdiGeometry(...dopplerPose(m,0),basis).p;
 const angle=Math.abs(beam.o.clone().sub(p).normalize().y);
 if(angle>=.5&&mv.hasClose&&av.hasClose){
   const sign=beam.o.y<p.y?1:-1;
   const s=tdiPeak(v,times,mv.off,av.off,sign,'s′');
   const e=lead?tdiPeak(v,times,times[0],m.aL,-sign,'e′'):null;
   const a=tdiPeak(v,times,m.aL,mv.off,-sign,'a′');
   if(s)peaks.push(s);
   // Do not label e′ and a′ if the contiguous filling interval or its
   // intervening valley cannot actually resolve the two tissue waves.
   if(e&&a){
      let valley=Infinity;
      for(let i=e.i+1;i<a.i;i++)valley=Math.min(valley,Number.isFinite(v[i])?Math.abs(v[i]):Infinity);
      const gap=Array.from(v.subarray(e.i,a.i+1)).some(x=>!Number.isFinite(x));
      if(!gap&&valley<.88*Math.min(Math.abs(e.value),Math.abs(a.value)))peaks.push(e,a)
   }
 }
 return {v:[v],start:times[0],span:m.rr-times[0],dt:m.dt,lead,times,peaks}
}
function advancedDopplerOverlay(f,g,z){
 if(us.wave===3){
    const a=dopplerLab.angle*radian,x=Math.sin(a),y=Math.cos(a);
    g.setLineDash([6,4]);line(g,x*23,y*23,x*453,y*453,'#ffe6a7',1.5/z);g.setLineDash([]);
    return
 }
 const point=tdiGatePoint();if(!point)return;
 const [x,y]=point;line(g,0,14,x,y,'#9effddce',1.15/z);
 g.save();g.translate(x,y);g.rotate(-Math.atan2(x,y));
 for(const sign of [-1,1])line(g,-8,sign*5,8,sign*5,'#fff7a6',1.8/z);
 g.restore()
}
function advancedDopplerBase(f,w,h){
 const tdi=us.wave===4,m=f.tm,d=tdi?tdiData(m):cwData(m),W=w<450?39:56,R=w-12,top=13,bot=h-16,dx=Math.max(1,R-W);
 let max=0,any=false;
 for(const trace of d.v)for(const v of trace)if(Number.isFinite(v)){max=Math.max(max,Math.abs(v));any=true}
 const step=tdi?(max>20?10:max>8?5:2):max>100?50:25;
 const lim=Math.max(step,Math.ceil(max*1.08/step)*step),Y=v=>top+(lim-v)/(2*lim)*(bot-top),X=t=>W+(t-d.start)*dx/d.span;
 const c=document.createElement('canvas'),g=canvasSetup(c,w,h);
 g.fillStyle='#050b10';g.fillRect(0,0,w,h);
 if(d.start<0){g.fillStyle='#13253490';g.fillRect(W,0,X(0)-W,bot)}
 for(let i=-lim;i<=lim;i+=step){
   if(lim/step>4&&i&&Math.abs(i/step)%2)continue;
   line(g,W,Y(i),R,Y(i),i?'#243747':'#96adbc',i?.7:1.2);txt(g,W-5,Y(i),String(i),'#bbcddd','right',10)
 }
 for(let i=Math.ceil(d.start/100)*100;i<m.rr;i+=100)line(g,X(i),top,X(i),bot,'#243747',.6);
 txt(g,5,7,'cm/s','#bbcddd','left',9);txt(g,W,h-6,'100 ms/div',muted,'left',10);
 txt(g,R,h-6,tdi?'TDI':'CW',muted,'right',11);
 const at=i=>d.times?d.times[i]:i*d.dt;
 for(const trace of d.v){
   g.beginPath();let connected=false;
   for(let i=0;i<trace.length;i++){
     let v=trace[i];if(!Number.isFinite(v)){connected=false;continue}
     if(connected)g.lineTo(X(at(i)),Y(v));else g.moveTo(X(at(i)),Y(v));connected=true
   }
   g.strokeStyle=tdi?'#8af8d6':'#ffe6a7';g.lineWidth=1.3;g.stroke()
 }
 if(!any)txt(g,w/2,h/2,epLang('未取到有效信号，请调整探头或声束','No valid signal • adjust probe or beam'),'#c3d9e4','center',w<470?10:13);
 return {c,d,W,R,Y,X,at,any}
}
function advancedDopplerPlot(f){
 const box=chartBox('doppler');if(!box)return;
 const {g,w,h}=box,tdi=us.wave===4;
 const key=[w,h,dpi(),us.wave,beam.rev,dopplerLab.angle,$('tdiSide').value,person.diam,document.documentElement.lang].join('/');
 if(us.spectral?.key!==key||us.spectral?.m!==f.tm)us.spectral={key,m:f.tm,...advancedDopplerBase(f,w,h)};
 const {c,d,W,R,Y,X,any}=us.spectral,x=X(f.t);
 us.axis={m:f.tm,W,start:d.start,span:d.span};
 g.drawImage(c,0,0,w,h);g.fillStyle='#02081242';g.fillRect(x,0,R-x,h-14);
 line(g,x,0,x,h-15,'#92f7dc',1.4);
 let index=d.lead+clamp(Math.round(f.t/f.tm.dt),0,f.tm.n-1),values=d.v.map(v=>v[index]).filter(Number.isFinite);
 if(tdi&&!tdiGatePoint())values=[];
 for(const v of values)disk(g,x,Y(v),2.4,'#9affdb');
 const live=values.length?values.reduce((a,b)=>Math.abs(b)>Math.abs(a)?b:a):NaN;
 read('dopnow',Number.isFinite(live)?live.toFixed(1)+' cm/s':'— cm/s');
 if(!tdi){
   read('dopinfo',epLang('CW · 整束（无深度门）','CW · full ray (no depth gate)')+(any?'':epLang(' · 无信号',' · no signal')));return
 }
 const peaks=d.peaks.filter(p=>f.t>=p.end);
 for(const p of peaks)txt(g,clamp(X(p.t),W+8,R-8),clamp(Y(p.value)-Math.sign(p.value)*9,8,h-12),p.tag,'#ffe9af','center',11.5,650);
 const side=+$('tdiSide').value?epLang('间隔侧','Septal'):epLang('外侧','Lateral');
 const label=any?['s′','e′','a′'].map(k=>k+' '+(peaks.find(p=>p.tag===k)?.value.toFixed(1)??'—')).join(' · '):epLang('无有效取样','No valid sampling');
 read('dopinfo','TDI · '+side+' · '+label)
}
