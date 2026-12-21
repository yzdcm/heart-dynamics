// Cardiac conduction and autonomic pathways, drawn as separate overlays on the moving geometry.
const SA=[-1.872,1.846,.16],AV=[-.485,.277,.29],HIS=[.032,-.124,.224];
const neuralNodes=[],nerveMats=[],netSegments=[];
function tracerMat(hex,level=.94,kind=0){
 const m=mat(hex,kind,.077,.84);m.depthTest=false;m.depthWrite=false;fade(m,level);return m;
}
function bead(parent,p,r,color){
 const m=tracerMat(color,.93);
 const b=ball(p,[r,r,r],m,parent,18);
 const halo=tracerMat(color,.22);
 ball(p,[r*1.64,r*1.64,r*1.64],halo,parent,17);
 return {b,m,halo}
}
const gold=0xffc357;
function timeAlongFiber(knots,u){
 let i=1;
 while(i<knots.length-1&&u>knots[i][0])i++;
 const a=knots[i-1],b=knots[i];return mix(a[1],b[1],(u-a[0])/(b[0]-a[0]))
}
const saNode=bead(elect,SA,.098,gold),avNode=bead(elect,AV,.086,gold);
// Describe a fibre by time knots on its physical arc length. The moving
// impulse, local voltage probes and vertex shading use this same map.
function fiber(pts,kind,tag,clock,r=.029,pulse=true,right=0,left=0){
 const m=tracerMat(0xffbf51,r<.021?.74:.96,7),path=curve(pts);
 const obj=tube(path,r,m,elect,{w:7,n:32,end:r*.79,right,left,order:15});
 hdqEnroll(obj,'pathway',elect,null,g=>hdqTubeProxy(g,32,7,r));
 const arc=path.getLengths(240);
 const knot=i=>arc[Math.round(i*240/(pts.length-1))]/arc[240];
 const seg={kind,tag,obj,path,right,left,clock,knot,pts};
 function run(f){
   const k=seg.times;
   let i=1;
   while(i<k.length-1&&f.t>k[i][1])i++;
   const a=k[i-1],b=k[i];return mix(a[0],b[0],(f.t-a[1])/(b[1]-a[1]))
 }
 seg.at=u=>timeAlongFiber(seg.times,u);
 netSegments.push([m,run,r,seg]);
 if(pulse)stream(elect,path,2,'impulse',1,Math.max(.062,r*2.14),{bead:true,run,right,left});
 return seg
}
const between=(a,b)=>m=>[[0,m.at[a]],[1,m.at[b]]];
const atrRun=between('ra','av');
fiber([SA,[-1.88,1.32,.064],[-1.53,.78,.14],[-.89,.507,.247],AV],'atr',42,atrRun);
fiber([SA,[-1.26,1.67,.083],[-.817,1.52,.083],[-.615,.85,.31],AV],'atr',42,atrRun,.019);
fiber([SA,[-2.1,1.40,.034],[-2.12,.74,.141],[-1.66,.269,.17],[-1.109,.194,.23],AV],'atr',42,atrRun,.018);
const interAtrial=fiber([SA,[-1.212,1.79,.4],[-.3,1.86,.51],[.56,1.821,.419],[1.36,1.77,.152],[1.833,1.456,.02]],
 'atr',43,(m,k)=>[[0,0],[k(3),m.la],[1,m.pe]],.026);
fiber([interAtrial.pts[3],[1.002,1.32,.256],[1.128,.87,.076],[1.413,.59,.08]],'atr',43,m=>[[0,m.la],[1,m.pe-12]],.017);
const hisSeg=fiber([AV,[-.235,.232,.303],[-.062,.068,.24],HIS],'his',44,between('his','fork'),.043);
const apexR=[.267,-2.245,.056],apexL=[1.126,-2.39,.043];
const bbClock=s=>(m,k)=>[[0,m.at.fork],[k(2),m.at[s+'bb']],[1,m.at[s+'Apex']]];
const rbSeg=fiber([HIS,[-.062,-.41,.09],[-.022,-.98,.06],[.168,-1.601,.055],apexR],'bundle',46,bbClock('r'),.037,true,1,0);
const lbSeg=fiber([HIS,[.24,-.39,.092],[.398,-1.065,.092],[.66,-1.81,.078],apexL],'bundle',45,bbClock('l'),.037,true,0,1);
fiber([lbSeg.pts[1],[.606,-.6,.056],[.804,-1.139,.009],[1.040,-1.675,.021]],'bundle',45,
 m=>[[0,lbSeg.at(lbSeg.knot(1))],[1,m.at.lApex-4]],.023,true,0,1);
fiber([rbSeg.pts[2],[-.611,-1.26,.041],[-1.04,-1.30,.01],[-1.492,-1.02,.011]],'bundle',46,
 m=>[[0,m.at.rbb],[1,m.at.rv+13]],.022,true,1,0);
// Early terminal projections near the septum and the RV breakthrough.
const septPF=fiber([lbSeg.pts[2],[.44,-1.09,.095],[.411,-1.107,.095]],'pf',47,between('lbb','lpf'),.016,false,0,1);
const rightPF=fiber([rbSeg.pts[2],[-.65,-1.09,.083],[-1.18,-1.33,.08],[-1.53,-1.4,.095]],'pf',47,between('rbb','rpf'),.019,true,1,0);
const arborL=[apexL,[1.456,-2.26,.05],[1.735,-1.86,.08],[1.823,-1.373,.10],[1.861,-.81,.117],[1.710,-.334,.122]],arborR=[apexR,[-.412,-2.103,.075],[-1.071,-1.565,.092],[-1.62,-1.105,.105],[-1.857,-.75,.099],[-1.836,-.381,.093]];
const arbors=[];
for(let side=0;side<2;side++){
 const pts=side?arborL:arborR;
 const trunk=arbors[side]=fiber(pts,'pf',47,m=>[[0,side?m.at.lApex:m.at.rApex],[1,(side?m.at.lApex:m.at.rApex)+.30*m.qr]],.029,true,1-side,side);
 for(let i=1;i<5;i++){
  const [x,y,z]=pts[i],dir=side?-1:1;
  const dx=side?.315:.433;
  const run=()=>{const a=trunk.at(trunk.knot(i));return [[0,a],[1,a+11]]};
  const point=[x+dx*dir,y+.58,z+.011];
  const twig=fiber([pts[i],[x+dir*dx*.40,y+.23,.08],point],'pf',47,run,.015,true,1-side,side);
  fiber([twig.pts[1],[x+dir*dx*.15,y+.38,.09],[x+dir*dx*.19,y+.54,.05]],'pf',47,
   ()=>{const a=twig.at(twig.knot(1));return [[0,a],[1,a+6]]},.012,false,1-side,side);
  fiber([pts[i],[x-.073*dir,y+.187,.058],[x-.063*dir,y+.268,.04]],'pf',47,run,.014,false,1-side,side);
 }
}
// The junction positions belong to the anatomy, not to a particular beat.
const restJunctions=arbors.map((trunk,side)=>{
 const last=(side?septPF:rightPF).pts;
 return [...trunk.pts,last[last.length-1]]
});
const siteStrideEP=8+Math.max(...restJunctions.map(points=>points.length));
const wallSitesEP=[backWall,frontWall,cutWall].map(obj=>({
 obj,weights:null,packed:null,filled:0,chambers:obj.geometry.userData.myocardialChambers
}));
function junctionSitesEP(m){
 return restJunctions.map((points,side)=>{
   // Trunk clocks depend on this beat alone, not on other segment clocks.
   const trunk=arbors[side],knots=trunk.clock(m,trunk.knot);
   return points.map(([x,y],i)=>{
     const time=i<trunk.pts.length?timeAlongFiber(knots,trunk.knot(i)):side?m.at.lpf:m.at.rpf;
     return [x,y,time+3]
   })
 })
}
let nextWallEP=0,stagedEP=null;
function fillWallEP(cache,start,end,clocks,out){
 const {obj,chambers,filled}=cache;
 const {position,detail}=obj.geometry.attributes,p=position.array,d=detail.array;
 if(!cache.weights)cache.weights=new Float64Array(siteStrideEP*position.count);
 const weights=cache.weights;
 // Reuse warmed sites. During a cold open, consume each new site immediately
 // while it is in cache. Decode each normalized Uint8 exactly as Three does.
 for(let j=start;j<end;j++){
   const h=j*siteStrideEP,k=j*3;
   if(j>=filled)restSiteEP(p[k],p[k+1],p[k+2],clamp(d[k]/255+d[k+1]/255),chambers[j],restJunctions,weights,h);
   timeSiteEP(clocks[chambers[j]],weights,h,out,j*4)
 }
 cache.filled=end
}
function prewarmEP(){
 // Each call advances a bounded range; interrupted work is retained. No
 // material, scene, model, local clock or visible attribute changes here.
 if(nextWallEP===wallSitesEP.length)return true;
 if(!stagedEP){
   // Keep only the tiny clock snapshot, never an old beat's full solver data.
   // Warmed timing values are valid for this immutable beat instance only.
   const {at,rr,ta,recovery,pe,raEnd,septMs,qr}=tm;
   const junctions=junctionSitesEP(tm),clocks=timingForSites({at,rr,ta,recovery,pe,raEnd,septMs,qr,junctions});
   stagedEP={junctions,clocks,source:new WeakSet([tm])}
 }
 const cache=wallSitesEP[nextWallEP],count=cache.chambers.length;
 if(!cache.packed)cache.packed=new Float32Array(count*4);
 fillWallEP(cache,cache.filled,Math.min(count,cache.filled+512),stagedEP.clocks,cache.packed);
 if(cache.filled===count)nextWallEP++;
 return nextWallEP===wallSitesEP.length
}
let mappedEP=null,lastWallClocks=null;
// The local fibre schedule and AP probes still advance to every new beat.
// Wall arrays are already current if all inputs consumed by timeSiteEP
// match bit for bit (common in manual pacing). No phase/rate rounding.
function equalWallClocks(a,b){
 if(!a||a.length!==b.length)return false;
 for(let i=1;i<b.length;i++){
   const prev=a[i],next=b[i];
   for(const key of Object.keys(next)){
     const x=prev[key],y=next[key];
     if(key==='seeds'&&y){
       if(!x||x.length!==y.length)return false;
       for(let j=0;j<y.length;j++)if(!Number.isFinite(y[j])||!Object.is(x[j],y[j]))return false
     }else if(typeof y==='number'&&!Number.isFinite(y)||!Object.is(x,y))return false
   }
 }
 return true
}
function fieldBuffer(obj,packed=null){
 const g=obj.geometry;
 if(!g.attributes.ep)g.setAttribute('ep',new T.BufferAttribute(packed||new Float32Array(g.attributes.position.count*4),4).setUsage(T.DynamicDrawUsage));
 const a=g.attributes.ep;a.needsUpdate=true;return a.array
}
function prepareEP(m){
 if(mappedEP===m)return;
 // Parents precede their branches. Ventricular muscle activates from the
 // earliest available Purkinje-muscle junction and then across the wall.
 for(const [,,,seg] of netSegments)seg.times=seg.clock(m,seg.knot);
 const reuse=stagedEP?.source.has(m);
 m.junctions=reuse?stagedEP.junctions:junctionSitesEP(m);
 const clocks=reuse?stagedEP.clocks:timingForSites(m);
 // Reuse isolated timing data only on the exact beat it was built from.
 // If a click interrupted preparation or a new beat arrived, finish the
 // missing range synchronously before exposing the first frame.
 if(!equalWallClocks(lastWallClocks,clocks)){
   for(const cache of wallSitesEP){
     const start=reuse?cache.filled:0,end=cache.chambers.length;
     const out=fieldBuffer(cache.obj,cache.packed);
     if(start<end)fillWallEP(cache,start,end,clocks,out);
     cache.packed=null
   }
 }
 lastWallClocks=clocks;
 stagedEP=null;nextWallEP=wallSitesEP.length;
 const adaptation=rateAdapt(m);
 for(const [,,,seg] of netSegments){
   const out=fieldBuffer(seg.obj);
   for(let j=0;j<=32;j++){
     const i=j*32;
     conductionEP(m,seg.kind,seg.at(j/32),out,i,adaptation);
     // The rest of this ring shares the first vertex's already rounded values.
     const at=out[i],d50=out[i+1],d90=out[i+2],sept=out[i+3];
     for(let v=i+4;v<i+32;v+=4){
       out[v]=at;out[v+1]=d50;out[v+2]=d90;out[v+3]=sept
     }
   }
 }
 for(const [node,key] of [[saNode,'sinus'],[avNode,'av']]){
   const data=[];conductionEP(m,key,m.at[key],data);
   node.cell=membrane(m,key,data)
 }
 mappedEP=m
}
const nodeGold=rgb(0xffb547),nodeLight=rgb(0xfff6b8),nodeRecovery=rgb(0x45fada);
const fiberGold=rgb(0xfbb757),fiberLight=rgb(0xfffee3);
function nodeFrame(node,t){
 const c=node.cell,u=c.elapsed(t),phase=c.phase(u);
 const dep=1-range(u,c.rise,c.rise+15);
 const rep=range(u,c.rise+10,c.d50)*(1-range(u,c.d90,c.end));
 const tone=node.m.uniforms.tint.value;
 tone.copy(nodeGold).lerp(nodeLight,dep).lerp(nodeRecovery,rep);
 node.halo.uniforms.tint.value.copy(tone);
 node.halo.uniforms.alpha.value=.09+.59*dep+.36*rep+(phase===4&&c.kind==='sinus'?.25*range(u,c.end,c.rr):0)
}

const plex=[.178,2.086,1.05],gang=[-1.54,1.59,.263],gang2=[.713,.805,.323];
function nerve(pts,sym,r=.031,pulsed=true){
 const col=sym?0xbb93ff:0x52edc3,m=tracerMat(col,.90);
 const displayNerve=tube(pts,r,m,nerves,{end:r*.58,n:30,w:8,order:15});
 hdqEnroll(displayNerve,'pathway',nerves,null,g=>hdqTubeProxy(g,30,8,r));
 nerveMats.push([m,sym]);
 if(pulsed)stream(nerves,pts,sym?3:4,'neural',2,.056,{bead:true})
}
nerve([[-2.68,3.81,-.35],[-2.72,3.30,-.31],[-2.61,2.924,-.23],[-2.664,2.38,-.121],[-2.60,1.772,-.106]],true,.051,false);
for(let [i,p] of [[0,[-2.702,3.36,-.31]],[1,[-2.608,2.948,-.22]],[2,[-2.66,2.42,-.13]],[3,[-2.60,1.811,-.105]]]){
 bead(nerves,p,.068,0xc7a2ff);
 if(i<3)nerve([p,[-2.22,p[1]-.23,.10],[-1.268,2.278-i*.126,.54],[-.551,2.208-i*.09,.842],plex],true,.028,i===1)
}
nerve([[-2.60,1.811,-.105],[-2.20,1.69,.07],[-2.058,1.791,.05],SA],true,.021);
nerve([plex,[-.516,1.885,.368],[-1.14,1.946,.231],SA],true);
nerve([plex,[-.285,1.458,.58],[-.672,.824,.56],AV],true);
nerve([plex,[-.238,1.101,.68],[-.986,.09,1.172],[-1.42,-.57,.997],[-1.47,-1.045,.738],[-.39,-2.072,.77]],true,.033);
nerve([plex,[.64,1.42,.70],[.825,.553,.85],[1.660,-.126,.925],[1.999,-1.207,.738],[1.548,-2.648,.544]],true,.033);
nerve([[-.986,.09,1.172],[-.731,-.526,1.26],[-.34,-1.23,1.03],[.199,-1.96,1.013]],true,.017,false);
nerve([[.825,.553,.85],[.41,-.36,1.45],[.759,-1.251,1.37],[.84,-1.971,1.031]],true,.019,false);
nerve([[2.502,3.883,-.125],[2.254,3.308,-.14],[2.308,2.616,.13],[1.924,2.244,.15],[1.261,2.162,.293],plex],false,.052);
nerve([[2.254,3.308,-.14],[1.704,2.815,.03],[1.202,2.487,.41],plex],false,.029);
nerve([plex,[-.64,1.706,.763],gang,SA],false,.031);
nerve([plex,[.618,1.33,.519],gang2,[.088,.461,.455],AV],false,.035);
nerve([gang,[-1.821,1.20,.157],[-1.654,.671,.12],[-1.093,.449,.136]],false,.026);
nerve([gang2,[1.342,.906,.154],[1.787,1.484,.084],[1.973,1.718,.102]],false,.024);
bead(nerves,plex,.091,0xffdeb8);bead(nerves,gang,.056,0x69efcf);bead(nerves,gang2,.063,0x69efcf);
bead(nerves,SA,.088,gold);bead(nerves,AV,.077,gold);
function systemFrame(f){
 if(elect.visible){
   saNode.m.uniforms.alpha.value=avNode.m.uniforms.alpha.value=.93;
   prepareEP(f.tm);
   for(const [m,run,r] of netSegments){
     let u=run(f);
     const active=range(u,-.12,.18)*(1-range(u,1.09,1.88));
     m.uniforms.pulseAt.value=u;
     m.uniforms.tint.value.copy(fiberGold).lerp(fiberLight,active*.21);
     m.uniforms.alpha.value=(r<.022?.64:.84)+.15*active;
   }
   nodeFrame(saNode,f.t);nodeFrame(avNode,f.t);
 }
 if(nerves.visible)for(let [m,sym] of nerveMats)m.uniforms.alpha.value=clamp(.57+.42*(sym?state.sym:state.vagus),.16,1);
}
function showSystem(){
 const {view,mode,opacity}=state;
 const open=view!==0,glass=view===2;
 viewU.value=view;setFixedClipAA(view===1&&mode!==1&&mode!==5);
 frontG.visible=!open||glass;cutG.visible=open;
 const vascular=mode===1&&open;
 