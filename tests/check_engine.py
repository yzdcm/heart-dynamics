"""Run pure numeric kernel using Node/V8 or a locally installed JavaScriptCore C library."""
from pathlib import Path
import argparse,ctypes as C,ctypes.util,hashlib,json,math,re,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from build import source_text
from pack_worker import render_worker
def jsc_runner():
    libname=ctypes.util.find_library('javascriptcoregtk-4.1') or ctypes.util.find_library('JavaScriptCore')
    if not libname:raise RuntimeError('No installed JavaScriptCore library')
    lib=C.CDLL(libname)
    pointer=C.c_void_p
    def func(name,out,args):
        f=getattr(lib,name);f.restype=out;f.argtypes=args;return f
    launch=func('JSGlobalContextCreate',pointer,[pointer])
    close=func('JSGlobalContextRelease',None,[pointer])
    string=func('JSStringCreateWithUTF8CString',pointer,[C.c_char_p])
    unstring=func('JSStringRelease',None,[pointer])
    go=func('JSEvaluateScript',pointer,[pointer,pointer,pointer,pointer,C.c_int,C.POINTER(pointer)])
    tostr=func('JSValueToStringCopy',pointer,[pointer,pointer,C.POINTER(pointer)])
    strlen=func('JSStringGetMaximumUTF8CStringSize',C.c_size_t,[pointer])
    copy=func('JSStringGetUTF8CString',C.c_size_t,[pointer,C.c_char_p,C.c_size_t])
    def run(js):
        ctx=launch(None);arg=string(js.encode('utf-8'))
        exc=pointer()
        try:
            value=go(ctx,arg,None,None,1,C.byref(exc))
            text=tostr(ctx,exc.value or value,None)
            try:
                n=strlen(text);data=C.create_string_buffer(n)
                copy(text,data,n);result=data.value.decode('utf-8')
            finally:unstring(text)
            if exc.value:raise AssertionError(result)
            return result
        finally:
            unstring(arg);close(ctx)
    return run
def check_report(r):
    """Fail closed, even under python -O or after a JS reporting regression."""
    def require(value, label):
        if not value: raise AssertionError(label)
    def small(x, lim):
        return isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x) and 0<=x<=lim
    for k in ('completeBeats','comparableBeats'):
        require(r.get(k)==288,'coverage: '+k)
    require(r.get('rvPairedWindows')==288 and r.get('rvComparableBeats')==272,'RV window/overlap coverage')
    for k in ('maxLvStrokeVolumeErrorMl','maxRvStrokeVolumeErrorMl'):
        require(small(r.get(k),1e-8),'invalid closure: '+k)
    require(r['transferableBufferCount']>=288*16 and r['finiteEndStates']>=288*12,'transfer/state coverage')
    require(r['missingObservedAsNull']==8 and r['negativeControls']>=4,'negative control coverage')
    d=r['ledger']
    require(d['transitions']==d['totalTransitions'] and d['transitions']==441286,'ledger time coverage')
    require(len(d['perCompartmentMaxMl'])==8 and all(small(x,1e-8) for x in d['perCompartmentMaxMl']),'8-compartment coverage')
    require(small(d['maxTotalDriftMl'],1e-8) and small(d['maxBeatExchangeErrorMl'],1e-8),'ledger closure')
    tr=d['maxTransientLrDifferenceMl']
    require(isinstance(tr,(int,float)) and math.isfinite(tr) and tr>.01,'transient coverage')
    require([x['bpm'] for x in r['stepRefinement']]==[55,80,125],'step refinement coverage')
    for row in r['stepRefinement']:
        hs=row['stepMs']
        require(len(hs)==3 and hs[0]>0 and hs[0]==2*hs[1]==4*hs[2],'grid ratio')
        for key,ratio,cap in [('maxEndVolumeDeltaMl',.8,.3),('meanAoPressureDeltaMmHg',.85,.35)]:
            a,b=row[key]
            require(small(a,1e6) and small(b,min(cap,ratio*a+1e-6)),key)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--engine',choices=['v8','jsc'],default='v8')
    p.add_argument('--json',type=Path,help='also save the checked machine-readable report')
    p.add_argument('--html',type=Path,help='test a built HTML and its actual embedded worker, rather than source files')
    p.add_argument('--sha256',help='require this digest for --html')
    args=p.parse_args();e=args.engine
    if e=='jsc':run=jsc_runner()
    else:
        def run(js):
            p=subprocess.run(['node','-'],input=('const vm=require("node:vm"); console.log(vm.runInNewContext('+json.dumps(js)+'));').encode(),
                capture_output=True)
            if p.returncode:
                lines=[z for z in p.stderr.decode(errors='replace').splitlines() if len(z)<1600]
                raise RuntimeError('\n'.join(lines[-22:]))
            return p.stdout.decode().strip()
    if args.sha256 and not args.html: p.error('--sha256 requires --html')
    digest=None
    if args.html:
        file_bytes=args.html.read_bytes();digest=hashlib.sha256(file_bytes).hexdigest()
        if args.sha256 and digest.lower()!=args.sha256.lower(): raise AssertionError('wrong candidate HTML digest')
        h=file_bytes.decode('utf-8').replace('\r\n','\n')
        token='const beatWorkerSource='
        if h.count(token)!=1: raise ValueError('missing or ambiguous worker')
        suffix=h.split(token,1)[1];bundle,end=json.JSONDecoder().raw_decode(suffix)
        if not isinstance(bundle,str) or not suffix[end:].lstrip().startswith(';'):
            raise ValueError('invalid worker literal')
    else: h=source_text();bundle=render_worker()
    code=re.findall(r'<script(?:\s+[^>]*)?>\n([\s\S]+?)</script>',h)
    if len(code)!=4: raise AssertionError('unexpected inline script coverage: '+str(len(code)))
    for script in code:
        if run('new Function('+json.dumps(script)+');"parse OK"')!='parse OK': raise AssertionError('script parse')
    src='const self={};\n'+bundle+'\n'+(ROOT/'tests/numerical_kernel.js').read_text(encoding='utf-8')
    report=json.loads(run(src))
    check_report(report)
    if digest: report.update(html=args.html.name,htmlSha256=digest)
    if args.json:
        args.json.parent.mkdir(parents=True,exist_ok=True)
        args.json.write_text(json.dumps({'engine':e,**report},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(e,json.dumps(report,ensure_ascii=False))
if __name__=='__main__':main()
