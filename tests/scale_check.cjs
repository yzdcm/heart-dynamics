'use strict';
const fs=require('fs'),vm=require('vm'),read=f=>fs.readFileSync(f,'utf8');
const source=JSON.parse(read('manifest.json')).worker_parts.slice(0,-1).map(read).join('\n');
const ext=['src/physiology/rest-reference.js','src/physiology/experiment-state.js','src/physiology/commit-body.js','src/charts/reference-and-steady-state.js','src/layout/adult-variants.js'].map(read).join('\n');
const r=vm.createContext({state:{dominance:0},console,self:{}});
vm.runInContext(source+'\n'+ext,r);
vm.runInContext(`for(const key of Object.keys(adultVariantProfiles)){
 let a={adultVariant:key,mechanicsMode:3,scene:'rest',effort:65,auto:true,vent:false,hand:{...handDefaults},coronaryMode:'relative'};
 startExperiment(false,a);const m=a.rest, h=a.ref,p=populationExample(key),bsa=Math.sqrt((p?.stature||170)*(p?.weight||65)/3600);
 console.log(key,[m.hr,m.pr,m.qr,h.sbp,h.dbp,h.map,h.edv,h.esv,h.sv,h.ef,h.co,h.co/bsa,m.beats[0].vrvMax,m.referenceStatus.converged,m.beats[0].s3?.audible??'-'].map(x=>typeof x==='number'?Number(x.toFixed(2)):x).join(' '))
}`,r);
