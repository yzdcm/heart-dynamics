const memo=new Map();
function timing(controls=state){
 const key=['dominance','bpm','sym','vagus','bias','lock','breath'].map(x=>controls[x]).join(',');
 if(!memo.has(key)){
   if(memo.size>=8)memo.delete(memo.keys().next().value);
   memo.set(key,processSolution(simulate(conduction(controls)),controls.dominance??0))
 }
 return memo.get(key)
}
