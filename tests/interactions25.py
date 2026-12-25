from v25_browser import *
import traceback
def probe(p):
    j('setRunning(false);seekAt(.23);resize();draw()')
    assert j("return s3UI.mode===0&&!sound.enabled&&!!tm.ec&&tm.beats[0].s3.audible")
    click("ecToggle");click("ecGuide")
    assert j("return $('help').open&&!$('ecChapter').hidden")
    ss('guide','#help')
    click("dismiss")
    click('[data-ec="1"]');click('ecZoom')
    for opt in j('return ecCurrents'):
        p.locator('#ecCurrent').select_option(opt)
        assert j("draw();return ecUI.key==='"+opt+"'&&ecUI.layout.rows[3].a===tm.ec[ecUI.key]")
    p.locator('#ecReadout').focus()
    p.locator('#ecReadout').press('ArrowRight')
    p.locator('#ecReadout').click(position={'x':250,'y':85})
    assert j('return !state.run&&frame(state.clock,tm).t>tm.q-4&&frame(state.clock,tm).t<tm.q+14')
    for tab in [0,3,2]:
        click('[data-ec="'+str(tab)+'"]')
        assert j("draw();return ecUI.layout.rows.every(x=>x.a.length===tm.n&&x.a.every(Number.isFinite))")
    assert j("return ecUI.layout.rows[4].a===tm.ec.up&&ecUI.layout.rows[4].high>1")
    for i,key in enumerate(['APD','cai','tn','force','lv']):
        p.locator('#ecSummary button').nth(i).click()
        t,exp=j(f"""return [frame(state.clock,tm).t, [tm.ec.upstrokeTime+tm.ec.apd,...[tm.ec.cai,tm.ec.tn,tm.ec.force,tm.data.lv].map(x=>ecPeakTime(x,tm))][{i}]]""")
        assert abs(t-exp)<.0001
    print('All current rows and peak locators OK',flush=True)
    click('siteToggle');p.locator('#site').select_option("1");click('[data-s3="1"]')
    check=j("""const h=tm.beats[0],at=s3Event(h,1);const a=pcgSample(tm,0,1);
     const normal=heartSounds(tm,0,1),baseGain=at.amp;
     const weak={s3:{...h.s3,audible:false}},masked={s3:{reason:'fusion'}};
     const suppressed=!s3Event(weak);s3Set(2);const louder=s3Event(h,1).amp>baseGain,available=!!s3Event(weak)&&!s3Event(masked);
     s3Set(0);const b=pcgSample(tm,0,1),off=heartSounds(tm,0,1);
     // Permit the preceding S3 tail in the first 95 ms of a P-to-P window.
     const diff=a.map((v,i)=>v-b[i]),index=Math.round(at.off*2);
     s3Set(1);
     return [normal.length,off.length,suppressed,louder,available,Math.max(...diff.slice(index)),Math.max(...diff.slice(190,index-1).map(Math.abs)),s3Event(h,1).amp>s3Event(h,3).amp]""")
    print('S3 event, PCG, site',check,flush=True)
    assert check[:5]==[5,4,True,True,True] and check[5]>.03 and check[6]<.0001 and check[7]
    click("listenSwitch")
    p.wait_for_function('sound.enabled&&sound.ctx.state==="running"',timeout=5000)
    assert j('return sound.buffers.length===5&&sound.buffers[4].length===2280')
    j("""window.__plays=[];const ctx=sound.ctx,orig=ctx.createBufferSource.bind(ctx);ctx.createBufferSource=function(){const src=orig(),st=src.start.bind(src);src.start=(...args)=>{__plays.push(sound.buffers.indexOf(src.buffer));return st(...args)};return src};seekAt(.72);setRunning(true)""")
    p.wait_for_function("window.__plays.includes(4)",timeout=8500)
    j('setRunning(false);draw()')
    print('WebAudio',j("return [sound.ctx.state,window.__plays,sound.buffers[4].duration]"),flush=True)
    click("listenSwitch");click("s3Jump");j("draw()")
    assert j("return state.panel===6&&!state.run&&Math.abs(frame(state.clock,tm).t-tm.beats[0].s3.off)<.01")
    j("switchMode(4);us.wave=1;selectProbe(1);seekAt(.985);resize();draw()")
    ss('s3-echo')
    print('Echo',j("return [us.gate,us.wave,us.spectral?.d.start,us.spectral?.d.status,$('dopinfo').innerText]"),flush=True)
    j("switchMode(2);setPanel(7);draw()")
    ss('apHeader','#monitor')
    click('ecToggle');assert j("return state.panel===8")
    click('ecToggle');assert j("return state.panel===7")
    j("switchMode(0);setPanel(8);ecUI.tab=2;ecLanguage();seekAt(.41);draw()")
    stats=[]
    for width,height in [(1536,864),(1366,768),(1280,720),(1024,768),(390,844),(360,780)]:
        p.set_viewport_size(dict(width=width,height=height))
        for en in ['true','false']:
            j('changeLanguage('+en+');resize();draw()')
            p.wait_for_timeout(145)
            v=j("""const rect=id=>document.querySelector(id).getBoundingClientRect(),u=$('ecLab');
              const header=rect('#monitor header'),rt=rect('#monitor .rightTools'),tx=rect('#monitor .sectionTitle'),g=rect('#ecReadout');
              return [innerWidth,document.documentElement.lang,document.documentElement.scrollWidth-innerWidth,Math.round(tx.right-rt.left),Math.round(rt.right-header.right),u.scrollWidth-u.clientWidth,u.scrollHeight-u.clientHeight,Math.round(g.width),Math.round(g.height),$('ecToggle').textContent]""")
            assert v[2]<=1 and v[3]<=1 and v[4]<=1 and v[5]<=1 and v[6]<=1 and v[7]>=300 and v[8]>=185,v
            stats.append(v)
            print('layout',v,flush=True)
            if width in [1280,390,360,1024] and (en=='false' or width==390):ss('ec-'+str(width)+'-'+en,'#monitor')
            if width==390 and en=='true':
                click('siteToggle')
                ss('phone-sound','#soundBox')
                print('popup',j("const r=$('soundBox').getBoundingClientRect();return [r.x,r.y,r.right,r.bottom]"))
                click('siteToggle')
    p.set_viewport_size(dict(width=1440,height=900))
    j("resize();$('prepPolicy').value='early';$('prepPolicy').dispatchEvent(new Event('change'));setRunning(true);draw()")
    p.wait_for_timeout(3800)
    worker=j("setRunning(false);return beatPreparation.stats()")
    print('worker',worker,flush=True)
    assert worker['accepted']>0
    click("resetAll");j("setRunning(false);draw()")
    r=j("return [s3UI.mode,ecUI.tab,ecUI.key,state.panel,state.mode,bodySim.hand.bpm,tm.ec.capture,bodySim.track?.ready]")
    print("Reset",r,flush=True)
    assert r[:7]==[0,0,'ical',0,0,80,True]
    (qa/'ui25.json').write_text(json.dumps(dict(layout=stats,worker=worker,audio=check,reset=r,errors=errors),indent=2),encoding='utf-8')
    assert not errors,errors
    print('PASS')
with sync_playwright() as pw:
    p=start(pw)
    try:probe(p)
    except Exception:
        traceback.print_exc()
        ss('failure')
        raise
    finally:p.context.browser.close()
