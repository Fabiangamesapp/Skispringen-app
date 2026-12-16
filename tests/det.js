// Deterministische Testumgebung: fester Zufall, virtuelle Uhr, manuelle Bildschritte
(function(){
  const MODE=window.__MODE||{};
  let s=12345;window.__reseed=v=>{s=v|0;};Math.random=function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const realNow=performance.now.bind(performance);window.__realNow=realNow;
  let T=1000;const D0=Date.now();
  performance.now=()=>T;Date.now=()=>D0+Math.floor(T);
  const raf=[];window.requestAnimationFrame=cb=>{raf.push(cb);return raf.length;};window.cancelAnimationFrame=()=>{};
  let tid=1;const timers=[];
  const sT=window.setTimeout.bind(window);
  window.setTimeout=(f,d,...a)=>{const id=tid++;timers.push({id,at:T+(d||0),f,a});return id;};
  window.clearTimeout=id=>{const i=timers.findIndex(t=>t.id===id);if(i>=0)timers.splice(i,1);};
  window.setInterval=(f,d,...a)=>{const id=tid++;const o={id,at:T+(d||16),f,a,iv:Math.max(1,d||16)};timers.push(o);return id;};
  window.clearInterval=window.clearTimeout;
  function runTimers(){for(let guard=0;guard<500;guard++){timers.sort((x,y)=>x.at-y.at||x.id-y.id);const t=timers[0];if(!t||t.at>T)break;
      if(t.iv){t.at+=t.iv;}else timers.shift();try{typeof t.f==='function'?t.f(...t.a):0;}catch(e){console.error('timer',e&&e.stack||e);}}}
  window.__stats={frames:[],};
  window.__step=function(n,ms,measure){ms=ms||1000/60;const out=[];
    for(let k=0;k<n;k++){T+=ms;runTimers();const cbs=raf.splice(0);const t0=realNow();
      for(const cb of cbs){try{cb(T);}catch(e){console.error('raf',e&&e.stack||e);}}
      let t1=realNow(),t2=t1;
      if(measure&&typeof G3!=='undefined'&&G3.gl){const px=new Uint8Array(4);G3.gl.readPixels(0,0,1,1,G3.gl.RGBA,G3.gl.UNSIGNED_BYTE,px);t2=realNow();}
      if(measure)out.push([t1-t0,t2-t0]);}
    return out;};
  window.__T=()=>T;
})();
