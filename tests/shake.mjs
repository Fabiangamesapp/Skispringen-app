// Rütteln-Test: Bildtakt vorgeben (z. B. 45 Bilder/s, geht nicht in den 240-Hz-Physiktakt auf) und je Bild Kamera und Springer aufzeichnen.
//   node tests/shake.mjs app/www ultra 45   → Kamera-Ruck im Flug (Median) muss unter 10 mm/Bild² liegen
// Rütteln-Analyse: Bildtakt vorgeben, je Bild Auflösung, Kamera und Bildschirmposition des Springers aufzeichnen
import { open, START, built } from './lib-browser.mjs';
const [www,lv,pat,lock]=process.argv.slice(2);
const S=await open(www,{gfx:lv||'ultra',w:160,h:90});const pg=S.pg;
await pg.evaluate(START);await built(pg,60000);
const r=await pg.evaluate(([pat,lock])=>{
 if(lock){let v=+lock;Object.defineProperty(G3,'rs',{get:()=>v,set:()=>{},configurable:true});}
 const P={'60':[1000/60],'45':[1000/45],'30':[1000/30],'120':[1000/120],'mix':[1000/60,1000/30],'jit':[14,19,16,22,15,17],'90':[1000/90]}[pat]||[1000/60];
 J.redDur=J.lightT;J.inrunT0=window.__IT0||0;const rec=[];let k=0;
 for(let n=0;n<4000;n++){__autoplay();const ph0=J.phase,ms=(ph0==='ready'||(ph0==='inrun'&&J.t<J.inrunT0))?1000/15:P[k++%P.length];__step(1,ms);
  const ph=J.phase;if(ph==='inrun'||ph==='flight'||ph==='landed'){const s=proj3(J.px,J.py+0.8,J.pz||0);rec.push([ph,ms,G3.rs,G3.gl.canvas.width,s?s[0]:NaN,s?s[1]:NaN,G3.cam[0],G3.cam[1],G3.cam[2],(G3.fov||0),J.t,J.px,J.py,J.st?J.st.x:NaN]);}
  if(ph==='landed'&&J.t>3)break;if(ph==='crash'&&J.t>3)break;}
 return rec;},[pat,lock]);
await S.close();
// Auswertung je Phase
const out={};
for(const ph of ['inrun','flight','landed']){const R=r.filter(x=>x[0]===ph);if(R.length<5)continue;
  let rsCh=0,wCh=0,jerkS=[],jerkC=[];
  for(let i=2;i<R.length;i++){if(R[i][2]!==R[i-1][2])rsCh++;if(R[i][3]!==R[i-1][3])wCh++;
    const a=R[i],b=R[i-1],c=R[i-2];
    // zweite Differenz Bildschirmposition (Pixel bei 400 px Breite), normiert auf 60 Hz
    const dx=(a[4]-2*b[4]+c[4]),dy=(a[5]-2*b[5]+c[5]);if(isFinite(dx)&&isFinite(dy))jerkS.push(Math.hypot(dx,dy));
    const ex=a[6]-2*b[6]+c[6],ey=a[7]-2*b[7]+c[7],ez=a[8]-2*b[8]+c[8];jerkC.push(Math.hypot(ex,ey,ez)*1000);const jx=a[11]-2*b[11]+c[11],jy=a[12]-2*b[12]+c[12];(out.__jp=out.__jp||{})[ph]=(out.__jp[ph]||[]);out.__jp[ph].push(Math.hypot(jx,jy)*1000);}
  const q=(A,p)=>{const s=A.slice().sort((x,y)=>x-y);return s[Math.floor(p*(s.length-1))]||0;};
  out[ph]={bilder:R.length,rs:[...new Set(R.map(x=>x[2].toFixed(2)))].join('/'),rsWechsel:rsCh,breitenWechsel:wCh,springer_px_p50:q(jerkS,0.5).toFixed(2),p95:q(jerkS,0.95).toFixed(2),max:Math.max(...jerkS).toFixed(1),kamera_mm_p50:q(jerkC,0.5).toFixed(1),p95c:q(jerkC,0.95).toFixed(1),springerWelt_mm_p50:q(out.__jp[ph]||[],0.5).toFixed(1)};}delete out.__jp;
const F=r.filter(x=>x[0]==='flight');const sp=[];for(let i=2;i<F.length;i++){const a=F[i],b=F[i-1],c=F[i-2];const j=Math.hypot(a[6]-2*b[6]+c[6],a[7]-2*b[7]+c[7],a[8]-2*b[8]+c[8])*1000;if(j>20)sp.push(i+':'+a[10].toFixed(2)+':'+j.toFixed(0));}console.log('Spitzen',sp.length,sp.slice(0,40).join(' '));
console.log(lv,pat,lock?'rs fest '+lock:'rs dynamisch',JSON.stringify(out));
{const f=out.flight;if(f&&+f.kamera_mm_p50>=10){console.log('FEHLER: Kamera ruckelt im Flug ('+f.kamera_mm_p50+' mm)');process.exit(1);}console.log('ok');}
