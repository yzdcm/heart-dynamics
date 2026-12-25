// Isolated healthy-aging comparison, not individual or population prediction.
// Human filling-pressure/volume studies support the direction of the contrast;
// the multiplier 1.4 is an explicitly illustrative model parameter, not one
// of the published exponential stiffness constants or measured patient values.
// Synthetic resting subjects. Published group measurements bound the examples;
// these are not sex-specific centiles, individual reconstructions or dosing inputs.
// k = BSA ratio; p = illustrative resting pressure scale (not a cuff conversion).
// These are illustrative timing offsets (ms), not cutoffs or a continuous
// age regression. Hold intrinsic myocyte kinetics and the septal sequence fixed.
const developmentalExamples=Object.freeze({
 schoolChild:Object.freeze({atrial:5,ah:14,hv:4,qrs:5,aortic:1.16}),
 adolescent:Object.freeze({atrial:3,ah:10,hv:3,qrs:1,aortic:1.20})
});
const populationExamples=Object.freeze(Object.fromEntries([
 ['schoolChild',10,142,34,84,18,.84],['adolescent',15,165,53,73,14,.92],
 ['smallerAdult',null,160,52,80,14,1],['tallerAdult',null,185,80,80,14,1]
].map(([key,age,stature,weight,bpm,breaths,pressure])=>{
 const volume=Math.sqrt(stature*weight/(170*65)),length=Math.cbrt(volume);
 return [key,Object.freeze({age,stature,weight,bpm,breaths,pressure,volume,length,diam:Math.round(22*length)})]
})));
const populationExample=k=>Object.hasOwn(populationExamples,k)?populationExamples[k]:null;
const isOlderExample=k=>k==='olderSedentary'||k==='olderEndurance';
const pediatricPopulation=k=>populationExample(k)?.age!=null;
const adultVariantProfiles=Object.freeze({reference:1,olderSedentary:1.4,olderEndurance:1,
 ...Object.fromEntries(Object.keys(populationExamples).map(k=>[k,1]))});
function adultVariantKey(key){
 return Object.hasOwn(adultVariantProfiles,key)?key:'reference'
}
function adultVariantScale(key){return adultVariantProfiles[adultVariantKey(key)]}
function applyAdultVariant(m,key){
 key=adultVariantKey(key);
 // Preserve byte-identical legacy paths for the reference, with no extra
 // parameter or output fields. Training deliberately reuses its curve.
 if(key!=='reference')m.adultVariant=key;
 const age=developmentalExamples[key];
 if(age){
   // Combine the arterial setting with the live relative compliance control.
   // This acts on the aortic reservoir in the integrator, not on SBP/DBP.
   m.load??={};m.load.ca=(m.load.ca??1)*age.aortic
 }
 const scale=adultVariantScale(key);
 if(scale!==1){m.load??={};m.load.lvPassiveScale=scale}
 return m
}
