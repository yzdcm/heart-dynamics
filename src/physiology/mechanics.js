// Optional lumped ventricular interaction. Normal physiology teaching only.
// Mode 1: common pericardial restraint above thoracic pressure. 2: septum.
// Coefficients are illustrative and are not calibrated human tissue parameters.
function pericardialLoad(total){
 const x=Math.max(0,total-300)/64;
 return 8*x*x/(1+x*x)
}
function mechanicalLoads(mode,ra,rv,la,lv,prv,plv,cd,rt,lt,out,lvPassiveScale=1){
 const peri=mode&1?pericardialLoad(ra+rv+la+lv):0;
 let shift=0,deltaL=0,deltaR=0;
 if(mode&2){
   // Linearized chamber pressure-volume slopes. Septal spring balances
   // the pressure difference. Effective volume offsets are equal and
   // opposite; no physical transfer of blood between ventricles occurs.
   const kR=passivePressure(rv+.5,true,cd)-passivePressure(rv-.5,true,cd)+.407*rt;
   const kL=(passivePressure(lv+.5,false,cd)-passivePressure(lv-.5,false,cd))*lvPassiveScale+2.45*lt;
   shift=clamp((plv-prv)/(18+kL+kR),-Math.min(12,Math.max(0,rv-7)),Math.min(12,Math.max(0,lv-7)));
   deltaL=-kL*shift;deltaR=kR*shift
 }
 out[0]=peri;out[1]=shift;out[2]=deltaL;out[3]=deltaR
}
