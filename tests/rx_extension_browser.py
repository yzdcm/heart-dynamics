"""Exercise exact user controls and independent class/physics state on the final offline file."""
import argparse,json,math
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser(description=__doc__);p.add_argument('html',type=Path);p.add_argument('--browser',required=True);a=p.parse_args()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=a.browser,headless=True,args=['--enable-unsafe-swiftshader','--mute-audio'])
 try:
  page=b.new_context(viewport={'width':1280,'height':820},offline=True).new_page();page.set_default_timeout(45000)
  errors=[];requests=set();page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.add(r.url.split(':',1)[0]))
  page.add_init_script("localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='en';localStorage.cardiacPrepPolicy='early'")
  page.goto(a.html.resolve().as_uri(),wait_until='load',timeout=120000)
  if page.locator('#wtSkip').is_visible():page.locator('#wtSkip').click()
  def click(x):page.locator(x if x.startswith(('#','[','.')) else '#'+x).first.click()
  def ev(x):return page.evaluate(x)
  def snap():return ev("JSON.stringify([state.clock,bodySim.start.sec,bodySim.rxSession?.revision||0,rxList(),tm.hr,tm.hemo])")
  def drug(id):page.locator('#rxDrug').select_option(id)
  def exact(value,valid=True):
   click('rxDose');page.locator('#rxExactValue').fill(str(value));click('rxExactApply')
   assert ev("$('rxExactDialog').open")!=valid
   if valid:assert math.isclose(ev('rxUI.level'),float(value),rel_tol=1e-12,abs_tol=0)
   else:click('rxExactCancel')
  if ev('state.run'):click('play')
  click('rxOpen')
  ids=ev("Array.from($('rxDrug').options).map(x=>x.value)")
  assert set(ids)==set('epi ne iso phe atr pro met esm car pin ace ici'.split())
  assert ev('rxUI.level')==.5
  # All new types are selectable through the real UI. Exact range is per-agent.
  bounds={}
  for id in ids:
   drug(id);m=ev('rxDoseBounds(rxUI.key)');bounds[id]=[m['min'],m['max']]
   assert m['min']<=.1 and m['max']>=4
   exact(m['min'])
   assert '0 U'!=page.locator('#rxDose').inner_text().strip()
   s=snap();exact(0,False);assert snap()==s
  click('resetAll')
  if ev('state.run'):click('play')
  click('rxOpen')
  drug('pin');click('rxBolus');min_d=bounds['pin'][0];exact(min_d);click('rxGive')
  assert ev("rxList().length===1&&rxList()[0].id==='pin'&&rxList()[0].fast+rxList()[0].slow>0")
  assert not ev("$('rxActive').hidden")
  click('rxAdvance');s=snap()
  drug('car');assert ev("$('rxGive').disabled");assert snap()==s
  drug('iso');limit=bounds['iso'][1];exact(limit);click('rxGive')
  assert ev("rxList().length===2&&rxList().some(x=>x.id==='pin')&&rxList().some(x=>x.id==='iso')")
  s=snap()
  # Second maximum bolus must be rejected or disabled before any boundary commits.
  if not ev("$('rxGive').disabled"):click('rxGive')
  assert snap()==s
  assert ev('rxExtended(rxList())')
  click('rxClear');assert ev("!rxList().length&&!tm.rx")
  drug('pin');click('rxPump');exact(.5);click('rxGive');click('rxAdvance');click('rxView1')
  assert ev("tm.rx.sites[0].activation.pin>0&&tm.rx.sites[0].block>0&&tm.rx.sites[0].external>0")
  assert 'ISA' in page.locator('#rxTarget').inner_text()
  assert ev("$('rxDrug').value==='pin'")
  # Combine a full agonist with ISA and enable both pressure mechanisms.
  drug('iso');exact(.3);click('rxGive');click('rxAdvance')
  click('rxClose');click('hdOpenSettings');click('mechanicsOpen')
  if not ev("$('mechanicsPanel').open"):click('#mechanicsPanel>summary')
  assert ev("bodySim.mechanicsMode===3&&bodySim.rest.mechanicsMode===3");page.keyboard.press('Escape')
  click('[data-mode="1"]');page.locator('#corMode').select_option('auto')
  assert ev("tm.mechanicsMode===3&&tm.coronaryMode==='auto'&&rxList().length===2")
  n=ev('beatPreparation.stats().accepted');assert not ev('beatPreparation.stats().blocked')
  click('play')
  page.wait_for_function('(n)=>beatPreparation.stats().accepted>n',arg=n,timeout=75000)
  click('play');assert ev("tm.rx.sites[0].activation.pin>0&&tm.rx.sites[0].activation.iso>0")
  exactWorker=ev("""()=>{const ref=solveBeat(bodySim,state.dominance);return ['hr','pr','hemo','control','rx','endZ'].every(k=>JSON.stringify(ref[k])===JSON.stringify(tm[k]))}""")
  assert exactWorker
  click('rxOpen');drug('pin');click('rxStop')
  assert ev("rxList().find(x=>x.id==='pin').rate===0&&rxList().find(x=>x.id==='iso').rate>0&&rxList().find(x=>x.id==='pin').ce>0")
  # Same state has bilingual, in-view dose dialog at CSS-narrow sizes.
  narrow=[]
  for width in [390,320]:
   page.set_viewport_size({'width':width,'height':844});click('rxDose')
   fit=ev("""()=>{let x=$('rxExactDialog'),p=x.getBoundingClientRect();return p.x>=-1&&p.right<=innerWidth+1&&x.scrollWidth<=x.clientWidth+2}""")
   assert fit,('exact dialog overflow',width);click('rxExactCancel');narrow.append(width)
  page.set_viewport_size({'width':1280,'height':820})
  click('hdOpenSettings');click('langChoice');click('hdCloseSettings');click('rxDose')
  assert ev("document.documentElement.lang==='zh-CN'&&$('rxExactTitle').textContent.includes('教学')")
  click('rxExactCancel');click('resetAll')
  assert ev("!rxList().length&&!tm.rx&&!bodySim.rxSession&&tm.mechanicsMode===3&&(tm.coronaryMode||'relative')==='relative'&&rxUI.level===.5")
  assert not errors,errors
  assert requests<={'file','blob'},requests
  print(json.dumps({'agents':ids,'bounds':bounds,'minAndMaxActualControls':True,'refusedRepeatedMaxWithoutCommit':True,'sameClassResidual':True,'acceptedWorker':ev('beatPreparation.stats().accepted'),'workerMatchesSyncFields':exactWorker,'narrowCSS':narrow,'reset':True,'bilingual':True,'errors':errors,'schemes':sorted(requests)},ensure_ascii=False))
 finally:b.close()
