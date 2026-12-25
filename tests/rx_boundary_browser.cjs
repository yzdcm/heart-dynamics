'use strict';
// Actual local offline Edge page. No signed-in profile; controls use DOM events.
const {spawn}=require('node:child_process'),{once}=require('node:events'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const exe='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const html=path.resolve(process.argv[2]),profile=path.resolve('dist','rx-N09-N11-edge-'+process.pid),sleep=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync(profile,{recursive:true});
let edge=spawn(exe,['--headless=new','--disable-gpu','--enable-unsafe-swiftshader','--mute-audio','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1366,850','about:blank'],{windowsHide:true,stdio:'ignore'});
(async()=>{
 let port,ws;
 try{
  for(let i=0;i<300;i++){const f=path.join(profile,'DevToolsActivePort');if(fs.existsSync(f)){port=+fs.readFileSync(f,'utf8').split('\n')[0];break}await sleep(200)}
  A.ok(port,'DevTools port unavailable');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);await once(ws,'open');
  const pending=new Map(),exceptions=[];let seq=0;
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const {resolve,reject}=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text)});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));setTimeout(()=>{if(pending.delete(id))reject(Error('CDP time limit '+method))},60000).unref()});
  await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"if(location.protocol==='file:'){localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='en';localStorage.cardiacPrepPolicy='demand'}"});
  await send('Page.navigate',{url:pathToFileURL(html).href});
  const evaluate=async(expression)=>{
    const v=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if(v.exceptionDetails)throw Error(JSON.stringify(v.exceptionDetails));
    return v.result.value
  };
  for(let i=0;i<240;i++){if(await evaluate("typeof tm!=='undefined'&&!!tm&&typeof rxUI!=='undefined'&&!!document.querySelector('#rxGive')"))break;if(i===239)throw Error('page initialization timed out');await sleep(250)}
  const preamble="const C=id=>{const e=document.getElementById(id);if(!e||e.disabled)throw Error('Cannot click '+id);e.click()};const I=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};const snap=()=>({sec:bodySim.start.sec,hr:tm.hr,map:tm.hemo.map,steady:!!bodySim.track?.ready,extrap:tm.extrapolated,ref:bodySim.rxSession?.base,ce:rxList()[0]?.ce??null,delta:document.querySelector('#rxMetrics>div>span')?.textContent,status:$('rxStatus').textContent});const reset=()=>{C('resetAll');if(state.run)C('play');C('replayCase')};";
  const run=s=>evaluate('(()=>{'+preamble+s+'})()');
  const report={browser:await evaluate('navigator.userAgent'),file:html};
  // Pause/replay creates exact P, then choose exercise and give a pump via the visible drug panel.
  report.ref=await run("if($('wtSkip')?.offsetWidth)$('wtSkip').click();reset();I('scenario','exercise');const prev={hr:bodySim.start.hemo.hr,map:bodySim.start.hemo.map,co:bodySim.start.hemo.co,svr:bodySim.start.hemo.svr,pr:bodySim.start.prev.q};const now=snap();C('rxOpen');I('rxDrug','ne');C('rxPump');C('rxGive');return {prev,now,got:snap()};");
  A.deepEqual(report.ref.got.ref,report.ref.prev);
  // A typical drug trial at rest drives an initially out-of-range transient.
  report.settle=await run("reset();C('rxOpen');I('rxDrug','epi');C('rxPump');C('rxDose');I('rxExactValue','4');C('rxExactApply');C('rxGive');C('rxLimit');return snap();");
  A.ok(report.settle.steady&&report.settle.sec>20&&report.settle.sec<101,'convergence restored');
  // Zero-effect low and high manual extremes through ordinary sliders.
  report.zero=await run("let rows=[];for(const [hr,s,v] of [[40,0,100],[160,100,0]]){reset();C('handMode');I('hr',hr);I('sym',s);I('vagus',v);C('replayCase');const before=snap();C('rxOpen');I('rxDrug','phe');C('rxPump');C('rxGive');const after=snap();rows.push({before,after,net:tm.rx.sites.map(x=>x.delta),rateLocked:state.lock})}return rows;");
  for(const v of report.zero){A.equal(v.before.hr,v.after.hr);A.equal(v.after.ce,0);A.ok(v.net.every(x=>x===0));A.ok(!v.rateLocked)}
  A.equal(report.zero[0].before.hr,19);A.equal(report.zero[1].before.hr,191);
  report.exceptions=exceptions;A.deepEqual(exceptions,[]);console.log(JSON.stringify(report,null,2));
  try{await send('Browser.close')}catch{}
 } finally {if(ws)ws.close();if(edge.exitCode===null)edge.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
