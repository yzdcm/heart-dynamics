'use strict';
// zh/en label + real input checks, no sound/network; compact layouts retain the exact-setting dialog.
// 中英实际给药控件；窄视口保留精确输入框；静音、离线，不启用音频。
const assert=require('node:assert/strict'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path'),{chromium}=require('playwright');
const [f,o]=process.argv.slice(2);assert.ok(f&&o);
(async()=>{const b=await chromium.launch({executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--disable-background-networking','--disable-gpu','--enable-unsafe-swiftshader']});const rows=[];
try{for(const lang of ['zh','en']){
 const ctx=await b.newContext({offline:true,viewport:{width:1366,height:850},deviceScaleFactor:1});
 await ctx.addInitScript(x=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage=x;localStorage.cardiacPrepPolicy='demand'},lang);
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(pathToFileURL(resolve(f)).href,{waitUntil:'load',timeout:120000});if(await p.locator('#wtSkip').isVisible())await p.locator('#wtSkip').click();await p.waitForFunction(()=>typeof tm!=='undefined'&&tm&&$('rxGive'));
 if(await p.evaluate(()=>state.run))await p.locator('#play').click();await p.locator('#rxOpen').click();await p.locator('#rxPump').click();
 const label=await p.locator('#rxUnits').textContent(),tooltip=await p.locator('#rxUnits').getAttribute('title'),cp=await p.locator('#rxCpText').textContent(),ce=await p.locator('#rxCeText').textContent();
 assert.ok(label.startsWith(lang==='zh'?'目标 Cp∞ ':'Target Cp∞ '),label);assert.ok(tooltip.includes(cp)&&tooltip.includes(ce),JSON.stringify({tooltip,cp,ce}));assert.ok(tooltip.includes(lang==='zh'?'不是当前浓度':'not the current concentration'));
 for(const width of [1366,390]){await p.setViewportSize({width,height:width===390?844:850});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const g=await p.evaluate(()=>{const a=$('rxUnits'),q=a.parentElement,r=a.getBoundingClientRect(),b=q.getBoundingClientRect(),prev=$('rxClear').getBoundingClientRect();return {rowWidth:b.width,badgeWidth:r.width,badgeShown:r.width>0,insideRow:r.width===0||(r.right<=b.right+1&&r.left>=prev.right-1),soundEnabled:sound.enabled}});
  assert.ok(!g.soundEnabled);if(g.badgeShown)assert.ok(g.insideRow,JSON.stringify({width,lang,g}));
  let dialog=null;if(await p.locator('#rxDose').isVisible()){await p.locator('#rxDose').click({timeout:6000});dialog=await p.locator('#rxExactLabel').textContent();assert.ok(dialog.startsWith(lang==='zh'?'目标平台 Cp∞':'Target plateau Cp∞'));await p.locator('#rxExactCancel').click();}
  rows.push({lang,width,label,tooltip,currentReadouts:[cp,ce],exactDialog:dialog,...g});
 }
 assert.deepEqual(errors,[]);await ctx.close();
}fs.writeFileSync(o,JSON.stringify({browser:await b.version(),rows},null,2)+'\n');console.log(JSON.stringify(rows));}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
