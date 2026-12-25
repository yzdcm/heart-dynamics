
"""Offline browser entry, visible coronary controls and pressure replay."""
from monitor_controls import click_control
from pathlib import Path
from playwright.sync_api import sync_playwright
from argparse import ArgumentParser
import json,os
p=ArgumentParser()
p.add_argument('file',type=Path)
p.add_argument('--browser',default=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
args=p.parse_args()
results=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=args.browser,headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-gpu-sandbox'])
 for w in [1280,390]:
  c=b.new_context(viewport={'width':w,'height':850},offline=True,device_scale_factor=1)
  page=c.new_page();errors=[];net=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:net.append(r.url.split(':')[0]))
  page.set_default_timeout(45000)
  page.goto(args.file.resolve().as_uri(),wait_until='load')
  page.wait_for_function("typeof tm==='object' && !!document.querySelector('#corMode')?.onchange")
  if page.locator('#walk').is_visible():page.keyboard.press('Escape')
  if page.evaluate('state.run'):page.locator('#play').click()
  # Select via actual button, not mutating state.
  click_control(page, '[data-panel="5"]')
  page.locator('#corMode').wait_for(state='visible')
  assert page.locator('#corMode').input_value()=='relative'
  assert page.evaluate('tm.endZ.length===12')
  for lang in ['en','zh-CN']:
   if page.locator('html').get_attribute('lang')!=lang:
    page.locator('#hdOpenSettings').click()
    page.locator('#langChoice').click()
    page.locator('#hdCloseSettings').click()
   assert page.locator('html').get_attribute('lang')==lang
   for mode in ['fixed','auto','hyperemic','relative']:
    page.locator('#corMode').select_option(mode)
    page.wait_for_function('(expected)=> (tm.coronaryMode||"relative")===expected',arg=mode)
    if mode!='relative':
     assert page.evaluate('tm.endZ.length===14')
     assert page.locator('#perfCanvas').bounding_box()['height']>=150
     page.locator('#corReserveBtn').click()
     assert page.locator('#corDetails').is_visible()
     assert page.locator('#corReadouts').is_visible()
     assert 'mL/min' in page.locator('#corFlowRead').inner_text()
     assert page.locator('#corReserveRead').inner_text()!=''
     assert page.evaluate('corReserveData!==null')
     assert page.evaluate('!!tm.coronarySummary')
     assert ('Net PV work' if lang=='en' else '每搏净 PV 外功') in page.locator('#corEnergyRead').inner_text()
     page.locator('#corDetailClose').click()
    else:assert page.evaluate('tm.endZ.length===12')
   results.append({'width':w,'lang':lang,'errors':errors,'network':sorted(set(net))})
  assert not errors,errors
  assert not (set(net)-{'file','blob'}),net
  c.close()
 b.close()
print(json.dumps(results,ensure_ascii=False))
