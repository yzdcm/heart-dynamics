/* Optional diagnostic COPY only. In-browser observer, no networking, account or patient data.
   Use on a physical device when available; matching instrumented A/B copies only. */
(()=>{
'use strict';
const about=/*META*/null;if(!about)throw Error('generate the probe copy with make_device_probe.py');
const report={schema:1,...about,startedUTC:new Date().toISOString(),userAgent:navigator.userAgent,
  touchPoints:navigator.maxTouchPoints,viewportStart:[innerWidth,innerHeight,devicePixelRatio],
  navType:performance.getEntriesByType('navigation')[0]?.type||'unknown',bfcache:false,
  coldInteractiveMs:null,firstSwitchMs:{},switchOrder:[],errors:[],drag:null,
  audio:{on:false,offAgain:false,contextRunning:false},steady:null,deviceName:'',scope:'instrumented same-source device field check; rAF and submit times, NOT physical presentation or medical accuracy'};
const observed=new Set(),nRAF=window.requestAnimationFrame.bind(window);let pending=null,probe=null,softBusy=false,armed=false,bar=null,log=null,hint=null;
const note=s=>{if(hint)hint.textContent=s};
const modeLabel=m=>m===4?'echo':m===2?'conduction':null;
const gc=()=>{
 const g=webgl.getContext(),v=g.getExtension('WEBGL_debug_renderer_info'),detail=window.HDModelQuality?.getState();
 return {renderer:v?g.getParameter(v.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),buffer:[g.drawingBufferWidth,g.drawingBufferHeight],
   prep:document.querySelector('#prepPolicy')?.value,preference:detail?.preference,effective:detail?.effective,
   dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],noGLError:g.getError()===0&&!g.isContextLost(),mode:state.mode}
};
function physics(){return {mode:state.mode,view:state.view,phase:lastF.t/tm.rr,beat:tm.seq,RR:tm.rr,hr:tm.hr,sv:tm.hemo.sv,map:tm.hemo.map,
 pose:[cameraState.yaw,cameraState.pitch,cameraState.x,cameraState.y,state.zoom]}}
function quant(values,p){return [...values].sort((a,b)=>a-b)[Math.ceil(values.length*p)-1]}
addEventListener('error',e=>report.errors.push(String(e.message||e.type).slice(0,280)));
addEventListener('unhandledrejection',e=>report.errors.push(String(e.reason?.message||e.reason||'promise').slice(0,280)));
addEventListener('pageshow',e=>{if(e.persisted)report.bfcache=true});
addEventListener('visibilitychange',()=>{if(document.hidden&&probe)probe.aborted=true});
document.addEventListener('click',e=>{
 if(!e.isTrusted)return;
 const b=e.target.closest?.('[data-mode]');
 if(b){
    const n=+b.dataset.mode,name=modeLabel(n);
    if(name&&!observed.has(n)){observed.add(n);pending={n,name,t:e.timeStamp};report.switchOrder.push(name)}
 }
},true);
let dragStart=null;
document.addEventListener('pointerdown',e=>{if(e.target.id==='heart'&&e.isTrusted)dragStart=[cameraState.yaw,cameraState.pitch]},true);
addEventListener('pointerup',e=>{if(!dragStart)return;const from=dragStart;dragStart=null;
 nRAF(()=>{const to=[cameraState.yaw,cameraState.pitch];if(from.some((v,i)=>Math.abs(v-to[i])>1e-6))report.drag={from,to,type:e.pointerType}});
},true);
window.requestAnimationFrame=fn=>fn.name!=='playloop'?nRAF(fn):nRAF(t=>{
 const old=typeof lastF==='undefined'?null:lastF;
 const start=performance.now();fn(t);const end=performance.now();
 if(!lastF||old===lastF)return;
 if(!report.coldInteractiveMs&&document.querySelector('#play')?.onclick&&webgl.info.render.calls){
    report.coldInteractiveMs=end;report.initialDevice=gc()
 }
 if(pending&&state.mode===pending.n&&(state.mode!==4||(us.ready&&beam.hit))){
    report.firstSwitchMs[pending.name]=end-pending.t;pending=null
 }
 if(sound.enabled){report.audio.on=true;if(sound.ctx?.state==='running')report.audio.contextRunning=true}
 else if(report.audio.on)report.audio.offAgain=true;
 if(probe&&state.run){
    probe.r.push([t,end-start]);
    if(probe.r.length>=97||probe.aborted){
      const saved=probe;probe=null;setRunning(false);softBusy=false;
      if(saved.aborted){note('切到后台，本轮作废。重新点「90 帧」 / Backgrounded: rerun.');return}
      const r=saved.r.slice(6),a=r.slice(1).map((v,i)=>v[0]-r[i][0]),d=r.slice(1).map(v=>v[1]);
      report.steady={start:saved.start,viewport:[innerWidth,innerHeight,devicePixelRatio],intervalsMs:a,
         p50:quant(a,.5),p95:quant(a,.95),submitP95:quant(d,.95),frames:a.length};
      note('90 帧已记录 / 90 frames captured.')
    }
 }
});
function status(){
 report.deviceName=(document.querySelector('#fieldProbeDevice')?.value||'').trim().slice(0,90);
 report.finalDevice=gc();report.viewportEnd=[innerWidth,innerHeight,devicePixelRatio];
 report.visibleRemoteResources=performance.getEntriesByType('resource').map(e=>e.name).filter(n=>/^https?:/i.test(n)&&n!==document.URL)
   .map(n=>{try{return new URL(n).origin}catch{return 'unreadable origin'}}).filter((x,i,a)=>a.indexOf(x)===i);
 const missing=[];if(!report.deviceName)missing.push('actual device label');
 if(!report.coldInteractiveMs||report.bfcache)missing.push('fresh load');
 if(!Number.isFinite(report.firstSwitchMs.echo)||!Number.isFinite(report.firstSwitchMs.conduction))missing.push('first real switches');
 if(!report.drag)missing.push('real 3-D drag');
 if(!report.audio.on||!report.audio.offAgain||!report.audio.contextRunning)missing.push('audio toggle + context');
 if(!report.steady||report.steady.frames!==90)missing.push('steady playback');
 if(report.initialDevice?.preference!=='high'||report.initialDevice?.prep!=='demand'||report.finalDevice?.preference!=='high'||report.finalDevice?.prep!=='demand')missing.push('matching full/on-demand settings');
 if(report.errors.length)missing.push('page errors');
 if(report.visibleRemoteResources.length)missing.push('subresource origins visible');
 // A browser-only report cannot inspect all blocked requests; do not declare network isolation proved.
 return {...report,status:missing.length?'incomplete':'field_observations_captured',missing};
}
function ui(){
 if(bar)return;
 bar=document.createElement('details');bar.style.cssText='position:fixed;z-index:2147483000;right:6px;bottom:6px;max-width:min(345px,95vw);max-height:50vh;overflow:auto;background:#162637;color:#fff;border:1px solid #50b7b8;border-radius:8px;padding:5px 8px;font:12px/1.35 system-ui';
 const t=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
 bar.append(t('summary','设备 QA · Device QA ('+about.arm+')'));
 bar.append(t('p','只用于本机验收，无上传。先设高画质＋按需准备后重新加载。依次点超声及传导，拖动三维心脏、点心音开再关，然后录制 90 帧。 / Full detail + on demand, reload. Visit Echo and Conduction, drag the heart, toggle sound on/off. Then sample.'));
 const input=document.createElement('input');input.id='fieldProbeDevice';input.placeholder='实机型号 + OS / Device + OS';input.maxLength=90;input.style.width='96%';bar.append(input);
 hint=t('p','仅记录，绝不改系统音量。 / No system volume changes.');bar.append(hint);
 function button(title,go){const b=t('button',title);b.type='button';b.style.cssText='margin:3px;padding:3px 7px;font:inherit';b.onclick=go;bar.append(b)}
 button('90 帧 / frames',()=>{
   if(softBusy)return;
   try{
     // A deliberate lab action, only in the diagnostic copy. Use the public Reset
     // and play handlers; never change persistent preferences or system audio.
     const g=gc();if(g.preference!=='high'||g.prep!=='demand'){note('请先设高画质＋按需，重新载入。 / Set full + on demand and reload.');return}
     document.querySelector('#resetAll').click();document.querySelector('[data-mode="5"]').click();seekAt(.375);draw();
     const start=physics();probe={r:[],start,aborted:false};softBusy=true;bar.open=false;document.querySelector('#play').click()
   }catch(e){report.errors.push(String(e.message||e));note('启动失败 / Could not start')}
 });
 const expose=s=>{log.hidden=false;log.value=s;log.select()};
 button('JSON ↓',()=>{
   const s=JSON.stringify(status(),null,2),blob=new Blob([s],{type:'application/json'}),a=document.createElement('a');
   const u=URL.createObjectURL(blob);a.href=u;a.download='Heart-Dynamics-field-'+about.arm+'-'+Date.now()+'.json';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);expose(s);note('可保存或复制 / Save or copy.')
 });
 button('复制 / Copy',async()=>{const s=JSON.stringify(status(),null,2);try{await navigator.clipboard.writeText(s);note('已复制 / Copied.')}catch{expose(s);note('长按复制 / Select and copy.')}});
 log=document.createElement('textarea');log.hidden=true;log.readOnly=true;log.style.cssText='box-sizing:border-box;width:99%;height:60px';bar.append(log);
 document.body.append(bar)
}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',ui,{once:true});else ui();
})();
