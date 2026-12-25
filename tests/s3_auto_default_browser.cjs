'use strict';
// Verify Auto startup/reset against the real offline UI; no audible playback or AudioContext.
const A=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
const [f,o]=process.argv.slice(2);A.ok(f&&o);
(async()=>{const b=await chromium.launch({executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader','--disable-gpu']}); const rows=[];
try {for(const language of ['zh','en']){
 const p=await b.newPage({offline:true,viewport:{width:1366,height:850}});p.setDefaultTimeout(15000);const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));await p.addInitScript(lang=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage=lang;localStorage.cardiacPrepPolicy='demand';window.AudioContext=window.webkitAudioContext=class{constructor(){throw Error('No audio context allowed in test')}}},language);
 await p.goto(pathToFileURL(resolve(f)).href,{waitUntil:'load',timeout:120000});const btn=id=>p.locator('#'+id),click=id=>btn(id).click();if(await btn('wtSkip').isVisible())await click('wtSkip');await p.waitForFunction(()=>typeof tm!=='undefined'&&tm?.beats?.length);if(await p.evaluate(()=>state.run))await click('play');
 const choose=async mode=>{await click('hdOpenSettings');if(!await btn('hdS3Mode').isVisible())await click('hdTabPhys');await btn('hdS3Mode').selectOption(String(mode));await click('hdCloseSettings')};
 const inspect=async(stage,expect,reason=null)=>{const v=await p.evaluate(()=>{const h=tm.beats[0],e=s3Event(h);return {preset:bodySim.adultVariant,mode:s3UI.mode,soundEnabled:sound.enabled,soundCtx:!!sound.ctx,reason:h.s3?.reason||null,audible:!!h.s3?.audible,event:e?.off??null,menu:[...document.querySelectorAll('[data-s3]')].map(e=>e.getAttribute('aria-pressed')),description:$('wigChart').getAttribute('aria-description')}});A.equal(v.mode,expect);A.ok(!v.soundCtx&&!v.soundEnabled);A.equal(v.menu[expect],'true');if(expect===0||reason)A.equal(v.event,null);if(reason)A.equal(v.reason,reason);if(expect===1&&v.audible&&!reason)A.ok(v.event!=null);A.ok(v.description.includes(language==='zh'?'默认随充盈':'defaults to filling-dependent'));rows.push({language,stage,...v})};
 await inspect('initial',1);await choose(0);await inspect('manual off',0);await choose(2);await inspect('enhanced still available',2);await choose(0);await click('resetAll');if(await p.evaluate(()=>state.run))await click('play');await inspect('full reset',1);
 for(const preset of ['olderSedentary','olderEndurance','schoolChild','adolescent']){
  await btn('scenario').selectOption('pop:'+preset);await p.waitForFunction(k=>bodySim.adultVariant===k,preset);await inspect('auto '+preset,1,'age');await choose(2);await inspect('enhanced '+preset,2,'age');await choose(1);
 }
 await btn('scenario').selectOption('pop:reference');await inspect('adult restored',1);A.deepEqual(errors,[]);await p.close()
}fs.writeFileSync(o,JSON.stringify({browser:await b.version(),rows},null,2)+'\n');console.log('PASS '+rows.length+' initial/reset/manual/preset checks. Audio inactive.');}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
