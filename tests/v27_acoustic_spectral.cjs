'use strict';
// Real offline Edge + numerical fixtures; never enable sound. The second
// argument is the exact released V2.7 entry for clear-window comparisons.
// node tests/v27_acoustic_spectral.cjs CANDIDATE.html V2.7.html OUTPUT.json
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]),baseline=path.resolve(process.argv[3]),out=process.argv[4],report={cases:{},errors:[],requests:[]};
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const record=(k,v)=>{report.cases[k]=v;console.log(k,JSON.stringify(v))};
(async()=>{
 let browser;
 try{
 browser=await chromium.launch({headless:true,executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--disable-background-networking','--mute-audio','--enable-unsafe-swiftshader','--use-angle=d3d11']});
 report.browser=browser.version();
 async function setup(entry){
   const context=await browser.newContext({viewport:{width:1280,height:850},offline:true,deviceScaleFactor:1,serviceWorkers:'block'});
   await context.addInitScript(()=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='en';localStorage.cardiacPrepPolicy='demand';window.AudioContext=window.webkitAudioContext=undefined});
   const p=await context.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>report.errors.push(String(e)));p.on('request',r=>report.requests.push(new URL(r.url()).protocol));
   await p.goto(pathToFileURL(entry).href+'#a4',{waitUntil:'load',timeout:120000});
   if(await p.evaluate(()=>state.run))await p.locator('#play').click();
   if(await p.evaluate(()=>state.mode)!==4)await p.locator('[data-mode="4"]').click();
   await p.waitForFunction(()=>us.ready&&beam.hit&&state.mode===4);
   const btn=s=>p.locator(s).first();
   const flush=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const prefs=async()=>{await btn('#hdEchoShortcut').click();await btn('#hdPreferences[open]').waitFor({state:'visible'})};
   async function wave(k){await prefs();await btn('#hdEchoTrace').selectOption(String(k));await btn('#hdCloseSettings').click();await flush();A.equal(await p.evaluate(()=>us.wave),k)}
   async function window(on){await prefs();await btn('#hdWindowEnabled').setChecked(on);await btn('#hdCloseSettings').click();await flush();A.equal(await p.evaluate(()=>acousticWindow.enabled),on)}
   async function windowMHz(n){await prefs();await btn('#windowLessonOpen').click();await btn('#windowMHz').selectOption(String(n));await btn('#windowLessonClose').click();await btn('#hdCloseSettings').click();await flush()}
   async function lab(name,val){await prefs();await btn('#dopplerLabOpen').click();await btn('#'+name).selectOption(String(val));await btn('#dopplerLabClose').click();await btn('#hdCloseSettings').click();await flush()}
   async function plane(key){const loc=btn('[data-quick="'+key+'"]');A.ok(await loc.count());await loc.click();await flush();A.equal(await p.evaluate(()=>us.slice),key)}
   const ev=(...a)=>p.evaluate(...a);
   const fixed=()=>ev(()=>{setRunning(false);seekAt(.375);draw()});
   // Startup normally plays: a slow first UI click can land on a different
   // respiratory beat between arms. Match both the phase AND the prior body
   // history before comparing representations. Still use normal commit/solve.
   await ev(()=>{setRunning(false);startExperiment(true);state.clock=0;recalc();
    for(let i=0;i<4;i++)advanceBodyClock(tm.rr);seekAt(.375);draw()});
   return {p,context,btn,ev,wave,window,windowMHz,lab,plane,flush,fixed}
 }
 async function fingerprint(q){
   const res={};
   await q.plane('a4');await q.fixed();
   await q.wave(0);
   res.pw=hash(await q.ev(()=>{const d=spectrumData(frame(state.clock,tm));return [Array.from(d.v),Array.from(d.raw),d.pair,d.vti,d.peak,d.status,d.limit]}));
   await q.wave(1);res.q=hash(await q.ev(()=>{const d=spectrumData(frame(state.clock,tm));return [Array.from(d.v),Array.from(d.raw),d.pair,d.vti,d.peak,d.status]}));
   await q.wave(3);res.cw=hash(await q.ev(()=>cwData(tm).v.map(a=>Array.from(a))));
   await q.wave(4);res.tdi=hash(await q.ev(()=>{const d=tdiData(tm);return [Array.from(d.v[0]),d.peaks]}));
   await q.wave(2);await q.fixed();res.m=hash(await q.ev(()=>[us.mscan.current.img.toDataURL(),Array.from(us.mscan.current.filled),us.mscan.current.rr]));
   return res
 }
 // Previous canonical release: explicitly match the clear acquisition.
 const old=await setup(baseline);if(await old.ev(()=>acousticWindow.enabled))await old.window(false);
 const anchor=q=>q.ev(()=>({seq:tm.seq,sec:bodySim.start.sec,hr:tm.hr,rr:tm.rr,ec:Array.from(tm.ec.end),z:tm.endZ}));
 const oldAnchor=await anchor(old);const original=await fingerprint(old);await old.context.close();
 const q=await setup(file),{p,btn,ev,wave,window,windowMHz,lab,plane,flush,fixed}=q;
 const newAnchor=await anchor(q);A.deepEqual(newAnchor,oldAnchor,'resting inputs/beat do not match');
 record('matchedState',{seq:newAnchor.seq,hr:newAnchor.hr,sec:newAnchor.sec,sha256:hash(newAnchor)});
 A.equal(await ev(()=>acousticWindow.enabled),true,'default window enabled');
 A.equal(await btn('#windowLessonTag').isVisible(),true);
 const initial=await ev(()=>{const d=spectrumData(frame(state.clock,tm));return {v:Array.from(d.v),any:d.any,partial:d.partial,quality:us.gateQuality,pair:d.pair,raw:Array.from(d.raw),flow:frame(state.clock,tm).p}});
 A.ok(initial.any&&initial.quality>0&&initial.v.some(Number.isFinite));record('defaultPW',{quality:initial.quality,partial:initial.partial,pair:initial.pair});
 // Finite, observable velocity is unchanged by a dimmer return.
 await window(false);const clear=await ev(()=>Array.from(spectrumData(frame(state.clock,tm)).v));
 A.equal(initial.v.length,clear.length);A.ok(initial.v.every((x,i)=>!Number.isFinite(x)||Object.is(x,clear[i])));
 const candidate=await fingerprint(q);A.deepEqual(candidate,original,'clear path changed');
 record('offParity',{old:original,new:candidate});
 await plane('a4');await wave(0);await fixed();await window(true);
 await lab('pwPRF','500');
 const alias=await ev(()=>{const d=spectrumData(frame(state.clock,tm));return {limit:d.limit,aliased:d.aliased,peak:d.peak,pair:d.pair,vti:d.vti,valid:Array.from(d.v).filter(Number.isFinite).length,min:d.min,max:d.max}});
 A.ok(alias.aliased&&alias.valid>0&&alias.peak===-1&&alias.pair===null&&alias.vti===null&&alias.min>=-alias.limit&&alias.max<alias.limit);
 record('windowAliasing',alias);await lab('pwPRF','0');
 // Q is not an acoustic acquisition; it must not depend on window state.
 await wave(1);const q0=await ev(()=>Array.from(spectrumData(frame(state.clock,tm)).v));await window(false);const q1=await ev(()=>Array.from(spectrumData(frame(state.clock,tm)).v));A.deepEqual(q0,q1);await window(true);record('solverQ',{length:q0.length,sha256:hash(q0)});
 // The current ray map must offer both shadows and useful returns.
 const rays=await ev(()=>{const m=acousticRayMap(),good=[],bad=[];for(let j=0;j<WINDOW_RAYS;j++){const a=((j+.5)*2/WINDOW_RAYS-1)*beam.angle,x=340*Math.sin(a),y=340*Math.cos(a),r=acousticQuality(x,y);(r>0?good:bad).push(r)}return {good:good.length,bad:bad.length}});
 A.ok(rays.good>0&&rays.bad>0);record('rays',rays);
 // Find a deliberately shadowed, yet geometrically valid, sample. A small
 // deterministic numerical probe chooses test poses; real sliders reproduce
 // the chosen cases below (no alteration of the solver or window map).
 const blocked=await ev(()=>{
   const found={},i0=Math.min(tm.n-1,Math.round(.375*tm.rr/tm.dt));
   for(const i of [4,3,5,1,2,0]){
    const lim=adjustments[i][2];
    for(const sign of [1,-1])for(const factor of [.125,.25,.5,1]){
     beam.adj.fill(0);setAdjust(i,sign*lim*factor);syncBeam();
     const pos=beam.adj[i];
     for(let g=0;g<4;g++){
      const cur=recordedGate(tm,i0,g);
      if(cur.point&&!cur.quality&&!found.pw)found.pw={i,pos,g}
     }
     for(let side=0;side<2;side++){
      $('tdiSide').value=String(side);
      const cur=tdiGeometry(...dopplerPose(tm,i0));
      if(cur.point&&!cur.quality&&!found.tdi)found.tdi={i,pos,side}
     }
     if(found.pw&&found.tdi)break
    }
    if(found.pw&&found.tdi)break
   }
   beam.adj.fill(0);syncBeam();return found
 });
 A.ok(blocked.pw&&blocked.tdi,JSON.stringify(blocked));record('blockedFixtures',blocked);
 async function apply(x){await btn('#resetProbe').click();await btn('[data-adjust="'+Math.floor(x.i/3)+'"]').click();await btn('#adj'+x.i).fill(String(x.pos));await flush();A.equal(await ev(i=>beam.adj[i],x.i),x.pos);await fixed()}
 await wave(0);await apply(blocked.pw);
 // Select geometric gate (buttons remain usable even in a shadow).
 await btn('[data-gate="'+blocked.pw.g+'"]').click();await fixed();
 const pwBlocked=await ev(()=>{const d=spectrumData(frame(state.clock,tm));return {geometry:!!us.gatePoint,quality:us.gateQuality,partial:d.partial,pair:d.pair,vti:d.vti,peak:d.peak,value:$('dopnow').innerText,info:$('dopinfo').innerText,missing:Array.from(d.v).filter(x=>!Number.isFinite(x)).length}});
 A.ok(pwBlocked.geometry&&!pwBlocked.quality&&pwBlocked.partial&&pwBlocked.missing>0&&pwBlocked.value.startsWith('—')&&pwBlocked.pair===null&&pwBlocked.vti===null&&pwBlocked.peak===-1);
 record('blockedPW',pwBlocked);
 await window(false);A.ok(await ev(()=>Number.isFinite(spectrumData(frame(state.clock,tm)).sample(frame(state.clock,tm).t))));await window(true);
 await wave(4);await apply(blocked.tdi);await lab('tdiSide',blocked.tdi.side);await fixed();
 const td=await ev(()=>{const d=tdiData(tm),g=tdiGeometry(shapeU.value,toneU.value);return {geometry:!!g.point,quality:g.quality,partial:d.partial,value:$('dopnow').innerText,info:$('dopinfo').innerText,missing:Array.from(d.v[0]).filter(x=>!Number.isFinite(x)).length}});
 A.ok(td.geometry&&!td.quality&&td.partial&&td.missing>0&&td.value.startsWith('—'));record('blockedTDI',td);
 // CW is continuous, not range gated by the B-mode display selector.
 // A4 at 5 MHz and +14° has both near returns and distal contributors
 // below the illustrative attenuation floor (not an image-depth crop).
 await plane('a4');await wave(3);await windowMHz(5);await fixed();
 const angle=14;await btn('#mAngle').fill(String(angle));await flush();await fixed();
 let cw=await ev(()=>{const d=cwData(tm);return {v:d.v.map(v=>Array.from(v)),partial:d.partial,lost:Array.from(d.lost).reduce((x,y)=>x+y,0),value:$('dopnow').innerText,info:$('dopinfo').innerText}});
 A.ok(cw.partial&&cw.lost>0&&cw.v.some(v=>v.some(Number.isFinite))&&cw.value.startsWith('—'));
 const depth=await btn('#dpx').inputValue(),depths=await btn('#dpx').locator('option').evaluateAll(a=>a.map(e=>e.value));
 await btn('#dpx').selectOption(depths.find(x=>x!==depth));await flush();
 const deep=await ev(()=>cwData(tm).v.map(v=>Array.from(v)));
 A.deepEqual(deep,cw.v,'B-image display depth must not gate CW');
 record('partialCW',{angle,depthBefore:depth,depthAfter:await btn('#dpx').inputValue(),lost:cw.lost,visible:cw.v.reduce((n,x)=>n+x.filter(Number.isFinite).length,0),readout:cw.value,info:cw.info,hash:hash(cw.v)});
 // M: choose a line with positive echoes proximal to an actual shadow.
 await plane('a4');await wave(2);await windowMHz(3);await fixed();
 const ma=await ev(()=>{const before=us.angle;let best;for(let a=-38;a<=38;a++){us.angle=a;const m=mWindowMask(258);if(m.clear>12&&m.clear<220){best=a;break}}us.angle=before;return best});
 A.notEqual(ma,undefined,'no partially blocked M line');await btn('#mAngle').fill(String(ma));await flush();await fixed();
 async function mAtGain(g){await btn('#gain').fill(String(g));await flush();await fixed();return ev(()=>{const m=us.mscan,c=m.current,alpha=m.window.c.getContext('2d').getImageData(0,0,1,m.window.h).data;
   let y=m.window.h-1;while(y>0&&alpha[y*4+3]!==255)y--;const px=Array.from(c.ctx.getImageData(c.last.i,Math.max(0,y-2),1,1).data);
   return {angle:us.angle,key:m.key,clear:m.window.clear,depthRows:m.window.h,blockedRow:y,pixel:Array.from(c.ctx.getImageData(c.last.i,y,1,1).data),adjacent:px,count:c.count,previous:!!m.previous,info:$('dopinfo').innerText}})}
 const m0=await mAtGain(55),m1=await mAtGain(155);
 A.ok(m0.clear>0&&m0.clear<m0.depthRows&&m0.blockedRow>25);A.deepEqual(m0.pixel,[0,0,0,255]);A.deepEqual(m1.pixel,m0.pixel);
 await windowMHz(5);await fixed();const m2=await ev(()=>({key:us.mscan.key,previous:!!us.mscan.previous,count:us.mscan.current.count,clear:us.mscan.window.clear}));A.notEqual(m2.key,m1.key);A.equal(m2.previous,false);A.ok(m2.count<=1);
 record('partialM',{lowGain:m0,highGain:m1,frequencyReset:m2});
 await window(false);await fixed();A.equal(await ev(()=>us.mscan.window),null);
 await btn('#resetAll').click();await flush();A.equal(await ev(()=>acousticWindow.enabled),true);
 A.equal(await ev(()=>sound.enabled),false);
 await q.context.close();
 A.deepEqual(report.errors,[]);A.ok(report.requests.every(p=>['file:','blob:','data:'].includes(p)));report.status='pass';
 }catch(e){report.status='failed';report.errors.push(String(e.stack||e));console.error(e);process.exitCode=1}
 finally{if(browser)await browser.close();if(out)fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(report.status)}
})();
