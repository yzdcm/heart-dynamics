const person={stature:170,weight:65,diam:22};
const probeKeys=['av','mv','tv','pv'],gateTitles=['左室流出道','二尖瓣口','三尖瓣口','右室流出道'];
const bodyArea=()=>Math.sqrt(person.stature*person.weight/3600);
function sampleArea(i){
 if(!i)return Math.PI*(person.diam/20)**2;
 const length=populationExample(bodySim.adultVariant)?.length??1;
 return [0,5.4,6.4,4.3][i]*length**2
}
function populationMeasures(key){
 const p=populationExample(key);return p?{stature:p.stature,weight:p.weight,diam:p.diam}:{stature:170,weight:65,diam:22}
}
function readCycle(m,j){
 const h=m.beats[j],bsa=bodyArea(),sv=h.av.sum,co=sv*m.hr/1000;
 const area=sampleArea(0),vol=h.lvEDV,ef=sv/vol*100,qt=h.av.off-h.av.on;
 const cycleSV=m.beats.reduce((v,b)=>v+b.av.sum,0)/m.cycles;
 let map=0,max=0;
 for(let i=j*m.n;i<(j+1)*m.n;i++){map+=m.data.ao[i];max=Math.max(max,m.data.av[i])}
 const result={sv,co,ci:co/bsa,ef,bsa,vol,esv:h.lvESV,svi:sv/bsa,qt,area,vti:sv/area,vmax:max/area,map:map/m.n,meanCo:cycleSV*m.hr/1000,hr:m.hr};
 if(!h.comparable)for(const k of ['sv','co','ci','ef','vol','esv','svi','qt','vti','meanCo'])result[k]=null;
 return result
}
const displayFields=[
 ['co','CO  心输出量','L/min',2],['ci','CI  心指数','L/min/m²',2],
 ['sv','SV  每搏量','mL',1],['ef','LVEF  射血分数','%',0],['map','MAP  平均压','mmHg',0],
 ['vol','LVEDV  舒末','mL',1],['esv','LVESV  缩末','mL',1],['vti','LVOT VTI','cm',1]
];
const valWith=(a,unit,d=1)=>Number.isFinite(a)?a.toFixed(d)+' <small>'+unit+'</small>':'—';
function showAllParams(){
 let m=tm,j=mod(Math.floor(state.clock),tm.cycles),b=readCycle(m,j),vl=(key,u,d=1)=>valWith(b[key],u,d);
 $('allMeasures').innerHTML=htmlTable(['本搏参数','数值','本搏参数','数值'],[
   ['实际心率',vl('hr','bpm',0),'BSA',vl('bsa','m²',2)],
   ['CO',vl('co','L/min',2),'CI',vl('ci','L/min/m²',2)],
   ['SV',vl('sv','mL'),'SVI',vl('svi','mL/m²')],
   ['LVEDV',vl('vol','mL'),'LVESV',vl('esv','mL')],
   ['LVEF',vl('ef','%',0),'MAP',vl('map','mmHg',0)],
   ['LVOT 面积',vl('area','cm²',2),'VTI',vl('vti','cm')],
   ['峰值流速',vl('vmax','cm/s',0),'射血时长',vl('qt','ms',0)],
   ['BP',Math.round(m.hemo.sbp)+' / '+Math.round(m.hemo.dbp)+' mmHg','PP',valWith(m.hemo.sbp-m.hemo.dbp,'mmHg',0)]
 ]);
 showLoads(m)
}
function initMetrics(){
 $('metricGrid').innerHTML=displayFields.map(([id,title])=>'<div><label>'+title+'</label><output id="n_'+id+'"></output></div>').join('');
 $('measures').onclick=()=>{selectMeasures(0);showAllParams();$('settings').showModal()};
 const reset=()=>{us.param++;us.metrics=null;syncMeasures();showAllParams();invalidate()};
 for(const k in person)$(k).oninput=e=>{person[k]=+e.target.value;reset()};
 $('bodyDefault').onclick=()=>{Object.assign(person,populationMeasures(bodySim.adultVariant));reset()};
 let c=$('flowplot');
 function jumpFlow(e){
   let t=clamp((e.clientX-c.getBoundingClientRect().left-7)/(c.clientWidth-14));seekAt(t)
 }
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);jumpFlow(e)};
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))jumpFlow(e)}
}
function measureNote(f){
 const bsa=bodyArea().toFixed(2);
 if(state.mode===4)return echoDescription(f);
 return '模拟体表面积 '+bsa+' m²。每搏量取主动脉前向血流积分，心指数为心输出量除以体表面积。'
}
// Flow geometry depends on the solved beat/gate/layout, not the moving cursor.
// Retain only vector instructions; Canvas restores/styles and marker ordering stay unchanged.
let metricFlowGeometry=null;
function metricFlowPaths(m,j,ar,w,h,L,R,B,H){
 const old=metricFlowGeometry;
 if(old&&old.model===m&&old.j===j&&old.src===ar&&old.w===w&&old.h===h)return old;
 const q=u=>at(ar,Math.min(ar.length-1,(j+u)*m.n));
 let max=1,curve=null;
 for(let i=0;i<(R-L);i++)max=Math.max(max,q(i/(R-L)));
 const area=new Path2D();
 area.moveTo(L,B);
 for(let i=L;i<=R;i++)area.lineTo(i,B-H*q((i-L)/(R-L))/max);
 area.lineTo(R,B);
 const shape=(_id,make)=>{
   if(!curve){curve=new Path2D();make(curve)}
   return curve
 };
 return metricFlowGeometry={model:m,j,src:ar,w,h,max,area,q,shape}
}
function drawMetrics(f){
 let m=f.tm;
 if(us.metrics?.m!==m||us.metrics.j!==f.j){
    const b=readCycle(m,f.j);
    us.metrics={m,j:f.j,b};
    for(const [k,t,unit,d] of displayFields)$('n_'+k).innerHTML=valWith(b[k],unit,d);
    read('beatCount',f.h.comparable?'BSA '+b.bsa.toFixed(2)+' m²':epLang('射血时窗不匹配，暂不比较','Unmatched ejection window • no comparison'))
 }
 const gate=state.mode===4?us.gate:0,id=probeKeys[gate];
 read('liveFlow',(state.mode===4&&!us.gatePoint?'参考 · ':'')+gateTitles[gate]+' · 容积流量');
 read('liveFlowVal',f.p[id].toFixed(0)+' mL/s');
 let box=chartBox('flowplot');if(!box)return;
 const {g,w,h}=box,L=7,R=w-7,B=h-6,H=h-13,x=L+(R-L)*f.t/m.rr,ar=m.data[id];
 const {q,max,area,shape}=metricFlowPaths(m,f.j,ar,w,h,L,R,B,H);
 g.fillStyle='#0c1924';g.fillRect(0,0,w,h);
 for(let i=1;i<5;i++)line(g,L+(R-L)*i/5,0,L+(R-L)*i/5,B,'#213443');
 line(g,L,B,R,B,'#304556');
 let fill=g.createLinearGradient(0,1,0,B);fill.addColorStop(0,'#5adec877');fill.addColorStop(1,'#5adec810');
 g.beginPath();g.fillStyle=fill;g.fill(area);
 drawGraph(g,L,R,B,H,u=>q(u)/max,mint,true,1.55,shape,'trace');
 line(g,x,0,x,B,'#ffdb84');disk(g,x,B-H*f.p[id]/max,2.65,'#ffe39d')
}

