const TAU=Math.PI*2,T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), vec=p=>Array.isArray(p)?V(...p):p;
const root=$('viewport'), camera=new T.PerspectiveCamera(31,1,.08,80),scene=new T.Scene();
function renderer(){
 try{return new T.WebGLRenderer({canvas:$('heart'),alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})}
 catch(e){$('noGL').hidden=false;root.style.zIndex=6;throw e}
}
const webgl=renderer();
webgl.linkVisibleFirstFrame();
webgl.setClearColor(0,0);camera.position.z=15;
// Anatomy geometry moves in its vertex buffers/shader, not by replacing
// its node transforms. Keep static local matrices so Three only rebuilds
// their world matrices when the combining organ or a local parent moves.
function fixedLocal(o){o.matrixAutoUpdate=false;o.updateMatrix();return o}
const organ=fixedLocal(new T.Group());fixedLocal(scene);scene.add(organ);
const matrixRotation=new T.Quaternion();
let subjectScaleView=true;
function syncOrganWorld(){
 // The common scene parent moves the entire mesh, all vascular trees, valve
 // attachments, activation fronts, picking and particle paths together.
 // The linked scan has its own cm conversion in beam.unit. Never apply size twice.
 const k=subjectScaleView&&state.mode!==4?(populationExample(bodySim.adultVariant)?.length??1):1;
 if(organ.scale.x!==k){organ.scale.setScalar(k);organ.updateMatrix()}
 const q=organ.quaternion,r=matrixRotation;
 if(!(Object.is(r.x,q.x)&&Object.is(r.y,q.y)&&Object.is(r.z,q.z)&&Object.is(r.w,q.w))){
   matrixRotation.copy(organ.quaternion);organ.updateMatrix()
 }
 organ.updateWorldMatrix(true,false)
}
function group(parent=organ,moving=false){
 const g=new T.Group();if(!moving)fixedLocal(g);parent.add(g);return g
}
let surface=group(),frontG=group(),cutG=group(),cavityG=group(),major=group(),majorIn=group(),sub=group(),coron=group(),elect=group(),nerves=group(),flow=group(),wires=group();
const uniform=(value)=>({value});
const viewU=uniform(0),shapeU=uniform(new T.Vector4()),toneU=uniform(new T.Vector4()),pulseU=uniform(new T.Vector4()),senseU=uniform(new T.Vector4());
const fixedClipAA=uniform(0);
const recoveryU=uniform(new T.Vector4());
const atrialU=uniform(new T.Vector4());
function updatePose(f){
 const {tm,t,drive}=f;comboU.value.set(0,0,0,0);
 shapeU.value.set(f.rv,f.lv,f.ra,f.la);
 toneU.value.set(f.tension[3],f.tension[2],f.tension[0],f.tension[1]);
 pulseU.value.set(t,tm.rr,tm.q,tm.rv);
 const prior=state.loop===4?tm:tm.prev??tm;
 const rt=recoveryTime(t,tm,prior),[l,r]=(rt>t?prior:tm).recovery;
 atrialU.value.set(recoveryPhase(t,tm.ta[0]),recoveryPhase(t,tm.ta[1]),tm.raEnd,tm.pe-tm.la);
 recoveryU.value.set(recoveryPhase(rt,l),rt>=r[1]?1:recoveryPhase(rt,r),wave(rt,...l),wave(rt,...r));
 senseU.value.set(state.mode,tm.qr,tm.stress,state.mode===2?tm.septMs:state.vagus);
}
const rgb=c=>V(...[16,8,0].map(i=>((c>>i)&255)/255));
const comboU=uniform(new T.Vector4());
const donorU=uniform(new T.Vector2());
const zoneU=uniform(new T.Vector4()),pickedU=uniform(0),clipProbe=uniform(new T.Vector4(0,0,0,-1));
let meshTag=0;
// Object-locked tissue finishes. Four independent, seamless channels:
// lobule relief, coarse marbling, directional bundles, fine collagen grain.
// The one shared tile is filtered with mipmaps, never rebuilt during a beat.
function makeTissueTile(){
 const w=256,d=new Uint8Array(w*w*4),r=new Float32Array(w*w);
 let seed=0x37880b;
 for(let i=0;i<r.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;r[i]=seed/4294967296}
 function at(x,y,k=0){return r[((x+31*k)&255)+(((y+19*k)&255)<<8)]}
 // Interpolate horizontally once per fixed sample column and lattice
 // row. Keep those exact JS doubles until the original vertical blend.
 // This also serves the three channels with a moving vertical ordinate.
 function columns(X,Y,k){
   const rows=new Float64Array(w*Y);
   for(let i=0;i<w;i++){
     const x=i/w*X,lo=Math.floor(x),a=x-lo,h=a*a*(3-2*a);
     const l=lo&(X-1),r=(lo+1)&(X-1);
     for(let j=0;j<Y;j++)rows[j*w+i]=mix(at(l,j,k),at(r,j,k),h)
   }
   return rows
 }
 function fb(rows,i,v,Y){
   const y=v*Y,j=Math.floor(y),b=y-j,t=b*b*(3-2*b);
   return mix(rows[(j&(Y-1))*w+i],rows[((j+1)&(Y-1))*w+i],t)
 }
 const f8=columns(8,8,0),f16=columns(16,16,1),f32=columns(32,32,2),f64=columns(64,64,3);
 const bundleA=columns(8,32,6),bundleB=columns(8,64,7),bundleC=columns(16,128,8);
 const grain=columns(128,128,9);
 // For the bounded [0,1] tile, the atlas noise is in [0,1].
 // The original search's integer feature locations are therefore -1…17.
 const width=19,featureX=new Float64Array(width*width),featureY=featureX.slice();
 for(let t=-1;t<=17;t++)for(let s=-1;s<=17;s++){
   const n=(t+1)*width+s+1;
   featureX[n]=s+.12+.76*at(s&15,t&15,4);
   featureY[n]=t+.12+.76*at(s&15,t&15,5)
 }
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
   const n=4*(i+j*w),u=i/w,v=j/w;
   const a=fb(f8,i,v,8),b=fb(f16,i,v,16),c=fb(f32,i,v,32),e=fb(f64,i,v,64);
   const x=u*16+.64*a+.25*c,y=v*16+.60*b+.21*e,I=Math.floor(x),J=Math.floor(y);
   let near=9,next=9;
   for(let t=J-1;t<=J+1;t++)for(let s=I-1;s<=I+1;s++){
     const n=(t+1)*width+s+1,dx=featureX[n]-x,dy=featureY[n]-y;
     const sq=dx*dx+dy*dy;
     if(sq<near){next=near;near=sq}else if(sq<next)next=sq
   }
   const swirl=v+.056*a+.019*b+.005*e;
   d[n]=255*clamp(.34+.48*(1-near*1.68)-.24*(1-range(next-near,0,.26))+.25*(c-.5));
   d[n+1]=255*clamp(.52*a+.29*b+.19*c);
   d[n+2]=255*clamp(.33*fb(bundleA,i,swirl,32)+.43*fb(bundleB,i,swirl,64)+.24*fb(bundleC,i,swirl,128));
   d[n+3]=255*clamp(.36*e+.40*fb(grain,i,v,128)+.24*at(i,j,11));
 }
 const map=new T.DataTexture(d,w,w,T.RGBAFormat,T.UnsignedByteType);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
 map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}
const tissueTile=uniform(makeTissueTile());
const atlasLayers=uniform(new T.Vector4(1,1,1,1));
// Only sample static geometry when the branch layout changes. No additional
// triangles or render passes. R = adventitial bed, G = branch contact,
// B = contact with adjacent static structures. The coloured fat is schematic:
// distribution follows the grooves and existing vessels, not a thickness map.
// Brigham et al., J Cardiovasc Transl Res 2024, doi:10.1007/s12265-024-10505-x.
const anatomicalContacts=new Map(),arterialFinishBinding=new Map(); // one Uint8 field per coronary layout
function copyArterialRootFinish(){
 for(const [g,mapping] of arterialFinishBinding){
   const attr=g.attributes.arterialRootFinish,out=attr.array;
   for(const [i,w,j] of mapping){
     const a=w.attributes.microSite;
     out[i*3]=a?.array[j*3]||0;out[i*3+1]=a?.array[j*3+1]||0;out[i*3+2]=a?.array[j*3+2]||0
   }
   attr.needsUpdate=true
 }
}
function shadeAnatomicalContacts(){
 const layout=state.dominance,cached=anatomicalContacts.get(layout);
 if(cached){
   for(const [attribute,values] of cached){
     attribute.array.set(values);attribute.needsUpdate=true
   }
   copyArterialRootFinish();return
 }
 const painted=[];
 const walls=[backWall,frontWall,cutWall];
 // Same signed spatial key, including any aliases. Ordinary cardiac
 // coordinates fit the fast direct table; retain the exact Map path
 // for other keys rather than clipping a future geometry.
 const baseKey=32768,buckets=new Array(baseKey*2),overflow=new Map(),scale=3;
 // Use the uncompressed venous surface even when dominance is changed in inspiration.
 const rest=new Map(branchVars.map(({g,copy})=>[g,copy]));
 const vertices=g=>rest.get(g)||g.attributes.position.array;
 function addTarget(o){
   const g=o.geometry,p=vertices(g);
   let attr=g.attributes.microSite;
   if(!attr || attr.count!==p.length/3){attr=new T.BufferAttribute(new Uint8Array(p.length),3,true);g.setAttribute('microSite',attr)}
   const out=attr.array;out.fill(0);attr.needsUpdate=true;painted.push(attr);
   for(let j=0;j<p.length;j+=3){
     const key=Math.floor(p[j]*scale)+64*Math.floor(p[j+1]*scale)+4096*Math.floor(p[j+2]*scale);
     let bucket;
     if(key>=-baseKey&&key<baseKey){
       const slot=key+baseKey;bucket=buckets[slot]??=([])
     }else{
       bucket=overflow.get(key);if(!bucket)overflow.set(key,bucket=[])
     }
     // Targets are appended mesh by mesh. Skip an entire run when an
     // imprint cannot affect that mesh, not one vertex at a time.
     let run=bucket[bucket.length-1];
     if(!run||run.o!==o)bucket.push(run={o,p,out,indices:[]});
     run.indices.push(j);
   }
 }
 // First collect vessel vertices only, so the atrial sleeves inherit the
 // local wall colour but no false groove appears between welded branches.
 for(const o of major.children)addTarget(o);
 for(const o of [backWall,frontWall]){
   const p=vertices(o.geometry);
   for(let j=0;j<p.length;j+=6){
     const x=p[j],y=p[j+1];if(y<-.42&&x> -1.3)continue;
     imprint(x,y,p[j+2],.30,1,0,0,o);
   }
 }
 for(const o of walls)addTarget(o);
 function imprint(x,y,z,radius,strength,contact,r,owner){
   const lo=Math.floor((x-radius)*scale),hi=Math.floor((x+radius)*scale);
   const front=Math.floor((z-radius)*scale),back=Math.floor((z+radius)*scale);
   const low=Math.floor((y-radius)*scale),high=Math.floor((y+radius)*scale);
   const rr=radius*radius;
   for(let a=front;a<=back;a++)for(let b=low;b<=high;b++)for(let c=lo;c<=hi;c++){
     const key=c+64*b+4096*a;
     const bucket=key>=-baseKey&&key<baseKey?buckets[key+baseKey]:overflow.get(key);
     if(!bucket)continue;
     for(let t=0;t<bucket.length;t++){
       const {o,p,out,indices}=bucket[t];
       if(o===owner||o.parent===major&&(!owner||owner.material===o.material))continue;
       for(let j=0;j<indices.length;j++){
         const i=indices[j];
         const dx=p[i]-x,dy=p[i+1]-y,dz=p[i+2]-z,ds=dx*dx+dy*dy+dz*dz;
         if(ds>=rr)continue;
         if(owner){
           const k=1-ds/rr;
           if(owner.parent===surface||owner.parent===frontG){
             if(o.parent===major)out[i]=Math.max(out[i],255*strength*k*k);
           }else out[i+2]=Math.max(out[i+2],255*strength*k*k);
         }else{
           const dist=Math.sqrt(ds);
           out[i]=Math.max(out[i],255*strength*(1-range(dist,.74*r,radius)));
           out[i+1]=Math.max(out[i+1],255*contact*(1-range(dist,r*.81,r*1.50+.073)));
         }
       }
     }
   }
 }
 for(const [k,[name,type,rad,pts,taper]] of TREE.entries()){
   const line=curve(pts),count=Math.ceil(line.getLength()/.05);
   // At the finer scale the coronary uses the same three bytes as an axial
   // direction for its longitudinal sheen, not as surface displacement.
   const g=coron.children[k]?.geometry,rings=clamp(pts.length*2,20,150);
   if(g&&!g.attributes.microSite&&g.attributes.position.count===11*(rings+1)){
     const axis=new Int8Array(g.attributes.position.count*3);
     for(let i=0;i<=rings;i++){
       const t=line.getTangentAt(i/rings).multiplyScalar(127);
       for(let j=0;j<11;j++){
         const a=(i*11+j)*3;axis[a]=Math.round(t.x);axis[a+1]=Math.round(t.y);axis[a+2]=Math.round(t.z);
       }
     }
     g.setAttribute('microSite',new T.BufferAttribute(axis,3,true))
   }
   for(let n=0;n<=count;n++){
     const v=line.getPointAt(n/count),r=mix(rad,rad*taper,n/count);
     const weight=range(r,.009,.062);
     imprint(v.x,v.y,v.z,.115+Math.min(.30,4.35*r),(.32+.68*weight)*(name?1:.76),.53+.47*weight,r,null);
   }
 }
 for(const o of major.children.concat(sub.children)){
   const p=vertices(o.geometry),scaffold=o.parent===sub;
   for(let i=0;i<p.length;i+=scaffold?9:6)
      imprint(p[i],p[i+1],p[i+2],scaffold?.16:.25,scaffold?.69:.95,0,0,o);
 }
 anatomicalContacts.set(layout,painted.map(attr=>[attr,attr.array.slice()]));copyArterialRootFinish()
}
const vert=`
attribute vec4 ep;
attribute float part;
attribute vec3 detail;
attribute vec3 microSite;
attribute vec2 leafUV;
attribute vec3 capRest;
attribute float endoRelief;
attribute float ostialVein;
attribute vec3 arterialRootFinish;
const float role=SURFACE_ROLE;
varying vec3 tissueN,bed;
varying vec2 leafOrCuff;
varying float reliefGrade;
attribute vec2 chamberWeights;
attribute vec3 vmorph;
attribute vec3 amorph;
varying vec3 P,N,E,C;
varying vec4 timingOrFinish;
varying float partId;
varying float sliceSide;
uniform vec4 shape,tone,probeEquation;
varying vec2 region;
void main(){
 float left=smoothstep(-.095,.355,position.x+.30*min(0.,position.y));
 float vent=mix(shape.x,shape.y,left);
 float atr=mix(shape.z,shape.w,smoothstep(-.47,.47,position.x));
 float tension=mix(tone.x,tone.y,left);
 vec3 p=position+vmorph*vent+amorph*atr;
 float shear=.034*(tension-vent)*clamp(-position.y*.38,0.,1.);
 p.xz+=vec2(position.z-.07,-position.x+.18-.31*position.y)*shear*min(1.,length(vmorph)*14.);
 region=chamberWeights;
 tissueN=normal;bed=microSite;reliefGrade=endoRelief;
 // Leaflet coordinates (4) do not share a draw with ostial finishes
 // (1, 2, 5, 6); AP timing (1, 2, 7) is not sampled on vessel walls
 // (5, 6). Route their original floats through disjoint uses of the
 // same interpolators. No packing, conversion or loss of precision.
 leafOrCuff=role==4.?leafUV:vec2(ostialVein,0.);
 timingOrFinish=role==5.?vec4(arterialRootFinish,0.):ep;
 vec4 v=modelViewMatrix*vec4(p,1.);
 sliceSide=dot(probeEquation,vec4(p,1.));partId=part; P=position;
 if(role>=8.&&capRest.x> -90.)P=capRest; N=normalMatrix*normal; E=-v.xyz; C=detail;
 gl_Position=projectionMatrix*v;
}`;
const frag=`
varying vec3 tissueN,bed;
varying vec2 leafOrCuff;
varying float reliefGrade;
uniform sampler2D tissueAtlas;
uniform float substrate,fixedClipAA;
uniform vec4 tissueLayers;
varying vec3 P,N,E,C;
varying vec4 timingOrFinish;
varying float partId;
varying float sliceSide;
uniform mat3 normalMatrix; uniform vec2 donor;
uniform vec3 tint;
uniform float picked,kind,alpha,shine,lit,section,pulseAt;
const float role=SURFACE_ROLE;
uniform vec4 tone,pulse,sense,zone,combined,recovery,atrialTime;
varying vec2 region;
float hash(vec3 p){
 p=fract(p*.1031);
 p+=dot(p,p.zyx+31.32);
 return fract((p.x+p.y)*p.z);
}
float valueNoise(vec3 p){
 vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),u.x),u.y),u.z);
}
// Rest-space projections, not screen noise. A single atlas spans both halves
// of the myocardium. Tilt the striae gradually around the ventricular axis.
vec4 organMap(vec3 q,vec3 axis){
  vec3 a=axis*axis;a*=a;a/=max(1.e-6,dot(a,vec3(1.)));
  return texture2D(tissueAtlas,q.zy+vec2(.32,.48))*a.x+
         texture2D(tissueAtlas,q.xz+vec2(.76,.11))*a.y+
         texture2D(tissueAtlas,q.xy)*a.z;
}
// Qualitative outer/inner bundle orientation, not a DTI measurement.
// Axes run closer to the AV groove in the basal RV; the inner-facing chart
// turns the other way. Opposite charts blend before their projection flips.
// Lombaert et al., IEEE TMI 2012, doi:10.1109/TMI.2012.2192743.
vec4 wallMap(vec3 p,vec3 axis){
  vec3 a=axis*axis;a*=a;a/=max(1.e-6,dot(a,vec3(1.)));
  float lower=1.-smoothstep(-.64,.11,p.y);
  float slant=mix(.23,.52,lower);
  float tilt=slant*(.86+.34*smoothstep(-1.48,1.18,p.x));
  float around=p.y+.053*p.x*p.z+.039*p.x*p.x-.12*p.z;
  float xz=p.x+.07*p.y*p.z;
  vec2 side=vec2(p.z,around-tilt*p.z*sign(axis.x));
  vec2 anterior=vec2(xz,around+tilt*p.x*sign(axis.z));
  vec2 axial=vec2(xz,p.z+.16*xz-.16*p.y);
  return texture2D(tissueAtlas,side*.62+vec2(.32,.48))*a.x+
         texture2D(tissueAtlas,axial*.62+vec2(.76,.11))*a.y+
         texture2D(tissueAtlas,anterior*.62)*a.z;
}
vec3 filmRelief(vec3 n,float height,float viewCos){
  #if __VERSION__ >= 300
  // Analytic derivatives on the animated surface preserve smooth normals,
  // limit grazing angles and avoid a tangent discontinuity at chart seams.
  vec3 x=dFdx(-E),y=dFdy(-E);
  vec3 a=cross(y,n),b=cross(n,x);
  float D=dot(x,a);
  vec3 g=(dFdx(height)*a+dFdy(height)*b)*(sign(D)/max(1.e-10,abs(D)));
  return normalize(n-g*(smoothstep(.03,.40,viewCos)*inversesqrt(1.+10.*dot(g,g))));
  #else
  return n;
  #endif
}
// Keep the same epicardial material at a welded arterial root as at
// the corresponding donor face. Interpolate only the material, not anatomy.
struct EpicardialFinish{vec3 color;float shadow,bump,rough,spec,glaze,resin;};
EpicardialFinish epicardialFinish(vec4 f,float broad,float ca,vec2 chamber,vec3 bedInfo,float relief){
 EpicardialFinish fOut;
 float cloud=f.g-.5,bundle=f.b-.5,grain=f.a-.5;
 float hue=.62*(broad-.5)+.65*cloud;
 float bShadow=bedInfo.b*mix(tissueLayers.y,tissueLayers.w,ca);
     float shade=bedInfo.g*tissueLayers.x;
     float ridge=bedInfo.r;
     float atrial=smoothstep(.08,.91,P.y);
     vec4 fatMap=organMap(P*.75+vec3(.36,-.05,.48),tissueN);
     float fatRelief=.70*fatMap.r+.30*f.r;
     float adipose=smoothstep(.20,.72,ridge+.55*cloud+.36*(fatRelief-.44)+.26*(broad-.5));
     adipose*=1.-ca;
     vec3 heart=mix(vec3(.618,.183,.153),vec3(.623,.196,.218),atrial);
     heart+=hue*vec3(.32,.25,.20)+(.156*bundle+.105*grain)*vec3(1.,.88,.80);
     float squeeze=mix(mix(tone.x,tone.y,chamber.x),mix(tone.z,tone.w,chamber.x),chamber.y);
     heart+=.042*squeeze*vec3(1.,.64,.38);
     // Creamy, irregular lobules over the existing coronary trajectories.
     vec3 pad=mix(vec3(.701,.346,.185),vec3(.994,.858,.614),clamp(.23+.68*fatRelief+.74*cloud+.21*(broad-.5),0.,1.));
     pad+=.07*grain;
     heart=mix(heart,pad,adipose*.855);
     // A thin, interrupted connective sheath, never an extra flow channel.
     float veil=smoothstep(.12,.39,bundle+grain*.33+.28*(fatMap.g-.5));
     heart+=vec3(.078,.084,.068)*veil*(1.-adipose*.60);
     // Keep the educational venous/arterial colour key on the luminal side.
     vec3 lining=mix(vec3(.236,.310,.449),vec3(.586,.159,.186),C.g/max(.001,ca));
     lining+=hue*vec3(.16,.13,.14)+.084*grain+.121*bundle;
     lining*=1.02-.34*C.b;
     // The ridge is geometry; this faint crest contrast only reveals its surface.
     float crest=smoothstep(.035,.88,relief);
     lining+=vec3(.033,.028,.024)*crest;
     fOut.color=mix(heart,lining,ca);
     fOut.shadow=clamp(.41*shade+.37*bShadow+.11*ca,0.,.63);
     fOut.bump=.011*cloud+.0022*bundle+.00105*grain+.0046*ca*relief+adipose*(.012+.016*(fatRelief-.54));
     fOut.rough=clamp(.35+.15*adipose+.38*grain+.14*cloud,.22,.72);
     fOut.spec=.31-.10*adipose-.082*ca;
     fOut.glaze=.94-.36*adipose-.28*ca;
     fOut.resin=.85-.27*ca;
 return fOut;
}
void main(){
 if(sliceSide>0.)discard;
 vec3 n=normalize(N);
 // Three reverses the winding test in its BackSide pass. Preserve the
 // same physical face normal as the equivalent DoubleSide fragment.
 #ifdef FLIP_SIDED
 n=-n;
 #else
 if(!gl_FrontFacing)n=-n;
 #endif
 vec3 v=normalize(E);
 if((role==2.||role>=8.)&&dot(n,v)<0.)n=-n;
 vec3 color=tint;
 float spec=shine,cutAA=1.;
 // Code 4–5 is a pulmonary sleeve; retain its original section clipping.
 const bool vesselWall=role==5.;
 float ostialMix=leafOrCuff.x;
 vec3 rootFinish=timingOrFinish.xyz;
 vec4 localAP=timingOrFinish;
 bool nativePulmonaryCuff=vesselWall&&ostialMix>3.5;
 if(vesselWall&&combined.x<.5&&sense.x!=1.&&section>.5&&(ostialMix<0.||ostialMix>1.5&&!nativePulmonaryCuff)){
   // Smooth coverage only for the fixed teaching aperture, never the
   // deformed scanning plane or the deliberate translucent layers.
   float plane=kind==6.?(ostialMix>1.5?.095:.02):.68;
   float knife=min(P.z-plane-smoothstep(.88,1.36,P.y)*.74,
                   min(min(P.x+.89,.94-P.x),1.38-P.y));
   #if __VERSION__ >= 300
   if(fixedClipAA>.5&&section==1.&&alpha>=.999){
      // The derivative is needed only in a narrow band at the cut line.
      if(knife>.06)discard;
      if(knife>-.06){
         float width=clamp(.51*fwidth(knife),.00001,.055);
         cutAA=1.-smoothstep(-width,width,knife);
         if(cutAA<=0.)discard;
      }
   }else
   #endif
   if(knife>0.)discard;
   if(P.x>1.19&&P.z<-.43&&P.z>-1.12&&P.y<2.04&&P.x<2.05)discard;
   // The joined SVC needs no box cut. The old box notched the right pulmonary artery.
   if(P.x< -1.4&&P.y>.21&&P.y<.61&&P.z<0.)discard;
 }
 float mask=1., opacity=alpha, ca=clamp(C.r+C.g,0.,1.);
 float fac=clamp(dot(n,v),0.,1.);
 vec3 l=normalize(vec3(-.54,.74,.68));
 float shadow=0.,resin=0.,bump=0.,rough=.5,glaze=0.;
 // External sleeve follows the same venous finish on both sides of
 // its attachment. The cut still reads as cut tissue, not a solid disk.
 bool cavalWall=role==1.&&ostialMix>0.;
 bool cavalTube=vesselWall&&kind==5.&&abs(partId-14.)<.5&&substrate==0.;
 bool tissue=(role==1.&&!cavalWall)||role==2.||role==8.;
 bool aorta=vesselWall||role==9.||cavalWall;
 if(cavalWall)color=vec3(.27843,.42745,.64706); // vena, #476da5
 if(tissue){
   vec4 f=wallMap(P,tissueN);
   float broad=valueNoise(P*2.62);
   float cloud=f.g-.5,bundle=f.b-.5,grain=f.a-.5;
   float hue=.62*(broad-.5)+.65*cloud;
   float bShadow=bed.b*mix(tissueLayers.y,tissueLayers.w,ca);
   if(role==1.){
     EpicardialFinish s=epicardialFinish(f,broad,ca,region,bed,reliefGrade);
     color=s.color;shadow=s.shadow;bump=s.bump;rough=s.rough;spec=s.spec;glaze=s.glaze;resin=s.resin;
     if(section>1.5&&alpha<.98)opacity*=mix(1.,.13,ca)*(.68+.53*pow(1.-fac,1.04));
   }else{
     vec2 cutCoord=mat2(.71,-.66,.66,.71)*P.xy+vec2(.27*P.z,.093*P.x*P.y+.046*P.y*P.y);
     vec4 cutSample=texture2D(tissueAtlas,cutCoord*1.15);
     float line=.36*bundle+.40*cloud+.38*(cutSample.b-.5)+.22*(broad-.5);
     vec3 wall=mix(vec3(.825,.375,.302),vec3(.69,.238,.191),smoothstep(.02,.94,C.b));
     if(role==2.&&ostialMix>0.)wall=mix(wall,vec3(.545,.624,.745),ostialMix);
     color=wall+line*vec3(.31,.252,.22)+.14*grain+.063*(cutSample.g-.5);
     color=mix(color,vec3(.968,.719,.51),bed.r*.57*(1.-ca));
     color+=vec3(.065,.049,.039)*smoothstep(.79,.99,ca);
     shadow=.10*bShadow+.05*bed.g*tissueLayers.x;
     spec=.156;glaze=.28;rough=.70;resin=.71;
     bump=.0031*bundle+.0026*grain+.0027*(cutSample.b-.5)+.011*cloud;
   }
 }else if(aorta||role==3.||role==4.){
   vec3 q=vec3(P.y-.21*P.z,P.x+.105*P.z*P.y,P.z-.17*P.x);
   vec4 f=organMap(q*.62,tissueN.yxz);
   float cloud=f.g-.5,vein=f.b-.5,grain=f.a-.5;
   if(aorta){
     float isArterial=step(color.b,color.r);
     if(substrate==6.||role==9.){
       color=mix(vec3(.737,.766,.830),vec3(.982,.685,.546),isArterial);
       color+=.127*cloud+.072*grain;
       spec=.18;glaze=.30;rough=.52;resin=.4;
       bump=.004*cloud+.002*grain;
     }else if(substrate==5.){
       color=mix(vec3(.126,.133,.226),vec3(.324,.070,.112),isArterial)+.063*cloud;
       spec=.06;glaze=.07;rough=.57;
     }else{
       vec3 adventitia=mix(vec3(.351,.46,.635),vec3(.777,.273,.246),isArterial);
       color=mix(color,adventitia,.74)+.084*cloud+.115*vein+.049*grain;
       // The welded vein and its native cuff are not separate occluders.
       float seat=(cavalWall||cavalTube)?0.:tissueLayers.z*bed.r;
       vec3 neck=mix(vec3(.408,.318,.461),vec3(.607,.203,.211),isArterial);
       color=mix(color,neck,seat*(.44+.22*cloud));
       color+=vec3(.053,.066,.057)*smoothstep(.12,.33,cloud+.48*grain);
       spec=.285;glaze=.77;resin=.57;rough=.42+.30*grain;
       shadow=.24*bed.b*(cavalWall?1.-ostialMix:1.)+.135*seat;
       bump=.0066*cloud+.00085*grain+.0021*vein;
     }
   }else if(role==3.){
     float red=step(color.b,color.r);
     vec3 tube=mix(vec3(.226,.429,.618),vec3(.731,.130,.12),red);
     color=mix(tube,tint,sense.x==1.?.59:.19)+.114*cloud+.075*vein+.040*grain;
     spec=.26;glaze=.76;rough=.43;resin=.46;
     bump=.0035*cloud+.00062*grain;
   }else if(substrate==1.){
     // Normalised leaflet coordinates remain attached to the moving collagen.
     vec2 site=leafOrCuff;
     if(site.x>=0.){
       vec4 lamina=texture2D(tissueAtlas,vec2(site.x*.97,.36*site.y+.059*sin(site.x*3.14159)));
       vec4 rays=texture2D(tissueAtlas,site.yx*vec2(.41,.71));
       cloud=lamina.g-.5;vein=.74*(lamina.b-.5)+.32*(rays.b-.5);grain=lamina.a-.5;
     }
     float width=.070;
     #if __VERSION__ >= 300
       width=max(width,min(.19,.91*fwidth(site.y)));
     #endif
     float lip=smoothstep(1.-width,1.,site.y);
     float hinge=(1.-smoothstep(.0,.22,site.y))*step(.0,site.x);
     color=mix(vec3(.871,.729,.648),vec3(1.,.952,.828),lip);
     color=mix(color,vec3(.74,.515,.409),hinge*.63);
     color+=.16*cloud+.216*vein+.057*grain;
     spec=.28;glaze=.89;resin=.60;rough=.36;shadow=.15*hinge;
     bump=.003*cloud+.0015*vein+.00045*grain;
   }else if(substrate==2.){
     color=vec3(.873,.662,.528)+.082*cloud+.083*vein;
     spec=.185;glaze=.42;resin=.47;rough=.40;
     bump=.0018*cloud+.0005*vein;
   }else{
     vec3 muscle=mix(vec3(.33,.255,.337),vec3(.590,.228,.209),smoothstep(-.08,.20,color.r-color.b));
     color=mix(color,muscle,.30)+.091*cloud+.142*vein+.087*grain;
     spec=.203;glaze=.65;rough=.45;resin=.53;
     bump=.0044*cloud+.0016*vein+.00064*grain;
   }
 }else if(substrate==3.){
   color=mix(tint,vec3(.895,.793,.652),.47);
   spec=.107;glaze=.39;resin=.22;rough=.58;
 }else if(substrate==4.){
   color=mix(tint,vec3(.976,.884,.745),.83);
   spec=.193;glaze=.82;resin=.22;rough=.40;
 }
 // The atrial sleeve's texture blends along the new *shared* surface,
 // never over a disconnected pipe. Outside the anatomical transition the
 // original wall/vessel paths run untouched.
 float localCuff=nativePulmonaryCuff?clamp(ostialMix-4.,0.,1.):ostialMix>1.5?clamp(ostialMix-2.,0.,1.):ostialMix;
 if(vesselWall&&(substrate==0.||nativePulmonaryCuff)&&ostialMix>1.5&&localCuff<.999){
   float u=smoothstep(0.,1.,localCuff);
   vec3 tissueBed=nativePulmonaryCuff?rootFinish*(1.-u):mix(rootFinish,bed,u);
   EpicardialFinish s=epicardialFinish(wallMap(P,tissueN),valueNoise(P*2.62),ca,region,tissueBed,reliefGrade);
   color=mix(s.color,color,u);shadow=mix(s.shadow,shadow,u);bump=mix(s.bump,bump,u);
   rough=mix(s.rough,rough,u);spec=mix(s.spec,spec,u);glaze=mix(s.glaze,glaze,u);resin=mix(s.resin,resin,u);
 }else if((vesselWall||cavalWall)&&!cavalTube&&localCuff>=0.&&localCuff<.999){
   float blend=smoothstep(0.,1.,localCuff);
   vec4 wf=wallMap(P,tissueN);
   float cloud=wf.g-.5,bundle=wf.b-.5,grain=wf.a-.5;
   float broad=valueNoise(P*2.62);
   float hue=.62*(broad-.5)+.65*cloud;
   vec3 heart=mix(vec3(.618,.183,.153),vec3(.623,.196,.218),smoothstep(.08,.91,P.y));
   heart+=hue*vec3(.32,.25,.20)+(.156*bundle+.105*grain)*vec3(1.,.88,.80);
   heart+=.042*mix(tone.z,tone.w,smoothstep(-.47,.47,P.x))*vec3(1.,.64,.38);
   vec3 lining=mix(vec3(.236,.310,.449),vec3(.586,.159,.186),C.g/max(.001,ca));
   lining+=hue*vec3(.16,.13,.14)+.084*grain+.121*bundle;
   lining*=1.02-.34*C.b;
   color=mix(mix(heart,lining,ca),color,blend);
   shadow=mix(.11*ca,shadow,blend);spec=mix(.31-.082*ca,spec,blend);
   rough=mix(clamp(.35+.38*grain+.14*cloud,.22,.72),rough,blend);
   glaze=mix(.94-.28*ca,glaze,blend);resin=mix(.85-.27*ca,resin,blend);
   bump=mix(.011*cloud+.0022*bundle+.00105*grain,bump,blend);
 }
 if(cavalWall&&section>1.5&&alpha<.98)opacity*=mix(1.,.13,ca)*(.68+.53*pow(1.-fac,1.04));
 n=filmRelief(n,bump,fac);
 float diff=max(0.,dot(n,l));
 float edge=pow(1.-fac,2.6);
 vec3 h=normalize(l+v);
 float hl=max(0.,dot(n,h));
 float back=max(0.,dot(n,normalize(vec3(.79,.63,-.43))));
 // Wrapped diffuse and a red-biased terminator suggest moist tissue; a soft
 // studio strip sits above a broad sheen. Highlights desaturate, not clip.
 float light=clamp((dot(n,l)+.29)/1.29,0.,1.);
 vec3 lighting=vec3(.387,.351,.370)+vec3(.613,.618,.602)*light+.193*fac;
 vec3 outCol=color*lighting;
 outCol+=resin*vec3(.105,.029,.014)*(1.-diff)*(.45+.55*fac);
 outCol+=vec3(.177,.205,.25)*(.52*edge+.93*pow(back,3.));
 outCol+=vec3(.066,.021,.02)*max(0.,-n.y)*fac;
 float spot=pow(hl,mix(240.,61.,rough));
 vec3 R=reflect(-v,n);
 float strip=clamp(1.-(R.x-.57)*(R.x-.57)*6.2-(R.y-.35)*(R.y-.35)*1.8,0.,1.)*max(.0,R.z);
 float bounce=strip*strip;
 float lacquer=spec*(.45*pow(hl,21.)+.63*spot)+glaze*(.32*pow(hl,356.)+.19*bounce+.089*edge);
 if(role==3.){
   vec3 axis=normalMatrix*bed;
   axis*=inversesqrt(max(dot(axis,axis),1.e-7));
   vec3 softbox=v+vec3(-.28,.34,.16);
   vec3 stripNormal=softbox-dot(axis,softbox)*axis;
   float streak=clamp(dot(n,stripNormal)*inversesqrt(max(dot(stripNormal,stripNormal),.09)),0.,1.);
   lacquer+=(.114*pow(streak,12.)+.224*pow(streak,77.))*(.62+.38*diff);
 }
 outCol*=1.-.085*glaze*(1.-fac);
 outCol=mix(outCol,vec3(1.,.991,.966),clamp(lacquer,0.,.82));
 outCol*=1.-shadow;
 if(role==1.||role==2.){
   if(sense.x==2.){
      // Do not paint smoothly interpolated activation across the AV boundary.
      float myocardial=1.-smoothstep(.10,.37,min(region.y,1.-region.y));
     float elapsed=mod(pulse.x-localAP.x,pulse.y);
     float septal=localAP.w;
     float crest=smoothstep(.0,mix(2.,.75,septal),elapsed)
             *(1.-smoothstep(mix(4.,1.4,septal),mix(14.,6.,septal),elapsed));
     float trail=smoothstep(.0,3.,elapsed)*(1.-smoothstep(9.,mix(32.,21.,septal),elapsed));
     float width=max(3.,localAP.z-localAP.y);
     float rep=smoothstep(localAP.y-.65*width,localAP.y+.10*width,elapsed)
              *(1.-smoothstep(localAP.y+.21*width,localAP.z+.15*width,elapsed));
     outCol=mix(outCol,vec3(1.,.56,.11),trail*mix(.49,.77,septal)*myocardial);
     outCol=mix(outCol,mix(vec3(1.,.975,.62),vec3(1.,1.,.91),septal),crest*.98*myocardial);
     vec3 cool=mix(vec3(.025,.62,.61),vec3(.39,1.,.88),rep);
     outCol=mix(outCol,cool*(.76+.16*diff+.08*fac),.91*rep*myocardial);
   }
   if(sense.x==3.){
     float a=smoothstep(.02,.8,P.y);
     outCol=mix(outCol,vec3(.74,.45,1.),sense.z*.30);
     outCol=mix(outCol,vec3(.23,.97,.76),sense.w*(.04+.39*a));
   }
 }
 if(role==7.){
   float age=mod(pulse.x-localAP.x,pulse.y);
   float passing=1.-smoothstep(1.,8.,age);
   float plateau=step(8.,age)*(1.-smoothstep(.40*localAP.y,localAP.y,age));
   float width=localAP.z-localAP.y;
   float recoveryLight=smoothstep(localAP.y-.5*width,localAP.y,age)
                      *(1.-smoothstep(localAP.y+.33*width,localAP.z+.14*width,age));
   color=mix(color,vec3(1.,.91,.62),.28*plateau);
   color=mix(color,vec3(1.,1.,.96),passing);
   color=mix(color,vec3(.18,1.,.82),recoveryLight);
   outCol=color;
   if(sense.x==2.)opacity=mix(opacity,1.,max(passing,recoveryLight));
 }
 vec3 pigment=mix(outCol,color,role==3.?lit*.41:lit);
 if(combined.x>.5&&role==3.){
   float id=floor(partId+.5);
   bool venous=(id>=35.&&id<=38.)||(id>=75.&&id<=78.);
   bool rc=id==33.||id==26.||id==66.||id==73.||((id==34.||id==74.)&&donor.x<.5)||((id==39.||id==79.)&&donor.y<.5);
   float fill=rc?combined.w:combined.z;
   pigment=mix(pigment,venous?vec3(.39,.56,1.):vec3(1.,.24,.42),.62);
   float visibleTree=step(24.5,picked)*(1.-step(39.5,picked));
   opacity*=picked>.5?(visibleTree>.5?.68:.135):(venous?.52:.62+.24*fill);
   if(id>60.&&visibleTree<.5)opacity*=.44;
   if(!gl_FrontFacing)opacity*=.22;
 }
 if(combined.x>.5&&picked>.5&&role==0.&&partId>=40.&&abs(partId-picked)>.5)opacity*=.48;
 if(picked>.5){
   float s=floor(picked+.5),tag=floor(partId+.5);
   float on=float(tag==s);
   if(role==1.||role==2.){
      float ax=P.x+.30*min(P.y,0.);
      float ventr=1.-region.y;
      float sep=1.-smoothstep(.15,.33,abs(ax-.13));
      float left=region.x;
      float lv=ventr*left*(1.-.39*sep);
      float rv=ventr*(1.-left)*(1.-.39*sep);
      if(s==1.)on=(1.-ventr)*(1.-left);
      if(s==2.)on=(1.-ventr)*left;
      if(s==3.)on=rv;
      if(s==4.)on=lv;
      if(s==5.)on=1.-smoothstep(-2.67,-2.00,P.y);
      if(s==6.)on=sep*ventr*(1.-smoothstep(-.20,.12,-P.y-2.4));
      if(s==7.)on=lv*clamp(.10+(1.-ca)*1.7,0.,1.);
      if(s==8.)on=1.-smoothstep(.48,1.,length((P-vec3(-1.078,1.13,1.01))*vec3(1.1,1.,1.3)));
      if(s==9.)on=1.-smoothstep(.48,.99,length((P-vec3(1.65,1.49,.91))*vec3(1.,1.2,1.25)));
   }
   if(tag==16.){
    if(s==24.)on=1.-smoothstep(1.05,1.68,P.y);
    if(s==16.)on=smoothstep(1.53,2.51,P.y);
    if(s==17.)on=(1.-smoothstep(2.32,2.87,P.y))*smoothstep(.93,1.26,P.x);
   }
   if(s==18.&&(tag==19.||tag==20.))on=1.;
   if(s==21.&&(tag==22.||tag==23.))on=1.;
   if(s==25.&&tag==31.)on=smoothstep(.18,.38,P.y);
   if(s==31.&&tag==31.)on=1.-smoothstep(.28,.42,P.y);
   if(sense.x==1.){
     // Additional branches have a separate tag from the named main vessel.
     if(tag==s+40.)on=.82;
     if(s==25.&&(tag==31.||tag==32.||tag==71.||tag==72.))on=max(on,.67);
     if(s==33.&&(tag==26.||tag==66.))on=.74;
     bool fromLeft=s==25.||s==32.;
     if(s==33.||fromLeft){
       if((tag==34.||tag==74.)&&fromLeft==(donor.x>.5))on=.88;
       if((tag==39.||tag==79.)&&fromLeft==(donor.y>.5))on=.88;
     }
   }
   if(sense.x==3.&&((s==54.&&tag==55.)||(s==55.&&tag==54.)))on=.84;
   float dim=(s>=31.&&tag>=30.)?.60:.80;
   if(s<=9.&&role!=1.&&role!=2.)dim=.83;
   vec3 goldGlow=vec3(1.,.66,.14)*(.58+.48*diff)+vec3(.34,.36,.19)*pow(fac,2.)+vec3(.21,.23,.15)*edge;
   if(tag>9.)goldGlow=vec3(1.,.75,.20)+vec3(.37,.32,.22)*pow(fac,2.);
   pigment=mix(pigment*dim,mix(goldGlow,pigment,.16),on);
   opacity=mix(opacity,1.,on*.93);
   // Masks are evaluated on the rest surface. A highlighted piece of tissue
   // therefore stays attached when the heart shortens, twists or rotates.
   if(zone.w==s && sense.x>=1. && sense.x<=3.){
     if(role==1.||role==2.){
       float vwall=1.-region.y;
       float atrial=1.-vwall;
       float side=region.x;
       float ra=atrial*(1.-side),la=atrial*side;
       float tip=1.-smoothstep(-2.88,-2.46,P.y);
       float axis=P.x+.30*min(P.y,0.)-.13;
       float sept=(1.-smoothstep(.19,.46,abs(axis)))*(1.-tip);
       float leftSide=mix(smoothstep(-.06,.16,axis),1.,tip);
       // The two endocardial channels encode which lumen adjoins the mesh.
       // Use them on both septal faces, even where the septum bends at the apex.
       float chamber=region.x;
       float L=vwall*chamber,R=vwall*(1.-chamber);
       float zoneMix=0.;
       if(sense.x==1.){
         // Separate septal depth from free-wall
         // orientation using the ventricular long axis and anterior Z axis.
         float anterior=smoothstep(-.03,.26,P.z-.79*(P.x-1.04)-.34);
         float inferior=1.-smoothstep(-.16,.15,P.z+.68*(P.x-1.14)+.84);
         float septFront=smoothstep(-.45,-.17,P.z);
         float outerL=leftSide*(1.-sept);
         float lat=outerL*(1.-inferior)*(1.-anterior)*(1.-tip);
         float lad=max(tip,outerL*anterior+sept*septFront);
         float pda=(1.-tip)*(sept*(1.-septFront)+outerL*inferior);
         float infR=(1.-leftSide)*(1.-sept)*(1.-smoothstep(-.62,-.19,P.z));
         float marginal=(1.-leftSide)*(1.-sept)*smoothstep(-.25,.22,P.z)*
              (1.-smoothstep(.45,1.09,abs(P.x+1.51+.52*P.y)));
         // The medial inferior wall follows PDA, the lateral part follows PLB.
         // Keep venous catchments independent of arterial dominance.
         float infLV=1.-smoothstep(-.14,.15,P.z+.38*(P.x-1.14)+.68);
         float pl=(1.-tip)*outerL*infLV*smoothstep(.32,.66,axis);
         float sideLV=outerL*(1.-infLV)*(1.-anterior)*(1.-tip);
         float rvMedial=infR*(1.-smoothstep(.18,.68,-axis));
         float pd=(1.-tip)*(sept*(1.-septFront)+outerL*infLV)-pl+rvMedial;
         float cx=la*.70+vwall*(sideLV+donor.x*pd+donor.y*pl);
         float rca=ra*.85+vwall*((1.-leftSide)*(1.-sept)-rvMedial+
                    (1.-donor.x)*pd+(1.-donor.y)*pl);
         if(s==25.)zoneMix=min(1.,vwall*lad+cx);
         if(s==26.)zoneMix=vwall*marginal;
         if(s==31.)zoneMix=vwall*lad;
         if(s==32.)zoneMix=cx;
         if(s==33.)zoneMix=rca;
         if(s==34.)zoneMix=vwall*pd;
         if(s==39.)zoneMix=vwall*pl;
         if(s==35.)zoneMix=vwall*max(lad,lat*.68);
         if(s==36.)zoneMix=max(.57*la,vwall*max(max(leftSide,sept),max(infR,.55*marginal)));
         if(s==37.)zoneMix=vwall*max(pda,infR*(1.-smoothstep(.33,.94,-axis)));
         if(s==38.)zoneMix=max(ra*.40,vwall*max(infR,marginal*.76));
       }else if(sense.x==2.){
         if(s==42.)zoneMix=ra;
         if(s==43.)zoneMix=la;
         // Early left septal activation is distinct from RV free-wall breakthrough.
         float mid=.092+.19*max(0.,-P.y-.52)+.225*max(0.,-P.y-.76);
         float central=(1.-smoothstep(.17,.30,abs(P.x-mid)))*(1.-smoothstep(.60,1.11,abs(P.y+1.10)))*(1.-smoothstep(.75,1.20,abs(P.z)));
         float lStart=mix(chamber,smoothstep(-.12,.035,P.x-mid),central);
         if(s==45.)zoneMix=vwall*lStart;
         if(s==46.)zoneMix=vwall*(1.-lStart);
         if(s==47.){
           float lining=role==2.?ca*(1.-smoothstep(.21,.85,C.b)):ca;
           zoneMix=vwall*mix(.08,1.,smoothstep(.12,.89,lining));
         }
       }else{
         if(s==51.)zoneMix=atrial*.82;
         if(s==54.)zoneMix=vwall;
         if(s==55.)zoneMix=max(.77*atrial,vwall);
       }
       float z=clamp(zoneMix,0.,1.);
       float relief=.50+.39*diff+.18*fac+.10*edge;
       vec3 tintZone=zone.rgb*relief+vec3(.055*valueNoise(P*18.));
       // Preserve the travelling electrical wave above the static territory.
       float waveLight=sense.x==2.?smoothstep(.54,.95,outCol.g):0.;
       vec3 base=mix(pigment,pigment*vec3(.70,.79,.85),.64);
       pigment=mix(mix(base,tintZone,z*.89),outCol,waveLight);
       if(section>1.5&&alpha<.98)opacity=max(opacity,z*.27*alpha);
     }
     if(s==51.&&(tag==40.||tag==41.)){
       pigment=mix(zone.rgb,vec3(1.),.26+.54*fac*fac);
       opacity=max(opacity,.93);
     }
   }

 }
 if((sense.x==1.||combined.x>.5)&&section>.5&&role==3.){
   // Ghost far-side branches while preserving continuous trajectories.
   vec3 radial=vec3(P.x-.13-.98*pow(clamp(-P.y/3.18,0.,1.),1.7),0.,P.z-.08);
   float facing=dot(normalize(normalMatrix*radial),v);
   float nearWall=smoothstep(-.65,.32,facing);
   opacity*=mix(.40,1.,nearWall);
   if(!gl_FrontFacing)opacity*=.14;
   if(picked>.5&&pigment.g>.54&&pigment.r>.7)opacity=max(opacity,.92);
 }
 if((sense.x==1.||(combined.x>.5&&combined.x<1.5))&&section<.5&&(role==5.)){
   if(abs(partId-16.)<.5&&P.z<-.92)opacity*=mix(.075,1.,smoothstep(.45,1.48,P.y));
   if(abs(partId-15.)<.5)opacity*=.16;
 }
 if(sense.x==1.&&role==3.&&partId>34.5&&partId<38.5&&
      ((picked>=25.&&picked<=34.)||picked==39.))opacity*=.37;
 if(combined.x>.5&&picked>.5){
   if(role==7.&&combined.y<.5)opacity*=.075;
   if((role==5.)&&(picked<14.||picked>=25.))opacity*=.53;
   if(role==0.&&partId>=50.&&picked<50.)opacity*=.22;
   if(role==7.&&picked>=40.&&picked<=47.&&abs(partId-picked)>.5)opacity*=.47;
   if(role==3.&&picked==6.&&(abs(partId-31.)<.5||abs(partId-34.)<.5))opacity=.93;
 }
 // Keep timing visible through anatomical selection.
 if(sense.x==2. && (role==7. || (role==0. && (partId==40. || partId==41.)))){
   pigment=mix(pigment,color,smoothstep(.12,.32,color.g-color.r));
 }
 gl_FragColor=vec4(pigment,opacity*cutAA);

}`;
// The custom shader writes its own alpha, without Three's OPAQUE branch.
// Explicit NoBlending for solid materials matches WebGLRenderer's default
// (NormalBlending + transparent=false) but lets solid and transparent
// displays share the same linked GLSL program. Keep draw order, double-sided
// rendering and depth state unchanged.
function mat(hex,kind=0,shine=.19,lit=0){
 // Role is invariant for the life of a material. Compile out branches
 // that cannot contribute to that draw. Keep one shared shader source,
 // with real-time uniforms for selection, timing, transparency and pose.
 // Red and blue great vessels share one role; their actual kind still
 // selects the teaching aperture and the superior caval finish.
 const defines={SURFACE_ROLE:(kind===6?5:kind).toFixed(1)};
 const m=new T.ShaderMaterial({defines,uniforms:{tissueAtlas:tissueTile,tissueLayers:atlasLayers,fixedClipAA,substrate:uniform(0),probeEquation:clipProbe,combined:comboU,picked:pickedU,donor:donorU,zone:zoneU,tint:uniform(rgb(hex)),kind:uniform(kind),pulseAt:uniform(-1),shine:uniform(shine),lit:uniform(lit),alpha:uniform(1),
   shape:shapeU,tone:toneU,pulse:pulseU,recovery:recoveryU,atrialTime:atrialU,sense:senseU,section:viewU},vertexShader:vert,fragmentShader:frag,side:T.DoubleSide,blending:T.NoBlending});
 // This authored shader handles real face orientation itself. Omit only
 // the unused DOUBLE_SIDED shader define/key, not GL's culling or the
 // FLIP_SIDED define used for actual reversed-winding BackSide passes.
 m.userData.heartOwnsFaceOrientation=true;
 m.defaultAttributeValues={arterialRootFinish:[0,0,0],ostialVein:[-1],endoRelief:[0],microSite:[0,0,0],leafUV:[-1,-1],capRest:[-99,-99,-99],ep:[0,0,0,0],part:[0],detail:[0,0,0],chamberWeights:[0,0],vmorph:[0,0,0],amorph:[0,0,0]};return m;
}
const glassVesselOpacity=opacity=>clamp(.22+opacity*.52,.25,.68);
function fade(m,x){
 const isAlpha=x<.999;
 const side=m.onBeforeRender===drawVesselBack?
   (isAlpha&&!m.forceSinglePass?T.FrontSide:T.DoubleSide):m.side;
 if(m.transparent!==isAlpha||m.side!==side){
   m.side=side;m.transparent=isAlpha;m.depthWrite=!isAlpha;m.blending=isAlpha?T.NormalBlending:T.NoBlending;
   m.needsUpdate=true
 }
 m.uniforms.alpha.value=x; m.visible=x>.001;
}
// Display-only LOD. Canonical geometry always remains available to picking,
// sectioning, echo, deformation, the solvers, and interpolation of physiological signals.
const hdqGroups=new Map(),hdqEntries=[],hdqProxyMap=new WeakMap();
const hdqWallPackets={"back":[172131,1176,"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"],"front":[144186,1236,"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"]};
const hdqSignals=[];let hdqSignalsLow=false,hdqSignalVisible=0,hdqFallbacks=0;
const hdqLast={mode:-1,view:-1,eligible:false,low:false,changed:0};
function hdqEnroll(o,key,owner,parcel,make){
 const src=o.geometry;
 let list=hdqGroups.get(owner);if(!list)hdqGroups.set(owner,list=[]);
 const e={o,src,key,owner,parcel,make,lo:null};if(key==='signal')hdqSignals.push(e);else list.push(e);hdqEntries.push(e);return o
}
// A proxy has its own element buffer; attributes and the original bounds are
// shared, not resampled. Updated EP/contact attributes retain their original IDs.
function hdqIndexProxy(g,idx){
 const v=new T.BufferGeometry();v.setIndex(new T.BufferAttribute(idx,1));v.attributes=g.attributes;
 v.boundingBox=g.boundingBox;v.boundingSphere=g.boundingSphere;return v
}
function hdqSphereIndices(geo){
 const w=geo.parameters.widthSegments,h=geo.parameters.heightSegments;
 // For model node glyphs, take every other original meridian/parallel. The poles,
 // centre, interpolation data, seam, and positions of retained vertices are exact.
 if(w!==22||h!==14)throw Error('Node glyph topology changed');
 const a=[],at=(y,x)=>y*(w+1)+x;
 for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
  const A=at(y,x+2),B=at(y,x),C=at(y+2,x),D=at(y+2,x+2);
  if(y)a.push(A,B,D);if(y+2<h)a.push(B,C,D)
 }
 return hdqIndexProxy(geo,Uint16Array.from(a))
}
function hdqTubeProxy(g,n,w,rad){
 const p=g.attributes.position,vm=g.attributes.vmorph?.array,am=g.attributes.amorph?.array;
 if(p.count!==(n+1)*(w+1)||g.index.count!==n*w*6)return g;
 const a=p.array,rings=[0],ix=[];
 // Keep every radial vertex. Omit only alternate interior rings whose full ring
 // (and both morph channels) is close to the corresponding chord. Preserve the
 // centreline's endpoints, aperture, radius sampling and every route/branch.
 for(let y=1;y<n;y++){
  if((y&1)===0){rings.push(y);continue;}
  let ok=true;
  for(let j=0;j<=w&&ok;j++){
   const i=3*(y*(w+1)+j),span=3*(w+1);
   const bend=(b)=>{if(!b)return 0;
    const x=b[i]-(b[i-span]+b[i+span])*.5,y=b[i+1]-(b[i+1-span]+b[i+1+span])*.5,z=b[i+2]-(b[i+2-span]+b[i+2+span])*.5;
    return Math.hypot(x,y,z)
   };
   if(bend(a)+bend(vm)+bend(am)>Math.min(.0045,rad*.14))ok=false
  }
  if(!ok)rings.push(y)
 }
 rings.push(n);
 for(let y=1;y<rings.length;y++)for(let j=0;j<w;j++){
  const b=rings[y-1]*(w+1)+j,c=rings[y]*(w+1)+j;
  ix.push(b,b+1,c,c,b+1,c+1)
 }
 return ix.length<g.index.count?hdqIndexProxy(g,Uint16Array.from(ix)):g
}
function hdqWallProxy(g,packet){
 const [len,n,data]=packet,old=g.index.array;
 if(old.length!==len)return g;
 const pairs=decode(data,Uint16Array),replace=new Uint16Array(g.attributes.position.count);
 if(pairs.length!==n*2)return g;
 for(let k=0;k<pairs.length;k+=2)replace[pairs[k]]=pairs[k+1]+1;
 const out=new Uint16Array(old.length-n*6);let end=0;
 for(let k=0;k<old.length;k+=3){
  const a=old[k],b=old[k+1],c=old[k+2],A=replace[a]?replace[a]-1:a,B=replace[b]?replace[b]-1:b,C=replace[c]?replace[c]-1:c;
  if((a!==A||b!==B||c!==C)&&(A===B||B===C||C===A))continue;
  if(end+3>out.length)return g;
  out[end++]=A;out[end++]=B;out[end++]=C
 }
 return end===out.length?hdqIndexProxy(g,out):g
}
function hdqLowGeom(e){
 if(e.lo)return e.lo;
 let p=hdqProxyMap.get(e.src);if(!p){
  // A proxy is optional: unsupported layouts or allocation errors affect only this
  // display item. Do not catch or hide any error from the canonical renderer.
  try{p=e.make(e.src)||e.src;}catch(err){p=e.src;hdqFallbacks++;}
  hdqProxyMap.set(e.src,p);
 }
 return e.lo=p
}
function hdqSetSignals(on){
 if(on===hdqSignalsLow)return;
 for(let i=0;i<hdqSignals.length;i++){const e=hdqSignals[i];e.o.geometry=on?hdqLowGeom(e):e.src;}
 hdqSignalsLow=on
}
function hdqWallGate(){
 // Remain inside the certified shell-pose envelope; a close inspection or a new
 // out-of-range physiological preset immediately uses the full native wall.
 const a=shapeU.value,t=toneU.value;
 if(state.zoom>1.35||a.x<-.27||a.x>1.27||a.y<-.27||a.y>1.27||t.x<0||t.x>2.5||t.y<0||t.y>2.5)return false;
 return (state.mode===0||state.mode===5)&&state.view===0&&
  !pickedU.value&&surface.visible&&frontG.visible&&!skin.transparent&&!anterior.transparent
}
function hdqFrozen(){return state.mode===4}
function hdqActive(e,gate){
 const o=e.o;return (state.view===0||e.key==='signal')&&(e.key!=='wall'||gate)&&!((e.parcel&&!e.parcel.visible)||!o.visible||
  (o.layers.mask&camera.layers.mask)===0||!o.material.visible)
}
const hdqActivePass=[];
function hdqRender(){
 const fenced=hdqFrozen(),low=!fenced&&!!window.HDModelQuality?.isLow?.(),gate=!fenced&&hdqWallGate(),s=hdqLast;
 hdqSetSignals(low);
 s.view=state.view;s.mode=state.mode;s.eligible=!fenced&&(hdqSignalVisible>0||gate||state.view===0&&(elect.visible||nerves.visible));s.low=low;s.changed=low?hdqSignalVisible:0;
 if(fenced)return webgl.render(scene,camera);
 // The full-resolution path does not generate any lower geometry, swap indices or
 // traverse invisible render groups. A boolean eligibility probe does not allocate.
 if(!low)return webgl.render(scene,camera);
 try{
  for(const [owner,ls] of hdqGroups){
   if(!owner.visible)continue;
   for(let k=0;k<ls.length;k++){
    const e=ls[k];if(e.o.geometry!==e.src||!hdqActive(e,gate))continue;
    const p=hdqLowGeom(e);if(p===e.src)continue;
    hdqActivePass.push(e);e.o.geometry=p;s.eligible=true;s.changed++
   }
  }
  return webgl.render(scene,camera)
 }finally{
  for(let i=hdqActivePass.length-1;i>=0;i--){const e=hdqActivePass[i];e.o.geometry=e.src;}
  hdqActivePass.length=0
 }
}
function hdqStats(){
 const fenced=hdqFrozen(),gate=!fenced&&hdqWallGate();
 let changed=0,high=0,lo=0,targets=0;const byKind={};
 if(!fenced)for(let n=0;n<hdqEntries.length;n++){
   const e=hdqEntries[n];if(!e.owner.visible||!hdqActive(e,gate))continue;
   const src=e.src,p=e.lo;const h=src.index.count/3,l=p?p.index.count/3:null;
   const k=byKind[e.key]??={meshes:0,highTriangles:0,lowTriangles:0,unknown:0};
   targets++;high+=h;k.meshes++;k.highTriangles+=h;
   if(l!=null){lo+=l;k.lowTriangles+=l;if(l<h)changed++;}else{k.unknown++;}
 }
 const known=Object.values(byKind).every(k=>!k.unknown),last=hdqLast,low=!fenced&&last.mode===state.mode&&last.view===state.view&&last.low;
 return {scene:state.mode,view:state.view,eligible:!fenced&&targets>0,low,changedMeshes:low?changed:0,fallbacks:hdqFallbacks,targetMeshes:targets,
  highTriangles:high,lowTriangles:known?lo:null,savedTriangles:low&&known?high-lo:0,
  byKind,scope:'visible whitelisted nodes before frustum culling; null means low buffers not built'}
}
window.HDMeshQuality=Object.freeze({eligible:()=>!hdqFrozen()&&hdqLast.view===state.view&&hdqLast.mode===state.mode&&hdqLast.eligible,
 stats:hdqStats});

function mesh(geo,m,parent,order=0){
 const o=fixedLocal(new T.Mesh(geo,m));if(meshTag)setTag(o,meshTag);o.renderOrder=order;parent.add(o);return o;
}
// Piecewise deformation in the ventricular long axis. Endocardium moves further than epicardium.
function offset(x,y,z,right=0,left=0,d=[],h=0){
 const base=1-range(y,.05,2.0), belly=1-range(y,-.68,.16);
 const height=clamp((y+3.18)/3.28);
 const cx=.13+1.11*(1-height)**1.64;
 const twist=base*(.146*height-.081)*(.55+.45*belly);
 const tx=x-cx,tz=z-.09,rad=base*(.053+.063*belly);
 const lv=1.12+clamp(-y-1)*.17;
 const rv=-1.06+.55*clamp(-y-.44,0,2.45);
 const dx=-rad*tx+twist*tz-belly*(right*(x-rv)*.205+left*(x-lv)*.225);
 const dz=-rad*tz-twist*tx-belly*(right*(z-.24)*.192+left*(z-.04)*.247);
 const dy=base*(.085-.331*height)-belly*(right+left)*(.035*y);
 const atr=range(y,-.10,.82)*(1-range(y,1.67,2.57))*smooth(Math.abs(x)/1.2);
 d[h]=dx;d[h+1]=dy;d[h+2]=dz;
 d[h+3]=-atr*(x-(x<0?-1.39:1.24))*.155;
 d[h+4]=-atr*(y-.68)*.127;d[h+5]=-atr*(z+.24)*.148;
 return d
}
// A leaflet can have a fixed opening while its annulus is still moving.
// Cache only the opening-dependent basis, never the final moving vertex.
const deformationStride=13,deformationScratch=new Float64Array(deformationStride);
function restDeformation(d,h,x,y,z,r,l){
 offset(x,y,z,r,l,d,h);
 d[h+6]=x;d[h+7]=y;d[h+8]=z;
 d[h+9]=range(x+.30*Math.min(0,y),-.095,.355);d[h+10]=range(x,-.47,.47);
 d[h+11]=clamp(-y*.38);d[h+12]=clamp(Math.hypot(d[h],d[h+1],d[h+2])*14)
}
function applyDeformation(d,h,a,tone,out){
 const x=d[h+6],y=d[h+7],z=d[h+8],left=d[h+9],ve=mix(a.x,a.y,left),at=mix(a.z,a.w,d[h+10]);
 const shear=.034*(mix(tone.x,tone.y,left)-ve)*d[h+11]*d[h+12];
 return out.set(x+d[h]*ve+d[h+3]*at+(z-.07)*shear,
                y+d[h+1]*ve+d[h+4]*at,
                z+d[h+2]*ve+d[h+5]*at+(-x+.18-.31*y)*shear)
}
function deformed(p,r=0,l=0,shape=shapeU.value,tone=toneU.value){
 const [x,y,z]=p;
 restDeformation(deformationScratch,0,x,y,z,r,l);
 return applyDeformation(deformationScratch,0,shape,tone,V())
}
// A vascular sleeve is not ventricular endocardium. The old anatomical
// ID bytes still drive materials, chamber identification and EP mapping;
// omit only the ventricular wall-thickening term smoothly near the IVC.
function ventricleDetailAtIVC(x,y,z){
 const [c,u]=ivcJunctionFrame;
 x-=c[0];y-=c[1];z-=c[2];const s=x*u[0]+y*u[1]+z*u[2];
 if(s<=-.08||s>=1.6)return 1;
 const d2=x*x+y*y+z*z-s*s;
 if(d2>=.36)return 1;
 return 1-(1-range(Math.sqrt(Math.max(0,d2)),.4,.6))*range(s,-.08,.12)*(1-range(s,1.2,1.6))
}
function bindGeo(g,r=0,l=0,ivc=false){
 let attr=g.attributes.position,detail=g.attributes.detail, v=new Float32Array(attr.count*3), a=new Float32Array(attr.count*3);
 // Write into the same binary64 storage type as moving leaflets. All six
 // terms are consumed before this private buffer is reused for the next vertex.
 const u=new Float64Array(6);
 for(let j=0;j<attr.count;j++){
   const x=attr.getX(j),y=attr.getY(j),z=attr.getZ(j);
   const gain=ivc?ventricleDetailAtIVC(x,y,z):1;
   offset(x,y,z,gain*(detail?detail.getX(j):r),gain*(detail?detail.getY(j):l),u);
   for(let i=0;i<3;i++){v[j*3+i]=u[i];a[j*3+i]=u[i+3]}
 }
 g.setAttribute('vmorph',new T.BufferAttribute(v,3));g.setAttribute('amorph',new T.BufferAttribute(a,3));
 return g;
}
function decode(s,type){
 if(Uint8Array.fromBase64)return new type(Uint8Array.fromBase64(s).buffer);
 const b=atob(s),a=new Uint8Array(b.length);
 for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
 return new type(a.buffer)
}
// Use the same decode for the packed vertex buffer and the full-precision
// fixed camera samples. Never recover fit points from animated/F32 meshes.
let cameraFitSamples=new Map();
function unpackPositions(packet,scale,fit=null){
 const source=decode(packet,Int16Array),positions=new Float32Array(source.length);
 for(let i=0;i<source.length;i++)positions[i]=source[i]/scale;
 if(fit)for(let i=0;i<source.length;i+=36)fit.push(V(source[i]/scale,source[i+1]/scale,source[i+2]/scale));
 return positions
}
function tissueGeometry(key){
 const [v,i,c,h]=SHAPE[key];
 let g=new T.BufferGeometry();
 const fit=cameraFitSamples?[]:null;if(fit)cameraFitSamples.set(key,fit);
 const p=new T.BufferAttribute(unpackPositions(v,8200,fit),3);
 const d=new T.BufferAttribute(decode(c,Uint8Array),3,true);
 g.setAttribute('position',p);g.setAttribute('detail',d);
 if(h)g.setAttribute('endoRelief',new T.BufferAttribute(decode(h,Uint8Array),1,true));
 g.setIndex(new T.BufferAttribute(decode(i,Uint16Array),1));g.computeVertexNormals();
 const chambers=new Uint8Array(p.count),weights=new Uint8Array(p.count*2);
 for(let j=0;j<p.count;j++){
   const part=chambers[j]=classifyMyocardium(p.getX(j),p.getY(j),p.getZ(j),d.getX(j),d.getY(j));
   weights[2*j]=part===myocardialChamber.LA||part===myocardialChamber.LV?255:0;
   weights[2*j+1]=part===myocardialChamber.RA||part===myocardialChamber.LA?255:0;
 }
 g.userData.myocardialChambers=chambers;g.setAttribute('chamberWeights',new T.BufferAttribute(weights,2,true));
 return bindGeo(g,0,0,true);
}
const skin=mat(0,1,.223),anterior=mat(0,1,.22),cutMat=mat(0,2,.07);
const backWall=mesh(tissueGeometry("back"),skin,surface),frontWall=mesh(tissueGeometry("front"),anterior,frontG,5),cutWall=mesh(tissueGeometry("rim"),cutMat,cutG);
hdqEnroll(backWall,'wall',surface,null,g=>hdqWallProxy(g,hdqWallPackets.back));
hdqEnroll(frontWall,'wall',frontG,null,g=>hdqWallProxy(g,hdqWallPackets.front));
// Stitch rest-space normals as well as positions along the common seam.
// The two baked halves are otherwise independently smoothed.
{
 const A=backWall.geometry.attributes,B=frontWall.geometry.attributes,boundary=new Map();
 const seam=779/8200,k=(p,i)=>Math.round(p.getX(i)*8200)+','+Math.round(p.getY(i)*8200);
 for(let i=0;i<A.position.count;i++)
   if(Math.abs(A.position.getZ(i)-seam)<1e-7)boundary.set(k(A.position,i),i);
 for(let i=0;i<B.position.count;i++){
   if(Math.abs(B.position.getZ(i)-seam)>1e-7)continue;
   const j=boundary.get(k(B.position,i));if(j===undefined)continue;
   const n=V().fromBufferAttribute(A.normal,j).add(V().fromBufferAttribute(B.normal,i)).normalize();
   if(n.lengthSq()<.01)continue;
   A.normal.setXYZ(j,n.x,n.y,n.z);B.normal.setXYZ(i,n.x,n.y,n.z)
 }
}
const curve=pts=>new T.CatmullRomCurve3(pts.map(vec),false,"centripetal");
function arrays(p,inds){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(inds);g.computeVertexNormals();return g;
}
function connect(idx,w,rows,invert=false){
 for(let i=0;i<rows;i++)for(let j=0;j<w;j++){
 const a=i*(w+1)+j,b=a+w+1;
 if(invert)idx.push(a,b,a+1,b,b+1,a+1);else idx.push(a,a+1,b,b,a+1,b+1)
 }
}
function tubeGeom(pts,r,n=32,w=12,rEnd=r,ang=0,arc=TAU,flip=false,profile=null){
 const c=pts.getPointAt?pts:curve(pts);
 const F=c.computeFrenetFrames(n,false),coords=[],idx=[];
 for(let i=0;i<=n;i++){
   const a=i/n,center=c.getPointAt(a),normal=F.normals[i],binormal=F.binormals[i];
   const rad=typeof r==='function'?r(a):mix(r,rEnd,a);
   for(let j=0;j<=w;j++){
     const theta=ang+arc*j/w;
     const shape=profile?profile(a,theta):null;
     const p=center.clone().addScaledVector(normal,rad*Math.cos(theta)*(shape?shape[0]:1)).addScaledVector(binormal,rad*Math.sin(theta)*(shape?shape[1]:1));coords.push(p.x,p.y,p.z)
   }
 }
 connect(idx,w,n,flip);
 const g=arrays(coords,idx);const normals=g.attributes.normal;
 if(arc===TAU)for(let i=0;i<=n;i++){
  let a=i*(w+1),b=a+w;let merged=V().fromBufferAttribute(normals,a).add(V().fromBufferAttribute(normals,b)).normalize();
  normals.setXYZ(a,merged.x,merged.y,merged.z);normals.setXYZ(b,merged.x,merged.y,merged.z)
 }
 return g;
}
function tube(pts,r,m,parent,opt={}){
 const {n=28,w=12,end=r,right=0,left=0,order=0,shape=null}=opt;
 const g=tubeGeom(pts,r,n,w,end,0,TAU,false,shape);return mesh(bindGeo(g,right,left),m,parent,order)
}
function ball(center,scale,m,parent,order=0){
 const g=new T.SphereGeometry(1,22,14);g.scale(...scale);g.translate(...center);
 const o=mesh(bindGeo(g),m,parent,order);
 return parent===elect||parent===nerves?hdqEnroll(o,'node',parent,null,hdqSphereIndices):o
}
const artery=mat(0xd54442,6,.26), pulm=mat(0x4688b9,5,.24),vena=mat(0x476da5,5,.23),pvMat=mat(0xda5149,5,.23);
const deepBlood=mat(0x520f1c,6,.04),blueBlood=mat(0x132b4c,5,.05);
const lipRed=mat(0xff9990,6,.19),lipBlue=mat(0x97c3e4,5,.17);
const vesselMats=[artery,pulm,vena,pvMat];
const fixedGL=webgl.getContext();
const multisampleFixedCut=webgl.capabilities.isWebGL2&&fixedGL.getParameter(fixedGL.SAMPLES)>1;
function setFixedClipAA(on){
 const active=on&&multisampleFixedCut;
 if(fixedClipAA.value===+active)return;
 fixedClipAA.value=+active;
 for(const m of [artery,pulm,deepBlood,blueBlood])m.alphaToCoverage=active
}
// ShaderMaterial defaults to a single, index-ordered pass even with DoubleSide.
// On translucent great vessels only, composite back faces before front faces;
// preserve opacity, depth policy, clipping and the opaque single-pass path.
// Keep both physical passes and the sorted index. In Three r160 the
// built-in double-sided transparency path changes the material version
// and switches programs twice per object. Both sides of this
// particular shader already orient the normal using gl_FrontFacing.
// Cull the opposite side instead of changing winding/program. This runs
// after Three has updated object matrices, before the ordinary front pass.
function drawVesselBack(renderer,scene,camera,geometry,object,group){
 if(!this.transparent||this.forceSinglePass||this.side!==T.FrontSide)return;
 renderer.state.setCullFace(T.CullFaceFront);
 try{renderer.renderBufferDirect(camera,scene,geometry,this,object,group)}
 finally{renderer.state.setCullFace(T.CullFaceBack)}
}
for(const m of vesselMats){
 m.forceSinglePass=false;
 if(typeof webgl.state?.setCullFace==='function'&&typeof webgl.renderBufferDirect==='function')
    m.onBeforeRender=drawVesselBack
}
for(const m of [deepBlood,blueBlood])m.uniforms.substrate.value=5;
for(const m of [lipRed,lipBlue])m.uniforms.substrate.value=6;
const paths={
 ao:[[.36,.65,.01],[.34,1.02,.04],[.07,1.67,.105],[-.20,2.36,.11],[-.15,2.87,-.01],[.16,3.25,-.24],[.67,3.34,-.54],[1.19,3.17,-.86],[1.48,2.69,-1.27],[1.51,1.88,-1.65],[1.39,.40,-1.75],[1.27,-.84,-1.65]],
 pt:[[-.39,.88,.71],[-.38,1.25,.84],[-.14,1.71,.90],[.37,2.09,.79],[.70,2.32,.50],[.90,2.46,.065]],
 lpa:[[.77,2.37,.24],[1.25,2.55,-.12],[1.81,2.59,-.31],[2.27,2.58,-.37],[2.83,2.49,-.30]],
 rpa:[[.9,2.43,.10],[.62,2.48,-.60],[.11,2.43,-.85],[-.81,2.39,-.95],[-1.72,2.31,-1.04],[-2.72,2.15,-.89]],
 svc:[[-1.76,1.76,-.24],[-1.90,2.32,-.269],[-1.96,2.88,-.23],[-2,3.46,-.21]],
 // A slightly posterior subatrial course clears the RA free-wall opening.
 ivc:[[-1.89,.49,-.43],[-2.05,-.34,-.813],[-2.105,-.98,-.995],[-2.15,-1.62,-1.13]],
};
// Arterial branch surfaces (including the bore) are welded before partitioning
// for the existing vessel tags and echo/picking. There are no caps at a branch root.
// The near-valve profiles follow measured sinus/STJ morphology qualitatively:
// https://pmc.ncbi.nlm.nih.gov/articles/PMC6279090/
