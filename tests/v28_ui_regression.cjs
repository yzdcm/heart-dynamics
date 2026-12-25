'use strict';
// Public UI regression against the built standalone file. No server, accounts, patient data or outbound network.
// NODE_PATH=<Playwright modules> node tests/v28_ui_regression.cjs ENTRY.html [report.json]
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]),output=process.argv[3],R={entry:path.basename(file),sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),surfaceChecks:{},case:'start',errors:[],outbound:[]};
(async()=>{let b;try{
 b=await chromium.launch({headless:true,executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  args:['--mute-audio','--disable-background-networking','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']});
 R.edge=b.version();
 const p=await b.newPage({offline:true,viewport:{width:1366,height:864},deviceScaleFactor:1});
 await p.addInitScript(()=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='zh';localStorage.cardiacPrepPolicy='demand'});
 p.on('pageerror',e=>R.errors.push(String(e)));p.on('request',q=>{const u=new URL(q.url());if(/^https?:$/.test(u.protocol))R.outbound.push(u.origin)});
 p.setDefaultTimeout(17000);
 const q=id=>p.locator('#'+id),c=id=>q(id).click(),ev=x=>p.evaluate(x),frames=()=>ev(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))),
 mode=async i=>{await p.click('[data-mode="'+i+'"]');await frames();A.equal(await ev('state.mode'),i)},
 cohort=async k=>{await q('scenario').selectOption('pop:'+k);await frames()},
 monitor=async k=>{const el=p.locator('[data-monitor-key="'+k+'"]');if(!await el.isVisible())await c('monitorMoreToggle');await el.click();await frames();A.equal(await ev('currentMonitorKey()'),k)},
 scaleToggle=async(on)=>{await c('hdOpenSettings');await c('hdTabPhys');await q('cohortScale').setChecked(on);const label=await q('cohortScaleName').innerText();await c('hdCloseSettings');await frames();return label},
 mark=name=>{R.case=name;console.log(name)},
 snapshot=()=>ev("JSON.stringify([state.clock,bodySim.start,tm.endZ,bodySim.history,bodySim.rxSession])"),
 approx=(a,b,abs=1e-7)=>A.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<abs,[a,b,abs].join(' / '));
 await p.goto(pathToFileURL(file).href,{waitUntil:'load',timeout:150000});await frames();
 if(await ev('state.run'))await c('play');await frames();
 R.renderer=await ev(()=>{const gl=webgl.getContext(),i=gl.getExtension('WEBGL_debug_renderer_info');return i?gl.getParameter(i.UNMASKED_RENDERER_WEBGL):'unavailable'});
 R.defaults=await ev("({pins:[...$('monitorNav').querySelectorAll(':scope>button')].map(x=>x.dataset.monitorKey),window:acousticWindow.enabled,scale:subjectScaleView})");
 A.deepEqual(R.defaults.pins,['wiggers','ecg','pv','flow']);A.equal(R.defaults.window,true);
 await c('hdOpenSettings');A.ok(await q('langChoice').isVisible());await c('hdTabPhys');R.defaults.s3Setting=await q('hdS3Mode').inputValue();A.equal(R.defaults.s3Setting,'1');await c('hdCloseSettings');
 mark('Seven presets: rendered mesh/label projection and physical echo units');
 const surf=()=>ev(()=>{const mat=organ.matrixWorld,cl=(x)=>V(x,0,0).applyMatrix4(mat).project(camera).x*size.w/2;
  // Cross-check actual mesh matrix and the rendered SVG against independently projected, deformed anatomical anchors.
  const shown=placed.filter(a=>!a.out&&a.dot.style.display!=='none');const errs=shown.map(o=>{const v=deformed(o.p).applyMatrix4(mat).project(camera);
   return Math.hypot((1+v.x)*size.w/2-Number(o.dot.getAttribute('cx')),(1-v.y)*size.h/2-Number(o.dot.getAttribute('cy')))});
  return {preset:bodySim.adultVariant,k:populationExample(bodySim.adultVariant)?.length??1,scale:organ.scale.x,scaleY:organ.scale.y,unit:beam.unit,px:cl(1)-cl(-1),labels:errs.length,maxErr:Math.max(0,...errs),drawCalls:webgl.info.render.calls}});
 await mode(0);for(const key of ['reference','olderSedentary','olderEndurance','schoolChild','adolescent','smallerAdult','tallerAdult']){
  await cohort(key);const h=await surf();R.surfaceChecks[key]=h;A.equal(h.preset,key);approx(h.scale,h.k);approx(h.scaleY,h.k);approx(h.unit,2.4*h.k);
  A.ok(h.labels>2&&h.maxErr<.08&&h.drawCalls>0,JSON.stringify(h));approx(h.px/R.surfaceChecks.reference.px,h.k,2e-5);
 }
 await cohort('schoolChild');const beforeFit=await snapshot(),fitTxt=await scaleToggle(false),fit=await surf();A.match(fitTxt,/关/);approx(fit.scale,1);await scaleToggle(true);A.equal(await snapshot(),beforeFit);
 mark('An older-only preference must not reset an unrelated live subject');
 // Accumulate real committed beats, then pause an active interval preview. The
 // older experiment remains selectable for A/B without disturbing child physiology.
 await c('play');await p.waitForFunction(()=>bodySim.track?.rows?.length>=2);await c('play');
 await monitor('timing');await c('loopRange');if(await ev('state.run'))await c('play');
 const track=()=>ev("JSON.stringify({rows:bodySim.track.rows,born:bodySim.track.born,seq:tm.seq,loop:state.loop,clock:state.clock,ghost:bodySim.ghost})");
 const old=await track();A.ok(JSON.parse(old).loop>=0&&JSON.parse(old).rows.length>=2);
 await c('hdOpenSettings');await c('hdTabPhys');await q('cohortBeta').uncheck();await c('hdCloseSettings');await frames();
 A.equal(await track(),old);await c('hdOpenSettings');await c('hdTabPhys');await q('cohortBeta').check();await c('hdCloseSettings');await frames();A.equal(await track(),old);
 await c('loopRange');R.betaRetention={rows:JSON.parse(old).rows.length,loop:JSON.parse(old).loop,unchanged:true};
 await monitor('body');await p.click('[data-response="2"]');await c('compare');A.match(await q('compareTitle').innerText(),/同一人群预设/);await p.keyboard.press('Escape');
 mark('Six real module buttons and AP/ion/EC monitor retention');
 R.modes=[];for(const i of [0,1,2,3,4,5]){await mode(i);const m=await ev('({mode:state.mode,calls:webgl.info.render.calls,triangles:webgl.info.render.triangles,scale:organ.scale.x})');
  A.ok(m.calls>0&&m.triangles>0);approx(m.scale,i===4?1:R.surfaceChecks.schoolChild.k);R.modes.push(m)}
 await mode(0);await monitor('ap');A.ok(await q('apTrace').isVisible());A.equal(await q('ionPanel').isVisible(),false);
 await q('apFilter').selectOption('wall');await frames();
 // Use an independently projected *actual front/back/cut myocardium vertex*, and a real pointer click.
 // Reject overlay-covered candidates; the post-click site must project back under that click.
 const picks=await ev(()=>{const r=hc.getBoundingClientRect(),vtx=obj=>{const out=[],att=obj.geometry.attributes.position;
  for(let i=0;i<att.count;i+=Math.max(1,Math.floor(att.count/500))){const xyz=[att.getX(i),att.getY(i),att.getZ(i)],q=deformed(xyz).applyMatrix4(organ.matrixWorld).project(camera);
   const x=r.left+(1+q.x)*size.w/2,y=r.top+(1-q.y)*size.h/2;
   if(Math.abs(q.x)<.45&&Math.abs(q.y)<.55&&document.elementFromPoint(x,y)===hc)out.push([x,y]);}return out};return vtx(cutWall).concat(vtx(backWall)).slice(0,180)});
 A.ok(picks.length>0,'visible myocardium');let pickErr=Infinity;
 for(const [x,y] of picks.filter((_,i)=>i%9===0).slice(0,10)){
  await p.mouse.click(x,y);await frames();const pin=await ev(()=>{if(apState.keys[apState.slot]!=='custom')return null;
   const a=apPin(apState.sites[apState.slot]),r=hc.getBoundingClientRect();return [a[0]+r.left,a[1]+r.top]});
  if(pin){pickErr=Math.hypot(pin[0]-x,pin[1]-y);if(pickErr<7)break}
 }A.ok(pickErr<7,'AP sampled wall site near pointer: '+pickErr);R.apPickErrorPx=pickErr;
 await monitor('ion');A.ok(await q('ionPlot').isVisible());await monitor('ec');A.ok(await q('ecReadout').isVisible());
 await c('hdOpenSettings');await c('hdTabGeneral');await q('monitorPin_ion').check();await c('hdCloseSettings');A.ok(await q('apToggle').isVisible());
 await c('hdOpenSettings');await c('monitorPinsReset');await c('hdCloseSettings');
 mark('Echo: actual projected 97-point sector and single physical scaling at 26 cm');
 await mode(4);R.sectors=[];
 const hull=()=>ev(()=>{const v=rimArc.map(t=>beam.o.clone().addScaledVector(beam.u,t.x*beam.D).addScaledVector(beam.d,t.y*beam.D).applyMatrix4(organ.matrixWorld).project(camera));
  const top=fanGroup.localToWorld(V(0,0,0)),bottom=fanGroup.localToWorld(V(0,1,0));const physicalDepth=top.distanceTo(bottom)*beam.unit;
  return {key:us.slice,subject:bodySim.adultVariant,D:beam.D,frameD:beam.frameProbe.D,physicalDepth,scale:organ.scale.x,cm:beam.depth,points:v.length,
  maxX:Math.max(...v.map(p=>Math.abs(p.x))),maxY:Math.max(...v.map(p=>Math.abs(p.y))),color:acousticWindow.enabled}});
 for(const preset of ['a4','avx','pm']){
  await cohort('tallerAdult');await p.locator('[data-quick="'+preset+'"]').click();await q('dpx').selectOption('26');await c('fitLinked');await frames();
  await cohort('schoolChild');const h=await hull();A.equal(h.key,preset);A.equal(h.cm,26);A.equal(h.points,97);approx(h.physicalDepth,26);
  approx(h.scale,1);approx(h.D,h.frameD);A.ok(h.maxX<=1&&h.maxY<=1,JSON.stringify(h));R.sectors.push(h);
  if(preset==='a4'){const gate=await ev(()=>{const g=us.gatePoint;if(!g||!liveSpot.visible)return null;
   const expected=beamPoint(...g).applyMatrix4(organ.matrixWorld),actual=liveSpot.getWorldPosition(V());
   return {cm:expected.distanceTo(actual)*beam.unit,screen:toBeam(organ.worldToLocal(actual)).slice(0,2),sample:g.slice(0,2)}});
   A.ok(gate&&gate.cm<1e-8,JSON.stringify(gate));for(let i=0;i<2;i++)approx(gate.screen[i],gate.sample[i]);R.echoGate=gate;
  }
 }
 const previousFrame=await ev('beam.frameProbe.D');await q('dpx').selectOption('24');await frames();approx(await ev('beam.frameProbe.D'),previousFrame);
 const echo0=await hull();await scaleToggle(false);A.deepEqual(await hull(),echo0);await scaleToggle(true);
 mark('Measurements change indices only; subject change is transactional under infusion');
 await mode(0);await cohort('smallerAdult');await monitor('flow');await c('measures');const person0=await ev('({w:person.weight,bsa:bodyArea(),pk:rxBodyScale(bodySim.adultVariant),unit:beam.unit,area:sampleArea(1),hr:tm.hr,co:tm.hemo.co})');
 await q('weight').focus();await p.keyboard.press('ArrowRight');await frames();const edit=await ev('({w:person.weight,bsa:bodyArea(),pk:rxBodyScale(bodySim.adultVariant),unit:beam.unit,area:sampleArea(1),hr:tm.hr,co:tm.hemo.co})');
 A.ok(edit.w!==person0.w&&edit.bsa!==person0.bsa);for(const k of ['pk','unit','area','hr','co'])approx(edit[k],person0[k]);
 R.measurement={before:person0,after:edit};await c('bodyDefault');await p.keyboard.press('Escape');await cohort('schoolChild');await c('rxOpen');A.ok(await q('rxGive').isDisabled());await c('rxClose');
 await cohort('smallerAdult');await c('rxOpen');await c('rxPump');await c('rxGive');await c('rxClose');
 A.ok(await ev('rxList().some(x=>x.rate>0)'));const pump=await snapshot();let dialogs=0;
 p.once('dialog',async d=>{dialogs++;A.equal(d.type(),'confirm');await d.dismiss()});await cohort('schoolChild');
 A.equal(await snapshot(),pump);A.equal(await ev('bodySim.adultVariant'),'smallerAdult');A.equal(await q('scenario').inputValue(),'rest');
 mark('A/B comparisons are read-only, bilingual guide, viewport and onboarding');
 await c('steadyBtn');await q('steadyB').selectOption('rest');await q('adultArmB').selectOption('tallerAdult');const early=await q('steadyRows').innerText();await q('rxMatchMethod').selectOption('rate');const rate=await q('steadyRows').innerText();
 A.match(early,/SVI/);A.notEqual(rate,early);await q('adultArmB').selectOption('adolescent');A.ok((await q('steadyMissing').innerText()).length>8);await p.keyboard.press('Escape');A.equal(await snapshot(),pump);
 p.once('dialog',async d=>{dialogs++;await d.accept()});await cohort('schoolChild');A.equal(dialogs,2);
 A.deepEqual(await ev('[bodySim.adultVariant,bodySim.start.sec,rxList().length,bodySim.history.length]'),['schoolChild',0,0,1]);R.confirmDialogs=dialogs;
 R.sizes=[];for(const [width,height] of [[1366,864],[768,1024],[390,844],[320,844]]){
  await p.setViewportSize({width,height});await frames();await c('hdOpenSettings');await c('hdTabPhys');
  const sizes=await ev(()=>['hdPreferences','adultVariantSelect','cohortScale','cohortBeta','cohortLab'].map(id=>{const e=$(id),r=e.getBoundingClientRect();return {id,left:r.left,right:r.right,over:e.scrollWidth-e.clientWidth}}));
  A.ok(sizes.every(s=>s.left>=-1&&s.right<=width+1&&s.over<=1),JSON.stringify(sizes));R.sizes.push({width,height,ok:true});await c('hdCloseSettings');
 }
 for(const lang of ['zh-CN','en']){
  if(lang==='en'){await c('hdOpenSettings');await c('hdTabGeneral');await c('langChoice');await c('hdTabPhys');A.match(await q('adultVariantHint').innerText(),/not calibrated/);await c('hdCloseSettings')}
  await c('manual');const picker=q('guideChapterPicker');A.equal(await ev('document.documentElement.lang'),lang);
  const chapters=await picker.locator('option').count();A.equal(chapters,15);
  for(let i=0;i<chapters;i++){await picker.selectOption(String(i));const section=p.locator('#pages>section:not([hidden]) .article[lang="'+lang+'"]');A.ok(await section.isVisible());A.ok((await section.locator('h2').innerText()).length>=2)}
  await c('tourAgain');for(let i=0;i<7&&!/6 \/ 8/.test(await q('wtLabel').innerText());i++)await c('wtNext');A.match(await q('wtLabel').innerText(),/6 \/ 8/);A.match(await q('wtTitle').innerText(),/设置|Settings/);A.match(await q('wtInfo').innerText(),/心超|Echo/);await c('wtSkip');
 }
 A.deepEqual(R.errors,[]);A.deepEqual(R.outbound,[]);R.status='pass';delete R.case;console.log(JSON.stringify(R));
 }catch(e){R.status='fail';R.failure=String(e.stack||e);console.error(R.case,R.failure);process.exitCode=1}
 finally{if(b)await b.close();if(output)fs.writeFileSync(output,JSON.stringify(R,null,2)+'\n')}
})();
