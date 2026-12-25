'use strict';
// ===== Hilfsfunktionen: Zufall (reproduzierbar), Mathematik, Zeitformat =====
var clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
var sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function RNG(seed){let a=(typeof seed==='string'?hashStr(seed):seed)>>>0;
  const r=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  r.range=(x,y)=>x+(y-x)*r(); r.int=(x,y)=>Math.floor(x+(y-x+1)*r()); r.pick=a=>a[Math.floor(r()*a.length)];
  r.gauss=()=>{let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307*v);};
  return r;}
// Uhrzeit wie im Ski-Weltcup: Hundertstel
function fmtT(t){if(t==null||!isFinite(t))return '–';const c=Math.round(t*100),m=Math.floor(c/6000),s=Math.floor(c%6000/100),h=c%100;
  return (m?m+':'+String(s).padStart(2,'0'):s)+'.'+String(h).padStart(2,'0');}
function fmtG(d){return (d<0?'−':'+')+(Math.round(Math.abs(d)*100)/100).toFixed(2);}
var r2=t=>Math.round(t*100)/100;
var fmtN=n=>Math.round(n).toLocaleString(typeof LG==='undefined'?'de-DE':LANGS[LG][1]);
var fmtM=n=>fmtN(n)+' CHF';
// Wertrauschen für Gelände
function noise2(seed){const h=(x,y)=>{let q=Math.imul(x*374761393+y*668265263+seed*69069|0,1274126177);q^=q>>>13;q=Math.imul(q,1103515245);return((q^q>>>16)>>>0)/4294967296;};
  return (x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
    return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v)*2-1;};}
function fbm(n,x,y,o){let s=0,a=1,t=0;for(let i=0;i<o;i++){s+=a*n(x,y);t+=a;x=x*2.03+17.1;y=y*2.03-9.7;a*=.5;}return s/t;}
if(typeof module!=='undefined')Object.assign(globalThis,{clamp,lerp,sstep,hashStr,RNG,fmtT,fmtG,r2,fmtN,fmtM,noise2,fbm});
