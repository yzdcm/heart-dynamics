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
        embedded=json.dumps(render_worker(src),ensure_ascii=False).replace('<','\\u003c')
        src=src.replace(MARKER,embedded)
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
