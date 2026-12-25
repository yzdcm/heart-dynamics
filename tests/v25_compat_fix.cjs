
'use strict';
// Browser/interaction gate for K03/N05/N06/N07 and N01 metadata presentation.
// node tests/v25_compat_fix.cjs ENTRY.html [--final]
// --final requires actual timing() reference metadata from the N01 integration.
// Otherwise status-bearing fixture wrappers test the renderer's contract only.
// Never creates audio: the temporary local test copy substitutes empty PCM arrays,
// and both AudioContext constructors are disabled. The original input is never edited.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os');
const {pathToFileURL}=require('url'),{chromium}=require('playwright'),A=require('node:assert/strict');
const input=path.resolve(process.argv[2]),final=process.argv.includes('--final'),data=fs.readFileSync(input);
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),preHash=sha(data);
const pcm='const soundPcm=[0,1,2,3].map(tonePcm).concat([s3Sample()]);';
const text=data.toString('utf8');A.equal(text.split(pcm).length,2);
const temp=path.join(os.tmpdir(),'hd-ui-'+process.pid+'-'+Date.now()+'.html');
fs.writeFileSync(temp,text.replace(pcm,'const soundPcm=Array.from({length:5},()=>new Float32Array(0));'));
const report={input,preHash,final,pcm:'disabled, no sound generation or playback',checks:{}};
(async()=>{
 let b;
 try{
 b=await chromium.launch({executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader','--use-angle=d3d11']});
 const q=await b.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1,offline:true});
 const errors=[],schemes=new Set();
 q.on('pageerror',e=>errors.push(e.stack));q.on('request',r=>schemes.add(new URL(r.url()).protocol));q.setDefaultTimeout(10000);
 await q.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined;localStorage.cardiacLanguage='en';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand'});
 await q.goto(pathToFileURL(temp).href,{waitUntil:'load',timeout:90000});
 const v=s=>q.evaluate(s),click=async s=>{
  const el=q.locator(s.startsWith('#')||s.startsWith('[')?s:'#'+s).first();
  if(await el.evaluate(e=>!!e.closest('#moreMonitors:not([open]) #monitorChoices')))await q.locator('#monitorMoreToggle').click();
  await el.click();
 },stop=()=>v('setRunning(false);draw()');
 const reset=()=>v("$('resetAll').click();setRunning(false);draw()");
 const check=(name,x)=>{report.checks[name]=x;console.log(name,JSON.stringify(x));};
 await stop();check('browser',{browser:b.version(),source:preHash,fileScheme:q.url().startsWith('file:'),navigator:await v('navigator.userAgent')});
 // EC navigation must leave the physiological state unchanged; Wiggers must yield back to EC.
 const modes=[];
 for(const mode of [0,1,2,3,4,5]){
   await v("switchMode("+mode+");setRunning(false);draw()");
   const before=await v("JSON.stringify([state.clock,state.panel,bodySim.start.sec,bodySim.start.z,rxList()])");
   const prev=await v("state.panel");await click('ecToggle');A.equal(await v('state.panel'),8);
   await click('wigToggle');A.equal(await v('state.panel'),6);
   await click('wigToggle');A.equal(await v('state.panel'),8);
   await click('ecToggle');A.equal(await v('state.panel'),prev);
   A.equal(await v("JSON.stringify([state.clock,state.panel,bodySim.start.sec,bodySim.start.z,rxList()])"),before);
   modes.push({mode,previous:prev,back:await v('state.panel')})
 }check('sixModuleNavigation',modes);
 await reset();await click('ecToggle');await stop();
 // Actual stable fixed-rate model beats; do not overwrite the APD or simulate a false capture.
 const apds=[];
 for(const rate of [80,160]){
  await v("changeBodyMode(false);bodySim.hand.bpm="+rate+";bodySim.hand.lock=true;bodySim.vent=false;inputBody();advanceBody();advanceBody();setRunning(false);draw()");
  await q.waitForFunction('ecUI.layout?.m===tm');
  const ap=await v("(()=>{const el=$('ecSummary').firstElementChild,c=tm.ec;return {hr:tm.hr,apd:c.apd,up:c.upstrokeTime,capture:c.capture,rr:tm.rr,t:frame(state.clock,tm).t,disabled:el.disabled,text:el.innerText,aria:el.getAttribute('aria-label')}})()");
  const card=q.locator('#ecSummary button').first();
  if(ap.capture&&Number.isFinite(ap.apd)&&ap.up+ap.apd<ap.rr){
    A.equal(ap.disabled,false);
    await card.click();A.ok(Math.abs(await v('frame(state.clock,tm).t')-(ap.up+ap.apd))<1e-5,'wrong APD endpoint');
  }else{
    A.equal(ap.disabled,true);A.match(ap.text,/Incomplete|No AP|—/);
    const r=await card.boundingBox();await q.mouse.click(r.x+r.width/2,r.y+r.height/2);
    A.equal(await v('frame(state.clock,tm).t'),ap.t,'disabled APD must not seek');
  }
  apds.push(ap)
 }check('apd',apds);
 // Recreate the observed rapid real-input sequence, not a synthetic null assignment.
 await reset();await click('ecToggle');await stop();
 await v(`(()=>{window.__trace=[];const g=$('ecReadout'),k=g.onkeydown,p=g.onpointerdown;
 g.onkeydown=e=>{const empty=ecUI.layout===null,t=frame(state.clock,tm).t;k.call(g,e);const d=ecUI.layout,after=frame(state.clock,tm).t;__trace.push(['key',e.isTrusted,empty,t,after,d?.m===tm,d?.lo,d?.hi,e.key])};
 g.onpointerdown=e=>{const empty=ecUI.layout===null,t=frame(state.clock,tm).t;p.call(g,e);const d=ecUI.layout;__trace.push(['pointer',e.isTrusted,empty,t,frame(state.clock,tm).t,d?.m===tm])};
 for(const b of all('[data-ec]'))b.addEventListener('click',e=>__trace.push(['tab',e.isTrusted,ecUI.layout===null,b.dataset.ec]))})()`);
 const cdp=await q.context().newCDPSession(q);await cdp.send('Emulation.setCPUThrottlingRate',{rate:3});
 try{
 const graph=await q.locator('#ecReadout').boundingBox();
 for(let i=0;i<12;i++){
  const tab=await q.locator('[data-ec="'+(i%2)+'"]').boundingBox();
  const x=tab.x+tab.width/2,y=tab.y+tab.height/2,gx=graph.x+graph.width*.55,gy=graph.y+graph.height*.55;
  const mouse=(type,x,y,buttons)=>cdp.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons,clickCount:1});
  await mouse('mousePressed',x,y,1);
  await Promise.all([mouse('mouseReleased',x,y,0),mouse('mousePressed',gx,gy,1),mouse('mouseReleased',gx,gy,0),
    cdp.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39,nativeVirtualKeyCode:39}),
    cdp.send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39,nativeVirtualKeyCode:39})]);
  await q.waitForTimeout(80);
 }
 }finally{await cdp.send('Emulation.setCPUThrottlingRate',{rate:1})}
 const trace=await v('__trace'),keys=trace.filter(e=>e[0]==='key'),pointers=trace.filter(e=>e[0]==='pointer');
 A.equal(keys.length,12);A.equal(pointers.length,12);A.ok(pointers.some(e=>e[2]),'race window not exercised');
 A.ok([...keys,...pointers].every(e=>e[1]&&e[5]),'trusted input did not recover current layout');
 for(const [,trusted,empty,t,after,ready,lo,hi,key] of keys)A.ok(Math.abs(after-Math.min(t+2,hi))<1e-4,'lost right-key time step');
 check('trustedRace',{keys:keys.length,pointers:pointers.length,emptyLayoutPointer:pointers.filter(e=>e[2]).length,emptyLayoutKeys:keys.filter(e=>e[2]).length,trace});
 // Schema gate for isolated UI branch. The final integrated check must instead use
 // the actual timing() producer. No scientific claim is made from fixture statuses.
 await reset();await v('switchMode(3);setRunning(false);draw()');
 if(!final)await v(`(()=>{const actual=timing;window.__referenceFixture='all';timing=controls=>{const m=actual(controls),ok=__referenceFixture==='all'||(__referenceFixture==='noBase'?controls.sym!==0||controls.vagus!==0:controls.sym!==1);return {...m,referenceStatus:{converged:ok,reason:ok?null:'cell-unsettled'}}}})()`);
 const rows=[];
 for(const hr of [40,80,160]){
  await v("changeBodyMode(false);bodySim.hand.lock=true;bodySim.hand.bpm="+hr+";inputBody();setRunning(false);draw()");
  const r=await v(`(()=>{compareTable();const get=(sym,vagus,bias=0)=>timing({...state,bpm:tm.hr,sym,vagus,bias,lock:true,breath:false,mechanicsMode:bodySim.mechanicsMode??0,adultVariant:adultVariantKey(bodySim.adultVariant)}),ms0=[get(0,0),get(1,0),get(0,1),get(tm.rx?.sympathetic??state.sym,tm.rx?.vagal??state.vagus,state.bias)];
 return {hr:tm.hr,table:all('#comparisonTable tbody tr').map(r=>Array.from(r.cells,c=>c.innerText)),models:ms0.map(m=>({status:m.referenceStatus,lv:m.lvStrength,rv:m.rvStrength,atr:m.atrStrength})),title:$('compareTitle').innerText,live:Array.from($('strengths').children,x=>({text:x.innerText,color:x.querySelector('strong').className}))}})()`);
  for(let j=0;j<3;j++)for(let col=0;col<4;col++){
    const key=['atr','lv','rv'][j],base=r.models[0],m=r.models[col],ok=base.status?.converged&&m.status?.converged&&base[key]>0&&Number.isFinite(m[key]);
    A.equal(r.table[j+3][col+1],ok?Math.round(100*m[key]/base[key])+'%':'—');
    if(!m.status?.converged)A.ok(r.table.every(x=>x[col+1]==='—'));
  }
  A.equal(r.live.filter(x=>/peak active stress/.test(x.text)).length,2);
  A.ok(r.live.filter(x=>/peak active stress/.test(x.text)).every(x=>/kPa/.test(x.text)&&x.color===''));
  rows.push(r);
 }check('matchedGain',{fixture:!final,rows});
 if(!final){
   // Deliberately withheld column and deliberately withheld reference-base status.
   const absent=[];
   for(const mode of ['one','noBase']){
     const a=await v("(()=>{__referenceFixture='"+mode+"';compareTable();return {title:$('compareTitle').innerText,rows:all('#comparisonTable tbody tr').map(r=>Array.from(r.cells,c=>c.innerText))}})()");
     A.match(a.title,/cell unsettled/);
     A.ok(a.rows.every(x=>x[mode==='one'?2:1]==='—'));
     if(mode==='noBase')A.ok(a.rows.slice(3,6).every(x=>x.slice(1).every(v=>v==='—')));
     absent.push({mode,...a})
   }
   check('unsettledFixture',absent);
 }
 // Reference overlays are explicitly withheld if the producer marks a reference
 // unverified; reset fixture state afterwards and do not alter the source.
 const display=await v(`(()=>{const original=bodySim.rest,old=bodySim.pv,rows=[];for(const ok of [false,true]){bodySim.rest={...original,referenceStatus:{converged:ok,reason:ok?null:'cell-unsettled'}};bodySim.pv=1;setPVGuide();renderFeedback(tm);
 let strokes=0;const g={save(){},beginPath(){},rect(){},clip(){},setLineDash(){},lineTo(){},closePath(){},stroke(){strokes++},restore(){}};
 drawPVGuide(g,tm,0,'lv',x=>x,y=>y,0,100,0,100);rows.push({ok,n:strokes,pv:$('pvGuide').textContent,feedback:($('feedbackPane').innerText||'')})}bodySim.rest=original;bodySim.pv=old;setPVGuide();return rows})()`);
 A.equal(display[0].n,0);A.equal(display[1].n,1);A.match(display[0].pv,/unverified/i);check('referenceOverlay',display);
 // Keep narrow/mobile cards functional even when APD is incomplete.
 await reset();await click('ecToggle');await stop();await v("changeBodyMode(false);bodySim.hand.lock=true;bodySim.hand.bpm=160;bodySim.vent=false;inputBody();advanceBody();advanceBody();setRunning(false);draw()");
 const widths=[];
 for(const [width,height] of [[1366,768],[390,844],[320,568]]){
  await q.setViewportSize({width,height});await v('resize();draw()');
  for(const en of [true,false]){
   await v('changeLanguage('+en+');draw()');
   const z=await v("(()=>{const a=$('ecLab'),card=$('ecSummary').firstElementChild,r=$('ecReadout').getBoundingClientRect();return {lang:document.documentElement.lang,w:innerWidth,docOver:document.documentElement.scrollWidth-innerWidth,panelOver:a.scrollWidth-a.clientWidth,cardOver:card.scrollWidth-card.clientWidth,graphW:r.width,graphH:r.height,text:card.innerText}})()");
   A.ok(z.docOver<=1&&z.panelOver<=1&&z.cardOver<=1,'layout overflow '+JSON.stringify(z));
   widths.push(z)
  }
 }
 check('widths',widths);A.equal(errors.length,0,errors.join('\n'));
 A.ok([...schemes].every(s=>s==='file:'||s==='blob:'));report.checks.requests=[...schemes];report.checks.pageErrors=errors;
 }finally{if(b)await b.close();fs.unlinkSync(temp);A.equal(sha(fs.readFileSync(input)),preHash);const i=process.argv.indexOf('--report');if(i>=0)fs.writeFileSync(process.argv[i+1],JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))}
})().catch(e=>{console.error(e);process.exitCode=1});
