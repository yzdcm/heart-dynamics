for(let bpm of [40,80,120,160]){
const m=conduction({...restDrive,bpm});
const init=ecSolve(m);for(const refine of [1,2,4,8]){
const c=ecSolve(m,init.end,refine);
console.log(bpm,refine,[c.apd,Math.max(...c.vm),Math.max(...c.ss),Math.max(...c.cai),Math.max(...c.strong),c.end[16],c.err.v].map(x=>x==null?'next':+Number(x).toFixed(5)).join(' '))
}}
