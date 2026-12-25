"""Compare exact page rest/reference/beat data for the frozen and optimization trial.
CPU telemetry/DOM optimization must not alter numeric fields or fixed visual buffers."""
import argparse,hashlib,json,re
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser(description=__doc__);p.add_argument('baseline',type=Path);p.add_argument('candidate',type=Path);p.add_argument('--browser',required=True);a=p.parse_args()
base=hashlib.sha256(a.baseline.read_bytes()).hexdigest();candidate=hashlib.sha256(a.candidate.read_bytes()).hexdigest()
assert base=='49ece47ff2a5b9385aabcca4b03368c7fb9e343d140d0399d60a68488380efcc'
def worker(path):
 m=re.search(r'const beatWorkerSource\s*=\s*("(?:[^"\\]|\\.)*");',path.read_text(encoding='utf8'))
 assert m;return json.loads(m.group(1))
wb,wc=worker(a.baseline),worker(a.candidate)
assert wb==wc,'packed numerical code changed'
worker_sha=hashlib.sha256(wb.encode('utf8')).hexdigest()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=a.browser,headless=True,args=['--enable-unsafe-swiftshader','--mute-audio'])
 try:
  errors=[]
  def open(path):
   q=b.new_page(viewport={'width':1280,'height':850},offline=True);q.set_default_timeout(45000);q.on('pageerror',lambda e:errors.append(str(e)))
   q.add_init_script("localStorage.cardiacQuickTourSeen='1';localStorage.cardiacLanguage='en';localStorage.cardiacPrepPolicy='demand'")
   q.goto(path.resolve().as_uri(),wait_until='load',timeout=120000)
   if q.locator('#wtSkip').is_visible():q.locator('#wtSkip').click()
   q.evaluate("()=>{$('resetAll').click();setRunning(false);seekAt(.375);draw()}")
   return q
  old,new=open(a.baseline),open(a.candidate)
  def collect(q):
   return q.evaluate("""async()=>{const replacer=(k,v)=>{if(ArrayBuffer.isView(v)){const bytes=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return [v.constructor.name,btoa(s)]}return v};
      const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x,replacer))))).map(x=>x.toString(16).padStart(2,'0')).join('');
      const boot=await hash({rest:bodySim.rest,ref:bodySim.ref,u:bodySim.start,beat:tm,trace});
      const cases=[];
      for(const mode of [0,1,2,3])for(const adultVariant of ['reference','olderSedentary','olderEndurance']){
       for(const dominance of (mode===3?[0,1,2]:[0])){
        const options={...restDrive,mechanicsMode:mode,adultVariant,dominance};
        const m=timing(options);cases.push([options,await hash(m),m.loops,m.residual])}}
      for(const x of [{bpm:81},{sym:.1},{vagus:.14},{bias:.2},{lock:true},{breath:true}]){
       const options={...restDrive,mechanicsMode:3,adultVariant:'reference',dominance:0,...x};
       const m=timing(options);cases.push([options,await hash(m),m.loops,m.residual]);
      }
      return {boot,cases}
   }""")
  x,y=collect(old),collect(new)
  assert x==y,'cached neutral seed or fallback affects exact page numeric reference/current data'
  stats=new.evaluate("typeof restReferenceCacheStats==='function'?restReferenceCacheStats():null")
  if stats is not None:assert stats['hits']>=1 and stats['failed']==0,stats
  assert not errors,errors
  print(json.dumps({'neutralCacheStats':stats,'unchangedWorkerSha256':worker_sha,'baselineSha256':base,'candidateSha256':candidate,'fullColdBootHash':x['boot'],'referenceConfigurations':len(x['cases']),'referenceChecks':x['cases'],'exact':True,'errors':errors},ensure_ascii=False))
 finally:b.close()
