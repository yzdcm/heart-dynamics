"""Bundle the same numerical functions into a classic, offline Blob worker."""
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parent

def render_worker(_main=None):
    meta=json.loads((ROOT/'manifest.json').read_text(encoding='utf-8'))
    parts=[]
    for name in meta['worker_parts']:
        p=(ROOT/name).resolve()
        if not p.is_relative_to(ROOT/'src'):
            raise ValueError(f'invalid worker part {name}')
        parts.append(p.read_text(encoding='utf-8'))
    return '"use strict";\n'+'\n'.join(parts)
