// Illustrative valve surface, not a patient-specific constitutive model.
// Use the same annular curve for the hinge and its surrounding tissue cuff.
function annulusAt(val,angle){
 const {id,pos,r,rot,sl}=val;
 const saddle=id==='mv'?.045*Math.cos(2*angle)+.009*Math.sin(angle):
   id==='tv'?.031*Math.cos(2*angle-.42)+.009*Math.sin(angle):
   .031*Math.cos(3*(angle-rot))+.009*Math.sin(angle-.46);
 return [pos[0]+r*Math.cos(angle),pos[1]+saddle,pos[2]+r*Math.sin(angle)*(sl?1:.928)]
}
// A column owns all angle-dependent values. The two shell faces and
// all rows share a target; the analytic formula remains the probe source.
function cuspColumn(val,i,u){
 const {N,rot,r,pos,sl,id}=val;
 const a0=rot+TAU*i/N,delta=TAU/N,a=a0+delta*u,edge=annulusAt(val,a);
 const fixed=u<1e-10||u>1-1e-10;
 const arch=Math.sin(Math.PI*u);
 if(id==='mv'){
   // Commissures stay fixed. Both leaves approach one curved contact
   // boundary, displaced posteriorly so the anterior leaf spans farther.
   const ss=Math.cos(a-rot),side=i===0?1:-1,scallop=i===0?Math.cos(6*Math.PI*u+.15):.3;
   const cx=Math.cos(rot),cz=Math.sin(rot),nx=-cz,nz=cx;
   const commA=annulusAt(val,rot)[1],commB=annulusAt(val,rot+Math.PI)[1];
   const commissureY=mix(commA,commB,(1-ss)*.5),span=arch**.9;
   let opening,tid,billow;
   return {
     pose(k){
       opening=k*(i===0?.70:.61)+k*.025*scallop;
       const depth=mix(.156,i===0?.360:.468,k)*span;
       tid=commissureY-depth+.018*k*scallop*arch*arch;
       billow=mix(i===0?.026:.071,i===0?-.017:-.041,k)
     },
     point(w,sine,p){
       if(w===0||fixed)return edge;
       const width=side*arch*mix(1,opening,w);
       const b=width+.165*arch*arch*(1-Math.abs(width)/arch);
       p[0]=pos[0]+r*(cx*ss+nx*b);
       p[1]=mix(edge[1],tid,w)+sine*arch*billow;
       p[2]=pos[2]+r*.928*(cz*ss+nz*b);
       return p
     }
   }
 }
 // Trileaflet valves are confined to their own sectors. Neighboring
 // leaves share a commissure and, when closed, the identical contact edge.
 const aa=u<.5?a0:a0+delta,q=Math.abs(2*u-1)**1.18;
 const open=1-(sl?.235:i===1?.356:.291)*arch**.92;
 const x0=q*Math.cos(aa),x1=open*Math.cos(a),z0=q*Math.sin(aa),z1=open*Math.sin(a);
 const from=annulusAt(val,aa)[1];
 const cY=mix(pos[1]+(sl?.078:-.124),from,q);
 const openShift=(sl?(id==='pv'?.244:.226):-(i===1?.433:i===0?.323:.366))*arch**.91;
 let opening,edgeX,edgeY,edgeZ,billow;
 return {
   pose(k){
     opening=k;
     edgeX=pos[0]+r*mix(x0,x1,k);
     edgeY=mix(cY,from+openShift,k);
     edgeZ=pos[2]+r*mix(z0,z1,k)*(sl?1:.928);
     billow=sl?mix(-.110,-.075,k):mix(i===1?.035:.017,-.032,k)
   },
   point(w,sine,p){
     if(w===0||fixed)return edge;
     const y=mix(edge[1],edgeY,w)+sine*arch*billow;
     const tilt=sl?Math.max(0,y-edge[1])*w*opening:0;
     p[0]=mix(edge[0],edgeX,w)-(id==='av'?.19:-.045)*tilt;
     p[1]=y;
     p[2]=mix(edge[2],edgeZ,w)+(id==='pv'?.33:.073)*tilt;
     return p
   }
 }
}
function cuspAt(val,i,u,w,k){
 const column=cuspColumn(val,i,u);
 column.pose(k);return column.point(w,Math.sin(Math.PI*w),[])
}
const ventricValveRig=new Map(),movers=[];
// These dynamic meshes are indexed and have tightly packed Float32
// position/normal arrays. Match Three's triangle order, (c-b) x (a-b),
// per-add Float32 rounding and final normalisation, without temporary vectors.
function dynamicNormals(g){
 const ix=g.index.array,p=g.attributes.position.array,normal=g.attributes.normal,n=normal.array;
 n.fill(0);
 for(let j=0;j<ix.length;j+=3){
   const a=3*ix[j],b=3*ix[j+1],c=3*ix[j+2];
   const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2];
   const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2];
   const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
   n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;
   n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;
   n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz
 }
 for(let j=0;j<n.length;j+=3){
   const x=n[j],y=n[j+1],z=n[j+2],inv=1/(Math.sqrt(x*x+y*y+z*z)||1);
   n[j]=x*inv;n[j+1]=y*inv;n[j+2]=z*inv
 }
 normal.needsUpdate=true
}
function dynamicGeometry(count,index){
 const g=new T.BufferGeometry();
 for(const key of ['position','normal']){
   const data=new T.BufferAttribute(new Float32Array(count*3),3);
   g.setAttribute(key,data.setUsage(T.DynamicDrawUsage))
 }
 g.setIndex(index);return g
}
function dynamicShape(g,m,parent,fn){
 const a=g.attributes.position,o=mesh(g,m,parent);
 o.frustumCulled=false;
 movers.push(f=>{fn(a,f);a.needsUpdate=true;dynamicNormals(g)});
 return o
}
function buildCusp(val,i){
 const n=13,w=38,verts=[],uv=[],inds=[],slots=new Map();
 const columns=Array.from({length:w+1},(_,k)=>cuspColumn(val,i,k/w));
 const at=(side,j,k)=>{
   const key=k===0?'first':k===w?'last':((j===0||j===n?'hinge':side)+':'+j+':'+k);
   let id=slots.get(key);
   if(id!==undefined)return id;
   id=verts.length;slots.set(key,id);
   // Finite, thin shell with a single welded hinge and contact edge.
   const lip=j===0||j===n?0:side,sine=Math.sin(Math.PI*(j/n));
   const thickness=lip*(val.sl?.007:.009)*(Math.sin(Math.PI*(k/w))**.72)*Math.pow(sine,.87);
   verts.push({column:columns[k],w:j/n,sine,thickness});uv.push(k/w,j/n);
   return id
 };
 for(const side of [1,-1])for(let j=0;j<n;j++)for(let k=0;k<w;k++){
    const a=at(side,j,k),b=at(side,j,k+1),c=at(side,j+1,k),d=at(side,j+1,k+1);
    const tri=(x,y,z)=>{if(x!==y&&y!==z&&z!==x)(side>0)===val.sl?inds.push(x,z,y):inds.push(x,y,z)};
    tri(a,b,c);tri(c,b,d)
 }
 const g=dynamicGeometry(verts.length,inds),basis=new Float64Array(verts.length*deformationStride);
 const scratch=[0,0,0],q=V();
 let opening=NaN;
 g.setAttribute('leafUV',new T.Float32BufferAttribute(uv,2));
 const sheet=dynamicShape(g,ivor,cavityG,(buf,f)=>{
    const k=f.leaf[val.id];
    if(k!==opening){
      for(const col of columns)col.pose(k);
      for(let h=0;h<verts.length;h++){
        const {column,w,sine,thickness}=verts[h],p=column.point(w,sine,scratch);
        restDeformation(basis,h*deformationStride,p[0],p[1]+thickness,p[2],0,0)
      }
      opening=k
    }
    for(let h=0;h<verts.length;h++){
      applyDeformation(basis,h*deformationStride,shapeU.value,toneU.value,q);
      buf.setXYZ(h,q.x,q.y,q.z)
    }
 });
 sheet.userData.valveLeaf=i;sheet.userData.valveKey=val.id;
 return sheet
}
// Centerline frames are transported along the chord. A single smooth
// taper never jumps or rotates a ring when its tangent turns past ±Z.
function movingTube(sample,r,n,w,m,parent){
 const idx=[];
 for(let i=0;i<n;i++)for(let j=0;j<w;j++){
   const a=i*w+j,b=i*w+(j+1)%w,c=a+w,d=b+w;idx.push(a,b,c,c,b,d)
 }
 const g=dynamicGeometry((n+1)*w,idx),ax=V(),by=V(),v=V(),seed=V();
 // Ring orientation is dynamic; the radial profile is not.
 const cosR=new Float64Array((n+1)*w),sinR=new Float64Array((n+1)*w);
 for(let i=0;i<=n;i++){
   const radius=r*(.68+.35*(1-i/n)**.53);
   for(let j=0;j<w;j++){
     const a=j*TAU/w;
     cosR[i*w+j]=Math.cos(a)*radius;sinR[i*w+j]=Math.sin(a)*radius
   }
 }
 const o=dynamicShape(g,m,parent,(buf,f)=>{
   const points=sample(f,n);
   for(let i=0;i<=n;i++){
     v.subVectors(points[Math.min(n,i+1)],points[Math.max(0,i-1)]).normalize();
     if(i)ax.addScaledVector(v,-ax.dot(v));
     if(!i||ax.lengthSq()<.003){
       const x=Math.abs(v.x),y=Math.abs(v.y),z=Math.abs(v.z);
       ax.crossVectors(v,x<y&&x<z?seed.set(1,0,0):y<z?seed.set(0,1,0):seed.set(0,0,1))
     }
     ax.normalize();by.crossVectors(v,ax);
     const p=points[i];
     for(let j=0;j<w;j++){
       const c=cosR[i*w+j],s=sinR[i*w+j];
       buf.setXYZ(i*w+j,p.x+c*ax.x+s*by.x,p.y+c*ax.y+s*by.y,p.z+c*ax.z+s*by.z)
     }
   }
 });
 o.userData.chordSides=w;
 return o
}
function makeLeafClearance(val,leaves){
 const dim=12,span=val.r*1.48,step=dim/(2*span);
 const bx=val.pos[0]-span,bz=val.pos[2]-span;
 const cells=Array.from({length:dim*dim},()=>[]),sizes=new Uint32Array(cells.length);
 const attrs=leaves.map(o=>o.geometry.attributes.position.array);
 const faces=leaves.map(o=>o.geometry.index.array);
 // These samples all consume the same already-deformed coordinate buffers.
 // Memoize only this invocation's triangle constants; refresh clears tags.
 const coeffs=faces.map(ix=>new Float64Array(ix.length/3*10));
 const visited=faces.map(ix=>new Uint8Array(ix.length/3));
 function refresh(){
   sizes.fill(0);
   for(const fresh of visited)fresh.fill(0);
   for(let leaf=0;leaf<attrs.length;leaf++){
     const p=attrs[leaf],ix=faces[leaf];
     for(let k=0;k<ix.length;k+=3){
       const a=ix[k]*3,b=ix[k+1]*3,c=ix[k+2]*3;
       const x0=clamp(Math.floor((Math.min(p[a],p[b],p[c])-bx)*step),0,dim-1);
       const x1=clamp(Math.floor((Math.max(p[a],p[b],p[c])-bx)*step),0,dim-1);
       const z0=clamp(Math.floor((Math.min(p[a+2],p[b+2],p[c+2])-bz)*step),0,dim-1);
       const z1=clamp(Math.floor((Math.max(p[a+2],p[b+2],p[c+2])-bz)*step),0,dim-1);
       const tag=leaf*0x10000+k;
       for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
         const cell=z*dim+x;cells[cell][sizes[cell]++]=tag
       }
     }
   }
 }
 function lowest(x,z){
   const gx=Math.floor((x-bx)*step),gz=Math.floor((z-bz)*step);
   if(gx<0||gx>=dim||gz<0||gz>=dim)return Infinity;
   let y=Infinity;
   const cell=gz*dim+gx,tags=cells[cell];
   for(let j=0;j<sizes[cell];j++){
     const tag=tags[j];
     const leaf=tag>>>16,k=tag&0xffff,index=k/3,off=index*10,q=coeffs[leaf],fresh=visited[leaf];
     if(!fresh[index]){
       const p=attrs[leaf],ix=faces[leaf],a=ix[k]*3,b=ix[k+1]*3,c=ix[k+2]*3;
       const bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2];
       q[off]=p[a];q[off+1]=p[a+2];q[off+2]=bx;q[off+3]=bz;q[off+4]=cx;q[off+5]=cz;
       q[off+6]=bx*cz-bz*cx;q[off+7]=p[a+1];
       q[off+8]=p[b+1]-p[a+1];q[off+9]=p[c+1]-p[a+1];
       fresh[index]=1;
     }
     const det=q[off+6];
     if(Math.abs(det)<1e-8)continue;
     const X=x-q[off],Z=z-q[off+1];
     const u=(X*q[off+5]-Z*q[off+4])/det,v=(q[off+2]*Z-q[off+3]*X)/det;
     if(u>=-1e-5&&v>=-1e-5&&u+v<=1+1e-5)y=Math.min(y,q[off+7]+q[off+8]*u+q[off+9]*v)
   }
   return y
 }
 return {refresh,lowest}
}
// Explicit commissural routing. These schematic chord counts are not anatomical
// constants. Each mitral papillary group supports both leaflets. The tricuspid
// exemplar also has one chord attached directly to the septum.
// https://pmc.ncbi.nlm.nih.gov/articles/PMC8495880/
// https://pmc.ncbi.nlm.nih.gov/articles/PMC8052586/
const avSupport={
 tv:{
   // Leaflets: septal, anterior, posterior. Papillary groups: anterior, septal, posterior.
   tips:[[-1.45,-0.847,0.38],[-0.2,-1.03,0.05],[-0.978,-1.02,-0.38],[0.108,-1.1,0.5]],
   bases:[[-1.27,-1.69,.715],[.39,-1.62,-.04],[-.68,-1.746,-.634]],
   byLeaf:[[2,2,3,1],[1,1,0,0],[0,0,2,2]]
 },
 mv:{
   // The medial/anterior and lateral/posterior leaflets share each group's chords.
   // Tips are ordered posteromedial, anterolateral.
   tips:[[0.82,-0.99,-0.3],[1.6,-0.96,0.34]],
   bases:[[.889,-1.95,-.52],[1.66,-1.95,.681]],
   byLeaf:[[0,0,0,1,1,1],[1,1,1,0,0,0]]
 }
};
// Narrow fibrous hinge and adjoining tissue are generated from the same
// hinge curve as the dynamic leaflets. Extend outwards only, leaving
// the annular aperture and closed coaptation data unchanged.
// https://pmc.ncbi.nlm.nih.gov/articles/PMC4134944/
const valveSeat=mat(0xb97665,4,.14,.11);
function fitValveSeat(val){
 const p=[],idx=[],w=64,rows=5,hinge=[];
 for(let j=0;j<=w;j++){
   const a=j/w*TAU;
   hinge.push(typeof annulusAt==='function'?annulusAt(val,a):
     [val.pos[0]+val.r*Math.cos(a),val.pos[1]+.026*Math.sin(2*a+.6),val.pos[2]+val.r*Math.sin(a)*(val.sl?1:.928)])
 }
 for(let i=0;i<=rows;i++){
   const t=i/rows;
   for(let j=0;j<=w;j++){
     const a=j/w*TAU,q=hinge[j];
     const spread=(val.sl?.054:.126)*(1+.13*Math.cos(a-val.rot)*Math.cos(a-val.rot));
     p.push(q[0]+spread*t*Math.cos(a),
            q[1]+(val.sl?.024:.057)*t+(val.sl?.010:.025)*Math.sin(Math.PI*t),
            q[2]+spread*t*Math.sin(a))
   }
 }
 connect(idx,w,rows);
 const g=arrays(p,idx),a=g.attributes.normal;
 for(let i=0;i<=rows;i++){
   const j=i*(w+1),k=j+w;
   const nr=V().fromBufferAttribute(a,j).add(V().fromBufferAttribute(a,k)).normalize();
   a.setXYZ(j,nr.x,nr.y,nr.z);a.setXYZ(k,nr.x,nr.y,nr.z)
 }
 mesh(bindGeo(g),valveSeat,cavityG,0);
 tube(hinge,val.sl?.010:.014,ringMat,cavityG,{n:64,w:9})
}
for(const val of valves){
 let {N,pos,r,sl,id}=val;
 meshTag=10+keys.indexOf(id);
 fitValveSeat(val);
 const support=avSupport[id],right=+(id==='tv'),left=+(id==='mv');
 if(support)support.bases.forEach((base,i)=>{
   const p=support.tips[i],v=vec(p).sub(vec(base)).normalize();
   // Begin inside the endocardium, spread over the insertion, and taper
   // toward the unchanged chord origin. Short off-axis bend softens the
   // transition into the myocardial wall without moving the valve endpoint.
   const root=vec(base).addScaledVector(v,-.115),lower=vec(base).addScaledVector(v,.11);
   const mid=base.map((x,k)=>mix(x,p[k],.61));
   mid[2]+=right?.035*Math.sin(1.1+i):-.035*(1-2*i);
   const radial=t=>.023+(right?.145:.166)*range(t,0,.19)*(1-range(t,.40,1))+.032*range(t,.07,.32)*(1-range(t,.72,1));
   const shape=(t,theta)=>[1+.155*(1-range(t,.23,.73)),1-.095*(1-range(t,.30,.73))+.035*Math.sin(3*theta+2*i)];
   tube([root.toArray(),base,lower.toArray(),mid,p,[p[0],p[1]+.043,p[2]]],radial,
     right?mat(0x904a53,4,.145):mat(0xb54e48,4,.147),sub,{n:32,w:16,right,left,shape})
 });
 const leaves=Array.from({length:N},(_,i)=>buildCusp(val,i));
 if(support){
   const clearance=makeLeafClearance(val,leaves);
   // Evaluate the subvalvar grid after both cusp meshes have deformed.
   movers.push(()=>clearance.refresh());
   for(let i=0;i<N;i++){
     const targets=support.byLeaf[i];
     for(let j=0;j<targets.length;j++){
       const u=(j+.5)/targets.length,target=support.tips[targets[j]];
       const segments=11,anchor=cuspColumn(val,i,u),point=[0,0,0];
       const mid=Array.from({length:segments+1},()=>V());
       const bowShape=mid.map((_,n)=>Math.sin(Math.PI*(n/segments)));
       const taper=bowShape.map(s=>s**1.25);
       const chord=movingTube((f,n)=>{
         const k=f.leaf[id],a=deformed(target,right,left);
         anchor.pose(k);
         const b=deformed(anchor.point(.983,Math.sin(Math.PI*.983),point));
         for(let slot=0;slot<=n;slot++){
           const q=mid[slot].copy(a).lerp(b,slot/n);
           if(slot&&slot<n){
             // The open configuration can bend slightly; in coaptation the
             // chord is drawn nearly taut. Endpoints remain fixed.
             const bow=(.003+.061*smooth(k))*taper[slot];
             q.y-=bow;
             q.z+=.009*k*bowShape[slot]*(j%2?1:-1)
             const ceiling=clearance.lowest(q.x,q.z);
             if(Number.isFinite(ceiling))q.y=Math.min(q.y,ceiling-.026)
           }
         }
         return mid
       },.0084,segments,6,rope,cavityG);
       chord.userData.valveKey=id;chord.userData.valveLeaf=i
     }
   }
 }
}
meshTag=0;
let lastLeafPose=null;
function updateLeaflets(f){
 if(!cavityG.visible)return;
 if(lastLeafPose?.tm===f.tm&&Math.abs(lastLeafPose.t-f.t)<1e-8)return;
 lastLeafPose=f;
 for(const move of movers)move(f)
}
