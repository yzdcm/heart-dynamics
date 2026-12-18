"""Current-release check only: verify the ready-to-open file and rebuild it byte for byte."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import json,re,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def require(ok,message):
    if not ok:raise ValueError(message)
def main():
    ap=ArgumentParser(description=__doc__)
    ap.add_argument('--syntax-check',action='store_true',help='also run Node syntax checks')
    args=ap.parse_args()
    version=(ROOT/'VERSION').read_text('ascii').strip()
    require(re.fullmatch(r'V[1-9][0-9]*(?:\.[1-9][0-9]*)?',version),'invalid product version')
    name='心脏动力学-'+version+'.html'
    line=(ROOT/'release.sha256').read_text('utf-8').rstrip('\n')
    match=re.fullmatch(r'([0-9a-f]{64})  (.+)',line)
    require(match and match[2]==name,'checksum file does not identify the canonical HTML')
    require(sorted(p.name for p in ROOT.glob('*.html'))==[name],'expected exactly one root HTML')
    data=(ROOT/name).read_bytes()
    require(sha256(data).hexdigest()==match[1],'root HTML does not match its SHA-256')
    meta=json.loads((ROOT/'manifest.json').read_text('utf-8'))
    require(all(len(meta[k])==len(set(meta[k])) for k in ('parts','worker_parts')),'duplicate source entry')
    used=set(meta['parts'])|set(meta['worker_parts'])
    actual={p.relative_to(ROOT).as_posix() for p in (ROOT/'src').rglob('*') if p.is_file()}
    require(used==actual,'unaccounted or missing runtime fragment')
    with TemporaryDirectory(prefix='cardiac-release-')as tmp:
        rebuilt=Path(tmp)/name
        cmd=[sys.executable,'-B',str(ROOT/'build.py')]
        if args.syntax_check:cmd.append('--syntax-check')
        subprocess.run([*cmd,str(rebuilt)],check=True)
        require(rebuilt.read_bytes()==data,'source build differs from ready-to-open root HTML')
    print(f'PASS {name}: {len(data)} bytes, {match[1]}, {len(used)} runtime source files, exact rebuild.')
if __name__=='__main__':main()
