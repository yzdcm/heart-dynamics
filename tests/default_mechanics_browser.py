"""Verify cold default, two independent controls, matched replay and live Worker on actual HTML.
All data are model outputs. Narrow CSS viewports are not physical phones."""
from pathlib import Path
import argparse, hashlib, json, math, base64, io
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser(description=__doc__);p.add_argument('html',type=Path);p.add_argument('--baseline',type=Path,required=True);p.add_argument('--browser',required=True);args=p.parse_args()
basehash=hashlib.sha256(args.baseline.read_bytes()).hexdigest()
assert basehash=='6c00d91919378a6ba899ec84b023b178d4b259713ef9cc8a1eee9a569ac7b6e1','wrong previous candidate'
sha=hashlib.sha256(args.html.read_bytes()).hexdigest()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=args.browser,headless=True,args=['--enable-unsafe-swiftshader','--mute-audio'])
 errors=[];schemes=set()
 try:
  def make(path,lang='en'):
   c=b.new_context(viewport={'width':1280,'height':850},device_scale_factor=1,offline=True)
   q=c.new_page();q.set_default_timeout(45000)
   q.on('pageerror',lambda e:errors.append(str(e)));q.on('request',lambda e:schemes.add(e.url.split(':',1)[0]))
   q.add_init_script("localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='"+lang+"';localStorage.cardiacPrepPolicy='early';localStorage.setItem('hd.v1.modelDetail','high')")
   q.goto(path.resolve().as_uri(),wait_until='load',timeout=120000)
   if q.locator('#wtSkip').is_visible():q.locator('#wtSkip').click()
   if q.evaluate('state.run'):q.locator('#play').click()
   return q
  def click(q,x):q.locator(x if x.startswith(('#','.','[')) else '#'+x).first.click()
  def ev(q,x):return q.evaluate(x)
  def open_lab(q):
   click(q,'hdOpenSettings')
   if q.locator('#hdTabPhys').count():click(q,'hdTabPhys')
   click(q,'mechanicsOpen')
   if not ev(q,"$('mechanicsPanel').open"):click(q,'#mechanicsPanel>summary')
   assert ev(q,"$('settings').open&&$('mechanicsPanel').open")
  def close_lab(q):q.keyboard.press('Escape')
  def model(q):
   return ev(q,"""()=>({mode:bodySim.mechanicsMode??0,current:tm.mechanicsMode??0,restMode:bodySim.rest.mechanicsMode??0,restMatch:JSON.stringify(bodySim.ref)===JSON.stringify(bodyValues(bodySim.rest)),hasMechanics:!!tm.data.pericardial&&!!tm.data.septalShift,peri:!!tm.data.pericardial&&tm.data.pericardial.some(x=>x>0),septal:!!tm.data.septalShift&&tm.data.septalShift.some(x=>x!==0),z:bodySim.start.z,hemo:tm.hemo,seq:tm.seq,sec:bodySim.start.sec,drug:rxList(),ref:bodySim.ref})""")
  def mode(q,m):
   reduced=model(q)
   assert reduced['mode']==m and reduced['current']==m,(m,reduced)
   assert reduced['hasMechanics']==bool(m),(m,'mechanical arrays')
   if not m&1:assert not reduced['peri'],(m,'peri still nonzero')
   if not m&2:assert not reduced['septal'],(m,'septal still nonzero')
   assert reduced['restMode']==m and reduced['restMatch'],(m,'rest/reference mismatch',reduced)
   assert all(math.isfinite(float(reduced['hemo'][x])) for x in ['hr','map','cvp','pap','svr'])
   return reduced
  def state_snapshot(q):
   # Compare the live boundary state, not the recomputed future waveform.
   return ev(q,"JSON.stringify([state.clock,bodySim.start.sec,bodySim.start.seq,bodySim.start.z,bodySim.start.rx||[],bodySim.rxSession?.revision||0])")
  def compare_switch(q,mask,buttons,preserve=True):
   before=state_snapshot(q)
   for x in buttons:click(q,x)
   out=mode(q,mask)
   assert ev(q,"$('periToggle').getAttribute('aria-pressed')==='true'")==bool(mask&1)
   assert ev(q,"$('septalToggle').getAttribute('aria-pressed')==='true'")==bool(mask&2)
   if preserve:assert before==state_snapshot(q),'turning mechanics off/on must not clear exposure or rewrite boundary volumes/clock'
   return out
  q=make(args.html)
  cold=mode(q,3);assert cold['peri'] and cold['septal']
  assert ev(q,"!bodySim.rxSession&&rxList().length===0&&bodySim.scene==='rest'&&!tm.coronarySummary")
  open_lab(q)
  assert ev(q,"$('periToggle').getAttribute('aria-pressed')==='true'&&$('septalToggle').getAttribute('aria-pressed')==='true'")
  assert 'mmHg' in q.locator('#mechanicsStatus').inner_text() and 'mL' in q.locator('#mechanicsStatus').inner_text()
  mode_steps=[]
  for m,buttons in [(2,['periToggle']),(0,['septalToggle']),(1,['periToggle']),(3,['septalToggle'])]:
   compare_switch(q,m,buttons);mode_steps.append(m)
  close_lab(q)
  # P-V guide controls use the selected mechanical baseline. They are
  # observational only: neither flow nor the clock is changed by a display switch.
  before=state_snapshot(q);click(q,'[data-panel="2"]');click(q,'[data-plot="1"]')
  click(q,'pvGuide');assert ev(q,"bodySim.pv===1&&$('pvGuide').title.includes('selected mechanics')")
  click(q,'pvGuide');assert ev(q,"bodySim.pv===2&&$('pvGuide').title.includes('Conditional guides')")
  assert ev(q,"""()=>[0,1].every(side=>conditionalPVGuides(tm,side).every(arr=>arr.length===294&&arr.every(Number.isFinite)))""")
  click(q,'pvGuide');assert ev(q,'bodySim.pv===0');assert state_snapshot(q)==before
  # Independent rest-reference guides must remain in mode 3 even while using drug-free replay.
  scenes=[]
  for name in ['sit','stand','raise','exercise','deep','sleep','strain','rest']:
   q.locator('#scenario').select_option(name);click(q,'replayCase')
   row=mode(q,3);assert ev(q,'bodySim.scene')==name
   click(q,'rxOpen') if not ev(q,'rxShown()') else None
   # +10s through the real physiology control; the drug pane is just the transport.
   click(q,'rxAdvance');after=mode(q,3)
   assert after['sec']>row['sec'];scenes.append({'scene':name,'map':after['hemo']['map'],'hr':after['hemo']['hr']})
   click(q,'rxClose')
  # Co-exposure with a real ISA drug and a full agonist; switching mechanical bits may not clear it.
  click(q,'replayCase');click(q,'rxOpen');q.locator('#rxDrug').select_option('pin');click(q,'rxPump');click(q,'rxGive');click(q,'rxAdvance')
  q.locator('#rxDrug').select_option('iso');click(q,'rxGive');click(q,'rxAdvance');click(q,'rxClose')
  click(q,'[data-mode="1"]');q.locator('#corMode').select_option('auto')
  assert ev(q,"rxList().length===2&&tm.coronaryMode==='auto'&&tm.rx.sites[0].activation.pin>0&&tm.rx.sites[0].activation.iso>0")
  open_lab(q);compare_switch(q,1,['septalToggle']);compare_switch(q,0,['periToggle']);compare_switch(q,3,['periToggle','septalToggle']);close_lab(q)
  assert ev(q,"rxList().length===2&&tm.coronaryMode==='auto'")
  # Both arms of the existing steady A/B compare are independent of the live trial.
  before=state_snapshot(q);click(q,'steadyBtn');assert ev(q,"$('steadyDialog').open")
  text=q.locator('#steadyContext').inner_text();assert 'mechanic' in text.lower() or 'ventric' in text.lower() or 'pericardium' in text.lower(),text
  click(q,'rxMatched');assert ev(q,"$('rxArmA').value===''&&$('rxArmB').value==='pin,iso'")
  q.keyboard.press('Escape');assert before==state_snapshot(q),'A/B comparison mutated the live trial'
  # Accepted worker result, including the mode-specific operating point.
  def worker(q,m):
   expected=ev(q,'beatPreparation.stats()');assert not expected['blocked']
   click(q,'play')
   q.wait_for_function('(n)=>beatPreparation.stats().accepted>n',arg=expected['accepted'],timeout=75000)
   if ev(q,'state.run'):click(q,'play')
   assert ev(q,"""()=>{const x=solveBeat(bodySim,state.dominance);return ['hr','pr','hemo','control','rx','endZ','mechanicsMode','coronaryMode'].every(k=>JSON.stringify(x[k])===JSON.stringify(tm[k]))}""")
   mode(q,m)
   return ev(q,'beatPreparation.stats().accepted')
  accepted3=worker(q,3)
  open_lab(q);compare_switch(q,0,['periToggle','septalToggle']);close_lab(q)
  accepted0=worker(q,0)
  assert accepted0>accepted3 and ev(q,'!!tm.rx&&!!tm.coronarySummary')
  # With mode 0 selected, full scenario replay must restart without drugs but
  # retain the explicitly selected mode, enabling a bitwise legacy comparison.
  click(q,'[data-mode="1"]');q.locator('#corMode').select_option('relative')
  q.locator('#scenario').select_option('rest');click(q,'replayCase');mode(q,0)
  assert ev(q,"rxList().length===0&&!tm.rx")
  old=make(args.baseline)
  assert ev(old,'(bodySim.mechanicsMode??0)===0')
  # Same scenario replay entry and same complete physiological/transport state.
  q.locator('#scenario').select_option('rest');click(q,'replayCase')
  old.locator('#scenario').select_option('rest');click(old,'replayCase')
  def exact(q):
   return ev(q,"""()=>{const arrays={};for(const [name,a] of Object.entries(tm.data))arrays[name]=Array.from(a);return {arrays,hemo:tm.hemo,ref:bodySim.ref,z:tm.endZ,control:tm.control,rr:tm.rr,pr:tm.pr,trace:trace.map(v=>Array.from(v))}}""")
  # Array extraction avoids hash-dependent numerical epsilon tolerances.
  a,c=exact(old),exact(q)
  assert a==c,'mode0 explicit replay is not the original legacy numerical path'
  # Same 3D/echo physical and camera state, no altered measurement assumptions;
  # do not compare unlike default mode3 and mode0 images.
  def echo(q):
   click(q,'[data-mode="4"]');click(q,'openAtlas');click(q,'[data-plane="a4"]')
   q.wait_for_function("us.ready&&beam.hit&&us.slice==='a4'")
   return ev(q,"""()=>{seekAt(.375);draw();return {scan:$('scan').toDataURL(),gray:us.g.canvas.toDataURL(),color:us.c.canvas.toDataURL(),presets:document.querySelectorAll('[data-plane]').length}}""")
  png_old,png_new=echo(old),echo(q)
  assert png_old['gray']==png_new['gray'] and png_old['color']==png_new['color'] and png_new['presets']==36,'mode0 tissue/color masks or preset inventory changed'
  def diff(a,b):
   def im(u):return Image.open(io.BytesIO(base64.b64decode(u.split(',',1)[1]))).convert('RGBA')
   x,y=im(a),im(b);assert x.size==y.size
   h=ImageChops.difference(x,y).histogram()
   return {'channels':sum(h[k+i*256] for i in range(4) for k in range(1,256)), 'maxDelta':max((k for k in range(256) if any(h[k+i*256] for i in range(4))),default=0)}
  scanDiff=diff(png_old['scan'],png_new['scan'])
  repeat=ev(old,"""()=>{seekAt(.375);draw();return $('scan').toDataURL()}""")
  selfDiff=diff(png_old['scan'],repeat)
  # Chromium/WebGL can introduce <=1 level in a few channels even with frozen
  # shaders and static pixels. Require exact raw masks and bound only this canary.
  assert scanDiff['channels']<=16 and scanDiff['maxDelta']<=1 and selfDiff['channels']<=16 and selfDiff['maxDelta']<=1,(scanDiff,selfDiff)
  old.context.close()
  click(q,'resetAll')
  if ev(q,'state.run'):click(q,'play')
  reset=mode(q,3)
  assert ev(q,"rxList().length===0&&!tm.rx&&(tm.coronaryMode||'relative')==='relative'&&state.mode===0")
  # Bilingual narrow-screen controls fit without horizontal clipping.
  viewports=[]
  for lang in ['en','zh']:
   if ev(q,"document.documentElement.lang")!=('en' if lang=='en' else 'zh-CN'):
    click(q,'hdOpenSettings');click(q,'langChoice');click(q,'hdCloseSettings')
   for width in [390,320,1280]:
    q.set_viewport_size({'width':width,'height':820})
    open_lab(q)
    fits=ev(q,"""()=>{let p=$('mechanicsPanel'),r=p.getBoundingClientRect(),s=$('mechanicsSwitch');return r.left>=-1&&r.right<=innerWidth+1&&p.scrollWidth<=p.clientWidth+2&&s.scrollWidth<=s.clientWidth+2}""")
    assert fits,(lang,width,'horizontal clipping')
    assert ev(q,"$('mechanicsTitle').textContent.length>0&&$('mechanicsLimit').textContent.length>0")
    assert ev(q,"$('periToggle').getAttribute('aria-pressed')==='true'&&$('septalToggle').getAttribute('aria-pressed')==='true'")
    viewports.append([lang,width]);close_lab(q)
  assert not errors,errors
  assert schemes<={'file','blob'},schemes
  print(json.dumps({'candidateSha256':sha,'previousSha256':basehash,'coldMode':cold['mode'],'coldRestRefMode':cold['restMode'],'resetMode':reset['mode'],'coldReference':{k:cold['ref'][k] for k in ['map','tmRA','hr']},'switchModes':mode_steps,'scenarios':scenes,'actualAcceptedWorker':[accepted3,accepted0],'sameLegacyArrays':len(a['arrays']),'mode0EchoExact':scanDiff['channels']==0,'mode0EchoScanDiff':scanDiff,'legacySelfRepeatDiff':selfDiff,'presets':36,'bilingualViewports':viewports,'requests':sorted(schemes),'errors':errors},ensure_ascii=False))
 finally:b.close()
