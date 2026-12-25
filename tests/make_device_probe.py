"""Generate a local, optional field-test copy; never overwrite the input or a prior output."""
import argparse, hashlib, json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parent

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('html',type=Path);ap.add_argument('output',type=Path)
    ap.add_argument('--arm',choices=['A','B'],required=True);args=ap.parse_args()
    src,dst=args.html.resolve(),args.output.resolve()
    if src==dst or dst.exists() or dst.suffix.lower()!='.html':
        ap.error('a new, different .html output is required')
    data=src.read_bytes()
    if b'const beatWorkerSource=' not in data or b'function playloop(stamp)' not in data:
        ap.error('expected an offline Heart Dynamics entry')
    m=re.search(br'<script(?:\s[^>]*)?>',data,re.I)
    if not m: ap.error('no script to instrument')
    meta={'sourceName':src.name,'sourceSHA256':hashlib.sha256(data).hexdigest(),'arm':args.arm}
    shim=(ROOT/'field_device_observer.js').read_text('utf8')
    # Escape literal < only in JSON metadata; never interpolate a raw file name in JS.
    tag=('<script data-heart-field-probe>\n'+shim.replace('/*META*/null',json.dumps(meta,ensure_ascii=True).replace('<','\\u003c'),1)+'\n</script>\n').encode()
    altered=data[:m.start()]+tag+data[m.start():]
    if altered.replace(tag,b'',1)!=data: raise RuntimeError('input changed outside observer insertion')
    dst.parent.mkdir(parents=True,exist_ok=True)
    with dst.open('xb') as f: f.write(altered)
    print(json.dumps({**meta,'probeSHA256':hashlib.sha256(altered).hexdigest(),'bytes':len(altered)},ensure_ascii=True))
if __name__=='__main__':main()
