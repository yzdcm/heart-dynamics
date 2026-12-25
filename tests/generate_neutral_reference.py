"""Derive a mode-3/reference periodic seed from the actual packed numerical source.

No model parameters changed. Normal HTML build needs Python stdlib only.
Node is available for independent regeneration/testing; use --engine edge
to create a seed for the verified Windows Chromium/Edge desktop path.
"""
from pathlib import Path
import argparse, json, subprocess, sys

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from pack_worker import render_worker
from build import NEUTRAL_CACHE, neutral_source_hash, neutral_reference_hash

CAPTURE=' m.residual=cycle(true);'
TEST=r"""
function captureNeutralReference(){
 const construct=()=>{const m=conduction(restDrive);applyAdultVariant(m,'reference');m.mechanicsMode=3;return m};
 const original=processSolution(simulate(construct()),0);
 const seed=globalThis.__neutralPreSave.slice();
 if(seed.length!==12||original.residual>.0003||original.loops<1)throw Error('invalid neutral periodic state');
 const cached=processSolution(simulate(construct(),seed),0);cached.loops=original.loops;
 let comparedBytes=0,comparedScalars=0;
 function exact(a,b,key){
   if(ArrayBuffer.isView(a)){
     if(!ArrayBuffer.isView(b)||a.constructor!==b.constructor||a.byteLength!==b.byteLength)throw Error(key+' shape');
     const x=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),y=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);
     for(let i=0;i<x.length;i++)if(x[i]!==y[i])throw Error(key+' byte '+i);
     comparedBytes+=x.length;return
   }
   if(a!==null&&typeof a==='object'){
     if(b===null||typeof b!=='object'||JSON.stringify(Object.keys(a))!==JSON.stringify(Object.keys(b)))throw Error(key+' fields');
     for(const k of Object.keys(a))exact(a[k],b[k],key+'.'+k);
     return
   }
   if(!Object.is(a,b))throw Error(key+': '+a+' != '+b);
   comparedScalars++
 }
 exact(original,cached,'ref');
 return {seed,loops:original.loops,residual:original.residual,endZ:original.endZ,
   mathProbe:neutralMathProbe(),fingerprint:neutralReferenceFingerprint(original),comparedBytes,comparedScalars};
}
"""

def generate(engine):
    worker=render_worker()
    if worker.count(CAPTURE)!=1:
        raise ValueError('numerical integration marker changed; review generator')
    code=worker.replace(CAPTURE,' globalThis.__neutralPreSave=z.slice();'+CAPTURE)
    code+='\n'+(ROOT/'src/physiology/rest-reference.js').read_text(encoding='utf-8')+'\n'+TEST
    if engine=='node':
        info=subprocess.check_output(['node','--version'],text=True).strip()
        data=json.loads(subprocess.check_output(['node','-'],input=('const self={};\n'+code+'\nconsole.log(JSON.stringify(captureNeutralReference()))').encode()))
    else:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            exe=Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
            if not exe.is_file():
                raise RuntimeError('Windows Edge executable not found')
            browser=pw.chromium.launch(executable_path=str(exe),headless=True,args=['--disable-background-networking','--disable-gpu','--mute-audio'])
            try:
                page=browser.new_page(offline=True)
                data=page.evaluate('code=>new Function(code)()',code+'\nreturn captureNeutralReference()')
                ua=page.evaluate('navigator.userAgent')
                info=browser.version+' | '+ua
            finally:browser.close()
    return dict(schema=1,workerSha256=neutral_source_hash(worker),referenceSha256=neutral_reference_hash(),engine=engine,engineVersion=info,**data)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--engine',choices=['node','edge'],default='node')
    group=ap.add_mutually_exclusive_group()
    group.add_argument('--write',action='store_true')
    group.add_argument('--check',action='store_true')
    opt=ap.parse_args()
    result=generate(opt.engine)
    if opt.write:
        if opt.engine!='edge':
            raise SystemExit('The runtime artifact is for verified Windows Edge; use --engine edge --write. Node checks are independent only.')
        NEUTRAL_CACHE.write_text(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8',newline='\n')
    if opt.check:
        saved=json.loads(NEUTRAL_CACHE.read_text(encoding='utf-8'))
        # Browser minor updates can change the displayed version while
        # retaining identical math; all numerical/provenance fields must match.
        for k in result:
            if k not in ('engineVersion',) and saved.get(k)!=result[k]:
                raise SystemExit('cache differs at '+k)
    print(json.dumps(result,ensure_ascii=False,allow_nan=False))
if __name__=='__main__':main()
