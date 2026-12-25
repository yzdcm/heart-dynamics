"""Check the shipped offline entry and its clock. No audio device or network is used."""
import argparse,json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('html',type=Path)
    ap.add_argument('--browser',required=True,type=Path)
    args=ap.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=str(args.browser.resolve()),headless=True,
            args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        try:
            ctx=browser.new_context(viewport={'width':1200,'height':850},offline=True)
            page=ctx.new_page();page.set_default_timeout(45000)
            errors=[];req=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:req.append(urlsplit(r.url).scheme))
            page.goto(args.html.resolve().as_uri(),wait_until='load',timeout=120000)
            if page.locator('#wtSkip').is_visible():page.locator('#wtSkip').click()
            if page.evaluate('state.run'):page.locator('#play').click()
            # Open the real header picker without enabling audible output.
            page.locator('#siteToggle').click()
            page.locator('#s2LessonName').click()
            assert page.locator('#s2Lesson').get_attribute('open') is not None
            assert page.locator('#sound').get_attribute('aria-pressed')=='false'
            modes=[]
            for phase in ('pending','complete','pending','complete'):
                # Keyboard time-scrub closes the menu; reopen it without altering the model.
                page.keyboard.press('Escape')
                slider=page.locator('#seek')
                slider.focus()
                slider.press('Home' if phase=='pending' else 'End')
                if phase=='complete':
                    slider.press('ArrowLeft')  # End itself may map onto the next P onset.
                page.locator('#siteToggle').click()
                if phase=='pending':
                    page.wait_for_function("s2BeatTiming.textContent.includes('Waiting') || s2BeatTiming.textContent.includes('等待')")
                    assert page.locator('#s2BeatPhase').inner_text()=='—'
                else:
                    page.wait_for_function("s2BeatTiming.textContent.includes('P₂')")
                    expected=page.evaluate('''()=>{const h=frame(state.clock,tm).h;
                      return 'A₂ '+h.av.off.toFixed(1)+' ms · P₂ '+h.pv.off.toFixed(1)+' ms'}''')
                    assert page.locator('#s2BeatTiming').inner_text()==expected
                modes.append([phase,page.locator('#s2BeatTiming').inner_text(),page.locator('#s2BeatPhase').inner_text()])
            page.keyboard.press('Escape')
            page.locator('#hdOpenSettings').click();page.locator('#langChoice').click()
            page.locator('#hdCloseSettings').click();page.locator('#siteToggle').click()
            page.wait_for_function("s2LessonName.textContent==='呼吸与第二心音'")
            assert '本模型' in page.locator('#s2LessonNote').inner_text()
            page.keyboard.press('Escape');page.locator('#breathing').click()
            page.locator('#seek').focus();page.locator('#seek').press('End');page.locator('#seek').press('ArrowLeft')
            page.locator('#siteToggle').click();page.wait_for_function("s2BeatPhase.textContent.includes('呼吸关闭')")
            page.keyboard.press('Escape')
            page.locator('#resetAll').click()
            page.wait_for_function("!s2Lesson.open && !sound.enabled && bodySim.vent")
            if page.evaluate('state.run'):page.locator('#play').click()
            page.set_viewport_size({'width':390,'height':720})
            page.locator('#siteToggle').click();page.locator('#s2LessonName').click()
            rect=page.locator('#soundBox').bounding_box();plot=page.locator('#s2Plot').bounding_box()
            assert rect and rect['x']>=-1 and rect['x']+rect['width']<=391,rect
            assert plot and 0<plot['width']<=rect['width'],plot
            assert not errors and not any(x in {'http','https','wss','ws'} for x in req),(errors,req)
            print(json.dumps({'browser':browser.version,'states':modes,'enZh':True,'disabledBreath':True,
                'reset':True,'viewport390':rect,'audioEnabled':False,'pageErrors':errors,
                'requests':sorted(set(req))},ensure_ascii=False))
        finally:browser.close()
if __name__=='__main__':main()
