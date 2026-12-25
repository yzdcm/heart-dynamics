'use strict';
// Exercise the actual offline entry point, including closed disclosures and trusted pointer/keyboard input.
// NODE_PATH=<existing Playwright dependency> node tests/v27_monitor_navigation.cjs ENTRY.html [OUTPUT.json]
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const entry=path.resolve(process.argv[2]),out=process.argv[3],ids=['signals','timingPanel','pressurePanel','nervePanel','metricPanel','perfPanel','wigPanel','apPanel','ecLab'];
const starts=[0,5,1,3,4,6],spot=[null,5,1,3,4,null],result={entry:path.basename(entry),cases:[],errors:[]};
const key=n=>n===6?'#wigToggle':n===7?'#apToggle':n===8?'#ecToggle':n===9?'#apOnlyToggle':'#monitorNav [data-panel="'+n+'"]';
(async()=>{
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--disable-background-networking','--mute-audio','--enable-unsafe-swiftshader','--use-angle=d3d11']});
  result.browser=browser.version();
  for(const lang of ['zh','en']){
   const ctx=await browser.newContext({viewport:{width:1366,height:850},offline:true,deviceScaleFactor:1,serviceWorkers:'block'});
   await ctx.addInitScript(lang=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage=lang;localStorage.cardiacPrepPolicy='demand';window.AudioContext=window.webkitAudioContext=undefined},lang);
   const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>result.errors.push(String(e)));
   await p.goto(pathToFileURL(entry).href,{waitUntil:'load',timeout:120000});
   await p.waitForFunction(()=>document.querySelector('#play')?.onclick&&!!document.querySelector('#wigToggle')?.onclick);
   if(await p.evaluate(()=>state.run))await p.locator('#play').click();
   const btn=s=>p.locator(s).first(),more=btn('#monitorMoreToggle'),box=btn('#moreMonitors'),isOpen=()=>box.evaluate(e=>e.open);
   async function select(n){
    const b=btn(key(n));
    if(!await b.isVisible()){A.ok(!await isOpen());await more.click()}
    if(!await b.evaluate(e=>e.getAttribute('aria-pressed')==='true'))await b.click();
    if(await isOpen())await p.keyboard.press('Escape');
    A.equal(await p.evaluate(()=>state.panel),n===9?7:n,'select '+n);A.ok(await btn('#'+ids[n===9?7:n]).isVisible());if(n===7||n===9)A.equal(await p.evaluate(()=>ionUI.on),n===7);A.ok(!await isOpen());
    A.ok(await btn(key(6)).isVisible());
   }
   for(const width of [1366,390,320]){
    await p.setViewportSize({width,height:width===1366?850:844});
    for(let mode=0;mode<6;mode++){
     const context=' '+lang+' '+width+' mode '+mode;
     await btn('[data-mode="'+mode+'"]').click();
     A.equal(await p.evaluate(()=>state.panel),starts[mode],context);
     A.ok(!await isOpen(),context);
     await btn('#monitorNav').scrollIntoViewIfNeeded();
     const row=await p.evaluate(()=>{
      const nav=document.querySelector('#monitorNav'),map=b=>b.id==='wigToggle'?6:+b.dataset.panel,rect=e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]};
      const buttons=[...nav.querySelectorAll(':scope>button')];const bounds=buttons.concat(document.querySelector('#monitorMoreToggle')).map(rect);
      return {main:buttons.map(map),bounds,total:document.documentElement.scrollWidth};
     });
     A.deepEqual(row.main,[6,0,2,4],context);
     A.ok(row.bounds.every((b,i,a)=>b[0]>=-1&&b[1]<=width+1&&b[1]>b[0]&&b[3]>b[2]&&(i===0||b[2]>=a[i-1][3]-1||b[0]>=a[i-1][1]-1)),context+JSON.stringify(row));
     A.equal(await more.innerText(),lang==='zh'?'其他监测':'More',context);
     A.ok((await btn(key(6)).innerText()).includes('Wiggers'));
     const initial=await p.evaluate(()=>JSON.stringify([state.clock,bodySim.start.sec,tm.seq,tm.hr,rxList()]));
     await more.focus();await more.press('Enter');A.ok(await isOpen(),context);
     const menu=await p.evaluate(()=>{
      const el=document.querySelector('#monitorChoices'),r=el.getBoundingClientRect(),t=document.querySelector('#monitorMoreToggle').getBoundingClientRect();
      return {ids:[...el.querySelectorAll('button')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.id==='apToggle'?7:e.id==='ecToggle'?8:e.id==='apOnlyToggle'?9:+e.dataset.panel),
       within:r.left>=-1&&r.right<=innerWidth+1&&r.bottom>r.top&&r.top>=t.bottom-1};
     });
     const ap=true;const expected=[1,3,5,9,7,8];
     A.deepEqual(menu.ids,expected,context+JSON.stringify(menu));A.ok(menu.within,context);
     await p.keyboard.press('Tab');A.ok(await p.evaluate(()=>document.activeElement.parentElement.id==='monitorChoices'),context);
     await p.keyboard.press('Escape');A.ok(!await isOpen(),context);A.equal(await p.evaluate(()=>document.activeElement.id),'monitorMoreToggle');
     await more.click();await btn('#monitorTitle').click();A.ok(!await isOpen(),context);
     if(width===1366){for(const n of [...new Set([...expected,0,1,2,3,4,5])])await select(n)}
     // E–C is valid throughout, reached by the canonical button (no JS state changes).
     await select(8);
     A.ok(await box.evaluate(e=>e.classList.contains('hasSelection')));
     await select(6);A.equal(await btn(key(6)).getAttribute('aria-pressed'),'true');
     await btn(key(6)).click();A.equal(await p.evaluate(()=>state.panel),8,context+' Wiggers return');
     A.equal(await btn(key(8)).getAttribute('aria-pressed'),'true');
     if(ap){for(const subtype of [7,9]){await select(subtype);await select(6);await btn(key(6)).click();A.equal(await p.evaluate(()=>state.panel),7,context+' Wiggers AP return');A.equal(await p.evaluate(()=>ionUI.on),subtype===7)}}
     A.equal(await p.evaluate(()=>JSON.stringify([state.clock,bodySim.start.sec,tm.seq,tm.hr,rxList()])),initial,context+' state modified');
     A.equal(await p.evaluate(()=>sound.enabled),false);
     result.cases.push({lang,width,mode,direct:row.main,secondary:menu.ids});console.log(context,'OK');
    }
   }
   await ctx.close();
  }
  A.deepEqual(result.errors,[]);result.status='pass';
 }catch(e){result.status='failed';result.errors.push(String(e.stack||e));console.error(e);process.exitCode=1}
 finally{if(browser)await browser.close();if(out)fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(result.status,result.cases.length,'module/width/language cases')}
})();
