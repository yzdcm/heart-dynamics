"""Edge functional tests of the actual, standalone V2.8 artifact."""
from pathlib import Path
import os,sys,json
from playwright.sync_api import sync_playwright
source=Path(sys.argv[1] if len(sys.argv)>1 else '心脏动力学-V2.8.html').resolve()
assert source.exists()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--disable-background-networking','--allow-file-access-from-files','--use-angle=d3d11','--enable-gpu'])
 p=b.new_page(viewport={'width':1480,'height':928})
 errs=[];accept=[False];prompts=[]
 def answer(d):
  prompts.append(d.message)
  if accept[0]:d.accept()
  else:d.dismiss()
 p.on('pageerror',lambda e:errs.append(e.stack[:500]))
 p.on('dialog',answer)
 p.add_init_script("""localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand';const RAF=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=(f)=>f.name==='playloop'?0:RAF(f)""")
 p.goto(source.as_uri());p.wait_for_function("typeof tm!=='undefined'")
 j=p.evaluate
 def run(s):return j('()=>{'+s+';resize();draw();return [bodySim.adultVariant,organ.scale.x,tm.hr,tm.pr,rxList().length,beam.unit]}')
 print('Browser',b.version,p.title(),flush=True)
 def choose(k):
  p.select_option('#scenario',value='pop:'+k,timeout=2500)
  return run('')
 run('');keys=j('Object.keys(adultVariantProfiles)')
 for k in keys:
  a=choose(k)
  assert a[0]==k,a
  print('Profile',a,flush=True)
  expected=j("populationExample(bodySim.adultVariant)?.length??1")
  assert abs(a[1]-expected)<1e-6 and abs(a[5]-2.4*expected)<1e-6,(k,a,expected)
  run("switchMode(4)")
  assert j("organ.scale.x===1&&acousticWindow.enabled&&Number.isFinite(beam.unit)"),k
  run("switchMode(0)")
  if k in ['smallerAdult','tallerAdult','olderSedentary']:
   run("if(!rxShown())rxShowLab();rxSelect('iso');rxUI.level=.3;rxAct('pump')")
  result=j("""async ()=>{
    const input=structuredClone({start:bodySim.start,auto:bodySim.auto,hand:bodySim.hand,scene:bodySim.scene,effort:bodySim.effort,vent:bodySim.vent,respRate:bodySim.respRate,onset:bodySim.onset,ref:bodySim.ref,mechanicsMode:bodySim.mechanicsMode,adultVariant:bodySim.adultVariant,olderResponse:bodySim.olderResponse,coronaryMode:bodySim.coronaryMode});
    const url=URL.createObjectURL(new Blob([beatWorkerSource],{type:'text/javascript'})),ww=new Worker(url);
    const z=await new Promise((resolve,reject)=>{ww.onmessage=e=>resolve(e.data);ww.onerror=e=>reject(e.message);ww.postMessage({stamp:1,input,dominance:state.dominance})});
    ww.terminate();URL.revokeObjectURL(url);
    const a=solveBeat(input,state.dominance),v=z.beat,l=profiles(a);
    let n=0;function same(A,B){
     if(!A||typeof A!=='object'){if(!Object.is(A,B))throw Error('value mismatch');n++;return}
     if(ArrayBuffer.isView(A)){if(!B||A.length!==B.length)throw Error('array length');
      for(let i=0;i<A.length;i++){if(!Object.is(A[i],B[i]))throw Error('numeric mismatch');n++}return}
     for(const k of Object.keys(A))same(A[k],B[k])
    }
    for(const k of ['pr','hr','qr','data','hemo','endZ','ec','rx'])same(a[k],v[k]);
    same(l,z.trace);return n
   }""")
  print('worker',k,result,flush=True)
  if j('!!bodySim.rxSession'):run('rxClear()')
 choose('smallerAdult')
 run("if(!rxShown())rxShowLab();rxSelect('ne');rxUI.way=0;rxUI.level=1;rxSync()")
 assert abs(float(j("$('rxDose').dataset.predictedCp"))-1.25)<1e-6
 run("rxUI.level=rxDoseBounds('ne').max;rxSync()")
 assert j("$('rxGive').disabled")
 run("rxUI.level=1;rxSync()")
 p.locator('#rxMatchCp').click();run('')
 assert j("rxUI.byTarget&&Number($('rxDose').dataset.predictedCp)===1")
 p.locator('#rxGive').click()
 assert j('rxList().length===1&&Math.abs(rxList()[0].fast+rxList()[0].slow-1)<1e-9')
 assert choose('schoolChild')[0]=='smallerAdult' and j('rxList().length===1')
 accept[0]=True
 assert choose('schoolChild')[0]=='schoolChild' and j('!bodySim.rxSession&&!rxList().length')
 run("if(!rxShown())rxShowLab();rxAct('inject');rxAct('pump')")
 assert j("!rxList().length&&$('rxGive').disabled&&!rxUI.byTarget")
 choose('smallerAdult');run("if(!rxShown())rxShowLab();rxSelect('ne');rxUI.way=1;rxUI.level=.5;rxAct('pump')")
 before=j('JSON.stringify([bodySim.start,state.clock,bodySim.rxSession])')
 run("steadyCompare();$('steadyB').value='rest';$('adultArmB').value='tallerAdult';$('adultArmB').onchange()")
 assert j("($('steadyRows').innerText.match(/0.50 U/g)||[]).length===2&&$('steadyRows').innerText.includes('SVI')"),j("$('steadyRows').innerText")
 p.select_option('#rxMatchMethod',value='rate')
 assert j("$('steadyRows').innerText.includes('0.36 U')")
 p.select_option('#adultArmB',value='adolescent')
 assert j("$('steadyMissing').innerText.length>8")
 run("$('steadyDialog').close()")
 assert j('JSON.stringify([bodySim.start,state.clock,bodySim.rxSession])')==before
 choose('olderSedentary')
 run("$('hdOpenSettings').click();$('hdTabPhys').click()")
 p.locator('#cohortScale').uncheck();p.locator('#cohortBeta').uncheck()
 assert j("!subjectScaleView&&!bodySim.olderResponse")
 run("$('hdCloseSettings').click()")
 for en in ['false','true','false','true']:
  run('changeLanguage('+en+')')
  assert j("$('cohortScaleName').textContent.includes('common scale')")==(en=='true')
  assert not j("$('cohortBeta').checked")
 choose('tallerAdult')
 assert j("organ.scale.x===1")
 run("$('resetAll').click()")
 assert j("bodySim.adultVariant==='reference'&&bodySim.olderResponse&&subjectScaleView&&!rxList().length&&bodySim.vent&&bodySim.hand.bpm===80")
 choose('smallerAdult')
 for w,h in [(1366,768),(390,844),(768,1024)]:
  p.set_viewport_size(dict(width=w,height=h));run("if(!rxShown())rxShowLab()")
  p.wait_for_timeout(140);run('')
  print('viewport',w,j("[innerWidth,document.documentElement.scrollWidth,$('rxSizeRow').clientWidth,$('rxSizeRow').scrollWidth]"),flush=True)
  assert j("document.documentElement.scrollWidth<=innerWidth+1&&$('rxSizeRow').scrollWidth<=$('rxSizeRow').clientWidth+1")
 print('Confirmations',len(prompts),'errors',errs,flush=True)
 assert len(prompts)>=2 and not errs
 b.close()
 print('PASS')

