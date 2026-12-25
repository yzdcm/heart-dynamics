
"""Exercise real controls via the local standalone HTML, not a development preview."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from argparse import ArgumentParser
import json, math
p=ArgumentParser()
p.add_argument('file',type=Path)
p.add_argument('--browser',default=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
args=p.parse_args()
rows=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=args.browser,headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-gpu-sandbox'])
 for w,h in [(1280,820),(390,844)]:
  c=b.new_context(viewport={'width':w,'height':h},offline=True,device_scale_factor=1)
  page=c.new_page();errors=[];net=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:net.append(r.url.split(':')[0]))
  page.add_init_script("localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand'")
  page.set_default_timeout(45000)
  page.goto(args.file.resolve().as_uri(),wait_until='load')
  page.wait_for_function("typeof tm==='object' && !!document.querySelector('#rxLevel')?.oninput")
  if page.locator('#walk').is_visible():page.keyboard.press('Escape')
  if page.evaluate('state.run'):page.locator('#play').click()
  page.locator('#rxOpen').click()
  dose=page.locator('#rxDose');slider=page.locator('#rxLevel');drug=page.locator('#rxDrug')
  clear=page.locator('#rxClear');inject=page.locator('#rxGive')
  def check(expr):assert page.evaluate(expr),expr
  def level(i):
   slider.fill(str(i))
  def bounds():return page.evaluate('rxDoseBounds(rxUI.key)')
  def clear_trial():
   if clear.is_enabled():clear.click()
  def row_fits():
   assert page.evaluate("(()=>{let x=$('rxLevel').parentElement;return x.scrollWidth-x.clientWidth<=2&&$('rxLevel').getBoundingClientRect().width>=25})()")
  for lang in ['en','zh-CN']:
   if page.locator('html').get_attribute('lang')!=lang:
    page.locator('#hdOpenSettings').click()
    page.locator('#langChoice').click()
    page.locator('#hdCloseSettings').click()
   ids=page.evaluate('Object.keys(rxAgents)')
   for id in ids:
    clear_trial();drug.select_option(id);page.locator('#rxBolus').click()
    for idx,val in [(1,.1),(10,1),(40,4)]:
     level(idx);assert abs(page.evaluate('rxUI.level')-val)<1e-12
    lo,hi=(bounds()[k] for k in ['min','max'])
    level(slider.get_attribute('min'));assert page.evaluate('rxUI.level')==lo
    row_fits();assert dose.inner_text().strip() not in ['0 U','0.0 U','0.00 U']
    level(slider.get_attribute('max'));assert page.evaluate('rxUI.level')==hi
    row_fits()
   drug.select_option('ne');clear_trial();page.locator('#rxBolus').click()
   lo,hi=(bounds()[k] for k in ['min','max'])
   before=page.evaluate('JSON.stringify([state.clock,bodySim.start.sec,rxList()])')
   dose.click();page.locator('#rxExactDialog').wait_for(state='visible')
   exact=page.locator('#rxExactValue')
   exact.fill(str(-lo));page.locator('#rxExactApply').click()
   assert page.locator('#rxExactDialog').is_visible()
   exact.fill(str(lo*1.37));page.locator('#rxExactApply').click()
   assert not page.locator('#rxExactDialog').is_visible()
   assert math.isclose(page.evaluate('rxUI.level'),lo*1.37,rel_tol=1e-12)
   assert before==page.evaluate('JSON.stringify([state.clock,bodySim.start.sec,rxList()])')
   inject.click()
   check("rxList().length===1 && rxList()[0].fast+rxList()[0].slow>0")
   page.locator('#rxAdvance').click()
   page.wait_for_function("Number($('rxCe').textContent)>0")
   assert page.locator('#rxCp').inner_text() not in ['0','0.000','0.00']
   # Tiny residual is not discarded when selecting a competing agonist.
   before=page.evaluate('JSON.stringify([state.clock,bodySim.start.sec,rxList()])')
   drug.select_option('epi');assert inject.is_disabled()
   assert before==page.evaluate('JSON.stringify([state.clock,bodySim.start.sec,rxList()])')
   clear_trial();drug.select_option('ne');page.locator('#rxBolus').click()
   level(slider.get_attribute('max'));inject.click()
   before=page.evaluate('JSON.stringify([state.clock,bodySim.start.sec,rxList()])')
   level(slider.get_attribute('min'));inject.click()
   assert before==page.evaluate('JSON.stringify([state.clock,bodySim.start.sec,rxList()])')
   check("rxUI.notice!==null")
   content=page.locator('#rxStatus').inner_text()
   assert ('Extended' in content if lang=='en' else '扩展' in content)
   clear_trial();drug.select_option('ne');page.locator('#rxPump').click()
   level(slider.get_attribute('min'));inject.click()
   page.locator('#rxLimit').click()
   check("rxList()[0].ce>0 && Math.abs(rxList()[0].ce/rxDoseBounds('ne').min-1)<1e-7")
   page.locator('#rxView1').click()
   assert page.evaluate("Array.from($('rxSites').children).some(x=>Number(x.children[2].textContent.replace('%',''))>0)")
   page.locator('#rxStop').click()
   check("rxList()[0].rate===0 && rxList()[0].ce>0")
   page.locator('#rxView0').click();clear_trial()
   rows.append({'width':w,'lang':lang,'agents':len(ids),'errors':errors,'schemes':sorted(set(net))})
  assert not errors,errors
  assert not(set(net)-{'file','blob'}),net
  c.close()
 b.close()
print(json.dumps(rows,ensure_ascii=False))
