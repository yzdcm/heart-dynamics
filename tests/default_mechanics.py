"""Exercise default mode selection and the real mode-aware resting reference."""
from pathlib import Path
import json,subprocess
root=Path(__file__).resolve().parents[1]
meta=json.loads((root/'manifest.json').read_text(encoding='utf8'))
files=meta['worker_parts'][:-1]+['src/physiology/rest-reference.js','src/physiology/experiment-state.js','tests/default_mechanics.js']
source='\n'.join((root/f).read_text(encoding='utf8') for f in files)
subprocess.run(['node','-'],input=source.encode('utf8'),check=True)
