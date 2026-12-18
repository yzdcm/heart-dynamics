// Regional electrophysiology. Normal, periodic pacing only. Waveforms are
// reduced voltage responses with adjustable local timing, not ion-current fits.
// u=0 marks the local upstroke onset. Voltage levels below are normalized to
// each cell's diastolic minimum-to-peak amplitude. Durations in ms, Vm in mV.
const cellProfiles={
 sinus:{min:-61,peak:9,rise:11,level:1,slow:true,erp:203},
 av:   {min:-65,peak:10,rise:9,level:1,slow:true,erp:250},
 atr:  {min:-81,peak:23,rise:.95,notch:.69,level:.59,erp:183},
 his:  {min:-89,peak:32,rise:.56,notch:.80,level:.72,latent:true,erp:275},
 bundle:{min:-90,peak:31,rise:.53,notch:.77,level:.71,latent:true,erp:284},
 pf:   {min:-91,peak:33,rise:.46,notch:.70,level:.73,latent:true,erp:293},
 endo: {min:-87,peak:29,rise:.94,notch:.86,level:.77,erp:255},
 epi:  {min:-87,peak:28,rise:.91,notch:.68,level:.74,erp:221},
 sept: {min:-87,peak:29,rise:.92,notch:.80,level:.76,erp:245}
};
function inverseSmooth(x){return .5-Math.sin(Math.asin(1-2*x)/3)}
for(const p of Object.values(cellProfiles)){
 // Determine the 50% and 90% repolarization crossings of phase 3.
 p.x50=inverseSmooth(1-.5/p.level);
 p.x90=inverseSmooth(1-.1/p.level);
 p.shoulder=p.slow?0:p===cellProfiles.atr?.42:p.latent?.68:.62;
 p.ratio=p.shoulder+(1-p.shoulder)*p.x50/p.x90;
}
function rateAdapt(m){return clamp((m.rr/750)**.31,.65,1.30)*(1-.035*m.stress)}
// Chamber topology for the teaching mesh, resolved once on rest coordinates.
const myocardialChamber={RA:1,LA:2,RV:3,LV:4};
function classifyMyocardium(x,y,z,right,left){
  // The encoded lumen side takes precedence over the geometric axis. Outflow
  // myocardium extends above the AV ring and remains ventricular tissue.
  const usesLumen=right+left>130/255;
  const l=usesLumen?left>right:x+.30*Math.min(0,y)>.13;
  const outlet=l?(y>0&&y<.69&&x<.79&&z>-.30):(y>-.03&&y<.9&&x>-.79&&z>.28);
  return l?(y>.24&&!outlet?myocardialChamber.LA:myocardialChamber.LV)
          :(y>0&&!outlet?myocardialChamber.RA:myocardialChamber.RV)
}
// Local tissue field packed as [AT, APD50, APD90, septal weighting].
// Compute on the undeformed mesh, then transport with the tissue.
// Rest-site data and beat timing are deliberately separate. Both the probes and
// the packed wall attribute use this same pair of functions. The rest-site cache
// stays in double precision up to the original Float32 vertex-buffer write.
function restSiteEP(x,y,z,inner,chamber,junctions,g,h){
 const l=chamber===myocardialChamber.LA||chamber===myocardialChamber.LV;
 if(chamber===myocardialChamber.RA||chamber===myocardialChamber.LA){
   const dist=l?Math.hypot(x-.49,y-1.83,z-.15):Math.hypot(x+1.872,y-1.846,z-.16);
   const frac=clamp(dist/2.48)*.86;
   g[h]=frac;g[h+1]=clamp(.42+.39*frac+.038*Math.sin(3*z+x),.4,.9);g[h+2]=0;g[h+7]=cellProfiles.atr.ratio;
   return 'atr'
 }
 const d=-y,dz=Math.abs(z-.095);
 const edge=.244+.32*Math.max(0,d-.625)+.16*Math.max(0,d-1.26)-.19*Math.max(0,d-1.59);
 const width=.30-.04*range(d,.9,1.2)+.014*range(d,1.3,1.6);
 const u=(edge-x)/width;
 const sept=(1-range(Math.abs(u-.5),.51,1.04))*(1-range(Math.abs(d-1.1),.55,1.08))*(1-range(dz,.48,.99));
 const spread=.054*Math.sin(2.7*y+.9*z)+.03*Math.sin(2*x+3*z);
 const mid=mix(.61+.26*inner,.78+.037*Math.cos(3*y),sept)+spread;
 // Across-septum weights, recovery interpolation, septal fraction, two
 // septal delays, transmural delay, basal delay and APD50:APD90 ratio.
 g[h]=clamp(u);g[h+1]=clamp(mid,.46,.99);g[h+2]=sept;
 g[h+3]=Math.abs(d-1.1)*6;g[h+4]=dz*7;
 g[h+5]=(1-inner)*(l?18:13);g[h+6]=range(y,-1.1,.04)*8;
 const kind=sept>.5?'sept':inner>.5?'endo':'epi';g[h+7]=cellProfiles[kind].ratio;
 const seeds=junctions[+l];
 for(let j=0;j<seeds.length;j++){
   const dx=x-seeds[j][0],dy=y-seeds[j][1];
   g[h+8+j]=Math.sqrt(dx*dx+dy*dy+.43*dz*dz)*30
 }
 return kind
}
// A beat changes these clocks, not the rest-space vertex coefficients.
function timingForSites(m){
 const {at,ta,recovery,raEnd,pe,qr,septMs,junctions,rr}=m;
 const maxDuration=.89*rr;
 function clock(atrial,onset,span,interval,seeds){
   return {atrial,onset,span,seeds,recoveryStart:interval[0],recoveryEnd:interval[1],
           maxDuration,acrossStart:at.lv,acrossSpan:septMs,last:at.lv+qr-3}
 }
 const clocks=[];
 clocks[myocardialChamber.RA]=clock(true,at.ra,raEnd,ta[0],null);
 clocks[myocardialChamber.LA]=clock(true,at.la,pe-at.la,ta[1],null);
 clocks[myocardialChamber.RV]=clock(false,at.rv,0,recovery[1],Float64Array.from(junctions[0],v=>v[2]));
 clocks[myocardialChamber.LV]=clock(false,at.lv,0,recovery[0],Float64Array.from(junctions[1],v=>v[2]));
 return clocks
}
function timeSiteEP(clock,g,h,out,i){
 const sept=g[h+2];
 let start;
 if(clock.atrial)start=clock.onset+g[h]*clock.span;
 else{
   const {seeds}=clock;
   const across=clock.acrossStart+clock.acrossSpan*g[h]+g[h+3]+g[h+4];
   let arrival=Infinity;
   for(let j=0;j<seeds.length;j++)arrival=Math.min(arrival,seeds[j]+g[h+8+j]);
   start=Math.max(clock.onset,mix(Math.min(clock.last,arrival+g[h+5]+g[h+6]),across,sept))
 }
 const rt=mix(clock.recoveryStart,clock.recoveryEnd,g[h+1]);
 const dur=clamp(rt-start,65,clock.maxDuration);
 out[i]=start;out[i+1]=g[h+7]*dur;out[i+2]=dur;out[i+3]=sept;
}
function tissueEP(m,x,y,z,inner,out,i,chamber){
 const site=[];
 const kind=restSiteEP(x,y,z,inner,chamber,m.junctions,site,0);
 timeSiteEP(timingForSites(m)[chamber],site,0,out,i);
 return kind
}
// Individual conduction cells adapt to cycle length. Their recovery is
// independent of the T marker; Purkinje recovery is not a synthetic U wave.
function upstroke(m,p,kind){
 return p.rise*(p.slow?1-.12*m.stress+.18*(kind==='av'?m.node:m.sa):1)
}
function conductionEP(m,kind,start,out,i=0,s=rateAdapt(m)){
 const p=cellProfiles[kind];
 let d;
 switch(kind){
 case 'sinus':d=(156-10*m.stress+9*m.sa)*s;break;
 case 'av':d=(185+14*m.node-11*m.stress)*s;break;
 case 'atr':d=(193-18*m.node)*s;break;
 case 'his':d=304*s;break;
 case 'bundle':d=316*s;break;
 case 'pf':d=(347-13*clamp((start-m.q)/m.qr))*s;break;
 }
 d=Math.min(d,.86*m.rr);
 out[i]=start;out[i+2]=d;
 const rise=upstroke(m,p,kind);
 out[i+1]=p.slow?rise+(d-rise)*p.ratio:p.ratio*d;
 out[i+3]=0;
 return kind
}
// Invert the same phase-3 response used for the voltage trace. A cell's
// refractory window is a separate teaching parameter, not inferred as APD90.
function membrane(m,kind,field){
 const [at,d50,d90]=field,p=cellProfiles[kind],rr=m.rr;
 const duration=(d90-d50)/(p.x90-p.x50);
 const p3=d90-duration*p.x90,end=p3+duration,di=rr-end;
 const erp=Math.min(.965*rr,kind==='av'?m.erp:p.erp*rateAdapt(m));
 const min=p.min-(p.slow?3*(kind==='av'?m.node:m.sa):0);
 const amp=p.peak-min;
 const rise=upstroke(m,p,kind);
 const drift=kind==='sinus'?-40-min:kind==='av'?Math.min(15,di*.022):
             p.latent?Math.min(6,di*.009*(1+.35*m.stress)):0;
 const notchEnd=Math.min(15,d90*.12),bump=kind==='epi'||kind==='pf'?.097:0;
 function phase(u){
   if(u<rise)return 0;
   if(u>=end)return 4;
   if(p.slow||u>=p3)return 3;
   return u<notchEnd?1:2
 }
 function voltage(u){
   if(u<rise)return mix(min+drift,p.peak,smooth(u/rise));
   if(u>=end){
     const v=(u-end)/di;
     return min+drift*v*(.68+.32*v)
   }
   if(p.slow||u>=p3)return min+amp*p.level*(1-smooth((u-p3)/duration));
   if(u<notchEnd)return min+amp*mix(1,p.notch,smooth((u-rise)/(notchEnd-rise)));
   const v=(u-notchEnd)/(p3-notchEnd);
   return min+amp*(mix(p.notch,p.level,smooth(v))+bump*Math.sin(Math.PI*v))
 }
 function elapsed(t){
   const u=mod(t-at,rr);
   return rr-u<1e-7?0:u
 }
 return {at,kind,min,peak:p.peak,rr,d50,d90,rt:at+d90,erp,rise,notchEnd,p3,end,phase,voltage,
    vmax:1.5*(amp-drift)/rise,ddr:drift*1000/di,
    elapsed,value:t=>voltage(elapsed(t))}
}

