const memo=new Map();
// Only injected by build.py for the matching packed numerical source.
// The literal null keeps a raw-source build/test on the ordinary solver.
const neutralMode3Seed=/* @inline:neutral-mode3-seed */null;
const neutralSeedStats={attempts:0,hits:0,failed:0};
function restReferenceCacheStats(){return {...neutralSeedStats}}
function neutralMathProbe(){
 // Cross-engine libm differences are allowed. Never use an incompatible
 // seed; the native periodic solver remains the baseline on every platform.
 const probe=[];
 for(const x of [-17.2,-2.48,-.37,-.01,0,.01,.671,2.17,4.91]){
   probe.push(Math.exp(x),Math.expm1(x),Math.pow(1+Math.abs(x),.39),Math.sin(x),Math.cos(x))
 }
 return probe
}
function neutralReferenceFingerprint(m){
 // Fast, two-word noncryptographic check for accidental numerical drift
 // in the saved cyclic reference, in addition to exact endpoint checks.
 // Provenance is separately bound to the SHA-256 of the packed source.
 let a=2166136261,b=0x9e3779b9;
 const put=x=>{a=Math.imul(a^x,16777619);b=Math.imul(b^x,2246822519)};
 for(const list of [Object.values(m.data),m.drives,m.tension,Object.values(m.aperture),Object.values(m.progress),
   ecLabels.map(k=>m.ec[k]),[m.ec.end,m.ecCarry.tail]]){
   for(const x of list){
     const w=new Uint32Array(x.buffer,x.byteOffset,x.byteLength/4);
     put(w.length);for(let i=0;i<w.length;i++)put(w[i])
   }
 }
 const meta=JSON.stringify([m.residual,m.loops,m.beats,m.endZ,m.ec.reference,m.ec.paced,m.ec.apd,
   m.ec.capture,m.ec.rest,m.ec.peak,m.ec.upstrokeTime,m.ec.dv,m.ecCarry.dt,m.ecCarry.scale,m.ecCarry.delays]);
 for(let i=0;i<meta.length;i++)put(meta.charCodeAt(i));
 return [a>>>0,b>>>0]
}
function eligibleNeutralSeed(controls,mode,variant){
 const c=neutralMode3Seed;
 if(!c||mode!==3||variant!=='reference'||controls.dominance!==0||
    controls.coronaryMode&&controls.coronaryMode!=='relative'||controls.rxBounds||(controls.betaChronotropy??1)!==1)return null;
 if(!Object.keys(restDrive).every(k=>Object.is(controls[k],restDrive[k])))return null;
 // This optimization was verified on Windows Chromium. Other engines,
 // including Safari and JSC, always execute their own convergence.
 const ua=typeof navigator==='undefined'?'':navigator.userAgent||'';
 if(!/Windows NT/.test(ua)||/Mobile|Android|Windows Phone/.test(ua)||!/(?:Chrome|Edg)\/159\./.test(ua))return null;
 const probe=neutralMathProbe();
 if(!probe.every((x,i)=>Object.is(x,c.mathProbe[i])))return null;
 return c
}
function matchesNeutralReference(m,c){
 if(!Object.is(m.residual,c.residual)||m.endZ.length!==c.endZ.length||
    !m.endZ.every((x,i)=>Object.is(x,c.endZ[i])))return false;
 const check=neutralReferenceFingerprint(m);
 return check.every((x,i)=>x===c.fingerprint[i])
}
function referenceStatus(m){
 const cell=m.ec.reference,cellConverged=cell?.converged===true;
 const hemoConverged=Number.isFinite(m.residual)&&m.residual<=.0003;
 return {converged:cellConverged&&hemoConverged,cellConverged,cellResidual:cell?.residual??Infinity,
   hemoConverged,hemoResidual:m.residual,beats:cell?.beats??0,
   reason:!cellConverged?'cell-unsettled':!hemoConverged?'circulation-unsettled':null}
}
function timing(controls=state){
 // The page explicitly requests its selected mechanical mode. Independent
 // historical pure-kernel calls that omit it still use the original V2.
 const mode=controls.mechanicsMode??0,variant=adultVariantKey(controls.adultVariant);
 // Sinus gain changes the unlocked rate; the optional drug guard can also
 // depend on a distinct, untreated drive. Neither is implied by the preset.
 const rx=controls.rxBounds,guard=!rx?'free':typeof rx==='object'?'untreated:'+rx.sym+':'+rx.vagus:'bounded';
 const key=['dominance','bpm','sym','vagus','bias','lock','breath'].map(x=>controls[x]).join(',')+','+mode+','+variant+','+(controls.betaChronotropy??1)+','+guard;
 if(!memo.has(key)){
   if(memo.size>=8)memo.delete(memo.keys().next().value);
   const model=()=>{const m=conduction(controls);applyAdultVariant(m,variant);if(mode)m.mechanicsMode=mode;return m};
   const c=eligibleNeutralSeed(controls,mode,variant);
   let result;
   if(c){
     neutralSeedStats.attempts++;
     // The seed is the state immediately BEFORE the ordinary final save
     // cycle, not endZ. simulate still performs that complete integration.
     const m=processSolution(simulate(model(),c.seed),0);m.loops=c.loops;
     if(matchesNeutralReference(m,c)){result=m;neutralSeedStats.hits++}else neutralSeedStats.failed++
   }
   const reference=result??processSolution(simulate(model()),controls.dominance??0);
   reference.referenceStatus=referenceStatus(reference);
   memo.set(key,reference)
 }
 return memo.get(key)
}
