"""Offline headless real-entry exercise for optional mechanical interaction.
Run after build: py -3 tests/mechanics_browser.py dist/<candidate>.html.
"""
from pathlib import Path
import sys,json
from collections import Counter
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

html=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    edge=Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
    options=dict(headless=True,args=['--enable-unsafe-swiftshader'])
    if edge.exists():options['executable_path']=str(edge)
    browser=pw.chromium.launch(**options)
    try:
        ctx=browser.new_context(viewport={'width':1280,'height':850},offline=True)
        p=ctx.new_page();errors=[];requests=Counter();p.on('pageerror',lambda e:errors.append(str(e))); p.on('request',lambda r:requests.update([urlsplit(r.url).scheme]))
        p.set_default_timeout(25000)
        p.add_init_script("localStorage.cardiacLanguage='zh';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand'")
        p.goto(html.as_uri(),wait_until='load',timeout=120000)
        def click(s):p.locator(s if s.startswith(('[','.')) else '#'+s).click()
        def test(s):assert p.evaluate('Boolean('+s+')'),s
        def open_lab():
            click('hdOpenSettings')
            if p.locator('#hdTabPhys').count():click('hdTabPhys')
            click('mechanicsOpen')
            if not p.locator('#mechanicsPanel').evaluate('(e)=>e.open'):p.locator('#mechanicsPanel>summary').click()
            test("$('settings').open&&$('mechanicsPanel').open")
        def close_lab():p.keyboard.press('Escape')
        if p.locator('#wtSkip').is_visible():click('wtSkip')
        if p.evaluate('state.run'):click('play')
        test("bodySim.mechanicsMode===3&&tm.data.pericardial&&bodySim.rest.mechanicsMode===3")
        open_lab()
        click('septalToggle');test("bodySim.mechanicsMode===1&&tm.data.pericardial.some(x=>x>0)&&tm.data.septalShift.every(x=>x===0)&&bodySim.rest.mechanicsMode===1")
        click('septalToggle');test("bodySim.mechanicsMode===3&&tm.data.septalShift.some(x=>x>0)")
        assert 'mmHg' in p.locator('#mechanicsStatus').inner_text()
        close_lab()
        click('toBody');click('advanceBody');test("tm.mechanicsMode===3")
        # Mechanics remains enabled in the pharmacology panel and across scene changes.
        click('rxOpen');click('rxGive');click('rxAdvance');test("!!tm.rx&&tm.mechanicsMode===3")
        p.locator('#scenario').select_option('raise');test("bodySim.scene==='raise'&&bodySim.mechanicsMode===3&&!!tm.rx")
        click('rxClose')
        modes=[]
        for i in [1,2,3,5,4,0]:
            click('[data-mode="'+str(i)+'"]')
            p.wait_for_function('(i)=>state.mode===i && webgl.info.render.calls>0',arg=i)
            test("tm.mechanicsMode===3 && !webgl.getContext().isContextLost()")
            modes.append(i)
            if i==4:
                click('openAtlas');click('[data-plane="a4"]')
                p.wait_for_function("()=>us.ready && us.slice==='a4' && beam.hit")
                assert p.locator('#scan').screenshot().startswith(b'\x89PNG')
        click('hdOpenSettings');click('langChoice');click('hdCloseSettings');open_lab()
        test("document.documentElement.lang==='en'&&$('mechanicsTitle').innerText.includes('Biventricular mechanics')&&$('septalToggle').innerText==='Septal transfer'")
        assert 'Virtual septal' in p.locator('#mechanicsStatus').inner_text()
        click('periToggle');test("bodySim.mechanicsMode===2&&tm.data.pericardial.every(x=>x===0)")
        click('septalToggle');test("!bodySim.mechanicsMode&&!tm.data.pericardial&&!!tm.rx")
        close_lab()
        click('resetAll');test("bodySim.mechanicsMode===3&&tm.data.pericardial&&!tm.rx&&bodySim.rest.mechanicsMode===3")
        click('hdOpenSettings');click('langChoice');click('hdCloseSettings')
        # Menu in a narrow viewport, no horizontal clipping in either language.
        p.set_viewport_size({'width':390,'height':730})
        open_lab();click('periToggle');click('septalToggle')
        box=p.locator('#mechanicsPanel').bounding_box()
        assert box and box['x']>=0 and box['x']+box['width']<=392,box
        close_lab()
        assert not errors,errors
        assert not set(requests)&{'http','https','ws','wss'},requests
        print(json.dumps({'browser':browser.version,'modes':modes,'mobileCssPx':390,'errors':errors,'requests':requests},ensure_ascii=False))
    finally:browser.close()
