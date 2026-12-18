// Beat controller. Units: s, mmHg, mL. All gain constants are illustrative.
// Stored manual interventions never become feedback commands in the automatic run.
const restDrive={bpm:80,sym:0,vagus:0,bias:0,lock:false,breath:false};
const handDefaults={...restDrive,recruit:0,svr:1,pvr:1,ca:1,inotropy:1,relax:1,cd:1};
