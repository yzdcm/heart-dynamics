// Early filling in the left heart. The candidate is a property of the beat,
// independent of the speaker and S3 controls. Never synthesize an extra closure.
function fillingSoundCandidate(m,h){
 // The two adult size examples have identical physiology per model BSA.
 // Normalize extensive flow before thresholding; retain physical peak and slope.
 const pop=populationExample(m.adultVariant);
 if(m.adultVariant&&m.adultVariant!=='reference'&&(!pop||pop.age!=null))return {reason:'age'};
 const k=pop?.volume??1;
 if(!h.comparable||!h.av.hasClose||!h.pv.hasClose||!h.av.paired||!h.pv.paired)return {reason:'pair'};
 const {n,dt}=m,start=h.j*n,a=h.av.off,open=h.mv.on;
 const x=m.data.mv,first=Math.round(open/dt),half=Math.max(1,Math.round(10/dt));
 if(open==null||open<=a)return {reason:'noOpening'};
 if(open+65>m.rr)return {reason:'pWindow'};
 let peak=0,ip=first,dec=0,id=0;
 // Find the actual E peak, then the largest 20 ms mean slowing during forward flow.
 for(let i=first;i<Math.min(n,first+Math.round(110/dt));i++){
  if(i>first&&x[start+i]<=0)break;
  if(x[start+i]>peak){ip=i;peak=x[start+i]}
 }
 for(let i=ip+half;i<Math.min(n-half,first+Math.round(140/dt));i++){
  if(x[start+i+half]<=0)break;
  const fall=(x[start+i-half]-x[start+i+half])/(2*half*dt);
  if(fall>dec){dec=fall;id=i}
 }
 const t=dt*id,delta=t-a;
 if(!id||peak/k<120||dec/k<1||x[start+id]>.96*peak)return {reason:'unresolvedFilling'};
 if(t<Math.max(a,h.pv.off)+68||delta<105||delta>215)return {reason:'s2Window'};
 if(t+42>m.rr)return {reason:'pWindow'};
 // Teaching audibility index only. No diagnostic threshold or age inference.
 const score=peak*dec/(k*k);
 return {off:t,delta,eTime:ip*dt,peak,dec,score,audible:score>=1940,
    weight:.57+.43*range(score,1940,2440)}
}

