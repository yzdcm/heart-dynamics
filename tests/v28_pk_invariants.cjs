'use strict';
// Numerical invariants for normalized adult experiments, not human doses.
const fs=require('node:fs'),assert=require('node:assert/strict'),read=p=>fs.readFileSync(p,'utf8');
const src=['src/core/math.js','src/physiology/adult-variants.js','src/physiology/pharmacology.js'].map(read).join('\n');
function checks(){
 let n=0,maxRel=0;const ids=Object.keys(rxAgents),adults=Object.keys(adultVariantProfiles).filter(k=>!pediatricPopulation(k));
 const near=(a,b,p=1e-10)=>{
   const rel=Math.abs(a-b)/Math.max(1e-12,Math.abs(a),Math.abs(b));assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&rel<=p,`${a} vs ${b}: ${rel}`);++n;maxRel=Math.max(maxRel,rel)
 };
 const bol=(key,id,amt,byCp=false)=>rxDoseAction([],id,'inject',amt,key,byCp).items[0];
 const pump=(key,id,target)=>rxDoseAction([],id,'pump',target,key).items[0];
 const fields=['fast','slow','ce'];
 for(const malformed of [null,{id:'epi',rate:-1},{id:'epi',rate:Infinity},{id:'not-a-drug',rate:1},{id:'epi',rate:1,pkSize:-1}])assert.equal(rxComparePump(malformed,'reference'),null);
 assert.equal(rxBodyScale('unknown-preset'),null);assert.equal(rxDoseAction([],'epi','pump',1,'unknown-preset').error,'unavailable');
 for(const invalid of [NaN,Infinity,-1,0])for(const kind of ['inject','pump'])assert.equal(rxDoseAction([],'epi',kind,invalid).error,'invalid');
 for(const id of ids){
   const {min,max}=rxDoseBounds(id),base=rxConstants(id),pd0=rxPD([],0,0);
   for(const key of adults){
     const w=(populationExample(key)?.weight??65)/65,k=rxConstants(id,w),x=pump(key,id,1),inf=rxPlateau(x),d=bol(key,id,1),z=rxEmpty(id,w);
     assert.equal(rxDoseAction([],id,'pump',0,key).error,'invalid');assert.equal(rxDoseAction([],id,'inject',max*1.01,key,true).error,'invalid');assert.equal(rxDoseAction([],id,'stop',0,key).error,'inactive');
     for(const f of fields)near(rxAdvance(z,17)[f],0);
     const pdz=rxPD([z],0,0);for(const field of ['sympathetic','vagal','resistance','recruit'])near(pdz[field],pd0[field]);
     for(const [j,s] of rxPD([z],0,0).sites.entries()){near(s.active,pd0.sites[j].active);near(s.delta,0)}
     // Derived microconstants: Q=k12*Vc; Vp=Q/k21; AUC equivalent to D/CL.
     near(k.k12*k.vc/(base.k12*base.vc),w**.75);
     near((k.k12*k.vc/k.k21)/(base.k12*base.vc/base.k21),w);
     near(k.cl/base.cl,w**.75);near(k.ke,base.ke);near((d.fast/k.ka+d.slow/k.kb)/60,1/k.cl);
     const matched=bol(key,id,1,true);near(d.fast+d.slow,1/w);near(matched.fast+matched.slow,1);near(d.ce,0);
     const q=rxAdvance(x,1);assert.ok(q.ce>0&&q.ce<q.fast+q.slow&&q.fast+q.slow<1);near(inf.ce,1);
     const s=rxAdvance(rxAdvance(x,1.2),37.8),t=rxAdvance(x,39);
     for(const f of fields)near(s[f],t[f]);near(rxAdvance(x,5e6).ce,1);
     const off=rxDoseAction([inf],id,'stop',0,key).items[0],early=rxAdvance(off,1);assert.ok(early.ce>early.fast+early.slow&&early.ce<=inf.ce);near(rxAdvance(off,5e6).ce,0);
     const ll=bol(key,id,min,true),hh=bol(key,id,max,true);assert.ok(rxPresent(ll));near(hh.fast+hh.slow,max);
     assert.equal(rxDoseAction([hh],id,'inject',min,key,true).error,'limit');if(w<1)assert.equal(rxDoseAction([],id,'inject',max,key).error,'limit');
     const copy=JSON.stringify(x);for(const dst of adults){
       const u=(populationExample(dst)?.weight??65)/65,match=rxComparePump(x,dst),fixed=rxComparePump(x,dst,true);
       near(match.ce,1);near(match.rate/x.rate,(u/w)**.75);near(fixed.rate,x.rate);near(fixed.ce,(w/u)**.75);
       const high=pump(key,id,max);
       assert.equal(rxComparePump(high,dst,true)===null,w>u);
       near(rxComparePump(high,dst).ce,max);
     }assert.equal(JSON.stringify(x),copy);
     const largest=rxComparePump(pump('tallerAdult',id,4),'smallerAdult',true);assert.ok(rxExtended([largest]));near(largest.ce,4*(80/52)**.75);
   }
   for(const child of ['schoolChild','adolescent']){assert.equal(rxSizePlan(id,1,child),null);for(const act of ['inject','pump','stop'])assert.equal(rxDoseAction([],id,act,1,child).error,'unavailable');assert.equal(rxComparePump(pump('reference',id,1),child),null)}
 }
 let pairs=0,sites=0;
 for(const key of adults)for(const agonist of ids.filter(x=>!rxAgents[x].block))for(const antagonist of ids.filter(x=>rxAgents[x].block)){
   const first=pump(key,agonist,.5);
   const both=rxDoseAction([first],antagonist,'pump',.25,key).items;assert.equal(both.length,2);assert.deepEqual(first,both[0]);
   const equilibria=both.map(rxPlateau),other=ids.find(id=>!rxAgents[id].block&&id!==agonist);
   // Independent inputs: stopping one pump keeps the other exactly unchanged.
   const stopped=rxDoseAction(equilibria,agonist,'stop',0,key).items;assert.equal(stopped[0].rate,0);assert.deepEqual(stopped[1],equilibria[1]);
   assert.equal(rxDoseAction(stopped,other,'inject',.1,key).error,'blocked'); // residual counts after stop
   const add=rxDoseAction(stopped,agonist,'inject',.2,key,true).items;near(add[0].fast+add[0].slow,.7);assert.deepEqual(add[1],equilibria[1]);
   for(const s of [0,.7])for(const v of [0,.6]){
     const pd=rxPD(equilibria,s,v),rev=rxPD([...equilibria].reverse(),s,v);
     for(const [i,r] of pd.sites.entries()){
       near(r.free+r.endo+r.stim+r.block,1);near(r.active,r.endo+Object.values(r.activation).reduce((a,b)=>a+b,0));near(r.active,rev.sites[i].active);
       assert.ok(r.active>=0&&r.active<=1);sites++;
     }
   }
   pairs++;
 }
 console.log(JSON.stringify({modeledTwoDrugPairs:pairs,siteChecks:sites,drugs:ids.length,adults:adults.length,adultDrugChecks:ids.length*adults.length,directedSizeDrugPairs:adults.length**2*ids.length,pediatricDrugPairs:2*ids.length,numericalComparisons:n,maxRelativeError:maxRel,taller4ToSmallerCp:4*(80/52)**.75}))
}
new Function('assert',src+'\n('+checks.toString()+')()')(assert);
