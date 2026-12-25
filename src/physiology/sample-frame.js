function frame(beat,tm){
 const {rr,dt,n,cycles,data,contract,pr,qr,tw,pe}=tm;
 // Seeking to an event can round an exact sample to a fraction just before
 // closure. Snap only sub-nanosecond roundoff, preserving interpolation.
 const raw=mod(beat)*rr,index=raw/dt,nearest=Math.round(index);
 const snap=nearest<n&&Math.abs(index-nearest)<1e-8;
 const t=snap?nearest*dt:raw,j=mod(Math.floor(beat),cycles),h=tm.beats[j],k=j*n+Math.min(n-1,snap?nearest:index);
 const p={},leaf={},dir={},travel={};
 for(let name in data)p[name]=at(data[name],k);
 for(let name of keys){
   let arr=tm.aperture[name];leaf[name]=p[name]>0?at(arr,k):0;
   dir[name]=at(arr,Math.min(arr.length-1,k+2))-at(arr,Math.max(0,k-2))
 }
 for(let name in tm.progress){
   let a=tm.progress[name],i=Math.floor(k);travel[name]=mix(a[i],a[i+1],k-i)
 }
 const drive=tm.drives.map(a=>at(a,k)),[rA,lA,lV,rV]=drive,tension=tm.tension.map(a=>at(a,k));
 const phase=phaseAt(h.steps,t),rightPhase=phaseAt(h.rightSteps,t);
 const electrical=t<pe?0:t<pr?1:t<pr+qr?2:t<tm.tStart?3:t<pr+tm.qt?4:5;
 // The visible shell uses a bounded long-axis / radius displacement driven by volume, not a volume measurement.
 const kV=populationExample(tm.adultVariant)?.volume??1;
 const lv=clamp((134-p.vlv/kV)/78,-.26,1.26),rv=clamp((137-p.vrv/kV)/77,-.26,1.26);
 const ra=.74*tension[0]+.26*clamp((55-p.vra/kV)/28,-.42,1.4);
 const la=.74*tension[1]+.26*clamp((59-p.vla/kV)/30,-.42,1.4);
 return {tm,t,e:t,beat,j,k,h,phase,rightPhase,p,leaf,travel,dir,drive,tension,lv,rv,ra,la,force:Math.max(lV,rV),electrical}
}

