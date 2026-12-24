"""Compare V2 with a V1.2 reference on the exact same unmedicated inputs."""
from pathlib import Path
import json,subprocess,sys
here=Path(__file__).resolve().parents[1]
# Last pre-V2 main snapshot containing the frozen V1.2 sources. An explicit
# reference checkout may also be used with source ZIPs or shallow clones.
PIN='bed30063944a4e83ba0feadf89e941a6731676e7'
ref=Path(sys.argv[1]) if len(sys.argv)>1 else None
test="""
const state={dominance:0},timing=o=>processSolution(simulate(conduction(o)),state.dominance);
const hash=require('node:crypto').createHash('sha256');
let beats=0;
for(let dom=0;dom<3;dom++)for(const auto of [true,false])
 for(const scene of ['rest','stand','sit','raise','exercise','deep','strain','sleep']){
   if(!auto&&scene==='sleep')continue;
   state.dominance=dom;
   const a={scene,auto,vent:dom!==1,respRate:null,hand:{...handDefaults,bpm:86,sym:.14,vagus:.22,svr:1.1},effort:65};
   startExperiment(false,a);
   for(let n=0;n<14;n++){
     const m=solveBeat(a,dom,false);
     hash.update(JSON.stringify([m.hr,m.rr,m.pr,m.qr,m.qt,m.syst,m.beats[0].steps,m.hemo,m.control,m.at,m.lvStrength,m.rvStrength,m.extrapolated]));
     for(const x of [...Object.values(m.data),...m.drives,...m.tension]){
       if(ArrayBuffer.isView(x))hash.update(Buffer.from(x.buffer,x.byteOffset,x.byteLength));
     }
     a.start=m.nextBody;beats++;
   }
 }
console.log(JSON.stringify({beats,digest:hash.digest('hex')}));
"""
def run(path):
    def read(name):
        if path is not None: return (path/name).read_text(encoding='utf8')
        try:
            return subprocess.check_output(['git','-c','safe.directory='+here.as_posix(),'-C',str(here),'show',f'{PIN}:{name}'],stderr=subprocess.PIPE).decode('utf8')
        except (FileNotFoundError,subprocess.CalledProcessError) as exc:
            raise SystemExit('V1.2 history unavailable. Supply a V1.2 source checkout: python tests/compare_legacy.py PATH_TO_V1.2') from exc
    meta=json.loads(read('manifest.json'))
    files=meta['worker_parts'][:-1]+['src/physiology/experiment-state.js']
    code='\n'.join(read(p) for p in files)+'\n'+test
    return json.loads(subprocess.check_output(['node','-'],input=code.encode('utf8')))
baseline=run(ref)
trial=run(here)
print('V1.2',baseline,'V2',trial)
assert baseline==trial, 'Drug-free kernel changed'
print('PASS',baseline['beats'],'drug-free beats. 8 automatic and 7 manual states, 3 coronary dominance settings.')
