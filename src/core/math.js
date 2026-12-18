"use strict";
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)},range=(t,a,b)=>smooth((t-a)/(b-a)),mod=(x,m=1)=>((x%m)+m)%m;
