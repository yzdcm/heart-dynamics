"""Extract the exact pre-save neutral-mode3 seed from an isolated real Edge JS engine."""
import argparse,json,re,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('html',type=Path);a.add_argument('--browser',required=True);p=a.parse_args()
src=p.html.read_text(encoding='utf8')
m=re.search(r'const beatWorkerSource\s*=\s*("(?:[^"\\]|\\.)*");',src)
assert m
bundle=json.loads(m.group(1));anchor='m.residual=cycle(true);m.endZ=z.slice();'
assert bundle.count(anchor)==1
instrumented=bundle.replace(anchor,'m.seedBeforeFinal=z.slice();'+anchor)
tail="""
const m=conduction(restDrive);m.mechanicsMode=3;
const x=processSolution(simulate(m),0);
return {seed:x.seedBeforeFinal,residual:x.residual,loops:x.loops,endZ:x.endZ,userAgent:navigator.userAgent,
 mathProbe:[Math.expm1(1.432),Math.exp(-.001324),Math.pow(0.93,1.68),Math.sin(.123),Math.cos(1.234),Math.hypot(.48,2.7),Math.atan2(.124,.3)]};
"""
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=p.browser,headless=True)
 try:
  q=b.new_page(offline=True)
  row=q.evaluate("(source)=>new Function('self',source)({})",instrumented+'\n'+tail)
  row['workerSha256']=hashlib.sha256(bundle.encode('utf8')).hexdigest();row['browser']=b.version
  print(json.dumps(row,separators=(',',':'),ensure_ascii=False))
 finally:b.close()
