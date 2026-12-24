from play_rx import *
with sync_playwright() as pw:
    p=begin(pw)
    j("setRunning(false);$('rxOpen').click();$('rxPump').click();$('rxGive').click();$('rxAdvance').click();switchScenario('exercise');rxSelect('pro');$('rxGive').click();resize();draw()")
    for w,h in [(1366,768),(1536,864),(1920,1080),(1280,720),(1024,768),(934,768),(820,860),(620,810),(390,844),(360,780)]:
        p.set_viewport_size(dict(width=w,height=h))
        for en in [True,False]:
            r=j("""changeLanguage("""+str(en).lower()+""");let out=[];for(let auto of [true,false]){changeBodyMode(auto);for(let i=0;i<=4;i++){
             if(!auto)setHandBank(i);
             else if(i)break;
             for(let b of ['deck','bodyAuto','bodyHand','rxPane','rxActive','rxOpen','rxMetrics','rxStatus']){
              const el=$(b);if(el.offsetWidth&&el.scrollWidth-el.clientWidth>2)out.push([auto?'A':i,b,el.scrollWidth-el.clientWidth])
             }
             let els=Array.from(document.querySelectorAll('#deck>div:not([hidden]),#deck>section:not([hidden])')).map(e=>e.getBoundingClientRect()).filter(e=>e.width);
             for(let k=1;k<els.length;k++){let a=els[k-1],b=els[k];if(a.bottom>b.top+2&&a.right>b.left+2&&b.bottom>a.top+2&&b.right>a.left+2)out.push('overlap'+i)}
            }}changeBodyMode(true);
            const res=[out];for(let t=0;t<2;t++){rxChooseMode(t);resize();draw();let e=$('rxPane');res.push([e.clientHeight,e.scrollHeight-e.clientHeight])}
            return res""")
            print(w,'en' if en else 'zh',r,flush=True)
            assert not r[0] and all(row[1]==0 for row in r[1:]), (w,en,r)
            if (w,en) in [(1366,False),(390,False),(934,True),(1024,False),(1920,True),(620,True)]:shot('w'+str(w),'#monitor' if w<930 else None)
    p.context.browser.close()
    assert not errors,errors
