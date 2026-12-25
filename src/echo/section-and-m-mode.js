// A real section of the deformed meshes, independent of grayscale gain
// or the limited display sector. A cap exists only for a closed contour.
// Inner vessel faces are included, so a section through a lumen is a
// ring rather than an opaque disk. Echo keeps its original sampling path.
const sectionKinds=['wall','aorta','pulmonary','svc','ivc','rpv0','rpv1','lpv0','lpv1'];
const sectionCaps=sectionKinds.map((key,i)=>{
 const g=new T.BufferGeometry(),m=mat((i===1||i>=5?0xe59183:0x83aecb),i?9:8,.16);
 const cap=mesh(g,m,organ,4);cap.visible=false;cap.frustumCulled=false;
 return {key,g,cap,p:[],rest:[],ix:[],graph:null,closed:0,open:0}
});
function sectionGroup(mesh){
 return mesh.wallVolume?0:({0:1,6:1,7:1,8:1,1:2,2:2,3:2,4:3,5:4,9:5,10:6,11:7,12:8})[mesh.slot]??-1
}
const sectionVertices=new Map(),sectionGroups=[];
let sectionVertexCount=0;
function sectionIDs(p){
 const ids=new Uint32Array(p.length/3),origin=1048576;
 for(let j=0;j<p.length;j+=3){
   const x=Math.round(p[j]*1e5)+origin,y=Math.round(p[j+1]*1e5)+origin,z=Math.round(p[j+2]*1e5)+origin;
   let cache=sectionVertices,key;
   if(x>=0&&x<2*origin&&y>=0&&y<2*origin&&z>=0&&z<2*origin){
     // Low IEEE-exact 18+18+17 bit tuple, high bits select a disjoint shard.
     const shard=((x>>>18)<<7)|((y>>>18)<<4)|(z>>>17);
     cache=sectionGroups[shard]??=(new Map());
     key=(x&262143)+262144*(y&262143)+68719476736*(z&131071);
   }else key=Math.round(p[j]*1e5)+','+Math.round(p[j+1]*1e5)+','+Math.round(p[j+2]*1e5);
   let id=cache.get(key);
   if(id===undefined){id=sectionVertexCount++;cache.set(key,id)}
   ids[j/3]=id
 }
 return ids
}
function newSectionGraph(){
 const nodes=[],open=new Map(),edges=new Map(),epsilon=Math.max(.001,beam.scale*.000042);
 const locate=(x,y,a,j,h,t,ids)=>{
   const m=ids[j/3],n=ids[h/3];
   const key=t<1e-9?'v'+m:t>1-1e-9?'v'+n:m<n?m+':'+n:n+':'+m;
   const old=open.get(key);if(old!==undefined)return old;
   const node=new T.Vector2(x,y),id=nodes.length;
   node.rest=[mix(a[j],a[h],t),mix(a[j+1],a[h+1],t),mix(a[j+2],a[h+2],t)];
   nodes.push(node);open.set(key,id);
   return id
 };
 function add(x,y,X,Y,src,j,h,k,f,r,ids){
   if(!ids)return;
   const a=locate(x,y,src,j,h,f,ids),b=locate(X,Y,src,j,k,r,ids);
   if(a===b)return;
   const key=a<b?a+':'+b:b+':'+a;
   if(edges.has(key))edges.delete(key);else edges.set(key,[a,b])
 }
 function loops(){
   const adjacency=Array.from({length:nodes.length},()=>[]),pairs=[...edges.values()];
   pairs.forEach(([a,b],i)=>{adjacency[a].push(i);adjacency[b].push(i)});
   const used=new Uint8Array(pairs.length),out=[];
   let openPaths=0;
   for(let k=0;k<pairs.length;k++){
     if(used[k])continue;
     const [start,next]=pairs[k],ids=[start];
     let prev=start,cur=next,count=pairs.length+1;used[k]=1;
     while(cur!==start&&count-->0){
       ids.push(cur);const a=nodes[prev],b=nodes[cur],vx=b.x-a.x,vy=b.y-a.y;
       let choice=-1,q=-1,max=-Infinity;
       for(const i of adjacency[cur]){
         if(used[i])continue;
         const z=pairs[i],c=z[0]===cur?z[1]:z[0],d=nodes[c],wx=d.x-b.x,wy=d.y-b.y;
         const s=(vx*wx+vy*wy)/(Math.hypot(wx,wy)||1);
         if(s>max){max=s;choice=i;q=c}
       }
       if(choice===-1)break;
       used[choice]=1;prev=cur;cur=q
     }
     if(cur!==start){openPaths++;continue}
     if(ids.length<3)continue;
     const poly=ids.map(i=>nodes[i]),area=Math.abs(T.ShapeUtils.area(poly));
     if(area<=epsilon*epsilon*5)continue;
     const bounds=poly.reduce((a,b)=>[Math.min(a[0],b.x),Math.max(a[1],b.x),Math.min(a[2],b.y),Math.max(a[3],b.y)],[Infinity,-Infinity,Infinity,-Infinity]);
     out.push({poly,area,bounds,parent:null,depth:0})
   }
   return {out:out.sort((a,b)=>b.area-a.area),openPaths}
 }
 return {add,loops}
}
function inSectionPoly(p,s){
 const [a,b,c,d]=s.bounds,poly=s.poly;
 if(p.x<=a||p.x>=b||p.y<=c||p.y>=d)return false;
 let inside=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const a=poly[i],b=poly[j];
   if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside
 }
 return inside
}
function appendSection(shell,poly,holes){
 const ring=[poly,...holes],index0=shell.p.length/3;
 const triangles=T.ShapeUtils.triangulateShape(poly,holes);
 const {o,u,d,n,scale}=beam,p=V();
 for(const loop of ring)for(const q of loop){
   p.copy(o).addScaledVector(u,q.x/scale).addScaledVector(d,q.y/scale);
   shell.p.push(p.x,p.y,p.z);shell.rest.push(...q.rest)
 }
 for(const [a,b,c] of triangles)shell.ix.push(a+index0,b+index0,c+index0)
}
function updateSectionCap(shell){
 const {g,p,rest,ix}=shell,{out,openPaths}=shell.graph.loops();shell.closed=out.length;shell.open=openPaths;
 for(let i=0;i<out.length;i++){
   const s=out[i];
   for(let j=i-1;j>=0;j--)if(inSectionPoly(s.poly[0],out[j])){
     s.parent=out[j];s.depth=out[j].depth+1;break
   }
 }
 for(const a of out)if(a.depth%2===0)appendSection(shell,a.poly,out.filter(b=>b.parent===a).map(b=>b.poly));
 const need=p.length/3,num=ix.length;
 shell.cap.visible=num>0;
 if(!num){g.setDrawRange(0,0);return}
 function ensure(key,len,size,Type){
   const buf=key==='index'?g.index:g.attributes[key];
   if(buf&&buf.array.length>=len)return buf;
   const length=size*2**Math.ceil(Math.log2(Math.max(64,Math.ceil(len/size))));
   const attr=new T.BufferAttribute(new Type(length),size).setUsage(T.DynamicDrawUsage);
   if(key==='index')g.setIndex(attr);else g.setAttribute(key,attr);
   return attr
 }
 // Only the draw-range prefix can be referenced by current triangles.
 function publish(attr,len){
   attr.clearUpdateRanges();attr.addUpdateRange(0,len);attr.needsUpdate=true
 }
 for(const [key,data,size,Type] of [['position',p,3,Float32Array],['capRest',rest,3,Float32Array],['index',ix,1,Uint32Array]]){
   const a=ensure(key,data.length,size,Type);a.array.set(data);publish(a,data.length)
 }
 const a=ensure('normal',p.length,3,Float32Array),normal=beam.n;
 const x=Math.fround(normal.x),y=Math.fround(normal.y),z=Math.fround(normal.z);
 const old=shell.normals;
 const same=old?.attr===a&&Object.is(old.x,x)&&Object.is(old.y,y)&&Object.is(old.z,z);
 const from=same?old.count:0;
 if(need>from){
   for(let i=from;i<need;i++)a.setXYZ(i,x,y,z);
   // Send the complete used prefix if needed: a previous draw may not
   // have consumed the pending buffer updates yet.
   publish(a,need*3);
   if(same)old.count=need;
   else shell.normals={attr:a,x,y,z,count:need}
 }
 g.setDrawRange(0,num);
}
let clippedFrame=null,clippedRevision=-1;
function initSectionFrame(f){
 if(!beam.clip)return false;
 if(clippedFrame?.tm===f.tm&&Math.abs(clippedFrame.t-f.t)<1e-8&&clippedRevision===beam.rev)return false;
 clippedFrame=f;clippedRevision=beam.rev;
 for(const s of sectionCaps){s.p.length=s.rest.length=s.ix.length=0;s.graph=newSectionGraph()}
 return true
}
const locatorView=V(),locatorNormal=V();
function exposeSection(){
 const b=beam,active=b.clip&&b.hit;
 // This is a solid anatomy locator plus a translucent ultrasound fan.
 // Depth writes keep the segmented vessel and wall surfaces from drawing
 // a farther part over the front-facing one.
 fade(anterior,1);for(const m of vesselMats)fade(m,1);
 let facing=0,fadeByView=0;
 if(b.hit){
    // Perspective foreshortening, not the probe's sweep. Curves collapse
    // onto the same screen pixels when the eye grazes the section plane.
    // Fade the 3D overprint only; use the same plane, mask and measurements.
    const eye=organ.worldToLocal(locatorView.copy(camera.position)).sub(b.o);
    facing=eye.dot(b.n);
    const distance=eye.addScaledVector(b.d,-.55*b.D).length();
    fadeByView=range(Math.abs(facing),.08*distance,.17*distance)
 }
 contours3D.material.opacity=(active?.36:.69)*fadeByView;
 contours3D.visible=!!b.hit&&fadeByView>0;
 if(!active){
    clipProbe.value.set(0,0,0,-1);
    for(const s of sectionCaps)s.cap.visible=false;
    // Retrigger if user turns cutaway on at the same time and pose.
    clippedFrame=null;
    fanFill.material.opacity=.085;
    contours3D.material.depthTest=false;
    return
 }
 // Select the near side when opening the cut, but don't let orbiting
 // the camera exchange the two anatomical halves. The button can flip it.
 if(!b.clipSide)b.clipSide=facing<0?-1:1;
 const n=locatorNormal.copy(b.n).multiplyScalar(b.clipSide);
 clipProbe.value.set(n.x,n.y,n.z,-n.dot(b.o)-.0011);
 fanFill.material.opacity=.055;
 contours3D.material.depthTest=true;
}
// Extra volumes are meshes in the same organ group. They extend the original
// model beyond the cardiac base for the caval, abdominal and suprasternal windows.
const extraGroup=group();extraGroup.visible=false;
const ivcContextLining=group();ivcContextLining.visible=false;
// Continue the actual authored descending-aorta cut rings, not the obsolete
// centreline endpoint. Only the ultrasound context replaces the native end rim.
const aorticContextLining=group();
aorticContextLining.removeFromParent();
function makeAorticContinuation(path,distal){
 const [packed,n,normal,faces]=openArterialRims[0];
 const ids=decode(packed,Uint16Array),fn=decode(normal,Int8Array);
 const axis=V(fn[0],fn[1],fn[2]).normalize(),R=26;
 const donors=[major.children[0],majorIn.children.find(o=>o.userData.arterialWall&&o.userData.vesselSlot===0)];
 const shells=donors.map((o,i)=>{
   const source=ids.subarray(i?n:0,i?ids.length:n),a=o.geometry.attributes;
   return {source,a,ring:Array.from(source,j=>V().fromBufferAttribute(a.position,j))}
 });
 const center=shells[0].ring.reduce((sum,p)=>sum.add(p),V()).multiplyScalar(1/n);
 const c=curve([center,center.clone().addScaledVector(axis,.25),...path.slice(1).map(vec)]),rot=new T.Quaternion();
 const radius=shells[0].ring.reduce((sum,p)=>sum+p.distanceTo(center),0)/n;
 const averageRadius=distal/radius;
 const verts=shells.map(()=>[]);
 for(let j=0;j<=R;j++){
   const t=j/R,m=j===0?center:c.getPointAt(t);
   if(j)rot.setFromUnitVectors(axis,c.getTangentAt(t).normalize());
   for(let k=0;k<2;k++)for(const q of shells[k].ring){
     const p=j?q.clone().sub(center).applyQuaternion(rot).multiplyScalar(mix(1,averageRadius,t)).add(m):q;
     verts[k].push(p.x,p.y,p.z)
   }
 }
 const meshes=shells.map(({source,a,ring},side)=>{
   const d=ring.length,p=verts[side],indices=[];
   const v=V(...p.slice(0,3)),u=V(...p.slice(3,6)),q=V(...p.slice(d*3,d*3+3));
   const outward=V().fromBufferAttribute(a.normal,source[0]);
   const flip=u.sub(v).cross(q.sub(v)).dot(outward)<0;
   for(let j=0;j<R;j++)for(let k=0;k<d;k++){
     const a=j*d+k,b=j*d+(k+1)%d,c=a+d,e=b+d;
     if(flip)indices.push(a,c,b,b,c,e);else indices.push(a,b,c,b,e,c)
   }
   const g=bindGeo(arrays(p,indices));
   const own=g.attributes;
   for(const key of ['vmorph','amorph','normal'])for(let k=0;k<d;k++){
     const from=a[key];own[key].setXYZ(k,from.getX(source[k]),from.getY(source[k]),from.getZ(source[k]))
   }
   const ob=mesh(g,side?deepBlood:artery,side?aorticContextLining:extraGroup,side?1:3);
   ob.userData.arterialWall=true;if(!side)ob.userData.echo='AbAo';setTag(ob,61);
   return ob
 });
 const p=[],v=[],a=[];
 for(const ob of meshes){
   const attrs=ob.geometry.attributes;
   for(const [key,out] of [['position',p],['vmorph',v],['amorph',a]]){
     const x=attrs[key].array,chunk=x.length/(R+1);
     out.push(...x.subarray(x.length-chunk))
   }
 }
 const g=arrays(p,Array.from(decode(faces,Uint16Array)));
 g.setAttribute('vmorph',new T.BufferAttribute(new Float32Array(v),3));
 g.setAttribute('amorph',new T.BufferAttribute(new Float32Array(a),3));
 const rim=mesh(g,lipRed,aorticContextLining,2);
 rim.userData.arterialWall=true;setTag(rim,61);
}
const extended=[
 ['AbAo',[[1.27,-.84,-1.65],[1.11,-1.86,-1.70],[.96,-2.82,-1.76],[.71,-4.33,-1.74]],.35,.256,artery,61],
 ['IVC',[[-2.15,-1.62,-1.13],[-2.03,-2.27,-1.26],[-1.67,-3.11,-1.38],[-1.22,-4.28,-1.43]],.403,.31,vena,15],
 ['HV',[[-2.12,-1.11,-.92],[-2.11,-1.48,-.47],[-2.01,-2.10,.12],[-2.00,-2.71,.37]],.17,.096,vena,62],
 ['HV',[[-2.12,-1.2,-.98],[-2.56,-1.56,-.58],[-2.97,-2.16,-.12]],.156,.087,vena,62],
 ['LBCV',[[-1.98,3.38,-.2],[-1.28,3.53,.12],[-.38,3.63,.26],[.65,3.83,.34],[1.58,4.22,.29]],.238,.185,vena,63],
 ['RBCV',[[-1.98,3.38,-.2],[-2.17,3.77,-.18],[-2.73,4.11,-.17]],.275,.20,vena,64],
 ['CT',[[1.08,-2.06,-1.69],[1.11,-2.04,-1.28],[1.08,-2.06,-.95]],.106,.093,artery,65],
 ['SMA',[[1.01,-2.57,-1.65],[1.04,-2.74,-1.21],[1.02,-3.07,-1.07]],.095,.079,artery,66]
];
for(const [id,path,r,r2,m,tag] of extended){
 if(id==='AbAo'){makeAorticContinuation(path,r2);continue}
 if(id==='IVC'){makeIVCContinuation(path,r2,extraGroup,ivcContextLining);continue}
 const ob=tube(path,r,m,extraGroup,{n:26,w:20,end:r2});ob.userData.echo=id;setTag(ob,tag)
}
extraGroup.add(aorticContextLining);
const cutMeshes=[],rowHits=Array.from({length:456},()=>[]),drawing=new Map();
const vesselNames=['Ao','PA','RPA','LPA','SVC','IVC','BCT','LCCA','LSA','RLPV','RUPV','LLPV','LUPV'];
const extraTags={Ao:24,Arch:16,AAo:16,DAo:17,RA:1,LA:2,RV:3,LV:4,TV:10,PV:11,MV:12,AV:13};
function makeCutMesh(obj,kind,id='',slot=-1){
 const g=obj.geometry,attrs=g.attributes,p=attrs.position.array,v=attrs.vmorph?.array,a=attrs.amorph?.array,
   count=attrs.position.count,ind=g.index?.array||Uint32Array.from({length:count},(_,i)=>i),
   morph=v?new Float32Array(count*4):null,which=kind===0?new Uint8Array(count):null,
   tags=attrs.detail?.array,tag=attrs.part?.array[0]||0;
 // Vertex shader weights are time-independent, so compute them once.
 if(v)for(let i=0,h=0,j=0;i<count;i++,j+=3,h+=4){
   const x=p[j],y=p[j+1],z=p[j+2];
   morph[h]=range(x+.30*Math.min(0,y),-.095,.355);
   morph[h+1]=range(x,-.47,.47);
   const k=.034*clamp(-y*.38)*clamp(Math.hypot(v[j],v[j+1],v[j+2])*14);
   morph[h+2]=(z-.07)*k;morph[h+3]=(-x+.18-.31*y)*k;
   // Label the blood-facing part of the same anatomical partition used by AP sampling.
   if(which&&tags[j]+tags[j+1]>130)which[i]=g.userData.myocardialChambers[i];
 }
 const wallVolume=kind===0||!!(obj.userData.ostialWall||obj.userData.arterialWall);
 const sectionId=wallVolume||kind===1&&slot>=0?sectionIDs(p):null;
 return {g,p,v,a,ind,kind,id,tag,which,morph,count,slot,sectionId,wallVolume,q:new Float32Array(p.length)}
}
let cutMeshRevision=0;
function addCutMesh(obj,kind,id='',slot=cutMeshes.length){
 cutMeshes[slot]=makeCutMesh(obj,kind,id,kind===1&&obj.parent===major?slot-2:-1);
 cutMeshRevision++
}
addCutMesh(backWall,0);addCutMesh(frontWall,0);
major.children.forEach((o,i)=>addCutMesh(o,1,vesselNames[i]));
for(const o of extraGroup.children)if(o.geometry)addCutMesh(o,1,o.userData.echo);
for(const o of sub.children)addCutMesh(o,o.geometry.attributes.part?3:4);
for(const o of cavityG.children)addCutMesh(o,o.material===rope?4:2,keys[o.geometry.attributes.part.array[0]-10].toUpperCase());
coron.children.forEach((o,i)=>{if(i<8||i===10)addCutMesh(o,5,['LAD','LCx','RCA','','','CS','',''][i]||'')});
// Each atrium and its joined veins form one closed volume for both
// ray parity and the real 3D cap. The IVC's end ring is replaced by the
// continuous abdominal extension only while the ultrasound view is open.
for(const {bore,rim,slot} of venousJoins.values()){
 addCutMesh(bore,1);
 if(slot!==5)addCutMesh(rim,1)
}
for(const o of ivcContextLining.children)addCutMesh(o,1);
for(const o of aorticContextLining.children)addCutMesh(o,1);
for(const o of majorIn.children)if(o.userData.arterialWall){
 // The red rim batch starts with slot 0. Remove only its old terminal
 // annulus from the ultrasound scan; every other render/section keeps it.
 if(o.userData.arterialRimBatch&&o.geometry.attributes.part.array[0]===16){
   const g=new T.BufferGeometry();
   for(const [key,a] of Object.entries(o.geometry.attributes))g.setAttribute(key,a);
   g.setIndex(new T.BufferAttribute(o.geometry.index.array.subarray(decode(openArterialRims[0][3],Uint16Array).length),1));
   addCutMesh({geometry:g,userData:o.userData},1)
 }else addCutMesh(o,1)
}
const cutCapVessels=majorIn.children.filter(o=>!o.userData.ostialWall&&!o.userData.arterialWall).map(o=>{
 const slot=o.userData.vesselSlot??-1;
 return makeCutMesh(o,1,'',slot)
});

// Wall and vessel topology is complete. Only numeric IDs are used from
// here on; coronary dominance swaps do not participate in cap welding.
sectionVertices.clear();sectionGroups.length=0;sectionVertexCount=0;
const branchVars=[],seamA=V(),seamB=V();
function breatheVein(obj){
 const g=obj.geometry,p=g.attributes.position,copy=p.array.slice();
 const centres=g.userData.venousCentres;
 if(centres){
   const deltas=new Float32Array(copy.length),join=g.attributes.ostialVein.array;
   for(let i=0,j=0;i<p.count;i++,j+=3){
     const entrance=g.userData.ostialRoots&&i<g.userData.ostialRoots.length;
     const factor=entrance?0:range(-centres[j+1],-.04,.86)*range(join[i]/255,0,.88);
     deltas[j]=.20*factor*(centres[j]-copy[j]);
     deltas[j+1]=.18*factor*(centres[j+1]-copy[j+1]);
     deltas[j+2]=.48*factor*(centres[j+2]-copy[j+2])
   }
   branchVars.push({g,p,copy,deltas,w:0});return
 }
 const w=(obj.parent===extraGroup?20:32)+1,squeeze=new Float64Array(Math.ceil(p.count/w));
 const deltas=new Float64Array(copy.length),mid=V(),point=V();
 for(let i=0;i<p.count;i+=w){
   mid.set(0,0,0);
   for(let j=0;j<w-1;j++)mid.add(point.fromBufferAttribute(p,i+j));
   mid.multiplyScalar(1/(w-1));
   // Preserve the original centroids' Float32 rounding, before their
   // subtraction from each Float32 rest vertex (a JS double operation).
   const x=Math.fround(mid.x),y=Math.fround(mid.y),z=Math.fround(mid.z);
   squeeze[i/w]=range(-y,-.04,.86);
   for(let j=0;j<w;j++){
     const k=(i+j)*3;
     deltas[k]=x-copy[k];deltas[k+1]=y-copy[k+1];deltas[k+2]=z-copy[k+2]
   }
 }
 branchVars.push({g,p,copy,deltas,squeeze,w})
}
breatheVein(major.children[5]);breatheVein(extraGroup.children[1]);
for(const o of ivcContextLining.children)breatheVein(o);
for(const o of majorIn.children)if(o.userData.vesselSlot===5)breatheVein(o);
const ivcNormalWelds=[
 [venousJoins.get(5).outer.geometry,extraGroup.children[1].geometry],
 [venousJoins.get(5).bore.geometry,ivcContextLining.children[0].geometry],
];
function adjustRespiration(f){
 const phase=respPhase(f);
 const depth=f.tm.breath?Math.pow(Math.sin(Math.PI*(phase<.42?phase/.84:.5+(phase-.42)/1.16)),2):0;
 if(beam.resp===depth)return;
 beam.resp=depth;
 for(const {g,p,copy,deltas,squeeze,w} of branchVars){
   const buf=p.array;
   if(!w){
     for(let j=0;j<buf.length;j++)buf[j]=copy[j]+depth*deltas[j];
     p.needsUpdate=true;dynamicNormals(g);
     restoreVenousNormals(g);
     continue
   }
   for(let i=0;i<p.count;i+=w){
     const reduction=depth*squeeze[i/w],x=.20*reduction,y=.18*reduction,z=.48*reduction;
     for(let j=i*3,end=Math.min(i+w,p.count)*3;j<end;j+=3){
       buf[j]=copy[j]+deltas[j]*x;
       buf[j+1]=copy[j+1]+deltas[j+1]*y;
       buf[j+2]=copy[j+2]+deltas[j+2]*z
     }
   }
   p.needsUpdate=true;
   if(g.index&&g.attributes.normal?.array instanceof Float32Array)dynamicNormals(g);
   else g.computeVertexNormals();
   const normals=g.attributes.normal;
   for(let i=0;i<p.count;i+=w){
     const j=i+w-1,n=seamA.fromBufferAttribute(normals,i).add(seamB.fromBufferAttribute(normals,j)).normalize();
     normals.setXYZ(i,n.x,n.y,n.z);normals.setXYZ(j,n.x,n.y,n.z)
   }
 }
 // The extension and main IVC share the same posed rim, including its
 // normal. Update after both dynamic normal accumulators have finished.
 for(const [donor,extension] of ivcNormalWelds){
   const n=extension.attributes.normal,x=donor.attributes.normal.array,k=x.length-96;
   for(let i=0;i<96;i++)n.array[i]=x[k+i];
   n.needsUpdate=true
 }
 syncDetachedCava()
}
// Conservative plane broad phase. Each vertex's signed distance is
//   dot(p-o,n) + (V-T)*ve + A*at + T*tone,
// where V,A,T are its ventricular, atrial and twist displacement along n.
// All three interpolation weights in the pose are convex combinations.
// For ve,at,tone in [-.5,1.5] this gives the centre/radius below. A triangle
// is excluded ONLY when all three vertices stay strictly on the same side.
// Keep original triangle order, Float32 projections, and intersection math.
// A moving source buffer, unusual pose or missing plan uses the full path.
const sliceWork={rev:-1,cursor:0,next:0,side:new Uint8Array(0)};
function prepareSliceChunk(includeCaps){
 const w=sliceWork,{o,n,rev}=beam;
 if(w.rev!==rev){w.rev=rev;w.cursor=w.next=0}
 const end=cutMeshes.length+(includeCaps?cutCapVessels.length:0);
 let budget=8192;
 while(w.cursor<end&&budget>0){
   const m=w.cursor<cutMeshes.length?cutMeshes[w.cursor]:cutCapVessels[w.cursor-cutMeshes.length];
   // Dominance changes can replace a coronary mesh in the middle of a chunk.
   if(w.mesh!==m){w.mesh=m;w.next=0}
   if(!m.v||m.g.attributes.position.version!==0){w.cursor++;w.next=0;continue}
   const {ind,p,v,a,morph,count}=m;
   const plan=m.plan??={rev:-1,vertices:new ind.constructor(count),ix:new ind.constructor(ind.length),nv:0,ni:0};
   if(w.next===0){
     plan.nv=plan.ni=0;
     if(w.side.length<count)w.side=new Uint8Array(count)
   }
   const mask=w.side;
   if(w.next<count){
     const stop=Math.min(count,w.next+budget);
     for(let i=w.next;i<stop;i++){
       const j=i*3,k=i*4;
       const V=v[j]*n.x+v[j+1]*n.y+v[j+2]*n.z;
       const A=a[j]*n.x+a[j+1]*n.y+a[j+2]*n.z;
       const T=morph[k+2]*n.x+morph[k+3]*n.z;
       const centre=(p[j]-o.x)*n.x+(p[j+1]-o.y)*n.y+(p[j+2]-o.z)*n.z+.5*(V+A);
       const radius=Math.abs(V-T)+Math.abs(A)+Math.abs(T)+1e-7;
       mask[i]=centre>radius?1:centre< -radius?2:3
     }
     budget-=stop-w.next;w.next=stop;
     if(w.next<count)break
   }
   const start=w.next-count,stop=Math.min(ind.length,start+budget*6);
   let {ni,nv,ix,vertices}=plan;
   for(let k=start;k<stop;k+=3){
     const i=ind[k],j=ind[k+1],h=ind[k+2];
     if(((mask[i]|mask[j]|mask[h])&3)!==3)continue;
     ix[ni++]=i;ix[ni++]=j;ix[ni++]=h;
     if(!(mask[i]&4)){mask[i]|=4;vertices[nv++]=i}
     if(!(mask[j]&4)){mask[j]|=4;vertices[nv++]=j}
     if(!(mask[h]&4)){mask[h]|=4;vertices[nv++]=h}
   }
   plan.ni=ni;plan.nv=nv;budget-=Math.ceil((stop-start)/6);
   if(stop<ind.length){w.next=count+stop;break}
   plan.rev=rev;w.next=0;w.cursor++
 }
 return w.cursor>=end
}
function slicePlan(mesh){
 const plan=mesh.plan;
 if(plan?.rev!==beam.rev||mesh.g.attributes.position.version!==0)return null;
 const s=shapeU.value,t=toneU.value;
 return Math.min(s.x,s.y,s.z,s.w,t.x,t.y)>=-.5&&Math.max(s.x,s.y,s.z,s.w,t.x,t.y)<=1.5?plan:null
}
// q is the actual, fully deformed vertex in beam coordinates (lateral pixel,
// axial pixel, signed distance). Dynamic leaflet positions already include motion.
function sliceProject(mesh,plan=null){
 const {p,v,a,q,morph,count}=mesh,{u,d,n,o,scale}=beam,s=shapeU.value,t=toneU.value;
 let lo=1e9,hi=-1e9;
 const size=plan?plan.nv:count;
 for(let cursor=0;cursor<size;cursor++){
   const i=plan?plan.vertices[cursor]:cursor,j=3*i,k=4*i;
   let x=p[j]-o.x,y=p[j+1]-o.y,z=p[j+2]-o.z;
   if(v){
     const w=morph[k],ve=s.x+(s.y-s.x)*w,at=s.z+(s.w-s.z)*morph[k+1],tw=t.x+(t.y-t.x)*w-ve;
     x+=v[j]*ve+a[j]*at+morph[k+2]*tw;
     y+=v[j+1]*ve+a[j+1]*at;
     z+=v[j+2]*ve+a[j+2]*at+morph[k+3]*tw
   }
   q[j]=(x*u.x+y*u.y+z*u.z)*scale;
   q[j+1]=(x*d.x+y*d.y+z*d.z)*scale;
   const side=q[j+2]=x*n.x+y*n.y+z*n.z;
   if(side>hi)hi=side;if(side<lo)lo=side
 }
 return hi>=0&&lo<0
}
const chamberCode=['','RA','LA','RV','LV'],outlinePool=new Map();
function addOutline(id,tag,x,y,xx,yy){
 if(!id)return;
 let a=drawing.get(id);
 if(!a){
   a=outlinePool.get(id);
   if(!a){
     a={points:[],used:0,path:null,tag:0,sx:0,sy:0,weight:0,w:0};
     outlinePool.set(id,a)
   }
   a.used=0;a.path=null;a.tag=extraTags[id]||tag;
   a.sx=a.sy=a.weight=0;a.w=tag>=10&&tag<=13?5.7:4.5;
   drawing.set(id,a)
 }
 const weight=Math.hypot(x-xx,y-yy);
 a.sx+=(x+xx)*.5*weight;a.sy+=(y+yy)*.5*weight;a.weight+=weight;
 const q=a.points,j=a.used;
 q[j]=x;q[j+1]=y;q[j+2]=xx;q[j+3]=yy;a.used+=4
}
// Label buttons, centroids and 3D picks don't need a Canvas path. Emit
// the identical subpaths only when the selected label is highlighted.
function outlinePath(a){
 if(a.path)return a.path;
 const path=new Path2D(),q=a.points;
 for(let j=0;j<a.used;j+=4){path.moveTo(q[j],q[j+1]);path.lineTo(q[j+2],q[j+3])}
 return a.path=path
}
let sectionUsed=0;
const lineArray=contours.attributes.position.array;
// Clip segments against the two lateral edges and near/far sector limits.
// The same clipped segments feed the overlay on the three-dimensional fan.
function sceneLine(x,y,xx,yy,kind){
 const dx=xx-x,dy=yy-y,tan=Math.tan(.792);
 let l=0,h=1;
 for(let side=-1;side<=1;side+=2){
   const a=y*tan+side*x,b=yy*tan+side*xx;
   if(a<0&&b<0)return false;
   if(a<0)l=Math.max(l,a/(a-b));
   if(b<0)h=Math.min(h,a/(a-b))
 }
 const qa=dx*dx+dy*dy,qb=x*dx+y*dy,qc=x*x+y*y-455*455;
 if(qa<1e-10)return false;
 if(qc>0||xx*xx+yy*yy>455*455){
   const det=qb*qb-qa*qc;if(det<0)return false;
   const root=Math.sqrt(det);l=Math.max(l,(-qb-root)/qa);h=Math.min(h,(-qb+root)/qa)
 }
 if(l>=h)return false;
 const u=x+l*dx,v=y+l*dy,U=x+h*dx,W=y+h*dy;
 if(Math.max(u*u+v*v,U*U+W*W)<18*18)return false;
 if(sectionUsed+6<=lineArray.length&&kind!==4&&kind!==5){
   lineArray[sectionUsed++]=u/455;lineArray[sectionUsed++]=v/455;lineArray[sectionUsed++]=0;
   lineArray[sectionUsed++]=U/455;lineArray[sectionUsed++]=W/455;lineArray[sectionUsed++]=0
 }
 return true
}
function intersectSurface(mesh,paths,cap=false){
 const plan=slicePlan(mesh);
 if(plan?.ni===0||!sliceProject(mesh,plan))return;
 const {q,kind,which,tag,id,p}=mesh,path=paths?.[kind];
 const ind=plan?plan.ix:mesh.ind,end=plan?plan.ni:ind.length;
 const family=cap?sectionGroup(mesh):-1;
 const graph=family<0?null:sectionCaps[family].graph;
 for(let k=0;k<end;k+=3){
   let i=ind[k]*3,j=ind[k+1]*3,h=ind[k+2]*3;
   const s=q[i+2]<0,b=q[j+2]<0,c=q[h+2]<0;
   if(s===b&&b===c)continue;
   // Index i is on the unique side, so the two intersections are on ij and ih.
   if(s===b){let a=i;i=h;h=a}else if(s===c){let a=i;i=j;j=a}
   const z=q[i+2],f=z/(z-q[j+2]),r=z/(z-q[h+2]);
   const x=mix(q[i],q[j],f),y=mix(q[i+1],q[j+1],f),xx=mix(q[i],q[h],r),yy=mix(q[i+1],q[h+1],r);
   if(graph)graph.add(x,y,xx,yy,p,i,j,h,f,r,mesh.sectionId);
  if(!path)continue;
  // Collect the entire wall before sector clipping. Parity fills myocardium,
   // leaving open lumen even when its outer wall is outside the field.
   if(mesh.wallVolume&&yy!==y){
     const end=Math.min(456,Math.ceil(Math.max(y,yy)-.5)),slope=(xx-x)/(yy-y);
     for(let row=Math.max(0,Math.ceil(Math.min(y,yy)-.5));row<end;row++)rowHits[row].push(x+(row+.5-y)*slope)
   }
   if(!sceneLine(x,y,xx,yy,kind))continue;
   path.moveTo(x,y);path.lineTo(xx,yy);
   if(!kind){
     const part=which[i/3]||which[j/3]||which[h/3];
     if(part)addOutline(chamberCode[part],part,x,y,xx,yy)
   }else if(id){
     const label=id==='Ao'?(p[i+1]>2.53?'Arch':p[i]>.98?'DAo':p[i+1]>1.34?'AAo':'Ao'):id;
     addOutline(label,tag,x,y,xx,yy)
   }
 }
}
function fillSlices(g){
 const body=new Path2D();let prior=null;
 for(let i=0;i<456;i++){
   let a=rowHits[i];a.sort((a,b)=>a-b);
   // The anterior and posterior mesh halves were simplified separately.
   // Bridge subpixel seam gaps with the last complete scanline.
   if(a.length%2)a=prior||[];else prior=a;
   for(let j=0;j+1<a.length;j+=2){
      const left=Math.max(a[j],-330),right=Math.min(a[j+1],330);
      if(right>left)body.rect(left,i,right-left,1)
   }
 }
 g.fillStyle='#898989';g.fill(body)
}
const flowTracks=streams.filter(s=>s.parent===flow&&(s.route==='fill'||s.route==='eject'||s.route==='return'))
 .map(s=>{
   // The prior IVC polyline predated the welded ostium. Its Doppler
   // display could cross the actual living tube during inspiration.
   const path=s.opt.ivc&&s.opt.visualPath?s.opt.visualPath:s.path;
   return {...s,line3:Array.from({length:65},(_,i)=>path.getPointAt(i/64).toArray())}
 });
// Place each PW gate on the corresponding *same* polyline segment as
// color flow. Rest coordinates only choose a material point once; all
// positions, local tangents and ray directions are then time dependent.
const pwStations=[[.48,.28,.03],[1.18,.08,-.02],[-1.19,-.13,.12],[-.41,.56,.69]].map((ref,i)=>{
 const fill=i===1||i===2,left=i<2;
 const track=flowTracks.find(s=>s.route===(fill?'fill':'eject')&&s.type===+left&&(left?s.opt.left:s.opt.right));
 const target=vec(ref);
 let best=null;
 for(let j=1;j<track.line3.length;j++){
   const a=vec(track.line3[j-1]),b=vec(track.line3[j]),d=b.clone().sub(a);
   const k=clamp(target.clone().sub(a).dot(d)/(d.lengthSq()||1));
   const dist=a.addScaledVector(d,k).distanceToSquared(target);
   if(!best||dist<best.dist)best={track,j,k,dist}
 }
 return best
});
// Prepare only rest-space coefficients. Reuse the exact valve/probe kernel
// for Doppler tracks, at each sampled shape and tension (never a frozen angle).
function bindFlowPoints({line3,opt}){
 const basis=new Float64Array(line3.length*deformationStride);
 line3.forEach(([x,y,z],i)=>restDeformation(basis,i*deformationStride,x,y,z,opt.right||0,opt.left||0));
 return basis
}
const pulseVectors={a:V(),b:V(),p:V(),local:V(),direction:V(),ray:V()};
function projectedAxis(a,b,p){
 const {direction,ray}=pulseVectors;
 direction.copy(b).sub(a).normalize();ray.copy(beam.o).sub(p).normalize();
 return clamp(direction.dot(ray),-1,1)
}
// Finite aperture matches the drawn sample gate in scan pixels. A mixed
// shadow/clear sample volume is not a valid velocity measurement. Nine points
// are a conservative teaching approximation, not an RF aperture model.
function acousticGateQuality(x,y,halfDepth,halfWidth){
 if(!acousticWindow.enabled)return 1;
 const r=Math.hypot(x,y);if(!r)return 0;
 const a=x/r,b=y/r;
 let q=1;
 for(const j of [-halfDepth,0,halfDepth])for(const i of [-halfWidth,0,halfWidth]){
   q=Math.min(q,acousticQuality(x+j*a+i*b,y+j*b-i*a));
   if(!q)return 0
 }
 return q
}
function gateAt(i,shape=shapeU.value,tone=toneU.value){
 const {track,j,k}=pwStations[i],val=valves[[3,2,0,1][i]];
 const bound=track.bound??=bindFlowPoints(track);
 const {a,b,p,local}=pulseVectors;
 applyDeformation(bound,(j-1)*deformationStride,shape,tone,a);
 applyDeformation(bound,j*deformationStride,shape,tone,b);
 p.copy(a).lerp(b,k);local.copy(p).sub(beam.o);
 const x=local.dot(beam.u)*beam.scale,y=local.dot(beam.d)*beam.scale,n=local.dot(beam.n);
 const cos=projectedAxis(a,b,p);
 const valid=Math.abs(n)<val.r*.82&&inSector(x,y,5)&&Math.abs(cos)>.17;
 const point=valid?[x,y]:null;
 // Geometric availability stays separate from acoustic availability so a user
 // may deliberately select a shadowed gate and move the probe to recover it.
 return acousticWindow.enabled?{point,cos,quality:point?acousticGateQuality(x,y,6,10):0}:{point,cos}
}
// Use the same source volumes and activation as frame()/updatePose() for
// every sample. Never reuse the current cursor's angle for an entire sweep.
function recordedGate(m,i,gate){
 const d=m.data,u=m.tension;
 const kV=populationExample(m.adultVariant)?.volume??1;
 const shape={x:clamp((137-d.vrv[i]/kV)/77,-.26,1.26),y:clamp((134-d.vlv[i]/kV)/78,-.26,1.26),
    z:.74*u[0][i]+.26*clamp((55-d.vra[i]/kV)/28,-.42,1.4),
    w:.74*u[1][i]+.26*clamp((59-d.vla[i]/kV)/30,-.42,1.4)};
 return gateAt(gate,shape,{x:u[3][i],y:u[2][i]})
}
function sampleProbes(){
 const gates=pwStations.map((_,i)=>gateAt(i));
 us.points=gates.map(g=>g.point);us.cosines=gates.map(g=>g.cos);
 us.gatePoint=us.points[us.gate];us.projection=us.cosines[us.gate];
 us.gateQuality=acousticWindow.enabled?gates[us.gate].quality:1;

 const key=us.points.map(x=>+!!x).join('')+us.gate+us.wave+beam.custom+us.slice;
 if(beam.lastGates!==key){
   beam.lastGates=key;
   all('[data-gate]').forEach((btn,i)=>{
     btn.disabled=us.wave===0&&!us.points[i];
     btn.title=btn.disabled?'取样门在扇面外或偏角过大':gateTitles[i]
   })
 }
}
function venousSignal(f,type){
 const q=f.p[type?'rp':'rs'];
 // The branches share one venous return rate, so only direction and
 // a relative display intensity are represented, not branch velocities.
 return Math.sign(q)*clamp(.46*Math.sqrt(Math.abs(q)/100))
}
function flowSection(f,g){
 if(!us.color)return false;
 let hasJet=false;
 const limit=colorNyquistLimit();
 // Slice the flow tubes, projecting each tangent on the local diverging ray.
 // A transverse component alone does not give a signed Doppler signal.
 for(const track of flowTracks){
    const {route,type,opt,line3}=track;
    const fill=route==='fill',venous=route==='return';
    const gate=fill?(type?1:2):(type?0:3),flowId=probeKeys[gate];
     // No calibrated area for venous and distal branch displays.
     if(limit&&(venous||!(opt.left||opt.right)))continue;
     const speed=venous?venousSignal(f,type):limit?f.p[flowId]/sampleArea(gate):clamp(f.p[flowId]/(sampleArea(gate)*90));
    if(!speed)continue;
    const width=fill?.303:venous?.148:(opt.left||opt.right) ? .223 : .16;
    const bound=track.bound??=bindFlowPoints(track),{a,b,local}=pulseVectors;
    let prev=null;
    for(let i=0;i<line3.length;i++){
      const p=applyDeformation(bound,i*deformationStride,shapeU.value,toneU.value,i%2?a:b);
      local.copy(p).sub(beam.o);
      const x=local.dot(beam.u)*beam.scale,y=local.dot(beam.d)*beam.scale,n=local.dot(beam.n),d=Math.abs(n);
      if(prev&&d<width&&inSector(x,y)){
        const ax=limit?foldDoppler(speed*projectedAxis(prev,p,p),limit):projectedAxis(prev,p,p)*Math.sign(speed);
        const amp=limit?Math.abs(ax)/limit:clamp(Math.abs(speed*ax)*1.35),sz=Math.sqrt(width*width-n*n)*beam.scale*(.44+.56*range(Math.min(i,64-i),0,16));
        if(amp>.045&&sz>.35){
          const opacity=Math.round(amp*255);
          g.fillStyle=ax>0?'rgb('+opacity+',0,0)':'rgb(0,0,'+opacity+')';
          g.beginPath();g.arc(x,y,sz,0,TAU);g.fill();hasJet=true
        }
      }
      prev=p
    }
 }
 return hasJet
}
// Keep the common views legible. Filtering concerns annotations only.
const coreLabels={
 a4:'RA LA RV LV TV MV RPA LUPV LLPV RUPV RLPV',a5:'RA LA RV LV TV MV AV Ao',
 a2:'LA LV MV DAo',a3:'RV LA LV MV AV AAo',plax:'RV LA LV MV AV AAo DAo',asc:'RV LA LV AV Ao AAo Arch',
 pm:'RV LV',avx:'RA LA AV PV PA TV RV DAo',
 mvx:'MV LV RV TV',apex:'LV RV',arch:'Arch DAo AAo BCT LCCA LSA RPA',
 ivc:'RA IVC HV',ivcx:'IVC AbAo HV',abd:'AbAo CT SMA',lat:'RA IVC HV',
 pab:'PA LPA RPA Ao AAo',co:'Ao RCA LAD LCx PA',cs:'CS RV LV LA RA',
 svc:'SVC RBCV LBCV',crab:'LA RUPV RLPV LUPV LLPV RPA',
 smv:'MV LV RV',spm:'LV RV',sap:'LV RV',ssax:'RPA Arch LBCV SVC'
};
function identifySlice(){
 us.areas={};
 const occupied=[],zoom=Math.min($('sector').clientWidth/660,$('sector').clientHeight/466)||.68;
 let keys=['RA','LA','RV','LV','MV','TV','AV','PV','IVC','SVC','Arch','DAo','Ao','AAo','PA','RPA','LPA','HV','LBCV','RBCV','BCT','LCCA','LSA','AbAo','LUPV','LLPV','RUPV','RLPV','SMA','CT','CS','RCA','LAD','LCx'];
 if(!beam.custom&&coreLabels[us.slice])keys=keys.filter(k=>coreLabels[us.slice].split(' ').includes(k));
 // The dedicated coronary plane prioritizes its actually intersected
 // coronary traces, rather than spending those label positions on Ao/PA.
 if(us.slice==='co'&&!beam.custom)keys=['RCA','LAD','LCx','Ao','PA'];
 if(us.pick)keys=[us.pick,...keys.filter(a=>a!==us.pick)];
 for(const id of keys){
   const a=drawing.get(id);if(!a)continue;
   const valve=a.tag>=10&&a.tag<=13,heart=a.tag<=4;
   if(a.weight<(valve?7:heart?86:25))continue;
   a.x=a.sx/a.weight;a.y=a.sy/a.weight;
   if(!inSector(a.x,a.y,5))continue;
   const collides=(x,y)=>occupied.some(b=>Math.abs(y-b.ly)*zoom<17&&Math.abs(x-b.lx)*zoom<(id.length+b.id.length)*3.5+10);
   a.lx=a.x;a.ly=a.y;
   if(valve){
     let dir=a.x>=0?1:-1;
     let adjusted=false;
     for(const [dx,dy] of [[24*dir,-5],[24*dir,10],[-24*dir,1],[14*dir,-22],[0,22]]){
       const x=a.x+dx/zoom,y=a.y+dy/zoom;
       if(collides(x,y)||Math.abs(x)>308||y<19||y>440)continue;
       a.lx=x;a.ly=y;adjusted=true;break
     }
     if(!adjusted&&collides(a.x,a.y))continue
   }else if(collides(a.x,a.y))continue;
   if(!valve&&!heart&&occupied.length>7)continue;
   occupied.push({lx:a.lx,ly:a.ly,id});us.areas[id]=a
 }
}
// Fresh beat/phase, beam or source means fresh authoring. Exact equality only:
// no temporal or angle rounding, even at very slow playback.
function sameBeamPose(mask){
 return mask.beam===beam.rev&&mask.rv===shapeU.value.x&&mask.lv===shapeU.value.y&&
   mask.ra===shapeU.value.z&&mask.la===shapeU.value.w&&mask.rvTone===toneU.value.x&&mask.lvTone===toneU.value.y
}
function rememberSource(mask,ctx){
 mask.ctx=ctx;mask.w=ctx.canvas.width;mask.h=ctx.canvas.height
}
function rememberBeamPose(mask){
 const s=shapeU.value,u=toneU.value;
 mask.beam=beam.rev;
 mask.rv=s.x;mask.lv=s.y;mask.ra=s.z;mask.la=s.w;
 mask.rvTone=u.x;mask.lvTone=u.y
}
function clearMaskSource(g,colour){
 g.setTransform(1,0,0,1,330,0);g.lineJoin=g.lineCap='round';
 g.fillStyle=colour;g.fillRect(-330,0,660,466)
}
function paintColorMask(f){
 const c=us.c,m=echoMasks.jets,on=!!us.color,p=f.p;
 const source=sameMaskSurface(m,c);
 const intact=source&&usableMaskContext(c);
 // The flow raster has no independent time or leaf-geometry input:
 // exactly these six rates, the beam, chamber deformation and LVOT area.
 if(intact&&(!on&&!m.hasJet||on&&m.visible&&m.nyquist===colorNyquistLimit()&&m.diameter===person.diam&&sameBeamPose(m)&&
    m.av===p.av&&m.mv===p.mv&&m.pv===p.pv&&m.tv===p.tv&&m.rs===p.rs&&m.rp===p.rp)){
   us.hasJet=m.hasJet;
   if(!on)m.visible=false;
   return
 }
 clearMaskSource(c,'#000');
 const drawn=on&&flowSection(f,c);
 // A known black source stays black even if its non-visible inputs change.
 if(!source||m.hasJet||drawn)m.version++;
 m.visible=on;us.hasJet=m.hasJet=drawn;
 rememberSource(m,c);
 if(on){
   m.nyquist=colorNyquistLimit();m.diameter=person.diam;m.av=p.av;m.mv=p.mv;m.pv=p.pv;m.tv=p.tv;m.rs=p.rs;m.rp=p.rp;
   rememberBeamPose(m)
 }
}
function finishSectionCaps(){
 for(const m of cutCapVessels)if(m.slot>=0)intersectSurface(m,null,true);
 for(const s of sectionCaps)updateSectionCap(s)
}
const echoStrokeLayers=[[0,'#ababab',3.6],[0,'#cccccc',1.55],[1,'#646464',5.7],[1,'#dfdfdf',2.8],
 [3,'#969696',5.2],[4,'#969696',1.8],[2,'#fafafa',3.7],[5,'#898989',1.9]];
function paintReflectivity(f,cap){
 const g=us.g,m=echoMasks.tissue;
 if(m.model===f.tm&&m.time===f.t&&m.beatIndex===f.j&&sameBeamPose(m)&&
    m.leafPose===lastLeafPose&&m.resp===beam.resp&&
    m.geometry===cutMeshRevision&&sameMaskSurface(m,g)&&usableMaskContext(g)){
   // Turning the 3D cutaway on can require caps at an identical scan pose.
   // Do exactly the original cap computation without re-authoring the 2D source.
   if(cap){
     for(const part of cutMeshes)if(sectionGroup(part)>=0)intersectSurface(part,null,true);
     finishSectionCaps()
   }
   return
 }
 clearMaskSource(g,'#161616');
 sectionUsed=0;drawing.clear();for(const row of rowHits)row.length=0;
 const paths=Array.from({length:6},()=>new Path2D());
 for(const part of cutMeshes)intersectSurface(part,paths,cap);
 if(cap)finishSectionCaps();
 fillSlices(g);
 for(const [k,color,width] of echoStrokeLayers){
    g.lineWidth=width;g.strokeStyle=color;g.stroke(paths[k])
 }
 contours.setDrawRange(0,sectionUsed/3);
 const position=contours.attributes.position;
 position.clearUpdateRanges();
 if(sectionUsed){position.addUpdateRange(0,sectionUsed);position.needsUpdate=true}
 beam.hit=sectionUsed>0;
 rememberSource(m,g);rememberBeamPose(m);
 m.model=f.tm;m.time=f.t;m.beatIndex=f.j;
 m.leafPose=lastLeafPose;m.resp=beam.resp;m.geometry=cutMeshRevision;m.version++
}
let lastPlaneRev=-1;
function paintPlane(f){
 // The ordinary user path needs no idle callbacks. During a probe drag,
 // don't build a plan for a plane that is still changing every frame.
 if(lastPlaneRev===beam.rev)prepareSliceChunk(beam.clip);
 lastPlaneRev=beam.rev;
 paintReflectivity(f,initSectionFrame(f));
 const missing=$('noTarget');if(missing.hidden!==beam.hit)missing.hidden=beam.hit;
 identifySlice();sampleProbes();paintColorMask(f)
}

// M-mode is a sampled history, not a fresh image every time solveBody()
// returns an object. Keep a previous and current strip, each on its own
// millisecond clock. A pause, a seek or a skipped beat never fills a gap.
function motionBuffer(m){
 const img=document.createElement('canvas');img.width=470;img.height=258;
 return {img,ctx:img.getContext('2d'),data:m.data,rr:m.rr,startMs:m.startMs,
         filled:new Uint8Array(img.width),count:0,last:null}
}
function markM(buf,a,b){
 for(let i=Math.max(a,0);i<Math.min(b,buf.filled.length);i++)if(!buf.filled[i]){buf.filled[i]=1;buf.count++}
}
function mWindowMask(h){
 const c=document.createElement('canvas');c.width=1;c.height=h;
 const g=c.getContext('2d'),img=g.createImageData(1,h),a=scanAngle(),sx=Math.sin(a),sy=Math.cos(a);
 let clear=0,quality=0;
 for(let i=0;i<h;i++){
   const r=(i+.5)*455/h,q=acousticQuality(r*sx,r*sy);
   // A fully shadowed row becomes opaque black. Gain is applied to tissue
   // first; this mask is applied afterwards and never brightened.
   img.data[i*4+3]=Math.round((1-q)*255);
   clear+=q>0;quality+=q
 }
 g.putImageData(img,0,0);
 return {c,clear,h,quality}
}
function mSweep(f,key){
 const current=motionBuffer(f.tm);
 return {key,current,previous:null,covered:0,interrupted:false,window:acousticWindow.enabled?mWindowMask(current.img.height):null}
}
function interruptMotionTrace(){
 // Keep measured columns and both strips; only suspend interpolation.
 if(us.mscan)us.mscan.interrupted=true;
}
function mSample(f,m){
 const clock=f.tm;
 let cur=m.current,now=clock.startMs+f.t;
 const gap=cur.last===null?Infinity:now-cur.last.time;
 const append=!m.interrupted&&state.run&&gap>0&&gap<Math.min(240,cur.rr*.5);
 let first=false;
 if(cur.data!==clock.data){
   if(clock.prev?.data===cur.data){
     if(append){
       // Hold only the last acquired column up to the true RR boundary.
       const w=cur.img.width,h=cur.img.height,i=cur.last.i;
       if(i+1<w)cur.ctx.drawImage(cur.img,i,0,1,h,i+1,0,w-i-1,h);
       markM(cur,i,w);first=true
     }
     m.previous=cur
   }else if(clock.prev?.data!==m.previous?.data)m.previous=null;
   cur=m.current=motionBuffer(clock)
 }
 if(cur.last?.time===now)return;
 const {img,ctx:g}=cur,w=img.width,h=img.height,i=clamp(Math.floor(f.t*w/cur.rr),0,w-1);
 const left=first?0:append&&cur.last?Math.min(i,cur.last.i+1):i;
 const n=Math.max(1,i-left+1);
 g.save();g.beginPath();g.rect(left,0,n,h);g.clip();
 g.translate(left+n*.5,0);g.scale(n*.58,h/455);g.rotate(scanAngle());g.translate(-330,0);
 g.filter='brightness('+us.gain+')';g.drawImage(us.g.canvas,0,0);g.restore();
 if(m.window){
   g.save();g.imageSmoothingEnabled=false;g.drawImage(m.window.c,left,0,n,h);g.restore()
 }
 markM(cur,left,i+1);cur.last={i,time:now};m.interrupted=false;
 m.covered=cur.count/w+(m.previous?m.previous.count/m.previous.img.width:0)
}
function motionPlot(f){
 const b=chartBox('doppler');if(!b)return;
 const {w,h,g}=b;
 const v=currentSlice(),key=[us.slice,us.angle,us.gain,beam.rev,acousticWindow.enabled?acousticWindow.mhz:'off'].join('|');
 if(us.mscan?.key!==key)us.mscan=mSweep(f,key);
 mSample(f,us.mscan);
 const X=w<470?28:39,Y=5,W=w-X-12,H=h-21;
 const {previous:old,current:cur}=us.mscan,start=old?-old.rr:0,span=cur.rr-start;
 const pos=t=>X+(t-start)*W/span;
 const mask=us.mscan.window;
 us.axis=mask&&!mask.clear?null:{m:f.tm,W:X,start,span};
 if(!us.axis)us.dragAxis=null;
 g.fillStyle='#070e15';g.fillRect(0,0,w,h);
 if(old)g.drawImage(old.img,X,Y,pos(0)-X,H);
 g.drawImage(cur.img,pos(0),Y,X+W-pos(0),H);
 if(!mask&&!us.grain){
   const im=document.createElement('canvas');im.width=425;im.height=124;
   const ctx=im.getContext('2d'),p=ctx.createImageData(im.width,im.height);let z=7227;
   for(let i=0;i<p.data.length;i+=4){
     z=(Math.imul(z,1664525)+1013904223)>>>0;
     const a=z>>>24;p.data[i]=a*.89;p.data[i+1]=a;p.data[i+2]=a*1.04;p.data[i+3]=255
   }
   ctx.putImageData(p,0,0);us.grain=im
 }
 // The old decorative grain is not a measured return. On the window lesson
 // it must not paint apparent speckle into blocked depth or missing time.
 if(!mask){g.save();g.globalCompositeOperation='overlay';g.globalAlpha=.68;g.drawImage(us.grain,X,Y,W,H);g.restore()}
 if(us.mscan.covered<.98)txt(g,X+7,Y+10,state.run?epLang('实时采集中','Acquiring'):epLang('播放后沿当前声束采集','Play to acquire M-mode'),'#a8baca','left',11);
 if(old){line(g,pos(0),Y,pos(0),Y+H,'#8dbeef99');txt(g,pos(0)+6,Y+10,'P','#9abaff','left',10)}
 for(let i=0;i<=4;i++){
   let y=Y+i*H/4;line(g,X-3,y,X+W,y,'#a9cde427');
   txt(g,X-7,y,i===0?'近':i===4?'远':'','' + muted,'right',10)
 }
 const step=[100,200,500,1000,2000,5000].find(d=>d*W/span>36)||5000;
 for(let t=Math.ceil(start/step)*step;t<cur.rr;t+=step){
   const x=pos(t);
   line(g,x,Y+H-4,x,Y+H+3,'#a0bacb9c');
   if(x<w-27)txt(g,x,h-7,t+'','#9ab2c3','center',10)
 }
 txt(g,w-1,h-7,'ms','#9ab2c3','right',10);
 const x=pos(f.t);
 line(g,x,Y,x,Y+H,'#89ffdc',1.45);disk(g,x,Y+1,2.5,'#97ffe0');
 const label='M 型 · '+(!beam.custom&&us.angle===v.angle?v.track:'自选取样线')+'　'+(us.angle>0?'+':'')+us.angle+'°';
 read('dopinfo',label+(mask?mask.clear===0?epLang(' · 无有效回声',' · no valid echo'):mask.clear<mask.h?epLang(' · 遮挡深度留空',' · shadowed depths blank'):epLang(' · 可见回波',' · visible returns'):''));
 read('dopnow',mask&&!mask.clear?'—':Math.round(f.t)+' ms')
}

