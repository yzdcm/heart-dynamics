from pathlib import Path
import sys,json,subprocess as sp
root=Path(__file__).resolve().parents[1]
meta=json.loads((root/'manifest.json').read_text())
def content(files):return '\n'.join((root/p).read_text(encoding='utf8') for p in files)
src=content(meta['worker_parts'][:-1]+['src/physiology/experiment-state.js'])
tests=sys.argv[1:] or ['rx_matrix.js']
js=src+('\nconst validateRx=true;' if 'rx_validation.js' in tests else '')+'\n'+content(['tests/'+t for t in tests])
sp.run(['node','-'],input=js.encode('utf8'),check=True)
