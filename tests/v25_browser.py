from monitor_controls import click_control
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import sys,os,json
qa=Path(__file__).resolve().parents[2]/'qa'
entry=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else (qa.parent.parent/'心脏动力学-V2.5.html')
errors=[]
def report(e):
    errors.append(str(e));print('ERROR',getattr(e,'stack',str(e))[:360],flush=True)
def start(pw):
    global p,browser
    browser=pw.chromium.launch(executable_path='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless=True,args=['--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--allow-file-access-from-files','--disable-background-networking'])
    p=browser.new_page(viewport=dict(width=1536,height=864),device_scale_factor=1)
    p.context.set_offline(True)
    p.on('pageerror',report)
    p.on('console',lambda msg: report(msg.text) if msg.type=='error' else None)
    p.add_init_script("localStorage.cardiacLanguage='zh';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand'")
    p.goto(entry.as_uri(),wait_until='load',timeout=60000)
    p.set_default_timeout(12000)
    p.wait_for_timeout(260)
    print(entry,p.title(),p.evaluate("[typeof state,typeof tm,typeof initEC,document.documentElement.lang]"),flush=True)
    return p
def j(s):return p.evaluate('()=>{'+s+'}')
def ss(key,selector=None):
    p.wait_for_timeout(120)
    path=qa/(key+'.png')
    if selector:p.locator(selector).screenshot(path=path)
    else:p.screenshot(path=path)
    im=Image.open(path);im.thumbnail((1120,750));im.save(qa/(key+'-sm.png'))
def click(id):click_control(p, id if id.startswith('[') else '#'+id)
if __name__=='__main__':
    with sync_playwright() as pw:
        start(pw)
        j('setRunning(false);resize();draw()')
        print(j("return [state.panel,bodySim.track?.ready,tm.hr,tm.ec.apd,tm.hemo,tm.beats[0].s3]"),flush=True)
        click('ecToggle')
        j("seekAt((tm.q+95)/tm.rr);draw()")
        ss('overview')
        click('[data-ec="1"]');click('ecZoom')
        ss('current','#monitor')
        click('siteToggle');click('[data-s3="1"]')
        ss('s3-menu','#soundBox')
        print(j("return [s3UI.mode,s3Event(tm.beats[0]),$('s3Reading').innerText,$('s3Jump').hidden]"),flush=True)
        click('s3Jump');ss('s3-wig')
        j('changeLanguage(true);draw()');click('ecToggle');click('[data-ec="3"]');ss('filament','#monitor')
        print('errors',errors)
        browser.close()
        assert not errors

