// Read-only inspection of the same two outflow closures used by the PCG and
// sound player. Never add a replay offset, manufacture an event, or advance time.
const s2Memo=new WeakMap();
const s2PhaseNames={
 insp:['吸气','Inspiration'],exp:['呼气','Expiration'],cross:['跨相位','Phase boundary'],
 off:['呼吸关闭','Breathing off'],strain:['用力期','Strain'],missing:['缺事件','No pair']
};
function s2BreathPhase(m,j,t){
 const r=m.resp;
 if(!r)return m.breath?mod((j+t/m.rr)/m.cycles):null;
 if(!r.amp||r.strain)return null;
 const sec=(j*m.rr+t)/1000;
 return r.steps?respiratoryPhaseAt(r,sec):mod(r.phase+sec*r.hz)
}
function s2Observation(m,j=0){
 let rows=s2Memo.get(m);if(!rows){rows=[];s2Memo.set(m,rows)}
 if(rows[j])return rows[j];
 const h=m.beats[j],av=h.av,pv=h.pv;
 const r={seq:(m.seq??0)+j,stage:'missing',spread:null,at:null,a:null,p:null};
 // A closing time beyond the observed run or a non-unique outflow interval
 // is not an S2 pair. Keep a gap instead of substituting zero or a normal value.
 if(av?.paired&&pv?.paired&&av.hasClose&&pv.hasClose&&
    Number.isFinite(av.off)&&Number.isFinite(pv.off)&&av.off>=0&&pv.off>=0&&av.off<m.rr&&pv.off<m.rr){
   const a=r.a=av.off,p=r.p=pv.off,x=s2BreathPhase(m,j,a),y=s2BreathPhase(m,j,p);
   r.spread=p-a;r.at=Math.max(a,p);
   r.stage=m.resp?.strain?'strain':x===null||y===null?'off':
     ((x<.42)!==(y<.42)||Math.abs(x-y)>.5)?'cross':x<.42?'insp':'exp'
 }
 return rows[j]=r
}
function s2Label(k){return epLang(...s2PhaseNames[k])}
function s2LessonCopy(){
 const l=epLang;
 read('s2LessonName',l('呼吸与第二心音','Breathing and S₂'));
 read('s2BeatTitle',l('本搏已发生的事件 · 从 P 波起点计时','Observed this beat · ms from P onset'));
 read('s2HistoryTitle',l('最近 8 搏 · 每搏一柱','Last 8 beats · one bar per beat'));
 read('s2LessonNote',l('正常自主呼吸时，分裂通常吸气增宽、呼气变窄。柱色按关瓣相位标注；真实变化可集中于吸气末至呼气初；本模型部分静息频率的整体吸呼气均值方向仍不符合典型生理，暂未校准。缺少完整关瓣对时留空。示教值不是诊断阈值。',
   'Normal spontaneous breathing tends to widen S₂ on inspiration and narrow it on expiration. Bar color marks the phase at closure. Physiologic changes can span late inspiration and early expiration. At some resting rates the simulated phase-average direction remains atypical and uncalibrated. Missing pairs are gaps, not zero. Not diagnostic.'))
}
function drawS2Bars(rows){
 const svg=$('s2Plot'),ns='http://www.w3.org/2000/svg';
 const colors={insp:'#72e5c8',exp:'#a7b9fa',cross:'#f4cc80',off:'#93a4b1',strain:'#d6a47f',missing:'#93a4b1'};
 const el=(tag,attrs,value)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(value!=null)n.textContent=value;return n};
 const ticks=rows.filter(r=>r.spread!==null).map(r=>r.spread);
 const hi=10*Math.ceil(Math.max(10,...ticks)/10),lo=10*Math.floor(Math.min(0,...ticks)/10);
 const Y=v=>7+40*(hi-v)/(hi-lo),y0=Y(0),frag=document.createDocumentFragment(),fmt=v=>String(Math.round(v));
 const add=(tag,attrs,value)=>frag.appendChild(el(tag,attrs,value));
 for(const v of [...new Set([hi,lo,0])]){
   add('line',{x1:27,y1:Y(v),x2:253,y2:Y(v),stroke:v===0?'#8e9fa9':'#344958','stroke-width':.8});
   add('text',{x:24,y:Y(v)+3,'text-anchor':'end',fill:'#bbced5','font-size':9},fmt(v))
 }
 const short={insp:epLang('吸','In'),exp:epLang('呼','Ex'),cross:'↔',off:'○',strain:'V',missing:'—'};
 const texts=[];
 rows.forEach((r,i)=>{
   const x=40+i*28.8,w=13,color=colors[r.stage],value=r.spread,tip=s2Label(r.stage)+(value===null?'':' '+value.toFixed(1)+' ms');
   const g=add('g',{});g.appendChild(el('title',{},tip));
   if(value!==null){
     const y=Y(value);
     g.appendChild(el('rect',{x:x-w/2,y:Math.min(y0,y),width:w,height:Math.max(1,Math.abs(y-y0)),rx:1.5,fill:color}));
   }else g.appendChild(el('text',{x,y:29,'text-anchor':'middle',fill:color,'font-size':10},'—'));
   g.appendChild(el('text',{x,y:59,'text-anchor':'middle',fill:color,'font-size':9.5},short[r.stage]));
   texts.push(tip)
 });
 svg.replaceChildren(frag);
 svg.setAttribute('aria-label',epLang('按先后顺序，P₂ − A₂：','P₂ minus A₂, oldest first: ')+(texts.join('; ')||'—'))
}
let s2ViewKey=null;
function updateS2Lesson(f){
 const box=$('s2Lesson');if(!box)return;
 const key=document.documentElement.lang,changed=box.dataset.language!==key;
 if(changed){box.dataset.language=key;s2LessonCopy();s2ViewKey=null}
 if(!box.open)return;
 const r=s2Observation(f.tm,f.j),seen=r.at!==null&&f.t+1e-7>=r.at;
 const hist=bodySim.history,last=hist.at(-1);
 if(!changed&&s2ViewKey?.m===f.tm&&s2ViewKey.j===f.j&&s2ViewKey.seen===seen&&s2ViewKey.last===last)return;
 s2ViewKey={m:f.tm,j:f.j,seen,last};
 if(seen){
   read('s2BeatTiming','A₂ '+r.a.toFixed(1)+' ms · P₂ '+r.p.toFixed(1)+' ms');
   read('s2BeatPhase',s2Label(r.stage)+' · P₂ − A₂ = '+r.spread.toFixed(1)+' ms')
 }else{
   read('s2BeatTiming',r.stage==='missing'?epLang('本搏无唯一完整的关瓣对','No unique complete closure pair'):epLang('等待本搏两次关瓣','Waiting for both closures'));
   read('s2BeatPhase','—')
 }
 const rows=[];
 for(let i=hist.length-1;i>=0&&rows.length<8;i--)if(hist[i].s2Event)rows.unshift(hist[i].s2Event);
 if(seen){rows.push(r);if(rows.length>8)rows.shift()}
 drawS2Bars(rows)
}
