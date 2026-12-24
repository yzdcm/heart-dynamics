from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,os
from PIL import Image
# RX_FILE overrides the canonical ready-to-open release; RX_OUTPUT is never an input.
root=Path(__file__).resolve().parents[1]
base=Path(os.getenv('RX_OUTPUT',str(root/'qa-output'/'rx'))).resolve()
base.mkdir(parents=True,exist_ok=True)
file=Path(os.getenv('RX_FILE',str(root/('心脏动力学-'+(root/'VERSION').read_text('ascii').strip()+'.html')))).resolve()
errors=[]
def err(e):
    errors.append(str(e))
    print('ERROR',getattr(e,'stack',str(e))[:650],flush=True)
def begin(pw,lang='zh'):
    global browser,p
    edge=Path(os.environ.get('ProgramFiles(x86)','C:/Program Files (x86)'))/'Microsoft/Edge/Application/msedge.exe'
    binary=os.environ.get('RX_BROWSER') or (str(edge) if sys.platform=='win32' and edge.is_file() else None)
    flags=['--ignore-gpu-blocklist','--enable-gpu','--allow-file-access-from-files','--disable-background-networking','--enable-unsafe-swiftshader']
    if sys.platform=='win32': flags.extend(['--use-angle=d3d11','--disable-features=msEdgeShoppingAssistant'])
    browser=pw.chromium.launch(executable_path=binary,headless=True,args=flags)
    p=browser.new_page(offline=True,viewport={'width':1536,'height':864},device_scale_factor=1)
    p.on('pageerror',err)
    p.on('console',lambda msg:err(msg.text) if msg.type=='error' else None)
    p.add_init_script("localStorage.cardiacLanguage='"+lang+"';localStorage.cardiacQuickTourSeen='1';localStorage.cardiacPrepPolicy='demand'")
    p.goto(file.as_uri(),wait_until='load',timeout=60000)
    p.set_default_timeout(10000)
    p.wait_for_timeout(300)
    print(p.title(), p.evaluate("[typeof state,typeof bodySim,typeof setRunning,document.documentElement.lang,document.querySelector('#walk')?.hidden]"),flush=True)
    return p
def j(s):
    return p.evaluate('()=>{'+s+'}')
def shot(key,area=None):
    p.wait_for_timeout(120)
    path=base/(key+'.png')
    if area:p.locator(area).screenshot(path=path)
    else:p.screenshot(path=path)
    im=Image.open(path)
    im.thumbnail((1150,790))
    im.save(base/(key+'_mini.png'))
def report():
    print(j("""return Object.fromEntries(['monitor','deck','bodyAuto','bodyHand','rxPane','rxOverlay','rxPlot','rxStatus','rxOpen','rxHeadline'].map(id=>{let el=$(id),{x,y,width,height}=el.getBoundingClientRect();return [id,[x,y,width,height,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight].map(Math.round)]}))"""),flush=True)
if __name__=='__main__':
    with sync_playwright() as pw:
        begin(pw)
        j("setRunning(false);resize();draw()")
        j("$('rxOpen').click();resize();draw()")
        report();shot('lab')
        j("$('rxPump').click();$('rxGive').click();$('rxAdvance').click();draw()")
        print(j("return [bodySim.start.sec,tm.hr,tm.rx?.sites[1],$('rxStatus').textContent]"),flush=True)
        shot('pump','#monitor')
        j("$('rxView1').click();$('rxLimit').click();resize();draw()")
        print(j("return [bodySim.start.sec,tm.hr,tm.hemo.map,bodySim.track?.ready,$('rxStatus').textContent]"),flush=True)
        shot('limit')
        j("changeLanguage(true);resize();draw()")
        report();shot('en','#monitor')
        browser.close()
        assert not errors,errors
