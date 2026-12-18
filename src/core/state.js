const $=id=>document.getElementById(id),all=sel=>Array.from(document.querySelectorAll(sel));
const phases=['心房收缩','等容收缩','心室射血','等容舒张','快速充盈','减慢充盈'];
const state={dominance:0,bpm:80,speed:1,run:true,clock:.84,mode:0,view:1,flow:true,labels:true,opacity:.25,info:null,zoom:1,panel:0,sym:0,vagus:0,lock:false,bias:0,breath:false,loop:-1};
