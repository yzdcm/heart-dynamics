"""Verify hidden telemetry optimization without changing displayed values or controls."""
from monitor_controls import click_control
from pathlib import Path
import argparse, json, hashlib
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser(description=__doc__);a.add_argument('html',type=Path);a.add_argument('--browser',required=True);p=a.parse_args()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=p.browser,headless=True,args=['--enable-unsafe-swiftshader','--mute-audio'])
 try:
  q=b.new_page(viewport={'width':1280,'height':850},offline=True)
  err=[];q.on('pageerror',lambda e:err.append(str(e)));q.set_default_timeout(30000)
  q.add_init_script("localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='en';localStorage.cardiacPrepPolicy='demand'")
  q.goto(p.html.resolve().as_uri(),wait_until='load',timeout=110000)
  def click(x):click_control(q, x if x.startswith(('#','[','.')) else '#'+x)
  def ev(x):return q.evaluate(x)
  if q.locator('#wtSkip').is_visible():click('wtSkip')
  if ev('state.run'):click('play')
  def check():
   return ev("""()=>{let b=tm.data,fmt=a=>Math.min(...a).toFixed(2)+' – '+Math.max(...a).toFixed(2);return $('mechanicsStatus').innerText.includes(fmt(b.pericardial)+' mmHg')&&$('mechanicsStatus').innerText.includes(fmt(b.septalShift)+' mL')}""")
  click('hdOpenSettings')
  if q.locator('#hdTabPhys').count():click('hdTabPhys')
  click('mechanicsOpen');assert check()
  q.keyboard.press('Escape')
  # Count actual DOM changes using observers installed on the existing elements.
  ev("""()=>{window.countHidden={status:0,peri:0,sept:0,adult:0};
    for(let [id,k,opt] of [['mechanicsStatus','status',{subtree:true,childList:true,characterData:true}],['periToggle','peri',{attributes:true,attributeFilter:['aria-pressed']}],['septalToggle','sept',{attributes:true,attributeFilter:['aria-pressed']}],['adultVariantSelect','adult',{attributes:true,attributeFilter:['aria-label']}]])
      new MutationObserver(rows=>countHidden[k]+=rows.length).observe($(id),opt)}""")
  # Trigger several publishes while the advanced dialog remains closed.
  click('rxOpen');click('rxGive');click('rxAdvance');click('rxClose')
  unchanged=ev('countHidden');assert unchanged=={'status':0,'peri':0,'sept':0,'adult':0},unchanged
  # The alternative general measurement entry must refresh all visible ranges.
  click('[data-panel="4"]');click('measures')
  if not ev("$('mechanicsPanel').open"):click('#mechanicsPanel>summary')
  q.wait_for_function("""()=>{let b=tm.data,f=a=>Math.min(...a).toFixed(2)+' – '+Math.max(...a).toFixed(2);return $('mechanicsStatus').innerText.includes(f(b.pericardial)+' mmHg')&&$('mechanicsStatus').innerText.includes(f(b.septalShift)+' mL')}""")
  assert check()
  click('periToggle')
  assert ev("!$('mechanicsStatus').innerText.includes('excess pressure')&&$('mechanicsStatus').innerText.includes('mL')")
  click('periToggle');assert check()
  q.keyboard.press('Escape');click('hdOpenSettings');click('langChoice');click('hdCloseSettings');click('hdOpenSettings')
  if q.locator('#hdTabPhys').count():click('hdTabPhys')
  click('mechanicsOpen')
  assert check() and '附加压' in q.locator('#mechanicsStatus').inner_text()
  q.keyboard.press('Escape');click('resetAll')
  if ev('state.run'):click('play')
  click('hdOpenSettings');assert ev("$('adultVariantSelect').value==='reference'");q.keyboard.press('Escape')
  assert ev("bodySim.mechanicsMode===3&&!tm.rx&&$('periToggle').getAttribute('aria-pressed')==='true'&&$('septalToggle').getAttribute('aria-pressed')==='true'")
  assert not err,err
  print(json.dumps({'candidateSha256':hashlib.sha256(p.html.read_bytes()).hexdigest(),'hiddenMutations':unchanged,'visibleRangesVerified':True,'alternateEntry':True,'bilingual':True,'reset':True,'errors':err}))
 finally:b.close()
