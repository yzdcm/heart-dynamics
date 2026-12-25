"""Exercise receptor binding/activity UI from local file entry.
The ISA steps run only when the actual pindolol catalogue entry is present.
"""
from pathlib import Path
import sys,json,os
from collections import Counter
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    edge=Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
    opts=dict(headless=True,args=['--enable-unsafe-swiftshader'])
    if edge.exists():opts['executable_path']=str(edge)
    browser=pw.chromium.launch(**opts)
    try:
        p=browser.new_page(viewport={'width':1280,'height':850},offline=True)
        p.add_init_script("localStorage.cardiacLanguage='zh';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand'")
        errors=[];requests=Counter();p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.update([urlsplit(r.url).scheme]))
        p.set_default_timeout(20000)
        p.goto(html.as_uri(),wait_until='load',timeout=120000)
        def click(s):p.locator(s if s.startswith(('[','.')) else '#'+s).click()
        def test(s):assert p.evaluate('Boolean('+s+')'),s
        if p.locator('#wtSkip').is_visible():click('wtSkip')
        if p.evaluate('state.run'):click('play')
        click('rxOpen');click('rxView1')
        test("$('rxOccTitle').textContent==='本药占有'&&$('rxActTitle').textContent==='总激活'&&$('rxAntagonism').title.includes('ISA')")
        actual=p.locator('#rxDrug option[value=pin]').count()>0
        if actual:
            p.locator('#rxDrug').select_option('pin')
            click('[data-rx-site="0"]')
            test("$('rxTarget').innerText.includes('ISA ε=0.30')")
            click('handMode')
            # Start the low-drive run from a common, controlled manual input.
            if p.evaluate("!rxShown()"):click('rxOpen')
            p.locator('#rxDrug').select_option('pin');click('rxPump');click('rxGive');click('rxAdvance');click('rxView1')
            test("tm.rx.sites[0].block>0&&tm.rx.sites[0].activation.pin>0&&tm.rx.sites[0].delta>0")
            test("$('rxMechanism').innerText.includes('本药激活贡献')&&$('rxTarget').innerText.includes('ISA')")
            low=p.evaluate("tm.rx.sites[0].delta")
            p.locator('#sym').press('End')
            test("tm.rx.sites[0].activation.pin>0&&tm.rx.sites[0].delta<0")
            high=p.evaluate("tm.rx.sites[0].delta")
        else:
            p.locator('#rxDrug').select_option('pro');click('rxGive');click('rxAdvance')
            test("tm.rx.sites[0].block>0&&tm.rx.sites[0].activation.pro===0")
            low=high=None
        p.set_viewport_size({'width':390,'height':844})
        for lang in ['zh-CN','en']:
            if p.locator('html').get_attribute('lang')!=lang:
                click('hdOpenSettings');click('langChoice');click('hdCloseSettings')
            p.wait_for_timeout(100)
            test("$('rxPane').scrollWidth-$('rxPane').clientWidth<=2")
            if lang=='en':
                test("$('rxOccTitle').innerText==='Drug occ.'&&$('rxActTitle').innerText==='Activation'")
                if actual:test("$('rxMechanism').innerText.includes('Drug activation')&&$('rxTarget').innerText.includes('ISA')")
        assert not errors,errors
        assert not set(requests)&{'http','https','ws','wss'},requests
        print(json.dumps({'browser':browser.version,'actualCatalogueISA':actual,'lowDriveDelta':low,'highDriveDelta':high,'viewport':390,'errors':errors,'requests':requests}))
    finally:browser.close()
