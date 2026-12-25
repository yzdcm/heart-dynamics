"""Build the offline atlas from the ordered source manifest (Python 3.10+, stdlib only)."""
from pathlib import Path
import argparse,hashlib,json,os,re,subprocess

ROOT=Path(__file__).resolve().parent
def release_filename():
    version=(ROOT/'VERSION').read_text(encoding='ascii').strip()
    if not re.fullmatch(r'V[1-9][0-9]*(?:\.[1-9][0-9]*)?',version):
        raise ValueError('Unexpected product version')
    return '心脏动力学-'+version+'.html'
MARKER='/* @inline:beat-worker */'
NEUTRAL_MARKER='/* @inline:neutral-mode3-seed */null'
NEUTRAL_CACHE=ROOT/'src/physiology/neutral-mode3-seed.json'

def neutral_source_hash(worker):
    return hashlib.sha256(worker.encode('utf-8')).hexdigest()

def neutral_reference_hash():
    return hashlib.sha256((ROOT/'src/physiology/rest-reference.js').read_text(encoding='utf-8').encode('utf-8')).hexdigest()

def load_neutral_cache(worker):
    # Build is still stdlib-only. A changed numerical kernel or reference
    # algorithm, missing/malformed artifact, or older source always falls
    # back to native convergence; regenerate explicitly with the Node tool.
    try:
        c=json.loads(NEUTRAL_CACHE.read_text(encoding='utf-8'))
        if c['schema']!=1 or c['engine']!='edge' or not c['engineVersion'].startswith('159.') or c['workerSha256']!=neutral_source_hash(worker) or c['referenceSha256']!=neutral_reference_hash():
            return None
        import math
        if not isinstance(c['loops'],int) or not 1<=c['loops']<=80:return None
        if any(len(c[k])!=n for k,n in [('seed',12),('endZ',12),('mathProbe',45),('fingerprint',2)]):return None
        if not all(math.isfinite(v) for k in ['seed','endZ','mathProbe','fingerprint'] for v in c[k]):return None
        if not math.isfinite(c['residual']) or not 0<=c['residual']<=.0003:return None
        if any(not isinstance(v,int) or not 0<=v<2**32 for v in c['fingerprint']):return None
        return c
    except (FileNotFoundError,ValueError,TypeError,KeyError):
        return None

def source_text():
    layout=json.loads((ROOT/'manifest.json').read_text(encoding='utf-8'))
    if layout['format']!=1 or not layout['parts'] or len(set(layout['parts']))!=len(layout['parts']):
        raise ValueError('manifest needs unique ordered parts (format 1)')
    text=[]
    for rel in layout['parts']:
        p=(ROOT / rel).resolve()
        if not p.is_relative_to(ROOT / 'src'):
            raise ValueError(f'invalid source path {rel}')
        text.append(p.read_text(encoding='utf-8'))
    src=''.join(text)
    if MARKER in src:
        if src.count(MARKER)!=1:raise ValueError('ambiguous worker marker')
        from pack_worker import render_worker
        worker=render_worker(src)
        embedded=json.dumps(worker,ensure_ascii=False).replace('<','\\u003c')
        src=src.replace(MARKER,embedded)
        if NEUTRAL_MARKER in src:
            if src.count(NEUTRAL_MARKER)!=1:raise ValueError('ambiguous neutral seed marker')
            cache=load_neutral_cache(worker)
            if cache is None:
                import sys
                print('Neutral reference cache absent/stale; using ordinary periodic solver. Regenerate with: python tests/generate_neutral_reference.py --engine edge --write',file=sys.stderr)
            src=src.replace(NEUTRAL_MARKER,json.dumps(cache,allow_nan=False,separators=(',',':')))
    if layout['line_ending'] != 'CRLF':
        raise ValueError('unexpected line-ending convention')
    return src

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('output',nargs='?',default=Path('dist')/release_filename(),type=Path)
    p.add_argument('--syntax-check',action='store_true',help='optional Node.js syntax check before saving')
    args=p.parse_args()
    dst=args.output.resolve()
    if dst.is_relative_to(ROOT/'src') or dst.suffix.lower()!='.html':
        p.error('output must be an HTML file outside src/')
    src=source_text()
    if args.syntax_check:
        for script in re.findall(r'<script(?:\s+[^>]*)?>\n([\s\S]+?)</script>',src):
            subprocess.run(['node','--check','-'],input=script.encode(),check=True)
        if 'const beatWorkerSource=' in src:
            from pack_worker import render_worker
            subprocess.run(['node','--check','-'],input=render_worker(src).encode(),check=True)
    data=src.replace('\n','\r\n').encode('utf-8')
    dst.parent.mkdir(parents=True,exist_ok=True)
    # Avoid replacing prior user files. A deterministic rebuild is idempotent.
    if dst.exists() and dst.read_bytes()!=data:
        p.error('a different output already exists; choose a new path')
    if not dst.exists():
        with dst.open('xb') as f:f.write(data)
    print(f'{hashlib.sha256(data).hexdigest()}  {dst}')

if __name__=='__main__':main()
