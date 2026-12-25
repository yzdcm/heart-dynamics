// PDA and PLB ownership is shared by the shader, the label text and the flow paths.
const coronaryModels=[
 {pda:'RCA',plb:'RCA',tip:'右冠优势型最常见，后室间支和左室后外侧支均来自右冠。'},
 {pda:'LCx',plb:'LCx',tip:'后室间支和左室后外侧支均来自回旋支。'},
 {pda:'RCA',plb:'LCx',tip:'本例后室间支来自右冠，左室后外侧支来自回旋支。'}
];

// Opt-in teaching circulation: two pressured coronary reservoirs in parallel
// with the non-coronary systemic bed. All flow calculations use mL/s, mmHg,
// mL, s. Numbers are illustrative, not a human parameter fit.
const corBaselineFlow=225,corMinTone=.14,corMaxTone=2.2,corSplit=.045;
function corEnabled(mode){return mode==='fixed'||mode==='auto'||mode==='hyperemic'}
function corConfig(dominance){
 // LCA/RCA mass shares approximate the example anatomical supply, not
 // measured fractions. RCA includes more LV territory in right dominance.
 const right=[.32,.16,.24][dominance]??.32;
 return [{share:1-right,lv:1},{share:right,lv:[.40,.05,.24][dominance]??.40}]
}
// Anatomical dominance is a comparison control, not an adult physiological transition.
// A uniform fraction of the donor model territory (including its stored blood)
// transfers to the other reservoir when the represented territory changes.
// Preserve the donor's stressed volume per unit compliance and all other
// compartments; the receiver mixes that transferred blood with its own stock.
// Signed port flows still follow pressure gradients, including real reversals.
function corRemap(z,previousDom,dom){
 if(z.length!==14||!Number.isInteger(previousDom)||previousDom<0||previousDom>=coronaryModels.length||previousDom===dom)return;
 const oldShare=corConfig(previousDom)[1].share,newShare=corConfig(dom)[1].share;
 const donor=newShare<oldShare?13:12,receiver=donor===13?12:13;
 const donorShare=donor===13?oldShare:1-oldShare;
 const fraction=Math.abs(newShare-oldShare)/donorShare;
 const moved=z[donor]*fraction;
 z[donor]-=moved;z[receiver]+=moved
}
function corSeed(z,enabled,dom,previousDom){
 if(enabled&&z.length===12){
   const beds=corConfig(dom),vols=beds.map(b=>.005*b.share*55);
   z[7]-=vols[0]+vols[1];z.push(...vols)
 }else if(!enabled&&z.length===14){
   z[7]+=z[12]+z[13];z.length=12
 }else if(enabled)corRemap(z,previousDom,dom)
}
function corExternal(cfg,lv,rv,thor){
 return thor+cfg.lv*.65*Math.max(0,lv-thor)+(1-cfg.lv)*.50*Math.max(0,rv-thor)
}
function corFlowAt(v,cfg,tone,ao,ra,lv,rv,thor,h){
 const p=corExternal(cfg,lv,rv,thor)+v/(.005*cfg.share);
 let inflow=(ao-p)*cfg.share/5,returnFlow=(p-ra)*cfg.share/(19*tone);
 // A stressed volume may be depleted, but cannot go negative. Restrict
 // only outward terms at depletion, retaining each signed exchange.
 const incoming=Math.max(0,inflow)+Math.max(0,-returnFlow);
 const outgoing=Math.max(0,-inflow)+Math.max(0,returnFlow);
 if(outgoing>incoming+v/h){
    const scale=(incoming+v/h)/outgoing;
    if(inflow<0)inflow*=scale;
    if(returnFlow>0)returnFlow*=scale
 }
 return [inflow,returnFlow]
}
function corSummary(m,work){
 const mean=arr=>arr.reduce((s,x)=>s+x,0)/arr.length*60;
 const {cArtL,cArtR,cVein}=m.data,lvWork=work[0]*.000133322/m.cycles,rvWork=work[1]*.000133322/m.cycles;
 // A relative demand proxy (not PVA, MVO2 or ATP) combines HR and positive
 // external ventricular power, with a stated illustrative reference.
 const demand=clamp(.35*m.hr/80+.65*Math.max(0,lvWork+rvWork)*m.hr/90,.3,4);
 const left=mean(cArtL),right=mean(cArtR);
 return {left,right,venous:mean(cVein),lvWork,rvWork,demand,target:corBaselineFlow*demand,
   tone:m.coronaryTone}
}
function corNext(m){
 const {tone,target,left,right}=m.coronarySummary;
 // Excess delivery increases resistance; deficient delivery decreases it.
 // Updated once per beat using only the completed beat.
 return {dominance:m.coronaryDominance,tone:m.coronaryMode==='auto'?clamp(tone*Math.exp(clamp(Math.log(Math.max(1,left+right)/target),-1.3,1.3)*m.rr*.001/2.5),corMinTone,corMaxTone):tone}
}
// Pressure-replay reserve: the same stored pressure waveform drives two
// independent paired steady RC beds. No input or redistribution in the live
// circuit; not an invasive CFR nor a patient-specific value.
function corReserve(m){
 if(!m.coronarySummary)return null;
 const {data:b,n,dt}=m,h=dt*.001,dom=m.coronaryDominance,beds=corConfig(dom);
 const pop=populationExample(m.adultVariant),kP=pop?.pressure??1,kV=pop?.volume??1;
 function replay(tone){
   let v=beds.map(c=>.005*c.share*55),sum=[0,0],stable=false;
   for(let k=0;k<80;k++){
     const prev=v.slice();sum=[0,0];
     for(let i=0;i<n;i++)for(let j=0;j<2;j++){
       const [q,r]=corFlowAt(v[j],beds[j],tone,b.cDriveAo[i]/kP,b.ra[i]/kP,b.lv[i]/kP,b.rv[i]/kP,(b.cExternal?.[i]??b.thor[i])/kP,h);
       v[j]=Math.max(0,v[j]+h*(q-r));sum[j]+=q
     }
     if(Math.max(...v.map((x,j)=>Math.abs(x-prev[j])))<1e-6){stable=true;break}
   }
   return stable?sum.map(q=>q/n*60*kV):null
 }
 const basal=replay(1),max=replay(corMinTone);
 return basal&&max&&basal.every(q=>q>1)?{basal,max,left:max[0]/basal[0],right:max[1]/basal[1],total:(max[0]+max[1])/(basal[0]+basal[1])}:null
}
// A schematic forward-only arrow and Wiggers layer, intentionally kept
// separate from signed physical port flow. Branch partition uses example
// shares, not a separately solved distal vascular network.
function corVisuals(m,dominance){
 const b=m.data,N=b.cArtL.length,{pda,plb}=coronaryModels[dominance];
 for(const k of ['lcor','rcor','cven','ladFlow','cxFlow','pdFlow','plFlow'])b[k]=new Float64Array(N);
 const meanPositive=a=>a.reduce((s,q)=>s+Math.max(0,q),0)/N||1;
 const ml=meanPositive(b.cArtL),mr=meanPositive(b.cArtR),mv=meanPositive(b.cVein);
 for(let i=0;i<N;i++){
   const l=Math.max(0,b.cArtL[i])/ml,r=Math.max(0,b.cArtR[i])/mr;
   b.lcor[i]=80*l;b.rcor[i]=80*r;b.cven[i]=Math.max(0,b.cVein[i])/mv;
   b.ladFlow[i]=80*l;b.cxFlow[i]=80*l;
   b.pdFlow[i]=80*(pda==='LCx'?l:r);b.plFlow[i]=80*(plb==='LCx'?l:r)
 }
}
