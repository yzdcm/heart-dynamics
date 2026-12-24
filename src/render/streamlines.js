// Direction markers advance independently in each open segment. No through-valve marks during closed phases.
const pulseColor=[0x6be3ff,0xff8a7a,0xffd675,0xaa95ff,0x5cffd6],glintColor=[0xd5f9ff,0xffe4bd,0xfffce4,0xffd8ff,0xcaffec];
const streams=[];
const cone=new T.ConeGeometry(1,2,12),dotGeo=new T.SphereGeometry(1,10,8),stemGeo=new T.CylinderGeometry(.48,.76,1,8);
function hdqGlyph(g){return g===cone?new T.ConeGeometry(1,2,8):g===stemGeo?new T.CylinderGeometry(.48,.76,1,6):new T.SphereGeometry(1,8,6)}
const streamMats=pulseColor.map(hex=>new T.MeshBasicMaterial({color:hex,depthTest:false,depthWrite:false,transparent:true}));
const gleams=glintColor.map(hex=>new T.MeshBasicMaterial({color:hex,depthTest:false,depthWrite:false,transparent:true}));
function stream(parent,pts,type,route,count,size,opt={}){
 const path=pts.getPointAt?pts:curve(pts);
 const parts=[];
 for(let i=0;i<count;i++){
  let parcel=group(parent,true);
  const small=opt.bead;
  let core=streamMats[type],light=gleams[type];
  if(route==='coron'){core=core.clone();light=light.clone();core.depthTest=light.depthTest=true}
  let m=mesh(small?dotGeo:cone,core,parcel,22);
  if(!small){m.position.y=.68;m.scale.set(1.01,1.23,1.01);m.updateMatrix();let shaft=mesh(stemGeo,light,parcel,23);shaft.position.y=-1.19;shaft.scale.set(.69,1.84,.69);shaft.updateMatrix()}
  else {let center=mesh(dotGeo,gleams[type],parcel,23);center.scale.setScalar(.55);center.updateMatrix()}
  for(const o of parcel.children)hdqEnroll(o,'signal',parent,parcel,hdqGlyph);
  parts.push(parcel);
 }
 streams.push({parent,path,type,route,count,size,parts,opt});
}
const occludingFlowMats=streamMats.map(m=>{const n=m.clone();n.depthTest=true;return n});
const occludingFlowGlints=gleams.map(m=>{const n=m.clone();n.depthTest=true;return n});
const pDir=V(0,1,0);
// Transfer only visible vessel arrows from the schematic overlay. Test
// their view rays against the *posed* myocardium first, not a sphere or a
// camera-angle rule. This lets a real vessel remain readable without
// making a vessel behind the wall look as if it ran through cardiac muscle.
const flowOccluders=new WeakMap(),flowRay=new T.Ray(),flowCamera=V();
// Specialize Three r160's Ray.intersectTriangle (double-sided) + at +
// distanceToSquared on the already posed Float32 vertices. These operations
// keep the library's grouping, sign branches and rounded hit subtraction.
function flowTriangleHit(p,ai,bi,ci,ray,limit2){
 const ax=p[ai],ay=p[ai+1],az=p[ai+2];
 const ex=p[bi]-ax,ey=p[bi+1]-ay,ez=p[bi+2]-az;
 const fx=p[ci]-ax,fy=p[ci+1]-ay,fz=p[ci+2]-az;
 const nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx;
 const origin=ray.origin,direction=ray.direction;
 const dx=direction.x,dy=direction.y,dz=direction.z;
 let dn=dx*nx+dy*ny+dz*nz;
 const sign=dn>0?1:dn<0?-1:0;
 if(!sign)return false;
 if(sign<0)dn=-dn;
 const ox=origin.x,oy=origin.y,oz=origin.z,qx=ox-ax,qy=oy-ay,qz=oz-az;
 const u=sign*(dx*(qy*fz-qz*fy)+dy*(qz*fx-qx*fz)+dz*(qx*fy-qy*fx));
 if(u<0)return false;
 const v=sign*(dx*(ey*qz-ez*qy)+dy*(ez*qx-ex*qz)+dz*(ex*qy-ey*qx));
 if(v<0||u+v>dn)return false;
 const qn=-sign*(qx*nx+qy*ny+qz*nz);
 if(qn<0)return false;
 const t=qn/dn;
 const x=(ox+dx*t)-ox,y=(oy+dy*t)-oy,z=(oz+dz*t)-oz;
 return x*x+y*y+z*z<limit2
}
let flowStamp=0;
function buildFlowOccluder(o){
 const {position:p,vmorph:v,amorph:a}=o.geometry.attributes;
 const ix=o.geometry.index.array,n=p.count,base=p.array,vd=v.array,ad=a.array,rv=new Float32Array(n*3);
 const tree=(()=>{
  const lo=new Float32Array(n*3),hi=lo.slice(),means=Array.from({length:3},()=>new Float32Array(ix.length/3));
  for(let i=0,j=0;i<n;i++,j+=3){
    const x=base[j],y=base[j+1],z=base[j+2];
    rv[j]=range(x+.30*Math.min(0,y),-.095,.355);rv[j+1]=range(x,-.47,.47);
    rv[j+2]=.034*clamp(-y*.38)*clamp(Math.hypot(vd[j],vd[j+1],vd[j+2])*14);
    for(let d=0;d<3;d++){const e=1.6*Math.abs(vd[j+d])+2*Math.abs(ad[j+d])+(d===1?0:.18);lo[j+d]=base[j+d]-e;hi[j+d]=base[j+d]+e}
  }
  for(let i=0,j=0;j<ix.length;i++,j+=3)for(let d=0;d<3;d++)means[d][i]=(base[ix[j]*3+d]+base[ix[j+1]*3+d]+base[ix[j+2]*3+d])/3;
  const order=new Uint32Array(ix.length/3),scratch=new Uint32Array(order.length);
  for(let i=0;i<order.length;i++)order[i]=i;
  // Stable by construction: matching centroids keep their inherited order.
  // No object sorting, copying subtrees, or computing bounds repeatedly.
  function sortAxis(m,start,end){
    if(end-start<=16){
      for(let j=start+1;j<end;j++){
        const id=order[j],mid=m[id];let k=j;
        while(k>start&&m[order[k-1]]>mid){order[k]=order[k-1];k--}
        order[k]=id
      }
      return
    }
    const cut=(start+end)>>>1;
    sortAxis(m,start,cut);sortAxis(m,cut,end);
    if(m[order[cut-1]]<=m[order[cut]])return;
    let l=start,r=cut;
    for(let k=start;k<end;k++){
      scratch[k]=l<cut&&(r===end||m[order[l]]<=m[order[r]])?order[l++]:order[r++]
    }
    for(let k=start;k<end;k++)order[k]=scratch[k]
  }
  // Large runs use a stable radix sort over the stored Float32 centroids.
  // A single bit-key buffer is filled for all axes; neither centroid values
  // nor inherited tie order change. Any non-finite value uses the old sort.
  const radixMin=1536, radix=order.length>=radixMin?
    means.map(m=>{
      const out=new Uint32Array(m.length),bits=new Uint32Array(m.buffer,m.byteOffset,m.length);
      for(let i=0;i<m.length;i++){
        if(!Number.isFinite(m[i]))return null;
        const bit=bits[i];
        out[i]=m[i]===0?0x80000000:bit&0x80000000?~bit:bit^0x80000000;
      }
      return out
    }):[];
  const hist=radix.length?new Uint32Array(1024):null;
  function sortLarge(keys,start,end){
    hist.fill(0);
    for(let j=start;j<end;j++){
      const k=keys[order[j]];
      hist[k&255]++;hist[256+((k>>>8)&255)]++;hist[512+((k>>>16)&255)]++;hist[768+(k>>>24)]++;
    }
    let src=order,dst=scratch;
    for(let shift=0;shift<32;shift+=8){
      const b=(shift>>>3)*256;
      let n=start,active=0;
      for(let d=b;d<b+256;d++){const count=hist[d];hist[d]=n;n+=count;active+=count!==0}
      if(active===1)continue;
      for(let j=start;j<end;j++){
        const i=src[j];dst[hist[b+((keys[i]>>>shift)&255)]++]=i;
      }
      [src,dst]=[dst,src]
    }
    if(src!==order)order.set(src.subarray(start,end),start)
  }
  function branch(start,end){
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    const B={min,max};
    if(end-start<22){
      for(let k=start;k<end;k++){
        const first=order[k]*3;
        for(let t=first;t<first+3;t++){
          const j=ix[t]*3;
          for(let d=0;d<3;d++){min[d]=Math.min(min[d],lo[j+d]);max[d]=Math.max(max[d],hi[j+d])}
        }
      }
      B.indices=order.subarray(start,end);return B
    }
    let axis=0,widest=-1;
    for(let d=0;d<3;d++){
      const m=means[d];let lower=Infinity,upper=-Infinity;
      for(let j=start;j<end;j++){
        const v=m[order[j]];
        lower=Math.min(lower,v);upper=Math.max(upper,v)
      }
      if(upper-lower>widest){widest=upper-lower;axis=d}
    }
    if(end-start>=radixMin&&radix[axis])sortLarge(radix[axis],start,end);
    else sortAxis(means[axis],start,end);
    const cut=(start+end)>>>1;
    B.a=branch(start,cut);B.b=branch(cut,end);
    for(let d=0;d<3;d++){
      min[d]=Math.min(B.a.min[d],B.b.min[d]);
      max[d]=Math.max(B.a.max[d],B.b.max[d])
    }
    return B
  }
  return branch(0,order.length);
 })();
 const stamp=new Int32Array(n),now=new Float32Array(n*3);
 function vertex(i){
   const j=i*3;
   if(stamp[i]!==flowStamp){
     stamp[i]=flowStamp;
     const {x:r,y:l,z:ra,w:la}=shapeU.value,tone=toneU.value;
     const x=base[j],y=base[j+1],z=base[j+2],left=rv[j],vent=mix(r,l,left),atr=mix(ra,la,rv[j+1]);
     const shear=rv[j+2]*(mix(tone.x,tone.y,left)-vent);
     now[j]=x+vd[j]*vent+ad[j]*atr+(z-.07)*shear;
     now[j+1]=y+vd[j+1]*vent+ad[j+1]*atr;
     now[j+2]=z+vd[j+2]*vent+ad[j+2]*atr+(-x+.18-.31*y)*shear
   }
   return j
 }
 return {tree,ix,vertex,positions:now}
}
function boxOnFlowRay(b,limit){
 let near=0,far=limit;
 for(let axis=0;axis<3;axis++){
   const org=flowRay.origin.getComponent(axis),d=flowRay.direction.getComponent(axis);
   if(Math.abs(d)<1e-9){if(org<b.min[axis]||org>b.max[axis])return false;continue}
   let a=(b.min[axis]-org)/d,c=(b.max[axis]-org)/d;if(a>c)[a,c]=[c,a];
   near=Math.max(near,a);far=Math.min(far,c);
   if(near>far)return false
 }
 return true
}
function blockedFlowRay(o,limit){
 if(!o.visible||!o.parent.visible||o.material.uniforms.alpha.value<.84)return false;
 const geometry=o.geometry;let cache=flowOccluders.get(geometry);
 if(!cache){cache=buildFlowOccluder(o);flowOccluders.set(geometry,cache)}
 const {tree,ix,vertex,positions}=cache,limit2=limit*limit;
 function hit(b){
   if(!boxOnFlowRay(b,limit))return false;
   if(!b.indices)return hit(b.a)||hit(b.b);
   const {indices}=b;
   for(let i=0;i<indices.length;i++){
     const k=indices[i];
     const ind=k*3,a=vertex(ix[ind]),b=vertex(ix[ind+1]),c=vertex(ix[ind+2]);
     if(flowTriangleHit(positions,a,b,c,flowRay,limit2))return true
   }
   return false
 }
 return hit(tree)
}
function screenFlow(p){
 const step=flowRay.direction.subVectors(p,flowCamera),n=step.length();
 if(n<.1)return true;
 flowRay.origin.copy(flowCamera);step.multiplyScalar(1/n);
 const limit=n-.022;
 return !(blockedFlowRay(backWall,limit)||blockedFlowRay(frontWall,limit)||blockedFlowRay(cutWall,limit))
}
function showStreams(f){
 hdqSignalVisible=0;
 if(flow.visible){flowStamp=(flowStamp+1)|0;organ.worldToLocal(flowCamera.copy(camera.position))}

 for(const {parent,path:signalPath,type,route,count,size,parts,opt} of streams){
   if(!parent.visible)continue;
   const path=opt.visualPath??signalPath;
   let v=0,growth=1,dir=1;
   if(route==='return'){
      const name=type?'rp':'rs';
      v=f.travel[name];dir=Math.sign(f.p[name]);growth=.13+.89*clamp(Math.sqrt(Math.abs(f.p[name])/135));
   }
   if(route==='fill'||route==='eject'){
      const id=route==='fill'?(type?'mv':'tv'):(type?'av':'pv');
      v=f.travel[id];growth=f.leaf[id]**.42*clamp(.27+Math.sqrt(f.p[id]/490),.25,1.13)
   }
   if(route==='coron'){
      const name=opt.channel;
      v=f.travel[name];growth=type===1?.30+.81*clamp(f.p[name]/79,0,1.3):.74+.24*f.p[name]
   }
   if(route==='neural'){
      const level=type===3?state.sym:state.vagus;
      v=f.beat;growth=Math.max(.11,.53+level*.76)
   }
   if(route==='impulse'){v=opt.run(f);growth=v>=0&&v<=1?1:0}
   for(let j=0;j<count;j++){
     const parcel=parts[j],u=route==='impulse'?clamp(v):mod(v+(j+(opt.seed||0))/count);
     if(comboOn()){
       const id=pickedU.value;
       if(route==='return'||route==='fill'||route==='eject'){
         const focus=id>=10&&id<=13;
         const valve=route==='fill'?(type?12:10):route==='eject'?(type?13:11):0;
         if((focus&&valve!==id)||(count>1&&j%2)||(id>0&&id<=4&&type!==+(id%2===0))){parcel.visible=false;continue}
       }
       if((route==='coron'&&j%2)||(route==='neural'&&(j===1||id&&id<50))||(route==='impulse'&&id&&id!==6&&(id<40||id>47))){parcel.visible=false;continue}
     }
     parcel.visible=growth>.05;if(!parcel.visible)continue;
     const p=path.getPointAt(u);
     const facing=Math.cos(cameraState.yaw);
     if(opt.rear&&facing>-.12){parcel.visible=false;continue}
     if(opt.cross&&facing>.70&&p.y>1.57&&p.y<2.42){parcel.visible=false;continue}
     if(opt.rightPA&&facing>.70&&(p.x>-.36||(p.x< -1.42&&p.x> -2.34))){parcel.visible=false;continue}
     if(route==='coron'){
      let dx=p.x-.12-.99*clamp(-p.y/3.18)**1.85,dz=p.z-.08;
      let radial=V(dx*.78,0,dz).normalize();
      p.addScaledVector(radial,opt.r*.97+.02)
     }
     if(parent===flow){
        // Arrows inside a chamber are physically occluded by nearer
        // tissue or valves. Arrows in an intact vessel remain direction
        // overlays, not a visual claim that blood is outside the wall.
        const chamber=route==='fill'||
          route==='eject'&&(opt.right||opt.left)&&p.y<(type?.77:1.014)||
          route==='return'&&((opt.svc&&p.y<1.99)||(opt.ivc&&p.y>.14)||(opt.pv&&p.x<1.82&&!opt.rear));
        const solids=chamber===true;
        const parts=parcel.children;
        parts[0].material=(solids?occludingFlowMats:streamMats)[type];
        parts[1].material=(solids?occludingFlowGlints:gleams)[type];
        parcel.position.copy(deformed(p.toArray(),opt.right||0,opt.left||0));
        if(!solids&&!screenFlow(parcel.position)){parcel.visible=false;continue}
      }else parcel.position.copy(deformed(p.toArray(),opt.right||0,opt.left||0));
     parcel.quaternion.setFromUnitVectors(pDir,path.getTangentAt(u).multiplyScalar(dir));
     const gate=route==='impulse'?1:.24+.76*smooth(Math.min(u,1-u)*10);
     parcel.scale.setScalar(growth*size*gate*(comboOn()?.84:1));
      hdqSignalVisible+=2;
   }
 }
}
const rfill=[[-1.62,1.67,.06],[-1.64,1.09,.04],[-1.37,.62,.05],[-1.21,.04,.12],[-1.023,-.61,.13],[-.76,-1.20,.148],[-.47,-1.58,.14]];
const lfill=[[1.84,1.36,.02],[1.47,1.23,.012],[1.27,.76,.026],[1.20,.22,-.04],[1.15,-.58,.062],[1.235,-1.49,.09],[1.29,-2.10,.07]];
stream(flow,paths.svc.slice().reverse(),0,'return',3,.083,{svc:true});
// Shared anatomical IVC centre path for directions and colour. The
// Doppler branch retains its own relative intensity and projected rays.
const cavalArrowPath=curve([
 [-2.15,-1.62,-1.13],[-2.13,-1.315,-1.06],[-2.118,-.98,-.84],
 [-2.087,-.755,-.744],[-1.98,-.34,-.605],[-1.89,.1,-.48],
 [-1.89,.49,-.43],[-1.89,.85,-.32],
]);
stream(flow,[...paths.ivc.slice().reverse(),[-1.89,.85,-.32]],0,'return',3,.084,{ivc:true,visualPath:cavalArrowPath});
stream(flow,paths.lpv0.slice().reverse(),1,'return',2,.079,{pv:true});
stream(flow,paths.lpv1.slice().reverse(),1,'return',2,.079,{pv:true,seed:.44});
stream(flow,paths.rpv0.slice().reverse().slice(0,3),1,'return',3,.072,{rear:true});
stream(flow,paths.rpv1.slice().reverse().slice(0,3),1,'return',3,.072,{rear:true,seed:.44});
stream(flow,rfill,0,'fill',5,.102,{right:1,seed:.16});
stream(flow,lfill,1,'fill',5,.103,{left:1,seed:.51});
stream(flow,[[-.58,-1.64,.22],[-.68,-.97,.328],[-.50,-.32,.58],[-.399,.40,.70],...paths.pt],0,'eject',6,.108,{right:1});
stream(flow,[[1.29,-2.13,.065],[1.01,-1.58,.096],[.69,-.84,.03],[.48,-.07,.043],...paths.ao.slice(0,9)],1,'eject',8,.098,{left:1,seed:.45,cross:true});
stream(flow,paths.lpa,0,'eject',3,.082);
stream(flow,paths.rpa,0,'eject',4,.079,{rightPA:true});
for(const k of ['arch1','arch2','arch3'])stream(flow,paths[k],1,'eject',1,.066);
const coronaryFlow=group();
for(let {name,type,pts,r} of corPaths){
 const parent=coronaryFlow;
 stream(parent,pts,type?0:1,'coron',name==='CS'?2:4,Math.max(.052,r*.92),{vessel:name,r,channel:type?'cven':({LAD:'ladFlow',LCx:'cxFlow',RCA:'rcor',PDA:'pdFlow',PLB:'plFlow'})[name]});
}

