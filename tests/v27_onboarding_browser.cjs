'use strict';
// V2.7 onboarding QA against the actual offline HTML. No patient data,
// model edits, external requests or audio activation; browser starts muted.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,exe,out]=process.argv.slice(2);if(!file||!exe)throw Error('node tests/v27_onboarding_browser.cjs artifact.html Edge.exe [output-dir]');
const cases=[],errors=[],protocols=new Set();
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:exe,args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader']});
 if(out)fs.mkdirSync(out,{recursive:true});
 try{
 for(const [width,height,lang] of [[1366,864,'zh'],[390,844,'en'],[320,640,'zh']]){
  const ctx=await b.newContext({offline:true,viewport:{width,height},deviceScaleFactor:1});
  await ctx.addInitScript(lang=>{localStorage.cardiacLanguage=lang;localStorage.cardiacPrepPolicy='demand'},lang);
  const p=await ctx.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>protocols.add(new URL(r.url()).protocol));
  const l=s=>p.locator(s),click=s=>l(s).click(),v=(f,a)=>p.evaluate(f,a),frames=()=>v(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  async function header(){
   const d=await v(()=>{
    const box=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,r.width,r.height]},
    button=$('hdOpenSettings'),nav=$('modes'),brand=document.querySelector('.brand'),actions=document.querySelector('.head-actions');
    const label=[...button.querySelectorAll('.hdPair>span')].find(x=>x.getClientRects().length);
    const cs=getComputedStyle(button);return {button:box(button),brand:box(brand),actions:box(actions),nav:box(nav),module:[...nav.querySelectorAll('button')].map(box),label:label?.textContent,back:cs.backgroundColor,front:cs.color,screen:[innerWidth,innerHeight],hit:document.elementFromPoint((button.getBoundingClientRect().left+button.getBoundingClientRect().right)/2,(button.getBoundingClientRect().top+button.getBoundingClientRect().bottom)/2)?.closest('button')?.id}
   });
   const w=d.screen[0],inbounds=r=>r[0]>=-1&&r[2]<=w+1,inter=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>1&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>1;
   A.ok(inbounds(d.button)&&inbounds(d.brand)&&inbounds(d.actions)&&d.module.every(inbounds),JSON.stringify(d));
   A.ok(d.button[4]>=54&&d.button[5]>=44&&d.label&&['Settings','设置'].includes(d.label),JSON.stringify(d));
   A.ok(!inter(d.brand,d.actions)&&!d.module.some(r=>inter(r,d.brand)||inter(r,d.actions)),JSON.stringify(d));
   const luminance=s=>{const rgb=s.match(/\d+/g).slice(0,3).map(Number).map(n=>(n/=255)<=.04045?n/12.92:((n+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};
   const a=luminance(d.back),b=luminance(d.front);A.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>4.5,JSON.stringify(d));
   return d
  }
  async function walkBounds(){
   const d=await v(()=>{const r=$('walk').getBoundingClientRect(),next=$('wtNext').getBoundingClientRect(),skip=$('wtSkip').getBoundingClientRect();
   return {w:innerWidth,h:innerHeight,r:[r.left,r.top,r.right,r.bottom],next:[next.left,next.top,next.right,next.bottom],skip:[skip.left,skip.top,skip.right,skip.bottom],scroll:$('walk').scrollWidth-$('walk').clientWidth}});
   const inbounds=r=>r[0]>=-1&&r[1]>=-1&&r[2]<=d.w+1&&r[3]<=d.h+1;
   A.ok(inbounds(d.r)&&inbounds(d.next)&&inbounds(d.skip)&&d.scroll<=1,JSON.stringify(d))
  }
  await p.goto(pathToFileURL(path.resolve(file)).href,{waitUntil:'load',timeout:150000});await frames();
  A.ok(await l('#walk').isVisible());
  const h0=await header();await walkBounds();
  const before=await v(()=>({mode:state.mode,sound:sound.enabled,person:{...person},scene:bodySim.scene,mech:bodySim.mechanicsMode,cor:bodySim.coronaryMode||'relative'}));
  await click('#wtNext');await frames();
  let visited=[];
  for(let i=1;i<=8;i++){
   await frames();await walkBounds();
   A.match(await l('#wtLabel').innerText(),new RegExp(i+' / 8$'));
   const title=await l('#wtTitle').innerText();
   visited.push(title);
   A.equal(await l('#wtLine i').count(),8);A.equal(await l('#wtLine i.done').count(),i);
   A.equal(await v(()=>document.activeElement.id),'wtNext');
   if(i===6){
    A.match(title,/新版设置|Settings/);
    const content=await l('#wtInfo').innerText();A.match(content,/生理|Physiology/);A.match(content,/心超|Echo/);A.match(content,/通用|General/);
    const pos=await v(()=>{const a=$('hdOpenSettings').getBoundingClientRect(),s=$('walkSpot').getBoundingClientRect(),c=$('walk').getBoundingClientRect();
      return {a:[a.left,a.top,a.right,a.bottom],s:[s.left,s.top,s.right,s.bottom],c:[c.left,c.top,c.right,c.bottom]}});
    A.ok(pos.s[0]<=pos.a[0]&&pos.s[1]<=pos.a[1]&&pos.s[2]>=pos.a[2]&&pos.s[3]>=pos.a[3],JSON.stringify(pos));
    const beforeTitle=title;
    await click('#wtBack');await frames();A.match(await l('#wtLabel').innerText(),/5 \/ 8$/);
    await click('#wtNext');await frames();A.equal(await l('#wtTitle').innerText(),beforeTitle);
    await click('#wtLang');await frames();
    const switched=await l('#wtTitle').innerText();A.notEqual(switched,beforeTitle);
    A.match(await l('#wtInfo').innerText(),/生理|Physiology/);A.match(await l('#wtInfo').innerText(),/心超|Echo/);A.match(await l('#wtInfo').innerText(),/通用|General/);
    await walkBounds();await header();
    if(out)await p.screenshot({path:path.join(out,'tour-settings-'+width+'.png')});
    await click('#hdOpenSettings');A.ok(await l('#hdPreferences[open]').isVisible());
    A.ok(await l('#hdTabPhys').isVisible()&&await l('#hdTabEcho').isVisible()&&await l('#hdTabGeneral').isVisible());
    await click('#hdCloseSettings');await frames();
    A.ok(await l('#walk').isVisible());A.match(await l('#wtLabel').innerText(),/6 \/ 8$/);
    // Restore focus to the tour's forward control without changing its target.
    await l('#wtNext').focus();
   }
   await click('#wtNext')
  }
  A.ok(!await l('#walk').isVisible());A.equal(await v(()=>localStorage.cardiacQuickTourSeen),'1');
  A.deepEqual(await v(()=>({mode:state.mode,sound:sound.enabled,person:{...person},scene:bodySim.scene,mech:bodySim.mechanicsMode,cor:bodySim.coronaryMode||'relative'})),before);
  A.equal(await v(()=>document.activeElement.id),'manual');
  await click('#manual');await click('#tourAgain');await frames();A.match(await l('#wtLabel').innerText(),/1 \/ 8$/);
  await click('#wtSkip');A.ok(!await l('#walk').isVisible());A.equal(await v(()=>localStorage.cardiacQuickTourSeen),'1');
  await p.reload({waitUntil:'load'});await frames();A.ok(!await l('#walk').isVisible(),'completed/existing user must not be forced into the tour');
  // Check all key header layouts, with no tour overlay. At 1366, also
  // exercise intermediate responsive widths and both languages.
  const widths=width===1366?[1920,1366,1280,1160,1101,1100,1024,931,810,711,710,540,430,390,365,320]:[width];
  for(const check of widths){await p.setViewportSize({width:check,height});await v(()=>scrollTo(0,0));await frames();await header()}
  // Repeat the same width sweep in the opposite language: longer English
  // module names must never be covered by the enlarged Settings action.
  await click('#hdOpenSettings');await click('#langChoice');await click('#hdCloseSettings');
  for(const check of widths){await p.setViewportSize({width:check,height});await v(()=>scrollTo(0,0));await frames();await header()}
  A.deepEqual(errors,[]);
  cases.push({width,height,lang,visited,header:h0.button,range:2*widths.length});
  console.log('PASS',width,lang,visited.length,'steps;',2*widths.length,'header width/language cases');
  await ctx.close();
 }
 // Independently prove the pre-V2.7 saved choice remains valid.
 const ctx=await b.newContext({offline:true,viewport:{width:390,height:844}});
 await ctx.addInitScript(()=>{localStorage.cardiacLanguage='en';localStorage.cardiacPrepPolicy='demand';localStorage.cardiacQuickTourSeen='1'});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve(file)).href,{waitUntil:'load',timeout:150000});
 A.ok(!await p.locator('#walk').isVisible());
 await p.locator('#manual').click();await p.locator('#tourAgain').click();A.match(await p.locator('#wtLabel').innerText(),/1 \/ 8$/);
 await p.locator('#wtSkip').click();A.equal(await p.evaluate(()=>localStorage.cardiacQuickTourSeen),'1');await ctx.close();
 A.deepEqual(errors,[]);A.ok(![...protocols].some(x=>/^(https?|wss?):/.test(x)));
 const result={browser:b.version(),cases,legacySeen:true,replay:true,skip:true,errors,protocols:[...protocols]};if(out)fs.writeFileSync(path.join(out,'tour-result.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})