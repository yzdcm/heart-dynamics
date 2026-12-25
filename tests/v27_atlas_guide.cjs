'use strict';
// Real browser atlas regression; offline and muted, no changes to physiology.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]),output=process.argv[3];
const ids=['startChapter','experimentChapter','monitorChapter','anatomyChapter','integratedChapter','conductionChapter','apChapter','ecChapter','loadChapter','coronaryChapter','autonomicChapter','reflexChapter','echoChapter','rxChapter','limitsChapter'];
const report={entry:path.basename(file),cases:[],pageErrors:[],requests:[]};
(async()=>{
 let browser;try{
  browser=await chromium.launch({headless:true,executablePath:process.env.EDGE_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--disable-background-networking','--mute-audio','--enable-unsafe-swiftshader','--use-angle=d3d11']});
  report.browser=browser.version();
  for(const lang of ['zh','en']){
   const ctx=await browser.newContext({viewport:{width:1366,height:850},offline:true,deviceScaleFactor:1,serviceWorkers:'block'});
   await ctx.addInitScript(lang=>{localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage=lang;localStorage.cardiacPrepPolicy='demand';window.AudioContext=window.webkitAudioContext=undefined},lang);
   const p=await ctx.newPage();p.setDefaultTimeout(12000);
   p.on('pageerror',e=>report.pageErrors.push(String(e)));p.on('request',r=>report.requests.push(new URL(r.url()).protocol));
   await p.goto(pathToFileURL(file).href,{waitUntil:'load',timeout:100000});
   await p.waitForFunction(()=>document.querySelector('#manual')?.onclick);
   if(await p.evaluate(()=>state.run))await p.locator('#play').click();
   const el=s=>p.locator(s).first(),picker=el('#guideChapterPicker'),help=el('#help'),pages=el('#pages'),snapshot=()=>p.evaluate(()=>JSON.stringify([state.clock,tm.seq,bodySim.start.sec,rxList()]));
   const open=async()=>{await el('#manual').click();await help.waitFor({state:'visible'})};
   const choose=async i=>{if(await picker.isVisible())await picker.selectOption(String(i));else await el('#contents [data-chapter="'+ids[i]+'"]').click();A.equal(await p.evaluate(()=>document.querySelector('#pages>section:not([hidden])').id),ids[i])};
   const current=()=>p.evaluate(()=>document.querySelector('#pages>section:not([hidden])').id);
   const close=async()=>{await p.keyboard.press('Escape');A.ok(!await help.isVisible())};
   for(const width of [1366,390,320]){
    await p.setViewportSize({width,height:width===1366?850:844});
    const pre=await snapshot();await open();
    A.equal(await p.locator('#contents button').count(),15);A.equal(await p.locator('#contents .guideGroup').count(),4);
    A.equal(await p.locator('#guideChapterPicker optgroup').count(),4);
    A.equal(await picker.isVisible(),width<691);A.equal(await el('#contents').isVisible(),width>690);
    const links=await p.locator('#pages a').evaluateAll(a=>a.map(e=>[e.protocol,e.getAttribute('target'),e.rel]));
    A.equal(links.length,131);A.ok(links.every(x=>x[0]==='https:'&&x[1]==='_blank'&&x[2].includes('noopener')),JSON.stringify(links.filter(x=>x[0]!=='https:'||x[1]!=='_blank'||!x[2].includes('noopener'))));
    const all=[];for(let i=0;i<ids.length;i++){
     await choose(i);
     const r=await p.evaluate(()=>{
      const active=document.querySelector('#pages>section:not([hidden])'),article=active.querySelector('.article[lang="'+document.documentElement.lang+'"]'),h=article.querySelector('h2'),scroll=$('pages'),d=$('help'),r=d.getBoundingClientRect();
      return {id:active.id,count:document.querySelectorAll('#pages>section:not([hidden])').length,heading:h.innerText,aria:scroll.getAttribute('aria-labelledby')===h.id,
       lang:document.documentElement.lang,within:r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1,over:scroll.scrollWidth-scroll.clientWidth,
       button:document.querySelector('#contents button[aria-pressed=true]')?.dataset.chapter,picker:+$('guideChapterPicker').value,
       footer:$('bookNumber').innerText,linkCount:article.querySelectorAll('a').length};
     });
     A.ok(r.within&&r.aria&&r.count===1&&r.over<=1&&r.heading&&r.button===ids[i]&&r.picker===i,JSON.stringify({width,lang,...r}));
     A.equal(r.footer,(i+1)+' / 15');
     // Expand all chapter details to ensure technical appendices still fit and operate.
     const details=p.locator('#pages>section:not([hidden]) .article[lang="'+r.lang+'"] details>summary');
     for(let j=0;j<await details.count();j++){
      const d=details.nth(j),parent=d.locator('..');
      if(!(await parent.evaluate(e=>e.open)))await d.click();
      A.ok(await parent.evaluate(e=>e.open));
      await d.click();A.ok(!(await parent.evaluate(e=>e.open)));
     }
     A.ok(await pages.evaluate(e=>e.scrollWidth-e.clientWidth<=1));
     all.push({id:r.id,links:r.linkCount,over:r.over});
    }
    A.ok(await el('#bookNext').isDisabled());await el('#bookPrev').click();A.equal(await current(),'rxChapter');
    await pages.focus();await p.keyboard.press('ArrowRight');A.equal(await current(),'limitsChapter');
    await choose(12);const scroll=await pages.evaluate(e=>{e.scrollTop=90;return e.scrollTop});
    A.ok(scroll>0);await close();A.equal(await snapshot(),pre);
    // Focus and reading progress are retained on reopen.
    A.equal(await p.evaluate(()=>document.activeElement.id),'manual');await open();A.equal(await current(),'echoChapter');
    A.equal(await pages.evaluate(e=>e.scrollTop),scroll);
    await choose(0);A.ok(await el('#bookPrev').isDisabled());await el('#bookNext').click();A.equal(await current(),'experimentChapter');
    await choose(3);
    const article='#anatomyChapter .article[lang="'+(lang==='zh'?'zh-CN':'en')+'"]';
    const details=el(article+' .guidePractice');if(!await details.evaluate(e=>e.open))await el(article+' .guidePractice>summary').click();
    await el(article+' [data-guide-isovol="wig"]').click();A.ok(!await help.isVisible());
    A.equal(await p.evaluate(()=>state.panel),6);A.equal(await p.evaluate(()=>state.mode),5);
    const phase=await p.evaluate(()=>frame(state.clock,tm).h.steps.find(s=>s.a<=frame(state.clock,tm).t&&frame(state.clock,tm).t<s.b)?.phase);
    A.equal(phase,1);await open();A.equal(await current(),'anatomyChapter');
    await el(article+' [data-guide-isovol="pv"]').click();A.ok(!await help.isVisible());A.equal(await p.evaluate(()=>state.panel),2);A.equal(await p.evaluate(()=>lab.plot),1);
    // The existing contextual guide links must open the correct reordered chapter.
    await el('#rxOpen').click();await el('#rxHelp').click();A.equal(await current(),'rxChapter');await close();await el('#rxClose').click();
    await el('#monitorMoreToggle').click();await el('#ecToggle').click();await el('#ecGuide').click();A.equal(await current(),'ecChapter');await close();
    A.equal(await p.evaluate(()=>sound.enabled),false);
    report.cases.push({lang,width,all,practice:true,rxHelp:true,ecHelp:true});console.log(lang,width,'15 chapters, details, practice, contextual links OK');
   }
   // Change actual UI language, not just localStorage, and preserve the chapter.
   await el('#hdOpenSettings').click();await el('#langChoice').click();await el('#hdCloseSettings').click();
   await open();A.equal(await current(),'ecChapter');
   A.equal(await el('#guidePickerLabel').innerText(),lang==='zh'?'Chapter':'章节');
   A.equal(await picker.inputValue(),'7');await close();
   report.languageTransitions=(report.languageTransitions||0)+1;
   await ctx.close();
  }
  A.deepEqual(report.pageErrors,[]);A.ok(report.requests.every(x=>['file:','blob:','data:'].includes(x)));
  report.status='pass';
 }catch(e){report.status='failed';report.pageErrors.push(String(e.stack||e));console.error(e);process.exitCode=1}
 finally{if(browser)await browser.close();if(output)fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(report.status,report.cases.length)}
})();
