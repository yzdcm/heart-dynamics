// Isolated healthy-aging comparison, not individual or population prediction.
// Human filling-pressure/volume studies support the direction of the contrast;
// the multiplier 1.4 is an explicitly illustrative model parameter, not one
// of the published exponential stiffness constants or measured patient values.
const adultVariantProfiles=Object.freeze({reference:1,olderSedentary:1.4,olderEndurance:1});
function adultVariantKey(key){
 return Object.hasOwn(adultVariantProfiles,key)?key:'reference'
}
function adultVariantScale(key){return adultVariantProfiles[adultVariantKey(key)]}
function applyAdultVariant(m,key){
 key=adultVariantKey(key);
 // Preserve byte-identical legacy paths for the reference, with no extra
 // parameter or output fields. Training deliberately reuses its curve.
 if(key!=='reference')m.adultVariant=key;
 const scale=adultVariantScale(key);
 if(scale!==1){m.load??={};m.load.lvPassiveScale=scale}
 return m
}
