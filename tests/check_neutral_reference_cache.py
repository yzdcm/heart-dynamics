"""Verify seed binding, exactness and conservative fallback in Node.
The shipped cache is separately generated/checked in real Edge.
"""
from pathlib import Path
import json,sys,subprocess
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from build import load_neutral_cache, neutral_source_hash, NEUTRAL_MARKER
from pack_worker import render_worker
from generate_neutral_reference import generate

worker=render_worker()
cache=load_neutral_cache(worker)
assert cache is not None,'Edge cache absent/stale'
assert cache['workerSha256']==neutral_source_hash(worker)
assert load_neutral_cache(worker+'\n// changed numerical source') is None
refs=(root/'src/physiology/rest-reference.js').read_text(encoding='utf-8')
fixture=generate('node')
bad={**fixture,'seed':fixture['seed'][:]}
bad['seed'][0]+=1
ua='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0'
program=r"""
const opts={...restDrive,mechanicsMode:3,adultVariant:'reference',dominance:0};
const original=()=>{
 // Include the same public metadata without skipping any fields in the exact comparison.
 const m=conduction(opts);applyAdultVariant(m,'reference');m.mechanicsMode=3;
 const ref=processSolution(simulate(m),0);ref.referenceStatus=referenceStatus(ref);return ref;
};
function exact(a,b,key){
 if(ArrayBuffer.isView(a)){
   if(!ArrayBuffer.isView(b)||a.constructor!==b.constructor||a.byteLength!==b.byteLength)throw Error(key+' view');
   const x=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),y=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);
   for(let i=0;i<x.length;i++)if(x[i]!==y[i])throw Error(key+' byte '+i);return
 }
 if(a!==null&&typeof a==='object'){
   if(!(b&&typeof b==='object')||JSON.stringify(Object.keys(a))!==JSON.stringify(Object.keys(b)))throw Error(key+' keys');
   for(const k of Object.keys(a))exact(a[k],b[k],key+'.'+k);return
 }
 if(!Object.is(a,b))throw Error(key+' mismatch');
}
const ref=timing(opts);exact(original(),ref,'reference');
const stats=restReferenceCacheStats();
if(ref!==timing(opts)||JSON.stringify(stats)!==JSON.stringify(restReferenceCacheStats()))throw Error('unexpected memo rework');
let excluded=0;
for(const patch of [{mechanicsMode:0},{mechanicsMode:1},{mechanicsMode:2},{adultVariant:'olderSedentary'},{adultVariant:'olderEndurance'},{adultVariant:'schoolChild'},{adultVariant:'adolescent'},{adultVariant:'smallerAdult'},{adultVariant:'tallerAdult'},{bpm:81},{breath:true},{sym:.1},{vagus:.1},{bias:.2},{lock:true},{dominance:1},{rxBounds:true},{betaChronotropy:.8},{coronaryMode:'auto'}]){
 const q={...opts,...patch};
 if(eligibleNeutralSeed(q,q.mechanicsMode,adultVariantKey(q.adultVariant))!==null)throw Error('used nonneutral '+JSON.stringify(patch));
 excluded++
}
JSON.stringify({stats,excluded,refResidual:ref.residual});
"""
def run(record,agent):
    js=worker+'\n'+refs.replace(NEUTRAL_MARKER,json.dumps(record,separators=(',',':')))+'\n'+program
    command='const vm=require("node:vm"); console.log(vm.runInNewContext('+json.dumps(js)+',{self:{},navigator:{userAgent:'+json.dumps(agent)+'}}))'
    return json.loads(subprocess.check_output(['node','-'],input=command.encode('utf8')))
hit=run(fixture,ua)
assert hit['stats']=={'attempts':1,'hits':1,'failed':0},hit
failed=run(bad,ua)
assert failed['stats']=={'attempts':1,'hits':0,'failed':1},failed
for agent in ['Mozilla/5.0 (Macintosh; Intel Mac OS X) Version/26.0 Safari/605.1.15','Mozilla/5.0 (Windows NT 10.0) Chrome/160.0.0.0','Mozilla/5.0 (Windows NT 10.0; Mobile) Chrome/159.0.0.0','Node.js/24']:
    miss=run(fixture,agent)
    assert miss['stats']=={'attempts':0,'hits':0,'failed':0},miss
actualNode=run(cache,'Node.js/24')
assert actualNode['stats']=={'attempts':0,'hits':0,'failed':0},actualNode
actualSpoof=run(cache,ua)
# An Edge-generated seed on Node is either a provably matching reference
# (canary and result) or falls back to native periodic convergence; above
# exact comparison forbids silently changing the native reference.
print(json.dumps({'nodeFixtureHit':hit,'corruptSeedFallback':failed,'actualNodeFallback':actualNode,'actualCacheUnderNodeWindows159UA':actualSpoof,'excludedControlCases':hit['excluded'],'workerSha256':cache['workerSha256']}))
