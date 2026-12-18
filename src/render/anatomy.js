// The seam lookup is authored offline; initialization does not search
// or move any vertices, and running frames do not rebuild this binding.
function finishArterialRoot(g,first,packed){
 const pos=g.attributes.position;
 if(!packed)return;
 const ids=decode(packed,Uint16Array),back=backWall.geometry,front=frontWall.geometry,n=back.attributes.position.count;
 const sites=new Uint8Array(pos.count*3),chamber=new Uint8Array(pos.count*2),relief=new Uint8Array(pos.count),map=[];
 for(let j=0;j<ids.length;j+=2){
   const i=first+ids[j],source=ids[j+1],w=source<n?back:front,k=source<n?source:source-n,a=w.attributes;
   chamber[2*i]=a.chamberWeights.array[2*k];chamber[2*i+1]=a.chamberWeights.array[2*k+1];
   relief[i]=a.endoRelief?.array[k]||0;map.push([i,w,k])
 }
 g.setAttribute('arterialRootFinish',new T.BufferAttribute(sites,3,true));
 g.setAttribute('chamberWeights',new T.BufferAttribute(chamber,2,true));
 g.setAttribute('endoRelief',new T.BufferAttribute(relief,1,true));
 arterialFinishBinding.set(g,map)
}
function arteryPatch(packet,slot,lumen){
 const g=new T.BufferGeometry(),join=arterialJunctionGeometry[slot]?.[lumen];
 const stock=unpackPositions(packet[0],7200),norm=decode(packet[1],Int8Array),face=decode(packet[2],Uint16Array);
 if(!join){
   g.setAttribute('position',new T.BufferAttribute(stock,3));
   g.setAttribute('normal',new T.BufferAttribute(norm,3,true));
   g.setIndex(new T.BufferAttribute(face,1));
   return bindGeo(g)
 }
 const cuff=decode(join[0],Float32Array),cuffNormals=decode(join[1],Float32Array),indices=decode(join[2],Uint16Array);
 const n=stock.length/3,m=cuff.length/3;
 const pos=new Float32Array(stock.length+cuff.length),normals=new Float32Array(pos.length);
 pos.set(stock);pos.set(cuff,stock.length);
 for(let i=0;i<norm.length;i++)normals[i]=Math.max(-1,norm[i]/127);
 normals.set(cuffNormals,norm.length);
 const ix=new Uint16Array(face.length+indices.length);
 ix.set(face);for(let i=0;i<indices.length;i++)ix[face.length+i]=n+indices[i];
 const tags=new Uint8Array(pos.length);tags.set(decode(join[3],Uint8Array),stock.length);
 const blend=new Float32Array(n+m);blend.fill(-1,0,n);
 const patch=decode(join[4],Uint8Array);for(let i=0;i<m;i++)blend[n+i]=2+patch[i]/255;
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(normals,3));
 g.setAttribute('detail',new T.BufferAttribute(tags,3,true));g.setAttribute('ostialVein',new T.BufferAttribute(blend,1));
 if(!lumen)finishArterialRoot(g,n,join[5]);
 g.setIndex(new T.BufferAttribute(ix,1));
 return bindGeo(g)
}
function rememberVessel(obj,slot,side){
 obj.userData.vesselSlot=slot;
 obj.userData.vesselInterior=side==='lumen';
 obj.userData.vesselRim=side==='rim';
 return obj
}
function joinedArtery(slot,material,bore){
 const parts=weldedArteries[slot];
 const outer=rememberVessel(mesh(arteryPatch(parts[0],slot,0),material,major,3),slot,'outside');
 const inner=rememberVessel(mesh(arteryPatch(parts[1],slot,1),bore,majorIn,1),slot,'lumen');
 outer.userData.arterialWall=inner.userData.arterialWall=true

}
joinedArtery(0,artery,deepBlood);
// The arch can overlap its own descending limb even on two front-facing
// surfaces. Use a private draw index only while submitting the translucent
// aorta. No writes to anatomical indices, scan/picking order, or vertices.
// Rest-space depth buckets depend on rotation, not the next heartbeat.
function orderAorticWall(o){
 const g=o.geometry,source=g.index,faces=source.array,p=g.attributes.position.array;
 const mv=new T.Matrix4();
 let index,depth,keys,bins,dx,dy,dz;
 function order(x,y,z){
   if(!index){
     index=new T.BufferAttribute(new faces.constructor(faces.length),1).setUsage(T.DynamicDrawUsage);
     depth=new Float32Array(p.length/3);keys=new Uint16Array(faces.length/3);bins=new Uint32Array(2048)
   }
   let lo=Infinity,hi=-Infinity;
   for(let i=0,j=0;i<p.length;i+=3,j++){
     const d=Math.fround(p[i]*x+p[i+1]*y+p[i+2]*z);
     depth[j]=d;if(d<lo)lo=d;if(d>hi)hi=d
   }
   bins.fill(0);
   const scale=(bins.length-1)/Math.max(1e-6,3*(hi-lo));
   for(let i=0,j=0;i<faces.length;i+=3,j++){
     const d=depth[faces[i]]+depth[faces[i+1]]+depth[faces[i+2]];
     const k=((d-3*lo)*scale)|0;keys[j]=k;bins[k]++
   }
   let start=0;
   for(let k=0;k<bins.length;k++){const n=bins[k];bins[k]=start;start+=n*3}
   const out=index.array;
   for(let i=0,j=0;i<faces.length;i+=3,j++){
     const k=keys[j],a=bins[k];out[a]=faces[i];out[a+1]=faces[i+1];out[a+2]=faces[i+2];bins[k]=a+3
   }
   index.needsUpdate=true
 }
 o.onBeforeRender=function(renderer,scene,camera,geo,material){
   if(!material.transparent)return;
   const e=mv.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld).elements;
   if(e[2]!==dx||e[6]!==dy||e[10]!==dz)order(dx=e[2],dy=e[6],dz=e[10]);
   geo.index=index
 };
 o.onAfterRender=function(){g.index=source}
}
orderAorticWall(major.children[0]);

joinedArtery(1,pulm,blueBlood);
joinedArtery(2,pulm,blueBlood);joinedArtery(3,pulm,blueBlood);
joinedVein(4,vena,blueBlood);
joinedVein(5,vena,blueBlood);
paths.arch1=[[-.117,3.03,-.095],[-.34,3.54,-.02],[-.58,3.84,.017],[-.77,4.07,-.029]];
paths.arch2=[[.414,3.28,-.36],[.35,3.69,-.302],[.34,4.19,-.325]];
paths.arch3=[[.957,3.21,-.74],[1.15,3.63,-.79],[1.4,3.97,-.82]];
joinedArtery(6,artery,deepBlood);joinedArtery(7,artery,deepBlood);joinedArtery(8,artery,deepBlood);
for(let sign of [-1,1])for(let i=0;i<2;i++){
 let h=i*.48,leftSide=sign>0;
 let pts=[[1+.48*sign,1.1+h,-.79],[leftSide?2.28:-.45,1.18+h,leftSide?-.84:-1.19],[leftSide?2.65:-1.59,1.22+h,leftSide?-.85:-1.43],[leftSide?3.03:-2.90,1.27+h*1.12,leftSide?-.74:-1.26]];
 paths[(leftSide?'lpv':'rpv')+i]=pts;
 joinedVein(major.children.length,pvMat,deepBlood)
}
// Real cut faces of open-model truncations: mate both original surfaces and
// their deformation. Batch by finish, without creating a disk in any lumen.
const majorVesselParts=[16,18,20,19,14,15,16,16,16,23,23,22,22];
const terminalArterialBatches=[[],[]];
for(const [key,[ids,n,normal,indices]] of Object.entries(openArterialRims)){
 const slot=+key;
 terminalArterialBatches[+(slot===2||slot===3)].push({
   slot,outer:major.children[slot].geometry.attributes,
   inner:majorIn.children.find(o=>o.userData.arterialWall&&o.userData.vesselSlot===slot).geometry.attributes,
   n,ids:decode(ids,Uint16Array),normal:decode(normal,Int8Array),indices:decode(indices,Uint16Array)
 })
}
for(const [blue,packets] of terminalArterialBatches.entries()){
 const count=packets.reduce((n,p)=>n+p.ids.length,0),faceCount=packets.reduce((n,p)=>n+p.indices.length,0);
 const xyz=new Float32Array(3*count),v=new Float32Array(3*count),a=new Float32Array(3*count);
 const normals=new Int8Array(3*count),parts=new Float32Array(count),faces=new Uint16Array(faceCount);
 let k=0,tr=0;
 for(const {slot,outer,inner,n,ids,normal,indices} of packets){
   for(let i=0;i<ids.length;i++){
     const s=i<n?outer:inner,j=3*ids[i],q=3*(k+i);
     for(let d=0;d<3;d++){
       xyz[q+d]=s.position.array[j+d];v[q+d]=s.vmorph.array[j+d];a[q+d]=s.amorph.array[j+d]
     }
   }
   normals.set(normal,k*3);parts.fill(majorVesselParts[slot],k,k+ids.length);
   for(const i of indices)faces[tr++]=k+i;
   k+=ids.length
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(xyz,3));
 g.setAttribute('vmorph',new T.BufferAttribute(v,3));g.setAttribute('amorph',new T.BufferAttribute(a,3));
 g.setAttribute('normal',new T.BufferAttribute(normals,3,true));g.setAttribute('part',new T.BufferAttribute(parts,1));
 g.setIndex(new T.BufferAttribute(faces,1));
 const o=mesh(g,blue?lipBlue:lipRed,majorIn,2);
 o.userData.arterialWall=true;o.userData.arterialRimBatch=true
}
terminalArterialBatches.length=0;
const corA=mat(0xff4835,3,.31,.34),corV=mat(0x55b1ed,3,.27,.26),fat=mat(0xc47843,3,.08),corNames={};
const corPaths=[];
for(const [name,type,r,pts,taper] of TREE){
 let m=type===0?corA:corV;
 let n=clamp(pts.length*2,20,150);
 const item=tube(pts,r,m,coron,{end:r*taper,n,w:10,order:5});
 if(name){
   corPaths.push({name,type,pts,r});
   corNames[name]=curve(pts).getPointAt(name==='RCA'?.47:.50).toArray();
 }
}
const venousGlow=mat(0x659ada,3,.15);
// Trabeculae and pectinate ridges now share the existing endocardial
// surface, not independent round tubes. Anatomy is illustrative.
// https://pmc.ncbi.nlm.nih.gov/articles/PMC8742974/
// https://pubmed.ncbi.nlm.nih.gov/18342146/
const ivor=mat(0xffe0b7,4,.20,.30),rope=mat(0xe7caaa,0,.09,.30),ringMat=mat(0xe3aa83,4,.18,.18),margin=mat(0xfff0cc,0,.16,.64);
// Membrane, fibrous hinge, chordae and free margin have distinct finishes.
ivor.uniforms.substrate.value=1;ringMat.uniforms.substrate.value=2;
rope.uniforms.substrate.value=3;margin.uniforms.substrate.value=4;
const valves=[
 {id:'tv',label:'三尖瓣',name:'TRICUSPID',pos:[-1.204,.005,.123],r:.589,N:3,rot:-Math.PI/3,sl:false,desc:'右心房与右心室之间的房室瓣。图示三叶及其瓣下支撑：腱索可连到乳头肌，也可直接附着于室间隔。瓣叶与乳头肌的构型存在正常变异。'},
 {id:'pv',label:'肺动脉瓣',name:'PULMONARY',pos:[-.39,.878,.71],r:.354,N:3,rot:-.14,sl:true,desc:'右心室流出道通向肺动脉干的出口。三片半月形瓣叶随跨瓣压差开放或闭合，阻止血液倒流至右心室。'},
 {id:'mv',label:'二尖瓣',name:'MITRAL',pos:[1.202,.218,-.060],r:.519,N:2,rot:-Math.PI*.5,sl:false,desc:'二尖瓣的前后两叶在心室收缩期对合。前外侧与后内侧两组乳头肌各通过腱索支撑两叶相邻的瓣叶部分。'},
 {id:'av',label:'主动脉瓣',name:'AORTIC',pos:[.36,.646,.01],r:.343,N:3,rot:.71,sl:true,desc:'左心室与主动脉之间的三片半月形瓣叶在射血时开放。左、右冠状动脉的开口位于瓣上方的主动脉窦。'}
];
