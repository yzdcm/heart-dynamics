// Display-only PA root section when ventricular support is hidden.
function makeSeparatedPulmonaryRoot(proximal=false){
 const y=1.525, outer=major.children[1], inner=majorIn.children.find(o=>o.userData.vesselSlot===1);
 const root=fixedLocal(new T.Group());root.visible=false;
 const clip=o=>{
   const g=o.geometry, attrs=g.attributes, pos=attrs.position, index=g.index.array;
   const vertices=[], faces=[], edges=new Map(), ids=new Map(), ring=[];
   const add=(a,b,t)=>{const i=vertices.length;vertices.push([a,b,t]);return i};
   const orig=a=>{if(!ids.has(a))ids.set(a,add(a,a,0));return ids.get(a)};
   const edge=(a,b)=>{
     if(a>b)[a,b]=[b,a];
     const k=a*pos.count+b;if(edges.has(k))return edges.get(k);
     const t=(y-pos.getY(a))/(pos.getY(b)-pos.getY(a)),i=add(a,b,t);
     edges.set(k,i);ring.push(i);return i
   };
   for(let k=0;k<index.length;k+=3){
     const t=[], f=[index[k],index[k+1],index[k+2]];
     for(let j=0;j<3;j++){
       const a=f[j],b=f[(j+1)%3],p=(pos.getY(a)>=y)!==proximal,q=(pos.getY(b)>=y)!==proximal;
       if(p)t.push(orig(a));if(p!==q)t.push(edge(a,b))
     }
     for(let j=1;j<t.length-1;j++)faces.push(t[0],t[j],t[j+1])
   }
   const geo=new T.BufferGeometry();
   for(const [k,a] of Object.entries(attrs)){
      const arr=new Float32Array(vertices.length*a.itemSize),f=['getX','getY','getZ','getW'];
      for(let i=0;i<vertices.length;i++){
        const [u,v,t]=vertices[i];
        for(let j=0;j<a.itemSize;j++){
          const p=a[f[j]](u);arr[i*a.itemSize+j]=p+(a[f[j]](v)-p)*t
        }
      }
      geo.setAttribute(k,new T.BufferAttribute(arr,a.itemSize))
   }
   geo.setIndex(faces);
   const mesh= o.clone(false);mesh.geometry=geo;mesh.visible=true;if(proximal){mesh.material=o===outer?skin:cutMat;geo.attributes.ostialVein?.array.fill(0);}root.add(mesh);
   return {ring,a:geo.attributes}
 };
 const a=clip(outer),b=clip(inner);
 const center=b.ring.reduce((v,i)=>[v[0]+b.a.position.getX(i)/b.ring.length,v[1]+b.a.position.getZ(i)/b.ring.length],[0,0]);
 const angles=o=>o.ring.map(i=>[Math.atan2(o.a.position.getZ(i)-center[1],o.a.position.getX(i)-center[0]),i]).sort((a,b)=>a[0]-b[0]);
 const l=angles(a),r=angles(b),n=l.length,m=r.length;
 const geometry=new T.BufferGeometry(),verts=[...l.map(p=>[a,p[1]]),...r.map(p=>[b,p[1]])];
 for(const [name,k] of [['position',3],['vmorph',3],['amorph',3]]){
   const v=verts.flatMap(([o,i])=>[o.a[name].getX(i),o.a[name].getY(i),o.a[name].getZ(i)]);
   geometry.setAttribute(name,new T.Float32BufferAttribute(v,k))
 }
 geometry.setAttribute('normal',new T.Float32BufferAttribute(verts.flatMap(()=>[0,proximal?1:-1,0]),3));
 geometry.setAttribute('part',new T.Float32BufferAttribute(verts.map(()=>proximal?2:18),1));
 // Authored strip indexing, with positive signed area through 768 tested poses.
 if(n!==142||m!==156)throw Error('Separated PA cross-section topology changed');
 const p=[133,134,290,132,133,290,131,132,290,130,131,290,129,130,290,128,129,290,127,128,290,126,127,290,126,290,289,125,126,289,124,125,289,124,289,288,124,288,287,123,124,287,122,123,287,122,287,286,122,286,285,121,122,285,120,121,285,119,120,285,119,285,284,119,284,283,118,119,283,117,118,283,117,283,282,117,282,281,116,117,281,115,116,281,115,281,280,115,280,279,114,115,279,113,114,279,113,279,278,113,278,277,112,113,277,111,112,277,111,277,276,111,276,275,110,111,275,109,110,275,109,275,274,108,109,274,108,274,273,107,108,273,107,273,272,106,107,272,106,272,271,105,106,271,105,271,270,105,270,269,104,105,269,103,104,269,103,269,268,102,103,268,102,268,267,101,102,267,101,267,266,100,101,266,100,266,265,99,100,265,99,265,264,99,264,263,98,99,263,97,98,263,97,263,262,97,262,261,96,97,261,96,261,260,96,260,259,95,96,259,94,95,259,94,259,258,93,94,258,93,258,257,92,93,257,92,257,256,92,256,255,91,92,255,90,91,255,90,255,254,90,254,253,89,90,253,88,89,253,88,253,252,87,88,252,87,252,251,86,87,251,85,86,251,85,251,250,85,250,249,84,85,249,83,84,249,83,249,248,82,83,248,82,248,247,81,82,247,81,247,246,80,81,246,80,246,245,79,80,245,78,79,245,78,245,244,77,78,244,77,244,243,76,77,243,76,243,242,75,76,242,75,242,241,75,241,240,74,75,240,74,240,239,73,74,239,73,239,238,73,238,237,72,73,237,71,72,237,71,237,236,71,236,235,70,71,235,69,70,235,69,235,234,69,234,233,68,69,233,67,68,233,67,233,232,66,67,232,66,232,231,66,231,230,65,66,230,64,65,230,64,230,229,64,229,228,64,228,227,63,64,227,62,63,227,62,227,226,62,226,225,61,62,225,61,225,224,60,61,224,60,224,223,59,60,223,59,223,222,59,222,221,58,59,221,57,58,221,57,221,220,56,57,220,56,220,219,55,56,219,55,219,218,54,55,218,54,218,217,53,54,217,53,217,216,53,216,215,52,53,215,51,52,215,50,51,215,50,215,214,50,214,213,49,50,213,48,49,213,47,48,213,47,213,212,47,212,211,46,47,211,45,46,211,45,211,210,44,45,210,44,210,209,43,44,209,42,43,209,41,42,209,40,41,209,40,209,208,39,40,208,38,39,208,38,208,207,38,207,206,38,206,205,37,38,205,36,37,205,35,36,205,34,35,205,33,34,205,33,205,204,33,204,203,32,33,203,32,203,202,31,32,202,30,31,202,29,30,202,29,202,201,29,201,200,28,29,200,27,28,200,27,200,199,27,199,198,26,27,198,26,198,197,26,197,196,25,26,196,24,25,196,24,196,195,23,24,195,23,195,194,23,194,193,22,23,193,22,193,192,22,192,191,21,22,191,20,21,191,20,191,190,19,20,190,19,190,189,18,19,189,18,189,188,17,18,188,17,188,187,17,187,186,17,186,185,16,17,185,15,16,185,15,185,184,14,15,184,14,184,183,13,14,183,12,13,183,11,12,183,10,11,183,9,10,183,9,183,182,9,182,181,9,181,180,9,180,179,8,9,179,7,8,179,6,7,179,6,179,178,6,178,177,5,6,177,4,5,177,4,177,176,4,176,175,3,4,175,2,3,175,2,175,174,2,174,173,2,173,172,2,172,171,2,171,170,2,170,169,2,169,168,2,168,167,2,167,166,2,166,165,2,165,164,2,164,163,2,163,162,2,162,161,2,161,160,2,160,159,2,159,158,2,158,157,2,157,156,2,156,155,2,155,154,2,154,153,2,153,152,2,152,151,2,151,150,2,150,149,2,149,148,2,148,147,2,147,146,2,146,145,2,145,144,2,144,143,1,2,143,0,1,143,141,0,143,140,141,143,140,143,142,139,140,142,139,142,297,138,139,297,138,297,296,138,296,295,138,295,294,137,138,294,136,137,294,136,294,293,136,293,292,136,292,291,136,291,290,135,136,290,134,135,290];
 if(proximal)for(let i=0;i<p.length;i+=3)[p[i+1],p[i+2]]=[p[i+2],p[i+1]];
 geometry.setIndex(p);
 mesh(geometry,proximal?cutMat:lipBlue,root,2);
 if(!proximal){
   // Reuse the structural X-ray material policy without reinstating the
   // untrimmed PA weld. The real cut annulus remains in all three views.
   const [shell,lining,rim]=root.children;
   const glassRim=mat(0x97c3e4,5,.17);
   const glassLining=mat(0x132b4c,5,.05);
   glassRim.uniforms.substrate.value=6;glassLining.uniforms.substrate.value=5;
   for(const m of [glassRim,glassLining]){
     m.forceSinglePass=false;
     if(typeof webgl.state?.setCullFace==='function'&&typeof webgl.renderBufferDirect==='function')m.onBeforeRender=drawVesselBack;
   }
   root.userData.parts={shell,lining,rim,glassRim,glassLining};
   outer.geometry.computeBoundingSphere();
   const center=outer.geometry.boundingSphere.center;
   for(const o of [shell,lining,rim]){
     const g=o.geometry;g.computeBoundingSphere();const natural=g.boundingSphere;
     const glass=natural.clone();glass.radius+=glass.center.distanceTo(center);glass.center.copy(center);
     g.userData.naturalBounds=natural;g.userData.glassBounds=glass
   }
 }
 organ.add(root);return root
}
let separatedPulmonaryRoot=null,wallPulmonaryOutflow=null;
function syncSeparatedPulmonaryRoot(){
 const separate=comboOn()&&layers.great&&!layers.wall;
 const wallOnly=comboOn()&&layers.wall&&!layers.great;
 if(wallOnly&&!wallPulmonaryOutflow)try{wallPulmonaryOutflow=makeSeparatedPulmonaryRoot(true)}catch(_){}
 if(wallPulmonaryOutflow)wallPulmonaryOutflow.visible=wallOnly;
 const outside=major.children[1];
 if(separate&&!separatedPulmonaryRoot)try{separatedPulmonaryRoot=makeSeparatedPulmonaryRoot()}catch(_){return;}
 outside.visible=!separate;
 if(separatedPulmonaryRoot){
   separatedPulmonaryRoot.visible=separate;
   if(separate){
     const {shell,lining,rim,glassRim,glassLining}=separatedPulmonaryRoot.userData.parts;
     const glass=state.view===2,alpha=pulm.uniforms.alpha.value;
     lining.visible=!glass;
     lining.material=glass?glassLining:blueBlood;rim.material=glass?glassRim:lipBlue;
     if(glass){fade(glassRim,alpha);fade(glassLining,alpha)}
     for(const [i,o] of [shell,lining,rim].entries()){
       const g=o.geometry;g.boundingSphere=glass?g.userData.glassBounds:g.userData.naturalBounds;
       if(i)o.renderOrder=glass?shell.renderOrder:i;
     }
   }
 }
}

let pairVessel=null;
const comboArterialBatches=[null,null];
function makePairVessel(input){
 const g=new T.BufferGeometry(), names=new Set(input.flatMap(o=>Object.keys(o.geometry.attributes))),total=input.reduce((n,o)=>n+o.geometry.attributes.position.count,0);
 const paramsA=[],paramsB=[],raw=[],fields={};
 for(const k of names){
  const dim=input.find(o=>o.geometry.attributes[k]).geometry.attributes[k].itemSize;
  fields[k]=[new Float32Array(total*dim),dim];g.setAttribute(k,new T.BufferAttribute(fields[k][0],dim))
 }
 let offset=0;
 for(const [materialSlot,o] of input.entries()){
  const attrs=o.geometry.attributes,U=o.material.uniforms,n=attrs.position.count;
  for(const k of names){
   const [a,d]=fields[k],s=attrs[k],def=o.material.defaultAttributeValues[k]||[];
   for(let i=0;i<n;i++)for(let j=0;j<d;j++)a[(offset+i)*d+j]=s?s[['getX','getY','getZ','getW'][j]](i):def[j]??0
  }
  const c=U.tint.value;
  paramsA.push(new T.Vector4(c.x,c.y,c.z,U.kind.value));
  paramsB.push(new T.Vector4(U.shine.value,U.lit.value,U.substrate.value,0));
  for(let i=offset;i<offset+n;i++)fields.part[0][i]+=materialSlot*128;
  for(const i of o.geometry.index.array)raw.push(i+offset);
  offset+=n
 }
 const indices=new Uint16Array(raw),out=new Uint16Array(raw);g.setIndex(new T.BufferAttribute(out,1).setUsage(T.DynamicDrawUsage));g.computeBoundingSphere();
 const m=mat(0xff0000,5),vary='flat varying vec4 pairA,pairB;\n';
 m.uniforms.pairPaletteA=uniform(paramsA);m.uniforms.pairPaletteB=uniform(paramsB);
 m.vertexShader=vary+'uniform vec4 pairPaletteA['+input.length+'],pairPaletteB['+input.length+'];\n'+vert.replace('partId=part;','float slot=floor(part/128.);pairA=pairPaletteA[int(slot)];pairB=pairPaletteB[int(slot)];partId=part-128.*slot;');
 m.fragmentShader=vary+'#define tint pairA.xyz\n#define kind pairA.w\n#define shine pairB.x\n#define lit pairB.y\n#define substrate pairB.z\n'+frag.replace('uniform vec3 tint;','').replace('substrate,fixedClipAA','fixedClipAA').replace('picked,kind,alpha,shine,lit,section,pulseAt','picked,alpha,section,pulseAt');
 m.forceSinglePass=true;const obj=mesh(g,m,organ);obj.visible=false;
 const vn=fields.vmorph[0],an=fields.amorph[0],p=fields.position[0],z=new Float64Array(total),which=new Uint16Array(raw.length/3),buckets=new Uint32Array(8192),vmag=new Float64Array(total),restLeft=new Float64Array(total),restAtr=new Float64Array(total),posed=new Float64Array(p.length);
 let lsx=NaN,lsy,lsz,lsw,ltx,lty,da,db,dc;
 for(let i=0,j=0;i<vn.length;i+=3,j++){
   const x=p[i],y=p[i+1];
   vmag[j]=clamp(-y*.38)*Math.min(1,Math.hypot(vn[i],vn[i+1],vn[i+2])*14);
   restLeft[j]=range(x+.30*Math.min(0,y),-.095,.355);restAtr[j]=range(x,-.47,.47)
 }
 return {input,obj,depth:new T.Matrix4(),sort(a,b,c){
  const S=shapeU.value,Tn=toneU.value;
  const changed=S.x!==lsx||S.y!==lsy||S.z!==lsz||S.w!==lsw||Tn.x!==ltx||Tn.y!==lty;
  if(!changed&&a===da&&b===db&&c===dc)return;
  if(changed){
    lsx=S.x;lsy=S.y;lsz=S.z;lsw=S.w;ltx=Tn.x;lty=Tn.y;
    for(let i=0,j=0;i<p.length;i+=3,j++){
     const x=p[i],y=p[i+1],w=p[i+2],left=restLeft[j],ve=mix(lsx,lsy,left),at=mix(lsz,lsw,restAtr[j]),sh=.034*(mix(ltx,lty,left)-ve)*vmag[j];
     posed[i]=x+vn[i]*ve+an[i]*at+(w-.07)*sh;posed[i+1]=y+vn[i+1]*ve+an[i+1]*at;posed[i+2]=w+vn[i+2]*ve+an[i+2]*at+(-x+.18-.31*y)*sh
    }
  }
  da=a;db=b;dc=c;let lo=1e9,hi=-1e9;
  for(let i=0,j=0;i<p.length;i+=3,j++){
   const z0=a*posed[i]+b*posed[i+1]+c*posed[i+2];
   z[j]=z0;if(z0<lo)lo=z0;if(z0>hi)hi=z0
  }
  const scale=8190/(3*Math.max(1e-6,hi-lo));
  buckets.fill(0);
  for(let i=0,j=0;i<indices.length;i+=3,j++){const key=Math.max(0,Math.min(8191,((z[indices[i]]+z[indices[i+1]]+z[indices[i+2]]-3*lo)*scale)|0));which[j]=key;buckets[key]++}
  let at=0;
  for(let k=0;k<buckets.length;k++){const n=buckets[k];buckets[k]=at;at+=3*n}
  for(let i=0,j=0;i<indices.length;i+=3,j++){const k=which[j],at=buckets[k];out[at]=indices[i];out[at+1]=indices[i+1];out[at+2]=indices[i+2];buckets[k]+=3}
  g.index.needsUpdate=true
 }};
}
function syncPairVessel(render=false){
 const split=!layers.wall,idx=split?0:1;
 const on=comboOn()&&layers.great&&(state.view===2||state.view===1&&!split)&&(!split||separatedPulmonaryRoot?.visible);
 const active=comboArterialBatches[idx];
 if(pairVessel?.obj.visible&&(!on||pairVessel!==active)){
   pairVessel.obj.visible=false;
   for(const o of pairVessel.input)o.layers.enable(0);
   pairVessel=null;
 }
 if(!on||!render)return;
 // The intact Section/X-ray includes both arterial families and their
 // partitioned branches, all with original geometry, opacity and shaders.
 if(!active)comboArterialBatches[idx]=makePairVessel(split?
   [major.children[0],separatedPulmonaryRoot.children[0],separatedPulmonaryRoot.children[2]]:
   [0,1,2,3,6,7,8].map(i=>major.children[i]));
 pairVessel=comboArterialBatches[idx];
 const {input,obj,depth,sort}=pairVessel;obj.visible=true;
 for(const o of input)o.layers.disable(0);
 fade(obj.material,pulm.uniforms.alpha.value);
 const e=depth.multiplyMatrices(camera.matrixWorldInverse,organ.matrixWorld).elements;
 sort(e[2],e[6],e[10])
}

// Fixed teaching sections have a local contour finish. Ultrasound always
// uses the canonical volume, on the locator and in the acoustic sampler.
let teachingSection=null;
function makeTeachingSection(base,packet){
 const g=new T.BufferGeometry();
 g.userData=base.userData;g.setIndex(base.index);
 for(const [name,attr] of Object.entries(base.attributes))g.setAttribute(name,attr);
 ['position','normal','vmorph','amorph'].forEach((key,i)=>{
   const [indices,values]=packet[i],ix=decode(indices,Uint32Array),data=decode(values,Float32Array);
   const a=base.attributes[key].array.slice();
   for(let j=0;j<ix.length;j++)a[ix[j]]=data[j];
   g.setAttribute(key,new T.BufferAttribute(a,3))
 });
 return g
}
function withTeachingSection(work,arg){
 if(state.mode===4||state.view!==1||!surface.visible||!cutG.visible||frontG.visible)return work(arg);
 const back=backWall.geometry,rim=cutWall.geometry;
 teachingSection??=[makeTeachingSection(back,fixedSectionMyoFinish[0]),makeTeachingSection(rim,fixedSectionMyoFinish[1])];
 const [displayBack,displayRim]=teachingSection;
 if(back===displayBack)return work(arg);
 // EP and contact finish may be prepared on demand on the canonical objects.
 for(const key of ['ep','microSite']){
   if(back.attributes[key])displayBack.attributes[key]=back.attributes[key];
   if(rim.attributes[key])displayRim.attributes[key]=rim.attributes[key]
 }
 backWall.geometry=displayBack;cutWall.geometry=displayRim;
 try{return work(arg)}
 finally{backWall.geometry=back;cutWall.geometry=rim}
}
/* Offscreen-only presentation budget for vertically stacked/narrow screens. No time
   quantisation; the drawing of a visible monitor, sample or 3-D object is unchanged. */
var hdViewportBudget=(()=>{
 const targets=['viewport','ecg','beat','wigChart'].map(id=>document.getElementById(id));
 const budget={mask:0,refresh};
 if(!targets.every(Boolean)||!window.IntersectionObserver||!window.ResizeObserver)return {mask:0,refresh(){}};
 let stale=true,mode=-1,panel=-1,printed=false,active=false,language='';
 const allowed=()=>{
   const q=window.HDModelQuality,v=window.visualViewport;
   return !!q&&(q.isLow()||q.isAutomatic())&&!printed&&state.mode!==4&&
     (!v||Math.abs(v.scale-1)<1e-4)
 };
 // Scroll/layout callbacks do not schedule an extra high-quality or echo frame.
 // A transition into/out of pinch zoom still immediately repaints a stale canvas.
 const dirtyView=()=>{stale=true;if(active||allowed())invalidate()};
 const io=new IntersectionObserver(dirtyView,{rootMargin:'144px',threshold:0});
 const ro=new ResizeObserver(dirtyView);
 targets.forEach(el=>{io.observe(el);ro.observe(el)});ro.observe(document.documentElement);
 // CSS shifts/scrolls, including pinch-zoom on mobile, recheck against the actual
 // current rectangle before the next draw. IO alone can deliver one frame late.
 document.addEventListener('scroll',dirtyView,{capture:true,passive:true});
 for(const e of ['resize','orientationchange','pageshow'])window.addEventListener(e,dirtyView,{passive:true});
 for(const e of ['scroll','resize'])window.visualViewport?.addEventListener(e,dirtyView,{passive:true});
 document.addEventListener('fullscreenchange',dirtyView);
 window.addEventListener('beforeprint',()=>{const reveal=!!budget.mask;printed=true;stale=true;if(reveal&&typeof lastF!=='undefined'&&lastF){invalidate();draw()}});
 window.addEventListener('afterprint',()=>{printed=false;dirtyView()});
 function refresh(){
   // Explicit high is 100% uncapped. Echo is left intact, even offscreen.
   const can=allowed();
   if(!can){budget.mask=0;active=false;return}
   const lang=document.documentElement.lang;
   if(active&&mode===state.mode&&panel===state.panel&&lang===language&&!stale)return;
   active=true;mode=state.mode;panel=state.panel;language=lang;stale=false;
   const v=window.visualViewport,left=v?.offsetLeft||0,top=v?.offsetTop||0;
   const right=left+(v?.width||document.documentElement.clientWidth),bottom=top+(v?.height||document.documentElement.clientHeight);
   let mask=0;
   for(let i=0;i<targets.length;i++){
     const r=targets[i].getBoundingClientRect();
     // Never infer culling from zero-sized boxes: a hidden panel can immediately
     // become selected through keyboard/focus, independent of the observer.
     if(r.width>0&&r.height>0&&(r.bottom<top-144||r.top>bottom+144||r.right<left-144||r.left>right+144))mask|=(1<<i);
   }
   budget.mask=mask
 }
 return budget
})();

function renderModel(f){
 showStreams(f);showLabels();syncPairVessel(true);hdqRender()
}
function draw(){
 hdViewportBudget.refresh();
 // Invalidate comparison windows when the actual view, panel or integrated layer mix changes.
 let hdBits=0;
 if(state.mode===5)hdBits=(layers.wall?1:0)|(layers.great?2:0)|(layers.valve?4:0)|(layers.flow?8:0)|(layers.tree?16:0)|(layers.perfusion?32:0)|(layers.electric?64:0)|(layers.nerve?128:0);
 const hdContext=(state.mode&7)|((state.view&3)<<3)|((state.panel&15)<<5)|((state.dominance&3)<<9)|(hdBits<<11)|((state.flow?1:0)<<19);
 hdQualityRuntime.enter(state.mode,state.view,hdContext);
 syncSeparatedPulmonaryRoot();syncPairVessel();
 atlasLayers.value.set(coron.visible?1:0,major.visible?1:0,surface.visible?1:0,sub.visible?1:0);
 const f=lastF=frame(state.clock,tm);axisNotes();breathLamp(f);adjustRespiration(f);
 if(state.mode===4){
   updatePose(f);updateLeaflets(f);
   try{echoFrame(f);renderLinked(f)}
   catch(err){failEcho(err)}
   if(state.mode===4){hud(f);rxFrame(f);dirty=false;return}
 }
 updatePose(f);
 // Only presentation is culled. Current physiology, electrical fields, HUD and accessible controls stay live.
 const skip3D=!!(hdViewportBudget.mask&1);
 if(!skip3D)updateLeaflets(f);
 systemFrame(f);if(comboOn())comboFrame(f);
 poseCamera();
 if(!skip3D)withTeachingSection(renderModel,f);else showLabels();
 hud(f);rxFrame(f);
 dirty=false;
}
// Live transport advances the coupled circulation, drug exposure and cell-state
// together. A positive manual step uses the same boundary transaction as play.
// Rewinding does not have a reversible body/controller/PK history, so stop at P.
function advanceBodyClock(deltaMs){
 // Do not use mod here: ((x % 1)+1)%1 can round a phase just below
 // one to zero. Roundoff-scale boundary tolerance prevents a skipped commit.
 const beat=Math.floor(state.clock);
 let t=Math.max(0,(state.clock-beat)*tm.rr+deltaMs);
 while(t>=tm.rr-1e-8){
   t=Math.max(0,t-tm.rr);
   if(state.run)soundBeatBoundary(t);commitBody(tm,trace);
   const prepared=beatPreparation.take(tm);
   if(prepared)publishBeat(prepared.beat,prepared.trace);
   else publishBeat(solveBody());
   state.clock=Math.floor(state.clock)+1
 }
 state.clock=Math.floor(state.clock)+t/tm.rr
}
// A loop is an explicit repeated inspection of the same solved beat, not a
// transport command. This also permits recovery windows crossing the next P.
function advancePreviewClock(deltaMs){
 const {a,b}=windowFor(tm,tm.beats[mod(Math.floor(state.clock),tm.cycles)],state.loop);
 const t=mod(state.clock)*tm.rr,offset=state.loop===4?recoveryLoopTime(t,tm):t;
 if(b>a)state.clock=Math.floor(state.clock)-Number(offset>=tm.rr)+(a+mod(offset+deltaMs-a,b-a))/tm.rr
}
function playloop(stamp){
 let delta=stamp-previous;previous=stamp;
 const hdPlaying=state.run&&!document.hidden&&!document.querySelector('dialog[open]');
 hdViewportBudget.refresh();
 hdQualityRuntime.play(hdPlaying&&!(hdViewportBudget.mask&1),stamp);
 if(hdPlaying){
    const deltaMs=pacingMs(delta)*state.speed;
    if(state.loop>=0)advancePreviewClock(deltaMs);
    else {
      advanceBodyClock(deltaMs);
      if(lab.focus>=0){
        const {a,b}=windowFor(tm,tm.beats[mod(Math.floor(state.clock),tm.cycles)],lab.focus);
        const t=mod(state.clock)*tm.rr;
        if(t<a||t>b) cancelRange();
      }
    }
    dirty=true
 }
 scheduleSounds();
 if(dirty){
   const started=performance.now();
   draw();
   const hdSubmitMs=performance.now()-started;
   backgroundPrep.sample(delta,hdSubmitMs);
   hdQualityRuntime.tick(stamp,delta,hdSubmitMs)
 }
 beatPreparation.schedule(tm);
 requestAnimationFrame(playloop)
}
