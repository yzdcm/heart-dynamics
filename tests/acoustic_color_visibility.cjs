'use strict';
// Actual offline Edge/WebGL color scan and the production CPU mask. Empty PCM arrays
// prevent creation/playback of unrelated audio. No clinical data or rendered RF.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [base,infile,out]=process.argv.slice(2,5);if(!base||!infile)throw Error('Usage: node tests/acoustic_color_visibility.cjs baseline.html candidate.html [report.json]');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hd-window-'));
const pcm='const soundPcm=[0,1,2,3].map(tonePcm).concat([s3Sample()]);';
function mirror(f,n){const s=fs.readFileSync(f,'utf8');assert.equal(s.split(pcm).length,2);const dest=path.join(dir,n+'.html');fs.writeFileSync(dest,s.replace(pcm,'const soundPcm=Array.from({length:5},()=>new Float32Array(0));'));return pathToFileURL(dest).href}
function shader(f){return fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n').split('function createEchoRenderer(target){')[1].split('function teachingMaterial()')[0]}
assert.equal(shader(base),shader(infile),'unwindowed shader must be literal-identical');
const baseUrl=mirror(base,'old'),newUrl=mirror(infile,'new'),report={shaderUnchanged:true,entries:[path.basename(base),path.basename(infile)],windows:[],errors:[],requests:[]};
let browser;
async function main(){
 browser=await chromium.launch({executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--enable-unsafe-swiftshader','--use-angle=d3d11','--disable-background-networking']});
 report.browser=browser.version();
 const page=await browser.newPage({viewport:{width:1440,height:900},offline:true,deviceScaleFactor:1});page.setDefaultTimeout(45000);
 page.on('request',r=>report.requests.push(new URL(r.url()).protocol));page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader/i.test(m.text()))report.errors.push(m.text())});
 await page.addInitScript(()=>{localStorage.cardiacLanguage='en';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand';window.AudioContext=window.webkitAudioContext=class{constructor(){throw Error('Audio must not be enabled')}}});
 async function setup(url){await page.goto(url,{waitUntil:'load',timeout:120000});if(await page.locator('#wtSkip').isVisible())await page.locator('#wtSkip').click();await page.evaluate(()=>{setRunning(false);$('resetAll').click();setRunning(false);$('replayCase').click();setRunning(false);seekAt(.25)});await page.locator('[data-mode="4"]').click();await page.waitForFunction('us.ready&&beam.hit&&us.slice==="a4"');await page.evaluate(()=>{setRunning(false);seekAt(.25);draw()})}
 function render(color){
  const f=frame(state.clock,tm);
  us.color=color;paintColorMask(f);us.render(f);
  const gl=$('scan').getContext('webgl2'),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);if(gl.isContextLost()||gl.getError())throw Error('WebGL scan error');
  return {p,w,h}
 }
 const grab=async()=>{const hashInput=await page.evaluate(()=>{const f=frame(state.clock,tm);us.color=1;paintColorMask(f);us.render(f);return $('scan').toDataURL()});return crypto.createHash('sha256').update(hashInput).digest('hex')};
 // Compare the same acquisition, whether the previous release defaulted to ON or OFF.
 await setup(baseUrl);await page.evaluate(()=>{setAcousticWindow(false);draw()});const old=await grab();await setup(newUrl);
 assert.ok(await page.evaluate(()=>acousticWindow.enabled&&$('windowLessonToggle').checked&&!$('windowLessonTag').hidden),'new session must default to window on');
 await page.evaluate(()=>{setAcousticWindow(false);draw()});const unwindowed=await grab();report.unwindowedHashes={old,unwindowed};assert.equal(old,unwindowed,'default pixels differ');
 const hemo=await page.evaluate(()=>JSON.stringify([tm.hemo,bodySim.start,tm.data.av.slice(0,25)]));
 async function mode(on){await page.evaluate(on=>{setAcousticWindow(on);draw()},on)}
 await mode(true);
 assert.ok(await page.locator('[data-color="1"]').isEnabled());await page.locator('[data-color="0"]').click();await page.locator('[data-color="1"]').click();assert.ok(await page.locator('#barScale').isVisible());
 // Pixel verification with actual drawn flow, not injected or fake mask data.
 const pixelFn=new Function('return ('+function(){
  const f=frame(state.clock,tm);
  function sample(color){
   us.color=color;paintColorMask(f);us.render(f);
   const gl=$('scan').getContext('webgl2'),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);if(gl.isContextLost()||gl.getError())throw Error('WebGL scan error');return {p,w,h}
  }
  const a=sample(0),b=sample(1),mask=acousticRayMap().bytes,counts={coloredClear:0,coloredBlocked:0,maskedPixels:0,clearPixels:0,delta:0,rayAgreements:0,nearClear:0,farBlocked:0};
  for(let yb=0;yb<a.h;yb+=2)for(let xb=0;xb<a.w;xb+=2){
   const x=(xb+.5)/a.w*660-330,y=(1-(yb+.5)/a.h)*466,rad=Math.hypot(x,y),ang=Math.atan2(x,Math.max(1,y));
   if(rad<19||rad>454||Math.abs(ang)>.791)continue;
   const s=(ang/(2*.792)+.5)*WINDOW_RAYS,j=Math.min(WINDOW_RAYS-1,Math.floor(s))*4,cm=beam.depth*rad/455;
   // Leave numerical-precision-only mask texel and blocker boundary pixels out
   // of the assertion, not the visible interior of any ray.
   if(Math.abs(s-Math.round(s))<.005||(mask[j+1]||mask[j+2])&&Math.abs(cm-mask[j]*WINDOW_CM/255)<.015)continue;
   const q=acousticQuality(x,y),i=4*(yb*a.w+xb),diff=Math.max(...[0,1,2].map(k=>Math.abs(a.p[i+k]-b.p[i+k])));
   if(q===0){counts.maskedPixels++;if(diff>0)counts.coloredBlocked++}
   else{counts.clearPixels++;if(diff>0){counts.coloredClear++;counts.delta+=diff}}
  }
  for(let i=0;i<WINDOW_RAYS;i++){
   const ang=((i+.5)/WINDOW_RAYS*2-1)*beam.angle,ray=beam.d.clone().multiplyScalar(Math.cos(ang)).addScaledVector(beam.u,Math.sin(ang));
   for(const cm of [beam.depth*.07,beam.depth*.32,beam.depth*.66,beam.depth*.92]){
    const x=455*cm/beam.depth*Math.sin(ang),y=455*cm/beam.depth*Math.cos(ang),p=beamPoint(x,y),q=acousticQuality(x,y);
    if(Math.abs(q-acousticQualityAt(p))>1e-10||Math.abs(q-acousticQualityRay(ray,cm))>1e-10)throw Error('CPU space/ray quality divergence');
    counts.rayAgreements++;
   }
   const j=i*4,block=mask[j]*WINDOW_CM/255;
   if(mask[j+3]&&(mask[j+1]||mask[j+2])){
    const min=18*beam.depth/455,near=(min+block)/2,far=(beam.depth+block)/2;
    if(block>min&&near<block&&acousticQualityRay(ray,near)>0)counts.nearClear++;
    if(block<beam.depth&&acousticQualityRay(ray,far)===0)counts.farBlocked++;
   }
  }
  const m=acousticRayMap();return {...counts,ribs:m.ribs,lungs:m.lungs,gaps:m.gaps,depth:beam.depth,window:us.slice,unit:beam.unit,freq:acousticWindow.mhz}
 }.toString()+')')();
 const first=await page.evaluate(pixelFn);assert.equal(first.coloredBlocked,0);report.a4Initial=first;
 // All six acoustic-window classes, two physiologic phases each.
 const selections=await page.evaluate(()=>Array.from({length:6},(_,i)=>slices.find(v=>v.win===i).key));
 let clear=0;
 for(const key of selections){
  await page.evaluate(key=>{choosePlane(key);seekAt(.25);draw()},key);const sys=await page.evaluate(pixelFn);
  await page.evaluate(()=>{seekAt(.78);draw()});const dia=await page.evaluate(pixelFn);
  for(const v of [sys,dia]){assert.equal(v.coloredBlocked,0,JSON.stringify(v));assert.equal(v.rayAgreements,1536);clear+=v.coloredClear}
  report.windows.push({key,sys,dia});
 }
 assert.ok(clear>0,'no actual colored echo survived across the six classes');
 await page.evaluate(()=>{choosePlane('a4');seekAt(.25);draw()});const poseBase=await page.evaluate(pixelFn);
 await page.evaluate(()=>{beam.adj[3]=1.6;syncBeam();draw()});report.translation=await page.evaluate(pixelFn);
 await page.evaluate(()=>{loadBeam('a4');beam.adj[2]=22;syncBeam();draw()});report.rotation=await page.evaluate(pixelFn);
 for(const v of [report.translation,report.rotation])assert.equal(v.coloredBlocked,0);
 await page.evaluate(()=>{loadBeam('a4');beam.adj[4]=5;syncBeam();draw()});report.noContact=await page.evaluate(pixelFn);assert.equal(report.noContact.gaps,384);assert.equal(report.noContact.coloredClear,0);assert.equal(report.noContact.coloredBlocked,0);
 await page.evaluate(()=>{loadBeam('a4');beam.depth=24;syncBeam();draw()});report.deeper=await page.evaluate(pixelFn);assert.equal(report.deeper.coloredBlocked,0);
 // CW must not acquire a synthetic range gate when B-mode depth changes.
 report.cwDepthIndependence=await page.evaluate(()=>{
  loadBeam('a4');const sample=()=>Array.from({length:WINDOW_RAYS},(_,i)=>{
   const a=((i+.5)/WINDOW_RAYS*2-1)*beam.angle,ray=beam.d.clone().multiplyScalar(Math.cos(a)).addScaledVector(beam.u,Math.sin(a));
   return [acousticContinuousQualityRay(ray,20),acousticQualityRay(ray,20)]
  });
  beam.depth=12;syncBeam();const shallow=sample();beam.depth=24;syncBeam();const deep=sample();
  return {continuousUnchanged:shallow.every((v,i)=>Math.abs(v[0]-deep[i][0])<1e-12),clearBeyondShallowDisplay:shallow.filter(v=>v[0]>0&&v[1]===0).length}
 });
 assert.ok(report.cwDepthIndependence.continuousUnchanged&&report.cwDepthIndependence.clearBeyondShallowDisplay>0);
 await page.evaluate(()=>{loadBeam('a4');$('windowMHz').value='2';$('windowMHz').dispatchEvent(new Event('change'));draw()});report.freq2=await page.evaluate(pixelFn);
 await page.evaluate(()=>{$('windowMHz').value='5';$('windowMHz').dispatchEvent(new Event('change'));draw()});report.freq5=await page.evaluate(pixelFn);
 assert.equal(report.freq2.coloredBlocked,0);assert.equal(report.freq5.coloredBlocked,0);assert.ok(report.freq2.delta>report.freq5.delta);
 await page.evaluate(()=>{loadBeam('a4');$('windowMHz').value='3';$('windowMHz').dispatchEvent(new Event('change'));draw()});
 await mode(false);report.restoredHash=await grab();assert.equal(report.restoredHash,unwindowed,'toggle failed to restore exact original pixels');
 const after=await page.evaluate(()=>JSON.stringify([tm.hemo,bodySim.start,tm.data.av.slice(0,25)]));assert.equal(hemo,after,'underlying solver state changed during scan controls');
 await page.evaluate(()=>{$('resetAll').click();setRunning(false);draw()});assert.ok(await page.evaluate(()=>acousticWindow.enabled&&acousticWindow.mhz===3&&$('windowLessonToggle').checked),'global reset must restore window on');
 assert.equal(report.errors.length,0,report.errors.join(';'));assert.ok(!report.requests.some(p=>/^https?:/.test(p)));
 console.log(JSON.stringify({browser:report.browser,unwindowed:old,restored:report.restoredHash,windows:report.windows.map(v=>[v.key,v.sys.coloredClear,v.dia.coloredClear,v.sys.coloredBlocked,v.sys.ribs,v.sys.lungs]),frequency:[report.freq2.delta,report.freq5.delta],noContact:report.noContact}));
 if(out)fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log('PASS real Edge acoustic color visibility')
}
main().catch(e=>{console.error(e);console.error(JSON.stringify(report).slice(0,3000));process.exitCode=1}).finally(async()=>{if(browser)await browser.close();for(const name of ['old.html','new.html'])fs.rmSync(path.join(dir,name),{force:true});fs.rmdirSync(dir)});
