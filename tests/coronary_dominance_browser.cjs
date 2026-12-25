
'use strict';
// Real offline UI, with a silent temporary copy: block audio construction;
// do not generate/play any heart sound. All numerical/interaction source remains.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');
const {pathToFileURL}=require('url');
const {chromium}=require('playwright');
const file=path.resolve(process.argv[2]),src=fs.readFileSync(file,'utf8');
const marker='const soundPcm=[0,1,2,3].map(tonePcm).concat([s3Sample()]);';
assert.equal(src.split(marker).length,2,'expected singular sound entry');
const silent=file.replace(/\.html$/i,'.silent-n04-test.html');
assert.notEqual(file,silent);
fs.writeFileSync(silent,src.replace(marker,'const soundPcm=Array.from({length:5},()=>new Float32Array(0));'),{flag:'wx'});
(async()=>{
 let b;
 try{
  b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--enable-webgl','--use-angle=d3d11','--disable-gpu-sandbox']});
  const context=await b.newContext({viewport:{width:1280,height:900},offline:true,deviceScaleFactor:1});
  await context.addInitScript(()=>{const blocked=function(){throw Error('Audio disabled for numerical UI test')};Object.defineProperty(window,'AudioContext',{value:blocked,configurable:true});Object.defineProperty(window,'webkitAudioContext',{value:blocked,configurable:true})});
  const page=await context.newPage(),errors=[],net=[];page.setDefaultTimeout(45000);
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>net.push(r.url().split(':')[0]));
  await page.goto(pathToFileURL(silent).href,{waitUntil:'load'});
  await page.waitForFunction("typeof tm==='object' && !!document.querySelector('#corMode')?.onchange");
  if(await page.locator('#walk').isVisible())await page.keyboard.press('Escape');
  if(await page.evaluate('state.run'))await page.locator('#play').click();
  if(await page.evaluate('bodySim.vent'))await page.locator('#breathing').click();
  await page.locator('[data-mode="1"]').first().click();
  await page.locator('[data-panel="5"]').first().click();
  await page.locator('#corMode').selectOption('fixed');
  await page.locator('#jumpSteady').click();
  await page.waitForFunction('bodySim.track?.ready');
  assert(await page.locator('#jumpSteady').isDisabled());
  const observe=()=>page.evaluate(()=>({
   key:bodySim.track?.key??null,ready:!!bodySim.track?.ready,rows:bodySim.track?.rows.length??0,dom:state.dominance,
   currentDom:tm.coronaryDominance,t:bodySim.start.sec,z:bodySim.start.z.slice(),
   committedDom:bodySim.start.coronaryReg?.dominance??null,
   store:[tm.data.cStoreL[0],tm.data.cStoreR[0]],firstFlow:[tm.data.cArtL[0]*60,tm.data.cArtR[0]*60]
  }));
  const before=await observe();assert(before.dom===0&&before.committedDom===0);
  await page.locator('[data-dominance="1"]').click();
  const left=await observe();assert(left.dom===1&&left.currentDom===1&&left.committedDom===0);
  assert.equal(left.t,before.t);assert.deepEqual(left.z,before.z);assert(!left.ready&&left.rows===0);
  assert(!(await page.locator('#jumpSteady').isDisabled()));
  assert(Math.abs(left.store[0]+left.store[1]-before.z[12]-before.z[13])<1e-12);
  assert(Math.abs(left.store[1]-.5*before.z[13])<1e-12);
  await page.locator('[data-dominance="0"]').click();
  const back=await observe();assert.deepEqual(back.store,before.store);assert.deepEqual(back.z,before.z);
  await page.locator('[data-dominance="1"]').click();
  assert.deepEqual((await observe()).store,left.store);
  await page.locator('#jumpSteady').click();await page.waitForFunction('bodySim.track?.ready');
  const after=await observe();assert(after.committedDom===1&&after.ready&&after.t-before.t>=18);
  assert(await page.locator('#jumpSteady').isDisabled());
  assert.equal(errors.length,0,JSON.stringify(errors));assert(net.every(x=>['file','blob'].includes(x)),JSON.stringify(net));
  console.log(JSON.stringify({candidateSha256:crypto.createHash('sha256').update(src).digest('hex'),silentAudioTest:true,before,left,reselected:back,settledLeft:after,network:[...new Set(net)].sort(),pageErrors:errors},null,2));
  await context.close()
 }finally{if(b)await b.close();fs.unlinkSync(silent)}
})().catch(e=>{console.error(e);process.exitCode=1})
