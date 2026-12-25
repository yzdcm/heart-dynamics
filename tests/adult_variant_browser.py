"""Exercise normal adult presets, replay, independent comparisons and bilingual UI."""
from argparse import ArgumentParser
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

def main():
    p=ArgumentParser(description=__doc__)
    p.add_argument('html',type=Path);p.add_argument('--browser',type=Path)
    a=p.parse_args()
    with sync_playwright() as w:
        opts={'headless':True,'args':['--enable-unsafe-swiftshader','--disable-background-networking']}
        if a.browser:opts['executable_path']=str(a.browser)
        b=w.chromium.launch(**opts)
        try:
            page=b.new_page(offline=True,viewport={'width':1366,'height':864},device_scale_factor=1)
            page.add_init_script("localStorage.cardiacLanguage='zh';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand'")
            errors=[];page.on('pageerror',lambda e:errors.append(str(e))); page.set_default_timeout(60000)
            page.goto(a.html.resolve().as_uri(),wait_until='load',timeout=120000)
            if page.locator('#wtSkip').is_visible():page.locator('#wtSkip').click()
            def js(s):return page.evaluate(s)
            def click(s):page.locator(s).click()
            def settings(phys=True):
                click('#hdOpenSettings');page.locator('#hdPreferences[open]').wait_for()
                if phys and page.locator('#hdTabPhys').count():click('#hdTabPhys')
            def close():click('#hdCloseSettings')
            def choose(key):
                settings();page.locator('#adultVariantSelect').select_option(key);close()
            def live():
                return js("({sec:bodySim.start.sec,seq:bodySim.start.seq,z:bodySim.start.z,rx:rxList(),history:bodySim.history.length,mode:bodySim.mechanicsMode,cor:bodySim.coronaryMode,effort:bodySim.effort,scene:bodySim.scene})")
            if js('state.run'):click('#play')
            assert js("adultVariantKey(bodySim.adultVariant)==='reference' && bodySim.mechanicsMode===3 && tm.mechanicsMode===3")
            settings()
            assert js("Array.from($('adultVariantSelect').options,o=>o.value).join(',')==='reference,olderSedentary,olderEndurance,schoolChild,adolescent,smallerAdult,tallerAdult'")
            assert '参考曲线' in page.locator('#adultVariantStatus').inner_text()
            close()
            # Active exposure must survive live switching, as must physical volume and time.
            click('#rxOpen');page.locator('#rxDrug').select_option('iso');click('#rxPump');click('#rxGive');click('#rxAdvance')
            initial=live();assert initial['rx'] and initial['rx'][0]['ce']>0
            choose('olderSedentary')
            assert js("tm.adultVariant==='olderSedentary' && tm.load.lvPassiveScale===1.4 && bodySim.rest.adultVariant==='olderSedentary' && bodySim.rest.mechanicsMode===3")
            assert live()==initial,(live(),initial)
            click('#rxClose')
            click('[data-mode="5"]')
            assert js("bodySim.adultVariant==='olderSedentary' && bodySim.rest.mechanicsMode===3")
            # Both arms run from independent matched references. Changing them
            # does not alter the live circulation or pump.
            before=live()
            click('#steadyBtn')
            page.locator('#steadyA').select_option('rest');page.locator('#steadyB').select_option('rest')
            page.locator('#adultArmA').select_option('olderSedentary')
            page.locator('#adultArmB').select_option('olderEndurance')
            table=page.locator('#steadyRows').inner_text()
            assert '久坐' in table and '耐力训练' in table,table[:500]
            assert live()==before
            page.keyboard.press('Escape')
            choose('olderEndurance')
            assert js("tm.adultVariant==='olderEndurance' && (tm.load.lvPassiveScale??1)===1 && bodySim.rest.adultVariant==='olderEndurance'")
            assert live()==before
            settings(False);click('#langChoice')
            if page.locator('#hdTabPhys').count():click('#hdTabPhys')
            assert 'lifelong endurance' in page.locator('#adultVariantSelect option:checked').inner_text()
            assert 'retains the reference curve' in page.locator('#adultVariantStatus').inner_text()
            close()
            page.set_viewport_size({'width':320,'height':850});settings()
            bounds=js("""()=>{const e=$('adultVariantSelect'),r=e.getBoundingClientRect(),title=$('adultVariantRow');return {left:r.left,right:r.right,viewport:innerWidth,scroll:title.scrollWidth,width:title.clientWidth}}""")
            assert bounds['left']>=-1 and bounds['right']<=bounds['viewport']+1 and bounds['scroll']<=bounds['width']+2,bounds
            close();page.set_viewport_size({'width':1366,'height':864})
            # Replay starts from the selected reference and clears drugs.
            click('#replayCase')
            assert js("bodySim.adultVariant==='olderEndurance' && bodySim.rest.mechanicsMode===3 && !rxList().length && bodySim.start.sec===0")
            click('#resetAll')
            assert js("adultVariantKey(bodySim.adultVariant)==='reference' && tm.mechanicsMode===3 && bodySim.rest.mechanicsMode===3 && !rxList().length")
            settings()
            assert page.locator('#adultVariantSelect').input_value()=='reference'
            close()
            assert not errors,errors
            print(json.dumps({'browser':b.version,'preservedLiveState':True,'independentComparison':True,'trainingReusesReference':True,'reset':True,'width320':bounds,'errors':errors},ensure_ascii=False))
        finally:b.close()
if __name__=='__main__':main()
