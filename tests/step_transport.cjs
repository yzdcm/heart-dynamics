'use strict';
// Production transport + kernel with a minimal headless UI adapter.
// Run: node tests/step_transport.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const extract=(f,name,next)=>{
 const s=read(f),i=s.indexOf('function '+name+'('),j=s.indexOf(next,i+1);
 assert(i>=0&&j>i,name);return s.slice(i,j);
};
const core=JSON.parse(read('manifest.json')).worker_parts.slice(0,-1).map(read).join('\n');
const add=['src/physiology/rest-reference.js','src/physiology/experiment-state.js','src/physiology/sample-frame.js','src/physiology/commit-body.js'].map(read).join('\n');
const transport=extract('src/core/loop.js','advanceBodyClock','function playloop(');
const step=extract('src/charts/linked-monitors.js','fineStep','function stepHints(');
const windows=extract('src/charts/linked-monitors.js','windowFor','function chartBox(')+extract('src/core/controller.js','recoveryLoopTime','function scrubRecovery(');
const steady=read('src/charts/reference-and-steady-state.js').split('function steadyLabel(')[0];
new Function('assert','hasSoundBoundary',core+'\n'+add+'\n'+steady+'\n'+transport+'\n'+step+'\n'+windows+'\n'+String.raw`
const state={dominance:0,run:true,loop:-1,clock:0},lab={focus:-1},sound={next:0,loopLast:0};
const s2Observation=()=>null;
let tm,trace,prepared=null,takes=0;
const audioBoundaries=[]; function soundBeatBoundary(overshoot){assert(state.run,"paused stepping must not invoke sound boundary");assert(overshoot>=0);audioBoundaries.push({overshoot,seq:tm.seq})}
const beatPreparation={take(model){takes++;const p=prepared;prepared=null;return p}};
const setRunning=r=>{state.run=r};const invalidate=()=>{},cancelRange=()=>{state.loop=-1;lab.focus=-1};
function publishBeat(m,leads=null){tm=m;trace=leads??profiles(m)}
const sameTime=(x,y,msg)=>assert(Math.abs(x-y)<1e-7,msg+': '+x+' vs '+y);
function snapshot(){return {sec:bodySim.start.sec+mod(state.clock)*tm.rr/1000,seq:tm.seq,h:bodySim.history.length,ecg:bodySim.ecg.length}}
for(const type of ['stand','standing-drug','manual-rate','coronary-prepared']){
 startExperiment(true);
 state.clock=1;state.loop=-1;lab.focus=-1;prepared=null;bodySim.scene='stand';
 if(type==='standing-drug')bodySim.start.rx=[rxPlateau({...rxEmpty('ne'),rate:rxConstants('ne').cl})];
 if(type==='manual-rate'){bodySim.auto=false;bodySim.hand.lock=true;bodySim.hand.bpm=160}
 if(type==='coronary-prepared')bodySim.coronaryMode='fixed';
 let m=solveBody();commitBody(m,profiles(m));publishBeat(solveBody());
 const expected=solveBeat({...bodySim,start:tm.nextBody},state.dominance);
 if(type==='coronary-prepared')prepared={beat:expected,trace:profiles(expected)};
 state.clock=1+(tm.rr-.4)/tm.rr;
 const x=snapshot(),old=tm,k=takes,ac=audioBoundaries.length;fineStep(1);const y=snapshot();assert.equal(audioBoundaries.length,ac,"manual paused crossing is silent");
 assert.equal(y.seq,x.seq+1,type);assert.equal(y.h,x.h+1,type);assert.equal(y.ecg,x.ecg+1,type);assert.equal(takes,k+1);
 sameTime(y.sec-x.sec,.001,type+' crossing');assert.equal(state.run,false);
 assert.deepEqual(tm.data,expected.data,type+' circuit');assert.deepEqual(tm.ec.end,expected.ec.end,type+' EC carry');
 assert.deepEqual(tm.nextBody.rx,expected.nextBody.rx,type+' PK carry');
 assert.deepEqual(tm.nextBody.coronaryReg,expected.nextBody.coronaryReg,type+' coronary carry');
 assert.equal(tm.prev,bodySim.start.prev,type+' retained previous');
 const oldStart=bodySim.start,oldHistory=bodySim.history.length;
 fineStep(-1);sameTime(mod(state.clock),0,type+' rewind boundary');
 assert.equal(bodySim.start,oldStart);assert.equal(bodySim.history.length,oldHistory);
 fineStep(-1);sameTime(mod(state.clock),0,type+' repeated backward');
 fineStep(.1);sameTime(mod(state.clock)*tm.rr,.1,type+' forward 0.1ms');
 assert.equal(bodySim.start,oldStart);
 state.loop=5;state.clock=Math.floor(state.clock)+(tm.rr-.4)/tm.rr;const last=tm,prepares=takes;
 fineStep(1);sameTime(mod(state.clock)*tm.rr,.6,type+' replay wraps');
 assert.equal(tm,last);assert.equal(bodySim.start,oldStart);assert.equal(takes,prepares);
 fineStep(-1);sameTime(mod(state.clock)*tm.rr,tm.rr-.4,type+' reversed replay wraps');
 assert.equal(bodySim.history.length,oldHistory);
 state.loop=4;const win=windowFor(tm,null,4);state.clock=Math.floor(state.clock)+(win.b-.1)/tm.rr;
 fineStep(.2);sameTime(mod(state.clock)*tm.rr,mod(win.a+.1,tm.rr),type+' recovery replay');
 assert.equal(bodySim.start,oldStart);
 console.log(type,'pass',x.seq,'→',y.seq,old.hr,'→',tm.hr);
}
startExperiment(true);bodySim.auto=false;bodySim.vent=false;bodySim.hand.bpm=80;bodySim.hand.lock=true;
publishBeat(solveBody());state.loop=-1;state.clock=0;state.run=true;assert.equal(tm.rr,750);
const k=takes,ac=audioBoundaries.length;
for(let i=1;i<=9;i++){
 advanceBodyClock(250);
 assert.equal(tm.seq,Math.floor(i/3),'80 bpm 2x at ideal 8 fps: beat '+i);
 sameTime(bodySim.start.sec+mod(state.clock)*tm.rr/1000,i*.25,'80 bpm exact time '+i);
}
assert.equal(takes-k,3);
if(hasSoundBoundary)assert.deepEqual(audioBoundaries.slice(ac).map(x=>x.seq),[0,1,2]);
const old=tm;state.clock=Math.floor(state.clock)+1-1e-4/tm.rr;
advanceBodyClock(0);assert.equal(tm,old,'real 0.1us remain, no early commit');
advanceBodyClock(1e-4);assert.equal(tm.seq,old.seq+1);sameTime(mod(state.clock),0,'exact P commits once');
const prev=tm;
state.clock=0.9999999999999999;
advanceBodyClock(.1);assert.equal(tm.seq,prev.seq+1);sameTime(mod(state.clock)*tm.rr,.1,'near-boundary phase');
if(hasSoundBoundary){
 const n=audioBoundaries.length,seq=tm.seq;
 state.clock=Math.floor(state.clock);advanceBodyClock(2*tm.rr+.25);
 assert.equal(tm.seq,seq+2);assert.equal(audioBoundaries.length,n+2);
 assert.deepEqual(audioBoundaries.slice(n).map(x=>x.seq),[seq,seq+1]);
 sameTime(audioBoundaries[n].overshoot,750.25,'first overshoot');sameTime(audioBoundaries[n+1].overshoot,.25,'second overshoot');
 console.log('PASS: each running transport boundary dispatched once; manual stepping silent');
}
console.log('PASS: exact 80 bpm/2×/8 fps, near-P rounding, no early/duplicate commit; coupled state and replay');
`)(assert,transport.includes("soundBeatBoundary("));
