"""Cross-check actual adult-variant and acoustic-window user controls on final offline file."""
from pathlib import Path
import argparse,hashlib,json,base64,io
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser(description=__doc__);p.add_argument('html',type=Path);p.add_argument('--browser',required=True);a=p.parse_args()
sha=hashlib.sha256(a.html.read_bytes()).hexdigest()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=a.browser,headless=True,args=['--enable-unsafe-swiftshader','--mute-audio'])
 try:
  q=b.new_context(viewport={'width':1280,'height':850},device_scale_factor=1,offline=True).new_page()
  q.set_default_timeout(45000);errors=[];schemes=set()
  q.on('pageerror',lambda e:errors.append(str(e)));q.on('request',lambda e:schemes.add(e.url.split(':')[0]))
  q.add_init_script("localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='en';localStorage.cardiacPrepPolicy='early';localStorage.setItem('hd.v1.modelDetail','high')")
  q.goto(a.html.resolve().as_uri(),wait_until='load',timeout=120000)
  def click(x):q.locator(x if x.startswith(('#','[','.')) else '#'+x).first.click()
  def ev(x):return q.evaluate(x)
  if q.locator('#wtSkip').is_visible():click('wtSkip')
  if ev('state.run'):click('play')
  def snap():return ev("JSON.stringify([state.clock,bodySim.start.seq,bodySim.start.sec,bodySim.start.z,rxList(),bodySim.rxSession?.revision||0])")
  def state():
   return ev("""()=>({variant:bodySim.adultVariant??'reference',scale:tm.load?.lvPassiveScale??1,refScale:bodySim.rest.load?.lvPassiveScale??1,matched:JSON.stringify(bodySim.ref)===JSON.stringify(bodyValues(bodySim.rest)),mechanics:tm.mechanicsMode??0,cor:tm.coronaryMode||'relative',hemo:tm.hemo})""")
  def open_adult():
   # Locate the same physiological settings dialog used for advanced mechanics.
   if q.locator('#adultVariantSelect').is_visible():return False
   click('hdOpenSettings')
   if q.locator('#hdTabPhys').count():click('hdTabPhys')
   if q.locator('#adultVariantSelect').is_visible():return True
   click('mechanicsOpen')
   assert q.locator('#adultVariantSelect').is_visible()
   return True
  def preset(key,keep=True):
   before=snap();opened=open_adult();q.locator('#adultVariantSelect').select_option(key)
   actual=state();expected=1.4 if key=='olderSedentary' else 1
   assert actual['variant']==key and actual['scale']==expected and actual['refScale']==expected and actual['matched'],actual
   if keep:assert snap()==before,'variant switch reset time/volume/drug'
   if opened:q.keyboard.press('Escape')
   return actual
  assert state()['mechanics']==3 and state()['variant']=='reference' and ev('acousticWindow.enabled&&windowLessonToggle.checked')
  # Compare replayed resting equations under the three preset names.
  def replay():
   click('replayCase')
   assert ev("rxList().length===0&&!tm.rx")
   return ev("""()=>({v:tm.data.lv[0],p:Array.from(tm.data.lv),vLV:Array.from(tm.data.vlv),ref:bodySim.ref,z:tm.endZ,hemo:tm.hemo})""")
  base=replay();sed=preset('olderSedentary');old=replay()
  assert old!=base, 'sedentary adult option did not alter the actual pressure-volume circulation'
  end=preset('olderEndurance');trained=replay()
  assert trained==base,'reference-equivalent preserved-compliance exemplar must not invent a difference'
  # A/B comparisons select variants independently, but must not alter live state.
  before=snap();click('steadyBtn')
  assert ev("$('steadyDialog').open");q.locator('#adultArmA').select_option('olderSedentary');q.locator('#adultArmB').select_option('olderEndurance')
  assert ev("$('adultArmA').value==='olderSedentary'&&$('adultArmB').value==='olderEndurance'&&$('steadyRows').innerText.includes('MAP')")
  q.keyboard.press('Escape');assert before==snap()
  # Active prescription-like model data are fictitious. Preserve both drugs and
  # the independently selected mechanics/coronary modes while changing preset.
  click('rxOpen');q.locator('#rxDrug').select_option('pin');click('rxPump');click('rxGive');click('rxAdvance')
  q.locator('#rxDrug').select_option('iso');click('rxGive');click('rxAdvance');click('rxClose')
  click('[data-mode="1"]');q.locator('#corMode').select_option('auto')
  assert ev("rxList().length===2&&tm.mechanicsMode===3&&tm.coronaryMode==='auto'")
  with_drug=preset('olderSedentary');assert with_drug['mechanics']==3 and with_drug['cor']=='auto'
  before=ev('beatPreparation.stats().accepted');click('play')
  q.wait_for_function('n=>beatPreparation.stats().accepted>n',arg=before,timeout=75000)
  if ev('state.run'):click('play')
  assert ev("""()=>{const z=solveBeat(bodySim,state.dominance);return z.load.lvPassiveScale===1.4&&['hr','hemo','control','rx','data','endZ','mechanicsMode','coronaryMode'].every(k=>JSON.stringify(z[k])===JSON.stringify(tm[k]))}""")
  accepted=ev('beatPreparation.stats().accepted')
  # Actual ultrasound scan; optical teaching must not trigger a physical solve.
  # A window can hide individual returns, not globally disable trace selection.
  click('[data-mode="4"]');click('openAtlas');click('[data-plane="a4"]')
  q.wait_for_function("us.ready&&beam.hit&&us.slice==='a4'")
  click('[data-wave="0"]')
  def picture():
   return ev("""()=>{draw();us.render(frame(state.clock,tm));return {scan:$('scan').toDataURL(),g:us.g.canvas.toDataURL(),c:us.c.canvas.toDataURL(),wave:us.wave,color:us.color}}""")
  def open_window():
   if q.locator('#hdEchoShortcut').is_visible():click('hdEchoShortcut')
   click('windowLessonOpen');assert ev("$('windowLessonDialog').open")
  def close_window():
   click('windowLessonClose')
   if ev("!!$('hdPreferences')?.open"):click('hdCloseSettings')
  # Default-on does not change the independent baseline: explicitly disable
  # before comparing source masks, flow state and restoration pixels.
  before=snap();open_window();q.locator('#windowLessonToggle').uncheck();close_window();baseimg=picture()
  assert snap()==before
  open_window();q.locator('#windowLessonToggle').check();close_window()
  assert ev("acousticWindow.enabled&&!$('windowLessonTag').hidden")
  ray=ev("""()=>{let x=acousticRayMap();return [x.ribs,x.lungs]}""")
  assert sum(ray)>0
  img3=picture();assert img3['scan']!=baseimg['scan'],'acoustic lesson not drawn'
  assert q.locator('[data-color="1"]').is_enabled()
  open_window();q.locator('#windowMHz').select_option('5');close_window()
  img5=picture();assert img5['scan']!=img3['scan'],'frequency has no visible effect'
  # Keep all base color and Doppler settings. Windowing is a display/acquisition lesson only.
  open_window();q.locator('#windowLessonToggle').uncheck();close_window()
  restored=picture()
  assert all(restored[k]==baseimg[k] for k in ['g','c','wave','color']),'disabled window changed masks or preferences'
  def diff(a,b):
   def im(v):return Image.open(io.BytesIO(base64.b64decode(v.split(',',1)[1]))).convert('RGBA')
   x,y=im(a),im(b);assert x.size==y.size
   h=ImageChops.difference(x,y).histogram()
   return {'channels':sum(h[k+i*256] for i in range(4) for k in range(1,256)), 'maxDelta':max((k for k in range(256) if any(h[k+i*256] for i in range(4))),default=0)}
  scanDiff=diff(restored['scan'],baseimg['scan'])
  assert scanDiff['channels']<=16 and scanDiff['maxDelta']<=1,scanDiff
  assert snap()==before,'acoustic-window rendering changed physiology/drugs'
  # An explicit probe movement is not a hidden physiological intervention.
  open_window();q.locator('#windowLessonToggle').check();close_window()
  rays0=ev("Array.from(acousticRayMap().bytes)")
  click('[data-adjust="1"]')
  q.locator('#adj3').fill('1.6')
  ev('draw()')
  rays1=ev("Array.from(acousticRayMap().bytes)");assert rays0!=rays1,'actual probe pose did not affect the obstruction map'
  assert snap()==before
  click('resetProbe')
  layouts=[]
  for l in ['en','zh']:
   if ev('document.documentElement.lang')!=('en' if l=='en' else 'zh-CN'):
    click('hdOpenSettings');click('langChoice');click('hdCloseSettings')
   for width in [390,320]:
    q.set_viewport_size({'width':width,'height':844});open_window()
    assert ev("""()=>{let p=$('windowLessonDialog'),r=p.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&p.scrollWidth<=p.clientWidth+2}""")
    assert q.locator('#windowLessonNote').inner_text()
    close_window();opened=open_adult();assert ev("""()=>{const p=$('adultVariantSelect'),r=p.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1}""")
    if opened:q.keyboard.press('Escape')
    layouts.append([l,width])
  q.set_viewport_size({'width':1280,'height':850});click('resetAll')
  if ev('state.run'):click('play')
  assert state()['variant']=='reference' and state()['mechanics']==3 and state()['scale']==1
  assert ev("acousticWindow.enabled&&windowLessonToggle.checked&&acousticWindow.mhz===3&&rxList().length===0&&!tm.rx")
  assert not errors,errors;assert schemes<={'file','blob'},schemes
  print(json.dumps({'candidateSha256':sha,'variantLiveScale':with_drug['scale'],'variantRestScale':with_drug['refScale'],'sedentaryReferenceCo':base['ref']['co'],'sedentaryRestCo':old['ref']['co'],'enduranceMatchesReference':True,'adultABReadOnly':True,'combinationsAcceptedWorker':accepted,'acousticRaysRibLung':ray,'oldUltrasoundRestored':True,'restoredScanDiff':scanDiff,'nonzeroFrequencyEffect':True,'poseChangesMask':True,'layouts':layouts,'windowDefaultsOn':True,'reset':True,'requests':sorted(schemes),'errors':errors},ensure_ascii=False))
 finally:b.close()
