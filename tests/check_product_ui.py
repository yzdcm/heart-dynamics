"""User-facing product checks from the offline file, with no build/test hooks in the app."""
from monitor_controls import click_control
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
import json
import re
import sys
from playwright.sync_api import sync_playwright

def check_file(browser, filename, strict=False, desktop_only=False):
    report = {"file": str(filename), "browser": browser.version, "desktop": {}, "mobile": {}, "errors": [], "requests": {}}
    req = Counter()
    def setup(ctx):
        p = ctx.new_page()
        p.set_default_timeout(45000)
        p.on("pageerror", lambda e: report["errors"].append(str(e)))
        p.on("request", lambda r: req.update([urlsplit(r.url).scheme]))
        p.goto(filename.resolve().as_uri(), wait_until="load", timeout=120000)
        p.wait_for_function("() => !!document.querySelector('#manual')?.onclick && !!document.querySelector('#wtNext')?.onclick", timeout=45000)
        return p
    def lang(p, code):
        if p.locator("html").get_attribute("lang") != code:
            preferences = p.locator("#hdOpenSettings")
            if preferences.count():
                preferences.click()
                p.locator("#hdPreferences[open]").wait_for()
            p.locator("#langChoice").click()
            if preferences.count():
                p.locator("#hdCloseSettings").click()
        assert p.locator("html").get_attribute("lang") == code
    def ax(p, s):
        return next(iter(p.locator(s).aria_snapshot().splitlines()),"").strip()
    def atlas(p):
        p.locator("#manual").click()
        p.locator("#help").wait_for(state="visible")
    def shut(p):
        p.keyboard.press("Escape")
        p.locator("dialog[open]").wait_for(state="detached")
    def widths(p):
        return p.evaluate("""(w) => {
            const right=[];
            for(const el of document.querySelectorAll('main>section,#deck,#deck select,#deck button,.transport,#modes button,.bookBottom button')) {
              const r=el.getBoundingClientRect();
              if(r.width && r.height && (r.right>w+2||r.left < -2) && !el.closest("#modes")) right.push([el.id||el.className||el.innerText,Math.round(r.left),Math.round(r.right)])
            }
            return [w, document.documentElement.scrollWidth, right]
        }""",p.viewport_size["width"])
    wide = browser.new_context(viewport={"width": 1280, "height": 850}, device_scale_factor=1, offline=True)
    p = setup(wide)
    d = report["desktop"]
    d["tourInitial"] = p.locator("#walk").is_visible()
    if p.evaluate("state.run"):
        p.keyboard.press("Space")
    p.locator("#wtNext").press("Enter")
    d["tourFirstFocus"] = p.evaluate("document.activeElement.id")
    for _ in range(p.locator("#wtLine i").count() - 1):
        p.keyboard.press("ArrowRight")
    d["tourLast"] = p.locator("#wtLabel").inner_text().strip()
    p.keyboard.press("Escape")
    d["tourExitFocus"] = p.evaluate("document.activeElement.id")
    if p.evaluate("state.run"):
        p.locator("#play").click()
    lang(p, "en")
    atlas(p)
    d["chaptersEn"] = p.locator("#contents button").count()
    d["atlasDialog"] = ax(p, "#help")
    p.locator('#contents [data-chapter="echoChapter"]').click() if p.locator('#contents [data-chapter="echoChapter"]').count() else p.locator("#contents button").nth(9).click()
    d["atlasChapterRead"] = p.locator("#contents button[aria-pressed=true]").inner_text()
    d["atlasReadingRegion"] = ax(p, "#pages")
    d["atlasScrollSet"] = p.locator("#pages").evaluate("(el)=>{el.scrollTop=90;return el.scrollTop}")
    p.evaluate("() => new Promise(requestAnimationFrame)")
    shut(p)
    d["atlasReturnFocus"] = p.evaluate("document.activeElement.id")
    atlas(p)
    d["atlasChapterReturned"] = p.locator("#contents button[aria-pressed=true]").inner_text()
    d["atlasScrollReturned"] = p.locator("#pages").evaluate("(el)=>el.scrollTop")
    p.locator("#tourAgain").click()
    d["tourReplay"] = p.locator("#walk").is_visible()
    p.keyboard.press("Escape")
    lang(p, "zh-CN")
    atlas(p)
    d["chaptersZh"] = p.locator("#contents button").count()
    d["atlasChapterZh"] = p.locator("#contents button[aria-pressed=true]").inner_text()
    shut(p)
    lang(p, "en")
    p.locator("#respRateBtn").click()
    d["respRateAccessible"] = ax(p, "#respRate")
    p.keyboard.press("ArrowRight")
    d["respValue"] = p.locator("#respRate").input_value()
    p.keyboard.press("Escape")
    d["respRestoreFocus"] = p.evaluate("document.activeElement.id")
    click_control(p, '[data-panel="4"]')
    p.locator("#measures").click()
    d["measureDialog"] = ax(p, "#settings")
    shut(p)
    p.locator('[data-mode="5"]').click()
    d["combinedWiggersSlider"] = ax(p, "#wigChart")
    d["combinedWiggersSliderAttributes"] = p.locator("#wigChart").evaluate("(el)=>['aria-valuemin','aria-valuemax','aria-valuenow'].map(a=>el.getAttribute(a))")
    p.locator("#wigChart").focus()
    before = p.evaluate("state.clock")
    p.keyboard.press("ArrowRight")
    after = p.evaluate("state.clock")
    d["wiggersArrow"] = [before, after]
    p.locator("#toBody").click()
    d["advanceLabel"] = p.locator("#advanceBody").inner_text()
    p.locator('[data-mode="4"]').click()
    p.locator("#openAtlas").click()
    d["galleryDialog"] = ax(p, "#gallery")
    d["echoPresets"] = p.locator("[data-plane]").count()
    p.locator("[data-plane='a4']").click()
    p.wait_for_function("us.ready && us.slice==='a4' && beam.hit")
    d["echoCamera"] = ax(p, "#faceCam")
    d["echoScan"] = p.locator("#scan").evaluate("(el)=>{const g=el.getContext('webgl2');return [g.drawingBufferWidth,g.drawingBufferHeight,g.getError()]}")
    # The language switch keeps the overlay off when revisiting the same file.
    p.reload(wait_until="load",timeout=120000)
    p.wait_for_function("() => !!document.querySelector('#wtNext')?.onclick", timeout=45000)
    d["tourAfterReload"] = p.locator("#walk").is_visible()
    if p.evaluate("state.run"):
        p.keyboard.press("Space")
    print("core desktop " + json.dumps(d,ensure_ascii=False),file=sys.stderr)
    if p.locator('[data-guide-isovol="wig"]').count():
        p.locator("#heart").focus()
        yaw=p.evaluate("cameraState.yaw")
        clock=p.evaluate("state.clock")
        p.keyboard.press("Shift+ArrowRight")
        d["keyboardOrbit"]=[p.evaluate("cameraState.yaw")-yaw,p.evaluate("state.clock")-clock]
        atlas(p)
        chapter = p.locator('#contents [data-chapter="anatomyChapter"]')
        (chapter if chapter.count() else p.locator("#contents button").nth(5)).press("Enter")
        p.locator("#pages>section:not([hidden]) .article[lang=en] .guidePractice summary").press("Enter")
        d["sameBeatPractice"]=[]
        for purpose, panel in (("wig",6),("pv",2)):
            p.locator("#pages>section:not([hidden]) .article[lang=en] [data-guide-isovol=" + purpose + "]").press("Enter")
            p.wait_for_function("(panel)=>state.panel===panel&&!state.run",arg=panel)
            d["sameBeatPractice"].append(p.evaluate("""() => {
                const f=frame(state.clock,tm), p=f.h.steps.find(s=>s.a<=f.t&&f.t<s.b);
                return {clock:state.clock,phase:p?.phase,mode:state.mode,panel:state.panel,scene:bodySim.scene,manual:!bodySim.auto,
                        plot:lab.plot,focus:document.activeElement.id||document.activeElement.dataset.plot}
            }"""))
            if purpose=="wig":
                atlas(p)
        assert d["sameBeatPractice"][0]["clock"]==d["sameBeatPractice"][1]["clock"]
        assert [v["phase"] for v in d["sameBeatPractice"]]==[1,1]
        assert [v["mode"] for v in d["sameBeatPractice"]]==[5,5]
        assert [v["focus"] for v in d["sameBeatPractice"]]==["wigChart","1"]
        assert abs(d["keyboardOrbit"][0]-.12)<1e-10 and d["keyboardOrbit"][1]==0
    wide.close()
    print("desktop " + json.dumps(d,ensure_ascii=False),file=sys.stderr)
    m = report["mobile"]
    if not desktop_only:
        local = browser.new_context(
            viewport={"width":390,"height":844}, device_scale_factor=1,
            is_mobile=True, has_touch=True, offline=True,
        )
        p = setup(local)
        m = report["mobile"]
        if p.evaluate("state.run"):
            p.keyboard.press("Space")
        p.locator("#wtNext").tap()
        m["tourCard390"] = p.locator("#walk").evaluate("(el)=>{const r=el.getBoundingClientRect();return [r.left>=0,r.right<=innerWidth,r.top>=0,r.bottom<=innerHeight]}")
        p.locator("#wtSkip").tap()
        if p.evaluate("state.run"):
            p.locator("#play").tap()
        for width in (390, 320):
            p.set_viewport_size({"width":width,"height":844})
            for code in ("en","zh-CN"):
                lang(p,code)
                values={}
                for mode in (0,1,2,3,4,5):
                    p.locator(f'[data-mode="{mode}"]').tap()
                    p.wait_for_function("(m)=>state.mode===m",arg=mode)
                    values[str(mode)]=widths(p)
                p.locator('[data-mode="0"]').tap()
                p.locator("#handMode").tap()
                for bank in ("0","1","2","3"):
                    p.locator("#handBank").select_option(bank)
                    values["manual"+bank]=widths(p)
                p.locator("#autoMode").tap()
                atlas(p)
                picker=p.locator("#guideChapterPicker")
                if picker.is_visible():
                    picker.select_option("14")
                    chapter=picker
                else:
                    p.locator("#contents button").last.tap()
                    chapter=p.locator("#contents button[aria-pressed=true]")
                values["atlas"]=widths(p)
                values["chapterTabVisible"] = chapter.evaluate("(el)=>{const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1}")
                shut(p)
                m[str(width)+code]=values
        local.close()
    report["requests"] = dict(req)
    assert not report["errors"], report["errors"]
    assert not ({"http","https","ws","wss"} & set(req)), req
    assert d["chaptersEn"] == d["chaptersZh"] == 15
    assert d["echoPresets"] == 36 and d["echoScan"] == [924,652,0]
    assert d["tourInitial"] and d["tourReplay"] and not d["tourAfterReload"]
    assert d["tourFirstFocus"] == "wtNext" and d["tourExitFocus"] == d["atlasReturnFocus"] == "manual"
    if strict:
        assert d["atlasChapterRead"] == d["atlasChapterReturned"]
        assert d["atlasScrollSet"] == d["atlasScrollReturned"] > 0
        assert re.search(r'dialog ".+"',d["galleryDialog"])
        assert re.search(r'dialog ".+"',d["measureDialog"])
        assert re.search(r'slider ".+"',d["respRateAccessible"])
        assert re.search(r'combobox ".+"',d["echoCamera"])
        assert all(x is not None for x in d["combinedWiggersSliderAttributes"])
        assert d["sameBeatPractice"] and d["keyboardOrbit"]
        if not desktop_only:
            assert m["tourCard390"] == [True]*4
        for key, cells in m.items():
            if isinstance(cells, dict):
                for state, result in cells.items():
                    if isinstance(result,list):
                        assert result[1] <= result[0]+2,(key,state,result)
    return report

def main():
    ap = ArgumentParser(description=__doc__)
    ap.add_argument("html",type=Path)
    ap.add_argument("--browser",type=Path,required=True)
    ap.add_argument("--strict",action="store_true")
    ap.add_argument("--desktop-only",action="store_true")
    args=ap.parse_args()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(args.browser.resolve()),headless=True,args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            print(json.dumps(check_file(b,args.html,args.strict,args.desktop_only),ensure_ascii=False,indent=2))
        finally:
            b.close()

if __name__ == "__main__":
    main()
