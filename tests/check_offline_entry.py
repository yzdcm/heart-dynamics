"""Genuine local file entry, normal UI buttons, six modules and a real echo capture.
No injection or modification of the app. Offline software WebGL is a functional check, not GPU timing.
"""
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import json
def main():
    args = ArgumentParser(description=__doc__)
    args.add_argument('html', type=Path)
    args.add_argument('--browser', type=Path)
    a = args.parse_args()
    with sync_playwright() as w:
        options = dict(headless=True, args=['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
        if a.browser: options['executable_path'] = str(a.browser.resolve())
        b = w.chromium.launch(**options)
        try:
            ctx = b.new_context(viewport={'width':1200, 'height':800}, device_scale_factor=1, offline=True)
            p=ctx.new_page(); p.set_default_timeout(60000); errors=[]; schemes=Counter()
            p.on('pageerror', lambda e:errors.append(str(e)))
            p.on('request', lambda r:schemes.update([urlsplit(r.url).scheme]))
            p.goto(a.html.resolve().as_uri(), wait_until='load', timeout=120000)
            if p.locator('#wtSkip').is_visible(): p.locator('#wtSkip').click()
            if p.evaluate('state.run'): p.locator('#play').click()
            rows=[]
            for mode in [0,1,2,3,5,4,0]:
                p.locator(f'[data-mode="{mode}"]').click()
                p.wait_for_function('(m) => state.mode===m && webgl.info.render.calls>0', arg=mode)
                p.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))')
                row=p.evaluate("""()=>{const gl=webgl.getContext();return {mode:state.mode,
                    calls:webgl.info.render.calls,valid:!gl.isContextLost()&&gl.getError()===0&&
                    gl.drawingBufferWidth>0&&gl.drawingBufferHeight>0&&document.querySelector('#noGL').hidden,
                    parallelShader:!!gl.getExtension('KHR_parallel_shader_compile')}}""")
                assert row['valid'] and row['mode']==mode, row
                if mode==4:
                    p.locator('#openAtlas').click()
                    planes=p.locator('[data-plane]')
                    assert planes.count()==36, planes.count()
                    p.locator('[data-plane="a4"]').click()
                    p.wait_for_function("()=>state.mode===4 && us.ready && us.slice==='a4' && beam.hit")
                    p.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))')
                    echo=p.evaluate("""()=>{const gl=document.querySelector('#scan').getContext('webgl2');
                        return [gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getError(),gl.isContextLost(),
                        document.querySelector('#echoFailure').hidden]}""")
                    assert echo==[924,652,0,False,True], echo
                    img=p.locator('#scan').screenshot()
                    assert img[:8]==b'\x89PNG\r\n\x1a\n' and len(img)>1000, 'missing echo capture'
                    row['echo']={'width':echo[0],'height':echo[1],'presets':36,'beamHit':True}
                rows.append(row)
            assert not errors,errors
            assert not (set(schemes)&{'http','https','ws','wss'}),schemes
            print(json.dumps({'browser':b.version,'modes':rows,'requestsByScheme':schemes,
                              'pageErrors':len(errors)},ensure_ascii=False))
        finally: b.close()
if __name__=='__main__':main()
