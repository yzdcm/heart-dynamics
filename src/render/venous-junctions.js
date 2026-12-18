// Render, B-mode and cutaway all consume the same atrial/venous surfaces.
// Atrial border positions and deformation are shared, not offset overlays.
const venousJoins=new Map();
function normalsAtJoin(g,target,sources,count,first=0){
 const result=g.userData.venousNormalStitches??=[];
 const nv=g.attributes.normal;
 for(let i=0;i<count;i++){
   const donor=V().fromBufferAttribute(target.attributes.normal,sources?sources[i]:i);
   nv.setXYZ(first+i,donor.x,donor.y,donor.z);
   result.push([first+i,donor.x,donor.y,donor.z])
 }
}
function restoreVenousNormals(g){
 const a=g.attributes.normal;
 for(const [k,x,y,z] of g.userData.venousNormalStitches||[])a.setXYZ(k,x,y,z)
}
function venousMesh(packet,outer,slot){
 const g=new T.BufferGeometry();
 const p=new T.BufferAttribute(unpackPositions(packet[0],8200),3);
 g.setAttribute('position',p);g.setIndex(new T.BufferAttribute(decode(packet[1],Uint16Array),1));
 if(outer){
   g.setAttribute('detail',new T.BufferAttribute(decode(packet[2],Uint8Array),3,true));
   g.setAttribute('ostialVein',new T.BufferAttribute(decode(packet[3],Uint8Array),1,true))
 }else g.setAttribute('ostialVein',new T.BufferAttribute(new Uint8Array(p.count).fill(255),1,true));
 g.computeVertexNormals();bindGeo(g,0,0,slot===5);
 if(outer){
   const roots=g.userData.ostialRoots=decode(packet[4],Uint16Array);
   g.userData.venousCentres=decode(packet[5],Float32Array);
   normalsAtJoin(g,backWall.geometry,roots,roots.length)
   const nativeFinish=packet[6];
   if(nativeFinish){
     const weights=decode(nativeFinish[1],Uint8Array),style=new Float32Array(weights.length);
     for(let i=0;i<style.length;i++)style[i]=4+weights[i]/255;
     g.setAttribute('ostialVein',new T.BufferAttribute(style,1));
     finishArterialRoot(g,0,nativeFinish[0])
   }
 }else{
   const c=g.userData.venousCentres=new Float32Array(p.array.length);
   for(let k=0;k<c.length;k+=3)c.set(packet[2],k)
 }
 return g
}
// The fixed dissection grazes the anterior SVC wall *below* the mesh
// weld. Register its material to the two sewn caval rings, not the jagged
// tessellation boundary. The flat section, lumen and EP identity stay intact.
function markSuperiorCuff(outer,bore){
 const tmp=V();
 function centre(obj){
   const g=obj.geometry,p=g.attributes.position,N=g.userData.ostialRoots.length;
   const a=V().fromBufferAttribute(p,N-1),c=V();let length=0;
   for(let i=0;i<N;i++){
     tmp.fromBufferAttribute(p,i);
     const step=a.distanceTo(tmp);
     c.addScaledVector(a,step).addScaledVector(tmp,step);
     length+=step;a.copy(tmp)
   }
   return c.multiplyScalar(.5/length)
 }
 const base=centre(bore),axis=centre(outer).sub(base),span=axis.length();
 if(!(span>1e-5))return;
 axis.normalize();
 const g=outer.geometry;
 let reach=span,radius=0;
 for(const i of g.userData.ostialRoots){
   tmp.fromBufferAttribute(backWall.geometry.attributes.position,i).sub(base);
   const z=tmp.dot(axis);reach=Math.min(reach,z);
   radius=Math.max(radius,tmp.addScaledVector(axis,-z).length())
 }
 if(!(reach>0&&radius>0))return;
 for(const wall of [backWall,frontWall,cutWall]){
   const w=wall.geometry,p=w.attributes.position,c=w.userData.myocardialChambers;
   const mix=new Uint8Array(p.count),side=w.attributes.detail;
   for(let i=0;i<p.count;i++)if(c[i]===myocardialChamber.RA){
     tmp.fromBufferAttribute(p,i).sub(base);
     const z=tmp.dot(axis);
     if(z<-.32*span||z>1.25*span)continue;
     const radiusRatio=tmp.addScaledVector(axis,-z).length()/radius;
     const coat=1-range(radiusRatio,1.14,1.28);
     const external=wall===cutWall?1:1-range(side.getX(i),.50,.70);
     mix[i]=Math.round(255*range(z,-.32*span,reach)*coat*external)
   }
   w.setAttribute('ostialVein',new T.BufferAttribute(mix,1,true))
 }
}
function joinedVein(slot,m,inside){
 const [o,i,e]=joinedVeinGeometry[slot];
 const outer=rememberVessel(mesh(venousMesh(o,true,slot),m,major,3),slot,'outside');
 const bore=rememberVessel(mesh(venousMesh(i,true,slot),inside,majorIn,1),slot,'lumen');
 const rim=rememberVessel(mesh(venousMesh(e,false,slot),m,majorIn,2),slot,'rim');
 for(const ob of [outer,bore,rim])ob.userData.ostialWall=true;
 if(slot===4)markSuperiorCuff(outer,bore);
 venousJoins.set(slot,{slot,outer,bore,rim})
}
function makeIVCContinuation(path,distal,parent,lining){
 const {outer,bore}=venousJoins.get(5),w=32,n=26;
 function end(g){
   const a=g.attributes.position,c=g.userData.venousCentres,k=a.count-w;
   return {p:Array.from({length:w},(_,i)=>V().fromBufferAttribute(a,k+i)),
           center:V(c[3*k],c[3*k+1],c[3*k+2]),k}
 }
 const o=end(outer.geometry),i=end(bore.geometry);
 const c=curve([o.center,...path.slice(1)]),axis=c.getTangentAt(0).normalize(),rot=new T.Quaternion();
 const idx=[],coords=[[],[]],centres=[[],[]];
 for(let k=0;k<=n;k++){
   const t=k/n,center=c.getPointAt(t);
   rot.setFromUnitVectors(axis,c.getTangentAt(t).normalize());
   for(const [side,r] of [o,i].entries()){
     const rad=r.p.reduce((n,p)=>n+p.distanceTo(r.center),0)/w;
     const end=side?distal*.838:distal,scale=mix(1,end/rad,t);
     for(let j=0;j<w;j++){
       const p=k===0?r.p[j]:r.p[j].clone().sub(r.center).applyQuaternion(rot).multiplyScalar(scale).add(center);
       coords[side].push(p.x,p.y,p.z);
       const mid=k===0?r.center:center;centres[side].push(mid.x,mid.y,mid.z)
     }
   }
 }
 for(let k=0;k<n;k++)for(let j=0;j<w;j++){
   const a=k*w+j,b=k*w+(j+1)%w;
   idx.push(a,b,a+w,a+w,b,b+w)
 }
 function make(p,ii,m,where,c){
   const g=bindGeo(arrays(p,ii));g.userData.venousCentres=Float32Array.from(c);
   g.setAttribute('ostialVein',new T.BufferAttribute(new Uint8Array(g.attributes.position.count).fill(255),1,true));
   const ob=mesh(g,m,where,1);ob.userData.ostialWall=true;setTag(ob,15);return ob
 }
 // Orient the extension from matching seam vertices; the normal at the
 // first row is exactly the anterior model's last authored normal.
 function along(side,m,where){
   const donor=side?bore.geometry:outer.geometry,own=side?i:o;
   const ix=idx.slice(),n=new T.Vector3();
   const A=coords[side];
   const a=V(...A.slice(0,3)),b=V(...A.slice(3,6)),d=V(...A.slice(3*w,3*w+3));
   n.crossVectors(b.sub(a),d.sub(a));
   const normal=V().fromBufferAttribute(donor.attributes.normal,own.k);
   if(n.dot(normal)<0)for(let j=0;j<ix.length;j+=3){const x=ix[j+1];ix[j+1]=ix[j+2];ix[j+2]=x}
   const ob=make(A,ix,m,where,centres[side]);
   normalsAtJoin(ob.geometry,donor,Uint16Array.from({length:w},(_,i)=>own.k+i),w);
   return ob
 }
 const distalVisual=along(0,vena,parent);distalVisual.userData.echo='IVC';
 const liningVisual=along(1,blueBlood,lining);
 const x=coords[1].slice(-3*w),y=coords[0].slice(-3*w),p=[],ci=[],mid=c.getPointAt(1);
 // Match the inner and outer rays before constructing a distal annulus.
 let at=0,best=Infinity;
 for(let k=0;k<w;k++){
   let err=0;
   for(let j=0;j<w;j++){
      const i=3*j,q=3*((j+k)%w);
      err+=Math.pow(x[i]-y[q],2)+Math.pow(x[i+1]-y[q+1],2)+Math.pow(x[i+2]-y[q+2],2)
   }
   if(err<best){best=err;at=k}
 }
 for(let j=0;j<w;j++){
   p.push(...x.slice(3*j,3*j+3));
   const i=3*((j+at)%w);
   const ac=w+j;
   ci.push(j,ac,(j+1)%w,(j+1)%w,ac,w+(j+1)%w)
 }
 for(let j=0;j<w;j++){const i=3*((j+at)%w);p.push(...y.slice(i,i+3))}
 const cap=make(p,ci,vena,lining,Array.from({length:2*w},()=>mid.toArray()).flat());
 cap.renderOrder=2
}
// The detached caval teaching view cuts at the first authored paired round
// station beyond the native atrial weld. The intact model still uses the weld.
let detachedCava,detachedCavaGroup,atrialOstia,atrialOstiaGroup;
function makeDetachedCava(slot,proximal=false,parent=detachedCavaGroup){
 const {outer,bore,rim}=venousJoins.get(slot),sources=[outer,bore],rings=[];
 function wrap(source,geo){
   const ob=mesh(geo,source.material,parent,source.renderOrder);
   Object.assign(ob.userData,source.userData);
   return ob
 }
 const parts=sources.map(src=>{
   const g=src.geometry,c=g.userData.venousCentres,idx=g.index.array;
   let k=3;
   while(k<c.length&&c[k]===c[0]&&c[k+1]===c[1]&&c[k+2]===c[2])k+=3;
   const first=k/3, n=32,tail=new Set();
   for(let j=0;j<idx.length;j+=3){
     const f=[idx[j],idx[j+1],idx[j+2]];
     if(f.some(v=>v>=first&&v<first+n))for(const v of f)if(v<first)tail.add(v)
   }
   const ring=Array.from(tail).sort((a,b)=>a-b);
   if(ring.length!==n||ring.some((v,i)=>v!==ring[0]+i))throw Error('Caval teaching cut ring is not an authored station');
   rings.push(ring);
   const keep=new Set(ring),isTube=i=>i>=first||keep.has(i),out=[];
   for(let j=0;j<idx.length;j+=3){
     const away=isTube(idx[j])&&isTube(idx[j+1])&&isTube(idx[j+2])&&
       (idx[j]>=first||idx[j+1]>=first||idx[j+2]>=first);
     if(away!==proximal)out.push(idx[j],idx[j+1],idx[j+2]);
   }
   const cut=new T.BufferGeometry();
   for(const [name,attr] of Object.entries(g.attributes))cut.setAttribute(name,attr);
   cut.setIndex(out);
   return wrap(src,cut)
 });
 const [out,inside]=rings, n=32,[o,i]=sources.map(m=>m.geometry.attributes);
 const d=(a,b)=>V().fromBufferAttribute(o.position,a).distanceToSquared(V().fromBufferAttribute(i.position,b));
 let best=Infinity,paired;
 for(const s of [1,-1])for(let k=0;k<n;k++){
   const tryRing=inside.map((_,j)=>inside[(k+s*j+n)%n]);
   const e=tryRing.reduce((v,b,j)=>v+d(out[j],b),0);
   if(e<best){best=e;paired=tryRing}
 }
 const flat=new T.BufferGeometry(),refs=[out,paired];
 for(const key of ['position','vmorph','amorph','part','ostialVein']){
   const spec=o[key],size=spec.itemSize, a=new spec.array.constructor(2*n*size);
   for(const [side,attr] of [o,i].entries())for(let j=0;j<n;j++){
     const k=refs[side][j]*size;
     a.set(attr[key].array.subarray(k,k+size),(side*n+j)*size)
   }
   flat.setAttribute(key,new T.BufferAttribute(a,size,spec.normalized))
 }
 const tri=[];
 for(let j=0;j<n;j++){const k=(j+1)%n;tri.push(j,k,n+j,k,n+k,n+j)}
 const A=flat.attributes.position;
 const rootward=V(...o.position.array.slice(0,3)).sub(V(...o.position.array.slice(3*out[0],3*out[0]+3)));
 const normal=V().fromBufferAttribute(A,tri[1]).sub(V().fromBufferAttribute(A,tri[0]))
   .cross(V().fromBufferAttribute(A,tri[2]).sub(V().fromBufferAttribute(A,tri[0])));
 if((normal.dot(rootward)<0)!==proximal)for(let j=0;j<tri.length;j+=3)[tri[j+1],tri[j+2]]=[tri[j+2],tri[j+1]];
 flat.setIndex(tri);flat.computeVertexNormals();
 const cutRim=wrap(rim,flat);
 // Keep the moving annulus sewn to the very same respiratory vertices.
 let sync;
 if(slot===5){
   let previous=NaN;
   sync=()=>{
     if(previous===beam.resp)return;
     previous=beam.resp;
     for(const [side,attr] of [o,i].entries())for(let j=0;j<n;j++){
       A.array.set(attr.position.array.subarray(3*refs[side][j],3*refs[side][j]+3),3*(side*n+j))
     }
     A.needsUpdate=true;flat.computeVertexNormals()
   }
 }
 return {outer,parts:proximal?[...parts,cutRim]:[...parts,cutRim,wrap(rim,rim.geometry)],sync}
}
function showDetachedCava(on){
 if(!on&&!detachedCava)return;
 if(!detachedCava){detachedCavaGroup=group();detachedCava=[4,5].map(slot=>makeDetachedCava(slot))}
 detachedCavaGroup.visible=on;
 for(const {outer,parts,sync} of detachedCava){
   if(on)sync?.();
   outer.visible=!on;
   for(const ob of parts)ob.visible=on
 }
}

function syncDetachedCava(){
 const moving=detachedCava?.[1];
 if(moving&&!moving.outer.visible)moving.sync();
 if(atrialOstiaGroup?.visible)atrialOstia[1].sync();
}

// The artery/vein toggle removes distal trunks, not the atrial side of
// the six native junctions. Keep the exact complementary proximal wall
// and a genuine open annulus; never patch the atrial hole with a disk.
function showAtrialOstia(on){
 if(!on&&!atrialOstiaGroup)return;
 if(!atrialOstiaGroup){
   atrialOstiaGroup=group();
   atrialOstia=[4,5,9,10,11,12].map(slot=>makeDetachedCava(slot,true,atrialOstiaGroup));
 }
 atrialOstiaGroup.visible=on;
 if(on)atrialOstia[1].sync();
}
