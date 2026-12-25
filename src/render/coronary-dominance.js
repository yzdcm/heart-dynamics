const branchCache=DOMTREES.map(()=>new Map());
function applyDominance(index){
 const {pda,plb,tip}=coronaryModels[index];
 const channels={RCA:'rcor',LCx:'cxFlow',PDA:'pdFlow',PLB:'plFlow'};
 const model=DOMTREES[index],cache=branchCache[index];
 for(const [key,record] of Object.entries(model)){
   const i=+key,obj=coron.children[i],old=obj.geometry;
   const [name,,r,pts,taper]=record;
   if(!cache.has(i)){
     if(record!==TREE[i]){
       obj.geometry=bindGeo(tubeGeom(pts,r,clamp(pts.length*2,20,150),10,r*taper));
       setTag(obj,coronaryParts[i])
     }
     cache.set(i,obj.geometry)
   }
   obj.geometry=cache.get(i);TREE[i]=record;
   if(old!==obj.geometry){
     const slot=cutMeshes.findIndex(m=>m.g===old);
     if(slot>=0)addCutMesh(obj,5,cutMeshes[slot].id,slot)
   }
   if(!name)continue;
   const path=curve(pts),s=streams.find(x=>x.opt.vessel===name);
   Object.assign(corPaths.find(x=>x.name===name),{pts,r});
   s.path=path;s.size=Math.max(.052,r*.92);
   Object.assign(s.opt,{r,channel:channels[name]});
   corNames[name]=path.getPointAt(.5).toArray();
 }
 if(state.dominance!==index){
   state.dominance=index;
   // A new anatomical comparison cannot inherit the previous quantitative
   // coronary steady-state window. The committed body is left untouched;
   // the pure solver remaps a copy of its two reservoir volumes once.
   if(corEnabled(bodySim.coronaryMode)){bodySim.track=null;bodySim.ghost=null}
   setMechanicalReference(bodySim,index);recalc()
 }
 donorU.value.set(+(pda==='LCx'),+(plb==='LCx'));
 shadeAnatomicalContacts();
 // Keep label anchors on the visible portions of the variable-length trunks.
 const anchor=(k,u)=>curve(TREE[k][3]).getPointAt(u).toArray();
 corLabels[1][2]=anchor(2,[.36,.48,.36][index]);
 corLabels[4][2]=anchor(1,[.47,.36,.41][index]);
 backCor[0][2]=anchor(1,[.83,.69,.76][index]);
 backCor[3][2]=anchor(2,index===1?.95:.80);
 backCor[5][2]=corNames.PDA;backCor[6][2]=anchor(10,.58);
 const names={RCA:'右冠状动脉',LCx:'回旋支'};
 const explain={
  25:['左主干经前室间支和回旋支供应左室前壁、侧壁、心尖、室间隔前部及部分左房。',
      '左主干经前室间支和回旋支供应左室大部及室间隔前后部。后室间支和左室后外侧支均来自回旋支。',
      '左主干经前室间支和回旋支供应左室前壁、侧壁、后外侧壁、心尖及室间隔前部。'][index],
  32:['回旋支沿左房室沟走行，经钝缘支等供应左室侧壁及部分左房。',
      '回旋支绕至心脏十字交叉处，发出后室间支和左室后外侧支，供血区延伸至左室下壁及室间隔后部。',
      '回旋支供应左室侧壁及部分左房，并经左室后外侧支供应左室后外侧壁。'][index],
  33:['右冠经后室间支和左室后外侧支供应室间隔后部、部分左室下壁及后外侧壁，另供应右房和右室大部。',
      '右冠沿右房室沟走行，主要供应右房和右室游离壁，未延伸至心脏十字交叉处。',
      '右冠供应右房和右室大部，并经后室间支供应室间隔后部及相邻下壁。左室后外侧支来自回旋支。'][index],
  34:'本型后室间支起自'+names[pda]+'，沿后室间沟向心尖走行，供应邻近下壁，并经穿支供应室间隔后约 1/3。',
  39:'本型左室后外侧支起自'+names[plb]+'，在左室膈面分支，主要供应左室后外侧壁。'
 };
 for(const [id,desc] of Object.entries(explain))zoneInfo[id]=['supply',desc];
 for(const row of [...backCor,...corLabels]){
   const desc=explain[regions3D[row[0]]];if(desc)row[5]=desc
 }
 choose('[data-dominance]','dominance',index);
 read('dominanceText',tip);
 if(state.mode===1&&state.info&&explain[pickedU.value]){
   state.info.text=explain[pickedU.value];read('infoDesc',state.info.text)
 }
 labelState='';invalidate()
}
all('[data-dominance]').forEach(b=>b.onclick=()=>applyDominance(+b.dataset.dominance));
$('showPosterior').onclick=()=>center(true);

