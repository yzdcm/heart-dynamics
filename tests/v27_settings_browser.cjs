'use strict';
// V2.7 Settings acceptance against a built, offline HTML file. All actions use
// native, visible controls; model access below is read-only verification.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const args=process.argv.slice(2),[file,exe]=args,out=args.slice(2).find(x=>!x.startsWith('--'));
const s3Arg=args.find(x=>x.startsWith('--default-s3=')),wantS3=s3Arg?Number(s3Arg.split('=')[1]):null;
const wantWindow=args.includes('--window-on')?true:args.includes('--window-off')?false:null;
if(!file||!exe)throw Error('node tests/v27_settings_browser.cjs file.html Edge.exe [output-dir] [--default-s3=0|1|2] [--window-on|--window-off]');
if(wantS3!==null&&!([0,1,2].includes(wantS3)))throw Error('Expected S3 default 0, 1, or 2');
(async()=>{
 const b=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--enable-unsafe-swiftshader','--disable-background-networking']});
 const errors=[],requests=new Set(),snapshots=[],passed=[];
 try{
  const ctx=await b.newContext({offline:true,viewport:{width:1366,height:864},deviceScaleFactor:1});
  await ctx.addInitScript(()=>{if(!localStorage.getItem('cardiacLanguage'))localStorage.setItem('cardiacLanguage','zh');localStorage.setItem('cardiacQuickTourSeen','1');localStorage.setItem('cardiacPrepPolicy','demand')});
  const p=await ctx.newPage();p.setDefaultTimeout(28000);
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.add(new URL(r.url()).protocol));
  const l=s=>p.locator(s),click=s=>l(s).click(),sel=(s,v)=>l(s).selectOption(String(v)),js=f=>p.evaluate(f);
  const open=()=>click('#hdOpenSettings'),close=()=>click('#hdCloseSettings');
 const openPhys=async()=>{await open();await click('#hdTabPhys')};
  const stack=()=>js(()=>Array.from(document.querySelectorAll('dialog[open]'),d=>d.id).sort());
  async function pausedState(){return js(()=>({sec:bodySim.start.sec,beat:bodySim.start.seq,clock:state.clock,scene:bodySim.scene,mode:bodySim.mechanicsMode,cor:bodySim.coronaryMode||'relative',adult:adultVariantKey(bodySim.adultVariant),history:bodySim.history.length,rx:rxList().length}))}
  function note(s){passed.push(s);console.log('OK '+s)}
  async function verifyTab(k){
   assert.equal(await l('#hdTab'+k).getAttribute('aria-selected'),'true');
   const active=await js(()=>Array.from(document.querySelectorAll('#hdPrefsBody>[role=tabpanel]')).filter(n=>!n.hidden&&n.getClientRects().length).map(n=>n.id));
   assert.deepEqual(active,['hdGroup'+k])
  }
  await p.goto(pathToFileURL(path.resolve(file)).href,{waitUntil:'load',timeout:150000});
  if(await l('#wtSkip').isVisible())await click('#wtSkip');
  if(await js(()=>state.run))await click('#play');
  const defaults=await js(()=>({s3:s3UI.mode,window:acousticWindow.enabled}));
  if(wantS3!==null)assert.equal(defaults.s3,wantS3,'configured startup S3 mode');
  if(wantWindow!==null)assert.equal(defaults.window,wantWindow,'configured startup acoustic window');
  assert.equal(await p.title(),'心脏动力学 V2.7');
  assert.equal((await l('.eyebrow').first().innerText()).trim(),'V2.7');
  if(await l('#monitorMoreToggle').count()&&!await l('#ecToggle').isVisible())await click('#monitorMoreToggle');
  assert.match(await l('#ecToggle').innerText(),/兴奋|E.C/i);
  if(await l('#moreMonitors[open]').count())await p.keyboard.press('Escape');
  note('title simplified; E–C monitor remains');
  for(let mode=0;mode<6;mode++){
    await click('[data-mode="'+mode+'"]');await open();await verifyTab('General');assert.ok(await l('#langChoice').isVisible());
    assert.equal(await js(()=>state.mode),mode);await close();
    assert.equal(await js(()=>document.activeElement.id),'hdOpenSettings');
  }
  note('all six modules open settings and restore focus without navigation');
  await click('[data-mode="0"]');await openPhys();
  assert.equal(await l('#hdPeri').isChecked(),true);assert.equal(await l('#hdSeptal').isChecked(),true);
  assert.equal(await l('#hdCorModel').inputValue(),'relative');assert.equal(await l('#hdS3Mode').inputValue(),String(defaults.s3));
  assert.ok(await l('#adultVariantSelect').isVisible());assert.ok(await l('#adultVariantSelect option').count()>=3);
  assert.equal(await l('#hdBreathing').isChecked(),await l('#breathing').getAttribute('aria-pressed')==='true');
  const steady=await pausedState();
  await click('#hdPeri');assert.equal(await js(()=>bodySim.mechanicsMode),2);await click('#hdSeptal');assert.equal(await js(()=>bodySim.mechanicsMode),0);
  await click('#mechanicsOpen');assert.deepEqual(await stack(),['settings']);assert.equal(await l('#periToggle').getAttribute('aria-pressed'),'false');
  await click('#periToggle');await click('#septalToggle');await p.keyboard.press('Escape');await openPhys();
  assert.equal(await l('#hdPeri').isChecked(),true);assert.equal(await l('#hdSeptal').isChecked(),true);
  const initialBreath=await l('#hdBreathing').isChecked();await click('#hdBreathing');assert.equal(await l('#breathing').getAttribute('aria-pressed'),String(!initialBreath));
  await close();await click('#breathing');await openPhys();assert.equal(await l('#hdBreathing').isChecked(),initialBreath);
  await sel('#hdCorModel','auto');assert.equal(await js(()=>bodySim.coronaryMode),'auto');
  await close();await click('[data-mode="1"]');await sel('#corMode','fixed');await openPhys();
  assert.equal(await l('#hdCorModel').inputValue(),'fixed');await sel('#hdCorModel','relative');
  await sel('#hdS3Mode',2);assert.equal(await js(()=>s3UI.mode),2);
  assert.equal(await l('#sound').getAttribute('aria-pressed'),'false');
  await close();await click('#siteToggle');assert.equal(await l('[data-s3="2"]').getAttribute('aria-pressed'),'true');
  await click('[data-s3="1"]');await p.keyboard.press('Escape');await openPhys();
  assert.equal(await l('#hdS3Mode').inputValue(),'1');await sel('#hdS3Mode',0);
  const after=await pausedState();for(const key of ['sec','beat','clock','history','rx','adult','scene','mode','cor'])assert.equal(after[key],steady[key],key);
  note('model-owned two-way mechanics, breathing, coronary and S₃; paused history preserved; muted');
  await close();await sel('#scenario','strain');await openPhys();
  assert.ok(await l('#hdBreathing').isDisabled());assert.ok(await l('#hdBreathLock').isVisible());
  await close();await sel('#scenario','rest');await openPhys();
  assert.ok(!await l('#hdBreathing').isDisabled());assert.ok(!await l('#hdBreathLock').isVisible());
  note('respiration follows the Valsalva lock and unlock; explanation appears only during strain');
  await click('#hdTabEcho');await verifyTab('Echo');assert.equal(await l('#hdWindowEnabled').isChecked(),defaults.window);assert.equal(await js(()=>state.mode),1);
  if(!await l('#hdWindowEnabled').isChecked())await click('#hdWindowEnabled');assert.equal(await js(()=>acousticWindow.enabled),true);
  await click('#windowLessonOpen');assert.ok((await stack()).includes('hdPreferences'));assert.ok(await l('#windowLessonToggle').isChecked());
  await sel('#windowMHz',5);await click('#windowLessonToggle');await click('#windowLessonClose');
  assert.deepEqual(await stack(),['hdPreferences']);assert.equal(await l('#hdWindowEnabled').isChecked(),false);
  assert.equal(await js(()=>acousticWindow.mhz),5);assert.equal(await js(()=>state.mode),1);
  await sel('#hdEchoTrace',3);assert.equal(await js(()=>us.wave),3);await close();
  await click('[data-mode="4"]');await p.waitForFunction(()=>state.mode===4&&us.ready&&beam.hit);
  assert.ok(await l('#hdEchoShortcut').isVisible());assert.ok(!await l('#dopplerLabOpen').isVisible());assert.ok(!await l('#windowLessonOpen').isVisible());
  for(const s of ['#openAtlas','#dpx','[data-color="1"]','#echoLabel','[data-wave="2"]','[data-wave="0"]','[data-wave="1"]'])assert.ok(await l(s).isVisible(),s);
  await click('#hdEchoShortcut');await verifyTab('Echo');assert.equal(await l('#hdEchoTrace').inputValue(),'3');
  await click('#dopplerLabOpen');await sel('#pwPRF',500);await sel('#colorPRF',2000);await click('[data-dlab="4"]');
  assert.deepEqual(await stack(),['hdPreferences']);assert.equal(await l('#hdEchoTrace').inputValue(),'4');
  await click('#hdWindowEnabled');await sel('#hdEchoTrace',1);await close();
  assert.equal(await js(()=>{const v=acousticWindow.enabled&&us.wave===1&&+$('pwPRF').value===500;return !!v}),true);
  assert.equal(await js(()=>document.activeElement.id),'hdEchoShortcut');assert.ok(await l('#windowLessonTag').isVisible());
  await click('#hdEchoShortcut');await click('#hdWindowEnabled');await click('#dopplerLabOpen');await sel('#pwPRF',0);await sel('#colorPRF',0);
  await p.keyboard.press('Escape');assert.deepEqual(await stack(),['hdPreferences']);await close();await click('[data-wave="0"]');
  await click('#hdEchoShortcut');assert.equal(await l('#hdEchoTrace').inputValue(),'0');await close();
  note('one echo shortcut; original scan tools remain; settings↔labs/native controls, suspended traces, solver Q');
  await click('#manual');await click('#hdGuideSettings');await verifyTab('General');await p.keyboard.press('Escape');
  assert.deepEqual(await stack(),['help']);assert.equal(await js(()=>document.activeElement.id),'hdGuideSettings');await p.keyboard.press('Escape');
  assert.deepEqual(await stack(),[]);note('nested guide modal restores parent and opener');
  if(out)fs.mkdirSync(out,{recursive:true});
  for(const width of [1366,390,320]){
   await p.setViewportSize({width,height:width===1366?864:844});
   for(const lang of ['zh-CN','en']){
    await open();if(await l('html').getAttribute('lang')!==lang)await click('#langChoice');
    assert.equal(await l('html').getAttribute('lang'),lang);assert.equal(await p.title(),lang==='en'?'Cardiac Dynamics V2.7':'心脏动力学 V2.7');
    for(const tab of ['General','Phys','Echo']){
      await click('#hdTab'+tab);await verifyTab(tab);
      const bds=await js(()=>{
       const d=document.querySelector('#hdPreferences'),body=document.querySelector('#hdPrefsBody'),tab=d.querySelector('[role=tab][aria-selected=true]'),r=d.getBoundingClientRect();
       const lang=(document.documentElement.lang==='en'?'zh-CN':'en');
       const other=[...d.querySelectorAll('.hdPair>span[lang="'+lang+'"]')].some(x=>x.getClientRects().length);
       const visible=[...d.querySelectorAll('select,input,button')].filter(e=>e.getClientRects().length);
       return {x:r.left,right:r.right,y:r.top,bottom:r.bottom,ww:innerWidth,hh:innerHeight,
        hScroll:body.scrollWidth-body.clientWidth,overflow:visible.some(x=>x.getBoundingClientRect().right>r.right+1),tab:tab.textContent,other}
      });
      assert.ok(bds.x>=-1&&bds.right<=bds.ww+1&&bds.y>=-1&&bds.bottom<=bds.hh+1&&bds.hScroll<=1&&!bds.overflow&&!bds.other,JSON.stringify(bds));
      const field=l(tab==='Phys'?'#hdS3Mode option:checked':tab==='Echo'?'#hdEchoTrace option:checked':'#hdModelQualitySelect option:checked');
      assert.ok((await field.textContent()).trim());
      snapshots.push([width,lang,tab,bds.hScroll]);
      if(out&&((lang==='zh-CN'&&tab==='Phys')||(lang==='en'&&tab==='Echo'))&&width!==320)await l('#hdPreferences').screenshot({path:path.join(out,'settings-'+width+'-'+lang+'-'+tab+'.png')});
    }
    await l('#hdTabEcho').focus();await p.keyboard.press('Home');assert.equal(await js(()=>document.activeElement.id),'hdTabGeneral');
    await p.keyboard.press('ArrowRight');await verifyTab('Phys');await p.keyboard.press('ArrowRight');await verifyTab('Echo');
    await p.keyboard.press('ArrowLeft');await verifyTab('Phys');await p.keyboard.press('End');await verifyTab('Echo');
    await p.keyboard.press('Home');await verifyTab('General');await p.keyboard.press('Tab');assert.equal(await js(()=>document.activeElement.id),'langChoice');await close();
    const toolbar=await js(()=>{const s=$('hdEchoShortcut'),head=s.closest('.miniHead'),h=head.getBoundingClientRect(),
     r=s.getBoundingClientRect(),title=head.querySelector('strong').getBoundingClientRect(),first=head.querySelector('.seg').getBoundingClientRect();
     return {left:r.left-head.getBoundingClientRect().left,right:r.right-h.right,titleOverlap:title.right-first.left}});
    assert.ok(toolbar.left>=0&&toolbar.right<=1&&toolbar.titleOverlap<=1,JSON.stringify(toolbar))
   }
  }
  note('18 tab/language/width views, reachable controls, single visible panel and roving keyboard');
  await p.setViewportSize({width:1366,height:864});await click('#resetAll');await openPhys();
  assert.equal(await l('#hdPeri').isChecked(),!!(await js(()=>bodySim.mechanicsMode&1)));
  assert.equal(await l('#hdS3Mode').inputValue(),String(defaults.s3));await click('#hdTabEcho');assert.equal(await l('#hdWindowEnabled').isChecked(),defaults.window);assert.equal(await l('#hdEchoTrace').inputValue(),'0');
  assert.deepEqual(await js(()=>({s3:s3UI.mode,window:acousticWindow.enabled})),defaults);
  assert.equal(await l('#windowMHz').inputValue(),'3');await close();assert.equal(await l('#sound').getAttribute('aria-pressed'),'false');
  note('experiment reset projects canonical defaults; never enabled sound');
  await open();await verifyTab('General');
  if(await l('html').getAttribute('lang')!=='en')await click('#langChoice');await close();
  await p.reload({waitUntil:'load',timeout:150000});assert.equal(await l('html').getAttribute('lang'),'en');
  if(await js(()=>state.run))await click('#play');await open();await verifyTab('General');assert.ok(await l('#langChoice').isVisible());
  assert.equal(await l('#langChoice').innerText(),'中文');
  assert.deepEqual(await js(()=>Array.from(document.querySelectorAll('#hdPrefsTabs [role=tab]'),e=>e.id)),['hdTabGeneral','hdTabPhys','hdTabEcho']);
  assert.equal(await l('#hdGroupGeneral #langChoice').count(),1);await close();
  await sel('#scenario','pop:schoolChild');await openPhys();
  assert.equal(await l('#adultVariantSelect').inputValue(),'schoolChild');assert.deepEqual(await js(()=>Array.from($('hdCorModel').options,o=>o.disabled)),[false,true,true,true]);
  assert.ok(await l('#hdS3Scope').isVisible());await sel('#adultVariantSelect','reference');
  assert.deepEqual(await js(()=>Array.from($('hdCorModel').options,o=>o.disabled)),[false,false,false,false]);assert.ok(!await l('#hdS3Scope').isVisible());await close();
  note('General defaults and language persists; child/adult Settings remain canonical');
  assert.deepEqual(errors,[]);assert.ok(![...requests].some(x=>['http:','https:','ws:','wss:'].includes(x)));
  const report={browser:b.version(),defaults,passed,snapshots,pageErrors:errors,protocols:[...requests]};
  if(out)fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});