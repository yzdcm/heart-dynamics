"""Real offline Edge: default-on local acoustic window and exact disabled-path restoration."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
from argparse import ArgumentParser
from io import BytesIO
from PIL import Image,ImageChops
import base64,json,hashlib

def main():
    p=ArgumentParser(description=__doc__)
    p.add_argument('html',type=Path)
    p.add_argument('--baseline',required=True,type=Path)
    p.add_argument('--browser',required=True,type=Path)
    args=p.parse_args()
    errors=[];urls=[];report={}
    def shader_text(path):
        s=path.read_text(encoding='utf8').split('function createEchoRenderer(target){',1)[1]
        return s.split('fragmentShader:`',1)[1].split('`\n });',1)[0]
    assert shader_text(args.baseline)==shader_text(args.html)
    report['originalShaderSourceIdentical']=True
    def image_diff(a,b):
        diff=ImageChops.difference(a,b)
        channels=sum(sum(1 for v in p if v) for p in diff.getdata())
        maxdelta=max(max(p) for p in diff.getdata())
        assert channels<=16 and maxdelta<=1,(channels,maxdelta)
        return {'channels':channels,'maxDelta':maxdelta}
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(args.browser.resolve()),headless=True,
            args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio'])
        ctx=b.new_context(viewport={'width':1440,'height':900},offline=True)
        page=ctx.new_page();page.set_default_timeout(45000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:urls.append(urlsplit(r.url).scheme))
        def setup(path):
            page.goto(path.resolve().as_uri(),wait_until='load',timeout=120000)
            if page.locator('#wtSkip').is_visible():page.locator('#wtSkip').click()
            if page.evaluate('state.run'):page.locator('#play').click()
            page.evaluate("()=>{document.querySelector('#resetAll').click();setRunning(false)}")
            if path==args.html:
                assert page.evaluate("acousticWindow.enabled&&windowLessonToggle.checked"),'candidate reset defaults on'
            page.evaluate("()=>{if(typeof acousticWindow!=='undefined'&&acousticWindow.enabled)setAcousticWindow(false)}")
            # Final candidate has mode 3 as the normal operating point. Compare
            # the acoustic shader in an explicitly matched legacy mechanical
            # mode and fresh replay; do not compare unlike physiological states.
            if page.evaluate("(bodySim.mechanicsMode??0)!==0"):
                page.locator('#hdOpenSettings').click()
                if page.locator('#hdTabPhys').count():page.locator('#hdTabPhys').click()
                page.locator('#mechanicsOpen').click()
                if page.evaluate("!!(bodySim.mechanicsMode&1)"):page.locator('#periToggle').click()
                if page.evaluate("!!(bodySim.mechanicsMode&2)"):page.locator('#septalToggle').click()
                page.keyboard.press('Escape')
            page.locator('#replayCase').click()
            assert page.evaluate("(bodySim.mechanicsMode??0)===0&&(tm.mechanicsMode??0)===0")
            page.evaluate("seekAt(.56)")
            page.locator('[data-mode="4"]').click()
            page.wait_for_function("us.ready&&beam.hit&&us.slice==='a4'")
            page.evaluate("()=>{seekAt(.56);draw()}")
        def image():
            data=page.evaluate("""()=>{const f=frame(state.clock,tm);us.render(f);
              const g=document.querySelector('#scan').getContext('webgl2');
              if(g.isContextLost()||g.getError())throw Error('WebGL scan error');
              return document.querySelector('#scan').toDataURL()}""")
            return Image.open(BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        def measure(i):
            return {'hash':hashlib.sha256(i.tobytes()).hexdigest(),'size':i.size,
              'mean':sum(sum(c)*n for c,n in [(tuple(i.getpixel((x,y))),1) for y in range(120,i.height,3) for x in range(100,i.width-100,3)])/(3*len(range(120,i.height,3))*len(range(100,i.width-100,3)))}
        setup(args.baseline);baseImage=image();baseline=measure(baseImage);report['baseline']=baseline
        setup(args.baseline);report['baseRepeatDiff']=image_diff(baseImage,image())
        setup(args.html);original_image=image();original=measure(original_image)
        report['defaultPixelDiff']=image_diff(baseImage,original_image)
        before=page.evaluate("()=>[us.wave,us.color,us.prefWave,us.prefColor,tm.hemo,beam.adj.slice()]")
        def open_window():
            if page.locator('#hdEchoShortcut').count():page.locator('#hdEchoShortcut').click()
            page.locator('#windowLessonOpen').click()
            page.wait_for_function("windowLessonDialog.open")
        def close_window():
            page.locator('#windowLessonClose').click()
            page.wait_for_function("!windowLessonDialog.open")
            if page.locator('#hdPreferences[open]').count():page.locator('#hdCloseSettings').click()
        def toggle(on):
            open_window();page.locator('#windowLessonToggle').set_checked(on);close_window()
            page.wait_for_function("acousticWindow.enabled==="+str(on).lower())
        def mHz(value):
            open_window();page.locator('#windowMHz').select_option(str(value));close_window()
        toggle(True)
        page.wait_for_function("!windowLessonTag.hidden")
        assert page.locator('[data-color="1"]').is_enabled()
        assert page.evaluate("()=>!Array.from(us.labelsDOM?Object.values(us.labelsDOM):[]).some(n=>!n.hidden)")
        r0=page.evaluate("()=>{const m=acousticRayMap();return [m.ribs,m.lungs,Array.from(m.bytes)]}")
        assert r0[0]+r0[1]>0,r0[:2]
        report['defaultA4Rays']=r0[:2]
        toggle(False)
        report['simpleToggleDiff']=image_diff(original_image,image())
        toggle(True)
        mHz(2);low=measure(image());mHz(5);high=measure(image())
        assert low['hash']!=high['hash'] and low['mean']>high['mean'],(low,high)
        report['frequencyLoss']=[low,high]
        # Higher overall gain brightens unblocked tissue but does not restore
        # deep samples behind synthetic obstacles.
        def gain(v):
            page.locator('#gain').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(v))
        gain(55);i0=image();gain(155);i1=image()
        # Scan texel ray nearest the current boundary, past its blocker.
        blocked=page.evaluate("""()=>{let b=acousticRayMap().bytes,i=-1;
          for(let j=12;j<WINDOW_RAYS-12;j++)if(b[j*4+1]||b[j*4+2]){i=j;break}
          return i}""")
        assert blocked>=0
        import math
        ang=((blocked+.5)/384*2-1)*.792
        x=round((math.sin(ang)*340/660+.5)*i0.width-.5)
        y=round(math.cos(ang)*340/466*i0.height-.5)
        assert i0.getpixel((x,y))==i1.getpixel((x,y)),(x,y,i0.getpixel((x,y)),i1.getpixel((x,y)))
        assert measure(i0)['mean']<measure(i1)['mean']
        report['blockedPixelUnchangedByGain']=[x,y,i0.getpixel((x,y))]
        gain(100)
        # All modes stay accessible. Numeric availability depends on real local
        # sampling, tested separately; do not require a blanket missing value.
        # Q stays a separately identified solver variable.
        for mode in [0,2,3,4,1]:
            page.evaluate("(k)=>{selectTrace(k);draw()}",mode)
            if mode==1:
                assert 'Solver flow' in page.locator('#dopinfo').inner_text()
                assert 'mL/s' in page.locator('#dopnow').inner_text()
        report['traceSelectionNotGloballyDisabled']=True;report['solverQVisible']=True
        # Change the actual probe via its normal UI (translation and rotation).
        page.locator('[data-adjust="1"]').click()
        page.locator('#adj3').evaluate("el=>{el.value=1.6;el.dispatchEvent(new Event('input',{bubbles:true}))}")
        r1=page.evaluate("()=>{const m=acousticRayMap();return [m.ribs,m.lungs,Array.from(m.bytes)]}")
        assert r0[2]!=r1[2],(r0[:2],r1[:2])
        page.locator('#resetProbe').click();page.locator('[data-adjust="0"]').click()
        page.locator('#adj2').evaluate("el=>{el.value=22;el.dispatchEvent(new Event('input',{bubbles:true}))}")
        r2=page.evaluate("()=>{const m=acousticRayMap();return [m.ribs,m.lungs,Array.from(m.bytes)]}")
        assert r0[2]!=r2[2],(r0[:2],r2[:2])
        # A probe passing through the synthetic plane is not a clear window.
        page.locator('#resetProbe').click();page.locator('[data-adjust="1"]').click()
        page.locator('#adj4').evaluate("el=>{el.value=5;el.dispatchEvent(new Event('input',{bubbles:true}))}")
        assert page.evaluate("acousticRayMap().gaps===WINDOW_RAYS")
        page.evaluate("selectTrace(0);draw()")
        assert page.locator('#dopnow').inner_text()=='—'
        assert page.evaluate("acousticDepthFactor(12,3)<acousticDepthFactor(4,3)&&acousticDepthFactor(12,5)<acousticDepthFactor(12,2)")
        report['outsideSyntheticContactWithheld']=True
        page.locator('#resetProbe').click()
        page.locator('#openAtlas').click()
        page.locator('[data-plane="plax"]').click()
        plax=page.evaluate("()=>{const m=acousticRayMap();return [m.ribs,m.lungs]}")
        assert plax[0]>0,plax
        page.wait_for_function("!document.querySelector('[data-color=\"1\"]').disabled")
        page.locator('#dpx').select_option('24')
        assert page.evaluate("beam.depth===24&&acousticWindowUniforms!==null")
        page.locator('#resetProbe').click()
        report['parasternalRibs']=plax
        page.locator('#openAtlas').click()
        page.locator('[data-plane="s4"]').click()
        r3=page.evaluate("()=>{const m=acousticRayMap();return [m.ribs,m.lungs,Array.from(m.bytes)]}")
        assert r3[2]!=r0[2]
        report['poseAndWindows']={'translated':r1[:2],'rotated':r2[:2],'subcostal':r3[:2]}
        page.locator('#openAtlas').click()
        page.locator('[data-plane="a4"]').click()
        page.evaluate("(k)=>{selectTrace(k);draw()}",before[0])
        page.locator('#resetProbe').click()
        toggle(False)
        page.wait_for_function("windowLessonTag.hidden")
        end=page.evaluate("()=>[us.wave,us.color,us.prefWave,us.prefColor,tm.hemo,beam.adj.slice()]")
        assert before==end,(before,end)
        restored_image=image();restored=measure(restored_image)
        channels=image_diff(original_image,restored_image)
        assert not page.locator('[data-color="1"]').is_disabled()
        report['afterProbeReturnDiff']=channels;report['unchangedSolverAndOptions']=True
        toggle(True)
        page.locator('[data-mode="0"]').click();page.locator('[data-mode="4"]').click()
        assert page.evaluate('acousticWindow.enabled') and page.locator('#windowLessonTag').is_visible()
        page.wait_for_function("!document.querySelector('[data-color=\"1\"]').disabled")
        page.locator('#hdOpenSettings').click();page.locator('#langChoice').click();page.locator('#hdCloseSettings').click()
        open_window();assert page.locator('#windowLessonTitle').inner_text()=='声窗遮挡与衰减'
        close_window()
        page.set_viewport_size({'width':390,'height':844})
        open_window();rect=page.locator('#windowLessonDialog').bounding_box()
        assert rect['x']>=0 and rect['x']+rect['width']<=391,rect
        close_window()
        page.locator('#resetAll').click()
        assert page.evaluate("acousticWindow.enabled&&acousticWindow.mhz===3&&windowLessonToggle.checked")
        report['crossModeChineseMobileReset']=True
        ctx.close();b.close()
    assert not errors and not (set(urls)&{'http','https','ws','wss'}),(errors,urls)
    report['pageErrors']=errors;report['requests']=sorted(set(urls))
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
