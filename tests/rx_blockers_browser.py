"""New beta-blocker options and teaching effects through real offline controls."""
from argparse import ArgumentParser
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

def main():
 p=ArgumentParser(description=__doc__)
 p.add_argument('html',type=Path);p.add_argument('--browser',type=Path)
 p.add_argument('--registry-only',action='store_true',help='Test catalog before shared efficacy implementation is merged')
 a=p.parse_args()
 with sync_playwright() as w:
  opts={'headless':True,'args':['--enable-unsafe-swiftshader','--disable-background-networking']}
  if a.browser:opts['executable_path']=str(a.browser)
  b=w.chromium.launch(**opts)
  try:
   page=b.new_page(offline=True,viewport={'width':1366,'height':864})
   page.add_init_script("localStorage.cardiacLanguage='zh';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand'")
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.set_default_timeout(35000)
   page.goto(a.html.resolve().as_uri(),wait_until='load',timeout=120000)
   if page.locator('#wtSkip').is_visible():page.locator('#wtSkip').click()
   def click(s):page.locator(s).click()
   def sel(id):page.locator('#rxDrug').select_option(id)
   def js(s):return page.evaluate(s)
   if js('state.run'):click('#play')
   click('#rxOpen')
   ids=js("Array.from($('rxDrug').options,o=>o.value)")
   assert ids==['epi','ne','iso','phe','atr','pro','met','esm','car','pin','ace','ici'],ids
   assert js("Object.keys(rxAgents).every(id=>['ka','kb','ke','k10','k12','k21','cl'].every(k=>Number.isFinite(rxConstants(id)[k])&&rxConstants(id)[k]>0))")
   # All six added agents traverse the actual menu, common pump, effect compartment,
   # competing same-category guard, receptor panel and stop/clear path.
   rows={}
   for id,targets in [('met',[0,2]),('esm',[0,2]),('car',[0,1,2]),('pin',[0,2]),('ace',[0,2]),('ici',[0,2])]:
    sel(id)
    click('#rxView0')
    note=page.locator('#rxMechanism').inner_text()
    assert note and not js('rxList().length')
    click('#rxPump');click('#rxGive');click('#rxAdvance')
    r=js(f"""()=>{{const x=rxList().find(x=>x.id==='{id}');return {{ce:x.ce,pump:x.rate,share:tm.rx.sites.map(s=>s.share['{id}']||0),contribution:tm.rx.sites.map(s=>s.activation?.['{id}']||0),activity:tm.rx.sites.map(s=>s.active)}}}}""")
    assert r['ce']>0 and r['pump']>0,r
    assert all((v>0)==(i in targets) for i,v in enumerate(r['share'])),r
    if id in ('met','esm','ace'):assert r['share'][0]>r['share'][2],r
    if id=='ici':assert r['share'][2]>r['share'][0],r
    assert all(0<=v<=1 for v in r['activity']),r
    if not a.registry_only:
     if id in ('pin','ace'):assert r['contribution'][0]>0 and r['contribution'][2]>0,r
     else:assert not any(r['contribution']),r
    click('#rxView1')
    for site in targets:
     click(f'[data-rx-site="{site}"]')
     assert page.locator('#rxTarget').inner_text() and page.locator('#rxMechanism').inner_text()
    sel('pro');assert page.locator('#rxGive').is_disabled()
    sel('atr');assert page.locator('#rxGive').is_disabled()
    sel('iso');assert page.locator('#rxGive').is_enabled()
    if id=='pin':
     click('#rxGive');click('#rxAdvance')
     assert js("rxList().length===2 && tm.rx.sites[0].share.pin>0 && tm.rx.sites[0].share.iso>0")
     if not a.registry_only:assert js("tm.rx.sites[0].activation.pin>0 && tm.rx.sites[0].activation.iso>0")
    sel(id);click('#rxStop')
    assert js(f"rxList().find(x=>x.id==='{id}').rate===0")
    click('#rxClear'); assert js('!rxList().length && !bodySim.rxSession')
    rows[id]=r
   selectivity=js("""()=>{const occ=ce=>rxPD([{...rxEmpty('ici'),ce}],0,0).sites.map(s=>s.share.ici||0);return [occ(.1),occ(4)]}""")
   assert selectivity[0][2]>.6 and selectivity[0][0]<.1 and selectivity[1][0]>.4 and selectivity[1][2]>.95,selectivity
   # Same beta-selectivity in MET and ESM lets the normalized kinetic
   # difference be compared at an identical unit-concentration plateau.
   kinetics=js("""()=>{const after=id=>rxAdvance({...rxPlateau({...rxEmpty(id),rate:rxConstants(id).cl}),rate:0},300).ce;return [after('met'),after('esm')]}""")
   assert 0<=kinetics[1]<kinetics[0]<=1,kinetics
   if not a.registry_only:
    directions=js("""()=>{const d=(id,s)=>rxPD([{...rxEmpty(id),ce:1}],s,0).sites[0].delta;return [d('pin',-.3),d('pin',.8),d('ace',-.4),d('ace',.8)]}""")
    assert directions[0]>0>directions[1] and directions[2]>0>directions[3],directions
   else:directions=None
   # Language switching regenerates option and notes without changing choice.
   sel('ace')
   click('#hdOpenSettings');click('#langChoice');click('#hdCloseSettings')
   assert js("document.documentElement.lang==='en' && $('rxDrug').value==='ace'")
   assert 'Acebutolol' in page.locator('#rxDrug option:checked').inner_text()
   click('#rxView0');assert 'partial' in page.locator('#rxMechanism').inner_text()
   click('#hdOpenSettings');click('#langChoice');click('#hdCloseSettings')
   assert '醋丁洛尔' in page.locator('#rxDrug option:checked').inner_text()
   click('#rxHelp')
   assert js("$('help').open && !$('rxChapter').hidden")
   guide=page.locator('#rxChapter').text_content()
   assert all(t in guide for t in ['美托洛尔','艾司洛尔','卡维地洛','吲哚洛尔','醋丁洛尔','ICI 118,551']),guide[:1000]
   page.keyboard.press('Escape')
   assert not errors,errors
   print(json.dumps({'browser':b.version,'registryOnly':a.registry_only,'options':ids,'binding':rows,'ceAfter300s':kinetics,'iciSelectivity':selectivity,'isaDirection':directions,'pageErrors':errors},ensure_ascii=False))
  finally:b.close()
if __name__=='__main__':main()
