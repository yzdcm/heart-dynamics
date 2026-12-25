"""Compare a frozen previous release and a candidate without modifying either file.

Usage: python tests/v28_release_identity.py old.html candidate.html
Prints digests, sizes and explicit reference-seed comparison; does not dump media.
"""
from pathlib import Path
import hashlib, json, re, sys

ROOT = Path(__file__).resolve().parents[1]
PRESERVED = (
    'src/audio/s3-sample.js',
    'src/audio/third-heart.js',
    'src/echo/acoustic-window.js',
    'src/charts/wiggers.js',
    'src/charts/action-potential-and-channels.js',
    'src/physiology/commit-body.js',
)
NUMERICS = ('loops', 'residual', 'seed', 'endZ', 'fingerprint', 'mathProbe',
            'comparedBytes', 'comparedScalars')


def sha(b):
    return hashlib.sha256(b).hexdigest()


def inspect(p):
    raw = p.read_bytes()
    page = raw.decode('utf-8').replace('\r\n', '\n')
    expected = lambda s: re.search(r'^const ' + s + r'=(.+);$', page, re.M).group(1)
    worker = json.loads(expected('beatWorkerSource')).encode('utf-8')
    seed = json.loads(expected('neutralMode3Seed'))
    assert seed and seed['workerSha256'] == sha(worker), 'unbound or missing seed'
    shipped = {}
    for path in PRESERVED:
        src = (ROOT/path).read_text(encoding='utf-8')
        assert page.count(src) == 1, f'{p.name}: expected one exact body for {path}'
        shipped[path] = sha(src.encode('utf-8'))
    # The sole approved linked-monitor text change describes the same cohort rather
    # than invariably calling it an adult. Pin the whole rest of this module, not
    # just a subset of its functions. These are the exact old/new caption phrases.
    module = (ROOT/'src/charts/linked-monitors.js').read_text(encoding='utf-8')
    lines = module.splitlines(keepends=True)
    idx, = [i for i,l in enumerate(lines) if l.startswith(" $('compareTitle').textContent=l(")]
    prefix,suffix = ''.join(lines[:idx]),''.join(lines[idx+1:])
    assert page.count(prefix) == 1, 'linked-monitor source prefix changed'
    pos = page.index(prefix)+len(prefix)
    caption, sep, tail = page[pos:].partition('\n')
    assert sep and tail.startswith(suffix), 'linked-monitor source suffix changed'
    before = ['使用同一静息负荷、成人预设及所选机械机制。', 'matched resting loads, adult exemplar and mechanics.']
    after = ['使用同一静息负荷、同一人群预设及所选机械机制。', 'the same resting loads and population preset, and the selected mechanics.']
    def canonical(line):
        for old,new in zip(before,after): line=line.replace(new,old)
        return line
    assert canonical(caption) == canonical(lines[idx].rstrip('\n')), 'unexpected monitor-caption change'
    shipped['src/charts/linked-monitors.js (canonical population caption)'] = sha((prefix+canonical(caption)+'\n'+suffix).encode('utf-8'))
    return {'bytes': len(raw), 'sha256': sha(raw), 'workerBytes': len(worker),
            'workerSha256': sha(worker), 'refSourceSha256': seed['referenceSha256'],
            'loops': seed['loops'], 'residual': seed['residual'], 'fingerprint': seed['fingerprint'],
            'fullSeedComparedBytes': seed['comparedBytes'], 'fullSeedComparedScalars': seed['comparedScalars'],
            'preservedSourceLF': shipped}, seed


if __name__ == '__main__':
    assert len(sys.argv) == 3, 'expected old.html candidate.html'
    a, x = inspect(Path(sys.argv[1]))
    assert a['sha256'] == '88973de2d03ff0875625deb758c01914dd8e1b046762753edb7b15fc96b15d9e', 'not the canonical V2.7 artifact'
    b, y = inspect(Path(sys.argv[2]))
    for k in NUMERICS:
        assert x[k] == y[k], 'neutral reference changed at '+k
    assert a['preservedSourceLF'] == b['preservedSourceLF']
    print(json.dumps({'baseline': a, 'candidate': b, 'identicalSeedFields': NUMERICS}, indent=2))
