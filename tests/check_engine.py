"""Run pure numeric kernel using Node/V8 or a locally installed JavaScriptCore C library."""
from pathlib import Path
import argparse,ctypes as C,ctypes.util,json,re,subprocess,sys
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
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--engine',choices=['v8','jsc'],default='v8')
    e=p.parse_args().engine
    if e=='jsc':run=jsc_runner()
    else:
        def run(js):
            p=subprocess.run(['node','-'],input=('const vm=require("node:vm"); console.log(vm.runInNewContext('+json.dumps(js)+'));').encode(),
                capture_output=True,check=True)
            return p.stdout.decode().strip()
    h=source_text()
    code=re.findall(r'<script(?:\s+[^>]*)?>\n([\s\S]+?)</script>',h)
    assert len(code)==4,len(code)
    for script in code:
        assert run('new Function('+json.dumps(script)+');"parse OK"')=='parse OK'
    src='const self={};\n'+render_worker()+'\n'+(ROOT/'tests/numerical_kernel.js').read_text(encoding='utf-8')
    report=json.loads(run(src))
    print(e,report)
if __name__=='__main__':main()
