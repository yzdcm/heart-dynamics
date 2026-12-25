"""Offline Doppler lab exercise from the built HTML; use existing Playwright/Edge.
No RF/IQ, clinical validation or device performance claims."""
from argparse import ArgumentParser
from pathlib import Path
import json, math
from playwright.sync_api import sync_playwright

def main():
 a=ArgumentParser(description=__doc__)
 a.add_argument('html', type=Path)
 a.add_argument('--browser',type=Path)
 a.add_argument('--baseline',type=Path,help='Frozen V2 HTML for same-state pixel comparison')
 a=a.parse_args()
 with sync_playwright() as p:
  opts={'headless':True,'args':['--enable-unsafe-swiftshader','--disable-dev-shm-usage']}
  if a.browser:opts['executable_path']=str(a.browser)
  b=p.chromium.launch(**opts)
  try:
   c=b.new_context(viewport={'width':1280,'height':850},device_scale_factor=1,offline=True)
   page=c.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e))); page.set_default_timeout(45000)
   page.goto(a.html.resolve().as_uri()+'#a4',wait_until='load',timeout=120000)
   if page.locator('#wtSkip').is_visible():page.locator('#wtSkip').click()
   if page.evaluate('state.run'):page.locator('#play').click()
   page.wait_for_function("us.ready && beam.hit && state.mode===4")
   # The historical Doppler/alias and default pixel gate exercise the clear,
   # unattenuated acquisition path; the new product starts with teaching
   # windows on. Explicitly change the setting through the existing UI.
   if page.evaluate("typeof acousticWindow!=='undefined' && acousticWindow.enabled"):
    if page.locator('#hdEchoShortcut').count():page.locator('#hdEchoShortcut').click()
    page.locator('#windowLessonOpen').click()
    page.locator('#windowLessonToggle').set_checked(False)
    page.locator('#windowLessonClose').click()
    if page.locator('#hdPreferences[open]').count():page.locator('#hdCloseSettings').click()
   def open_lab():
    if page.locator('#hdEchoShortcut').count():page.locator('#hdEchoShortcut').click()
    page.locator('#dopplerLabOpen').click();page.locator('#dopplerLab[open]').wait_for()
   def back_to_scan():
    if page.locator('#hdPreferences[open]').count():page.locator('#hdCloseSettings').click()
   def close_lab():page.locator('#dopplerLabClose').click();back_to_scan()
   def choose_wave(w):open_lab();page.locator(f'[data-dlab="{w}"]').click();page.wait_for_function(f'us.wave==={w}');back_to_scan()
   def drawframes():page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
   unchanged=page.evaluate('frame(state.clock,tm).p')
   # Nyquist mathematics, depth cap, negative folding, missing data.
   assert page.evaluate("""()=>Math.abs(nyquistLimit(1000,17,2.5)-15.4)<1e-9 &&
        Math.abs(foldDoppler(20,15.4)+10.8)<1e-9 &&
        Math.abs(foldDoppler(-20,15.4)-10.8)<1e-9 &&
        Math.abs(effectivePRF(6000,26)-1540/.52)<1e-9 &&
        Number.isNaN(foldDoppler(NaN,15.4))""")
   page.locator('[data-gate="1"]').click()
   open_lab();page.locator('#pwPRF').select_option('500');page.locator('#colorPRF').select_option('2000');close_lab();drawframes()
   alias=page.evaluate("""()=>{let d=spectrumData(frame(state.clock,tm));return {limit:d.limit,alias:d.aliased,peak:d.peak,vti:d.vti,pair:d.pair,min:d.min,max:d.max,color:colorNyquistLimit()}}""")
   assert alias['alias'] and alias['peak']==-1 and alias['pair'] is None and alias['vti'] is None,alias
   assert alias['min']>=-alias['limit'] and alias['max']<alias['limit'],alias
   assert page.evaluate('frame(state.clock,tm).p')==unchanged
   assert page.locator('#colorNyquist').is_visible()
   assert 'Aliased' in page.locator('#dopinfo').inner_text() or '混叠' in page.locator('#dopinfo').inner_text(),page.locator('#dopinfo').inner_text()
   # Q is the same underlying source, unaffected by PW scale.
   page.locator('[data-wave="1"]').click();drawframes()
   assert not page.evaluate('spectrumData(frame(state.clock,tm)).limit')
   # CW includes only actual intersecting modeled flow tube points; no gate.
   choose_wave(3);drawframes()
   assert not page.locator('#sampleGroup').is_visible() and page.locator('#mControl').is_visible()
   cw=page.evaluate("""()=>{let d=cwData(tm),count=d.v.map(a=>a.filter(Number.isFinite).length);return {count,max:Math.max(0,...d.v.flatMap(a=>Array.from(a).filter(Number.isFinite).map(Math.abs))),wave:us.wave}}""")
   assert sum(cw['count'])>0 and cw['max']>alias['limit'],cw
   old_depth=page.locator('#dpx').input_value()
   page.locator('#dpx').select_option('8');drawframes()
   assert page.evaluate('cwData(tm).v.map(a=>a.filter(Number.isFinite).length)')==cw['count']
   page.locator('#dpx').select_option(old_depth);drawframes()
   page.locator('#mAngle').fill('38');drawframes()
   cw2=page.evaluate('cwData(tm).v.map(a=>a.filter(Number.isFinite).length)')
   assert cw2!=cw['count'],(cw,cw2)
   page.locator('#resetM').click()
   # Real moving mitral annular point, not valve blood flow or a template.
   choose_wave(4);drawframes()
   lateral=page.evaluate("""()=>{let d=tdiData(tm),v=d.v[0],ok=Array.from(v).filter(Number.isFinite);return {count:ok.length,range:[Math.min(...ok),Math.max(...ok)],peaks:d.peaks,gate:tdiGatePoint()}}""")
   open_lab();page.locator('#tdiSide').select_option('1');close_lab();drawframes()
   septal=page.evaluate("""()=>{let d=tdiData(tm),v=d.v[0],ok=Array.from(v).filter(Number.isFinite);return {count:ok.length,range:[Math.min(...ok),Math.max(...ok)],peaks:d.peaks,gate:tdiGatePoint()}}""")
   assert lateral['count']>0 or septal['count']>0,(lateral,septal)
   assert lateral!=septal,(lateral,septal)
   assert {p['tag'] for p in lateral['peaks']}=={'s′','e′','a′'},lateral
   assert {p['tag'] for p in septal['peaks']}=={'s′','e′','a′'},septal
   valid=lateral if lateral['count'] else septal
   assert max(abs(a) for a in valid['range'])>0,valid
   # Off-plane probe must not invent TDI data (test several actual shifts).
   page.locator('[data-adjust="1"]').click()
   page.locator('#adj5').fill(page.locator('#adj5').get_attribute('max'))
   drawframes()
   missed=page.evaluate('tdiData(tm).v[0].filter(Number.isFinite).length')
   if missed:
    page.locator('#adj3').fill(page.locator('#adj3').get_attribute('max'));drawframes()
    missed=page.evaluate('tdiData(tm).v[0].filter(Number.isFinite).length')
   assert missed==0,missed
   page.locator('#resetProbe').click()
   # Restore original defaults and verify physical echo resolution and other paths.
   open_lab();page.locator('#pwPRF').select_option('0');page.locator('#colorPRF').select_option('0');page.locator('[data-dlab="0"]').click();back_to_scan();drawframes()
   assert page.evaluate('us.wave===0 && !pwNyquistLimit() && !colorNyquistLimit()')
   assert page.evaluate("document.querySelector('#scan').width===924 && document.querySelector('#scan').height===652")
   assert not errors,errors
   # Same paused physical phase, default mask vs experimental color scale.
   color_test=page.evaluate("""()=>{let f=frame(.35,tm); updatePose(f);paintPlane(f);let before=us.c.canvas.toDataURL();
      $('colorPRF').value='500';paintColorMask(f);let folded=us.c.canvas.toDataURL();
      $('colorPRF').value='0';paintColorMask(f);let restored=us.c.canvas.toDataURL();
      return [before!==folded,before===restored]}""")
   assert color_test==[True,True],color_test
   # Repaint the tested paused UI and return to original language later.
   page.evaluate('draw()');
   for width in [390,320]:
    page.set_viewport_size({'width':width,'height':850});drawframes();open_lab()
    bounds=page.evaluate("""()=>{let d=document.querySelector('#dopplerLab'),r=d.getBoundingClientRect();return [r.x,r.right,innerWidth,d.scrollWidth,d.clientWidth]}""")
    assert bounds[0]>=-1 and bounds[1]<=width+1 and bounds[3]<=bounds[4]+2,bounds
    close_lab()
   # Both languages use the same D+ controls.
   page.set_viewport_size({'width':1280,'height':850})
   page.locator('#hdOpenSettings').click();page.locator('#langChoice').click();page.locator('#hdCloseSettings').click();
   open_lab();lang=page.locator('html').get_attribute('lang');dialog=page.locator('#dopplerLab').inner_text()
   assert ('多普勒教学实验' in dialog if lang=='zh-CN' else 'Doppler lab' in dialog),dialog
   close_lab();assert not errors,errors
   choose_wave(3);page.locator('#mAngle').fill('24');drawframes();assert page.evaluate('dopplerLab.angle===24')
   page.locator('#resetAll').click();assert page.evaluate('dopplerLab.angle===0 && +$("pwPRF").value===0 && +$("colorPRF").value===0 && +$("tdiSide").value===0')
   page.locator('[data-mode="4"]').click();page.wait_for_function('us.ready && beam.hit && state.mode===4');choose_wave(3)
   assert page.locator('#mAngle').input_value()=='0';page.locator('[data-wave="0"]').click();drawframes()
   regression=None
   if a.baseline:
    def fresh(path):
     q=b.new_context(viewport={'width':1280,'height':850},device_scale_factor=1,offline=True).new_page()
     q.goto(path.resolve().as_uri()+'#a4',wait_until='load',timeout=120000)
     if q.locator('#wtSkip').is_visible():q.locator('#wtSkip').click()
     q.wait_for_function('us.ready && beam.hit');return q
    old=fresh(a.baseline);candidate=fresh(a.html)
    def exact(q):
     return q.evaluate("""()=>{setRunning(false);startExperiment(true);primeRest();state.clock=0;recalc();choosePlane('a4');selectTrace(0);
       state.clock=.35;draw();const f=frame(state.clock,tm);return {tissue:us.g.canvas.toDataURL(),color:us.c.canvas.toDataURL(),scan:$('scan').toDataURL(),data:f.p}}""")
    x,y=exact(old),exact(candidate);regression={k:x[k]==y[k] for k in x};assert all(regression.values()),regression
   print(json.dumps({'colorMask':color_test,'regression':regression,'browser':b.version,'alias':alias,'cw':cw,'cwSteered':cw2,'tdiLateral':lateral,'tdiSeptal':septal,'offPlaneSamples':missed,'viewportWidths':[320,390],'errors':errors},ensure_ascii=False))
  finally:b.close()
if __name__=='__main__':main()
