'use strict';
// ===== Streckenbau: Verlauf, Höhenprofil, Kurssetzung und Ideallinie. Rechnet ohne Grafik, damit KI und Simulation dieselbe Strecke fahren =====
// Koordinaten: s = Weg entlang der Piste (m), u = seitlich (m, + = rechts), Fahrtrichtung θ: vorwärts (sinθ, −cosθ) in x/z
// Querneigung: Echte Rennhänge hängen im Mittel rund 7 bis 9 Grad zur Seite (Gilgien 2015). Zwei überlagerte Wellen, die Richtung wechselt über den Hang
function QQ(s,h,sp){const a=Math.sin(s/(sp?190:120)+h%6.28),b=Math.sin(s/(sp?83:57)+h%5);return clamp(.13*(Math.sign(a)*Math.pow(Math.abs(a),.6)*.85+b*.35),-.17,.17);}
var DP={
 SL:{L:560,hw:13,gap:[8.8,10.1],amp:[2.1,2.55],w:6,mar:.7,mb:.36,ap:.35,cMax:.275,eT:.165,loss:0.00442,mt:0.017,kU:.003,kT:.0026,al:.24,ad:9,Tu:.09,grip:33,Tp:.42,reb:.24,vs:11,lead:.05,err:.0064,errA:.78,split:3,mf:1,mx:.009},
 GS:{L:1220,hw:17,gap:[23,26.8],amp:[3.8,4.6],w:7,mar:1.2,mb:.5,ap:1.2,cMax:.098,eT:.36,loss:0.0012,mt:0.0427,kU:.0021,kT:.0016,al:.17,ad:6,Tu:.2,grip:30.5,Tp:.67,reb:.3,vs:19,lead:.045,err:.0058,errA:1.45,split:3,mf:1,mx:.008},
 SG:{L:0,hw:19,gap:[42,50],amp:[8.4,10.4],w:9,mar:1.4,mb:.8,ap:2.5,cMax:.046,eT:.62,loss:.002,mt:.045,kU:.002,kT:.0013,al:.11,ad:4.5,Tu:.3,grip:23.2,Tp:.9,reb:.35,vs:26,lead:.12,err:.0068,errA:2.2,split:4,mf:.9,mx:0},
 DH:{L:0,hw:23.5,gap:[82,116],amp:[9,13],w:12,mar:1.7,mb:1,ap:4,cMax:.029,eT:.8,loss:.0022,mt:.05,kU:.0021,kT:.0012,al:.085,ad:4,Tu:.38,grip:19.5,Tp:1.6,reb:.35,vs:31,lead:.15,err:.0072,errA:3.2,split:5,mf:.9,mx:0}};
// Torzahl nach FIS-Regel: Richtungswechsel als Anteil der Höhenmeter (Slalom 30–35 %, Riesenslalom 11–15 %), daraus der Abstand je Hang. KM = engster erlaubter Bogen (1/m)
var DCH={SL:[.312,9.5,.93,1.04],GS:[.119,25.5,.92,1.05]},KM={SL:1/4.55,GS:1/11.6,SG:1/28,DH:1/32};
// Seitenversatz der Tore [Faktor, Streuung], abgeglichen mit Messungen aus 16 Weltcuprennen (Gilgien u. a. 2015): Riesenslalom 26 m Abstand und 7,5 m Versatz bei 17,8 m/s, Super-G 49 m und 12 bis 13 m, Abfahrt 79 m und rund 29 m
var VSZ={SL:[1.2,.18],GS:[1.43,.4],SG:[1.2,.35]};
// Abstand Innenstange–Außenstange in m (im Slalom nur am ersten und letzten Tor gesteckt). Zeichnung und Regel nutzen denselben Wert
var C_OUT={SL:5,GS:6.5,SG:8.5,DH:11};
var DHF={sellanevea:3.1,groeden:2.9,bormio:2.7},DHA=17,DHO=34,DHV=.0028,DHM=25,KFD={beaverM:1.4,beaverW:1.41,groedenM:0.67,groedenW:0.71,bormioM:0.8,bormioW:0.82,wengenM:0.51,wengenW:0.54,kitzM:0.6,kitzW:0.53,garmischM:0.83,garmischW:0.74,cortinaM:0.97,cortinaW:1.01,saalbachM:0.84,saalbachW:0.82,kvitfjellM:0.84,kvitfjellW:0.84,sunvalleyM:1.03,sunvalleyW:1.06,stmoritzM:1.17,stmoritzW:1.24,courchevelM:0.84,courchevelW:0.89,fassaM:0.89,fassaW:0.89,lenzerheideM:0.79,lenzerheideW:0.8,narvikM:0.86,narvikW:0.91,cransM:0.62,cransW:0.74,snowbasinM:0.96,snowbasinW:1.09,regionalM:0.75,regionalW:0.73,fiszellM:0.86,fiszellW:0.83,fisgrandM:0.91,fisgrandW:0.9,zinalM:0.6,zinalW:0.76,caterinaM:0.89,caterinaW:0.92,passthurnM:0.89,passthurnW:0.98,orcieresM:0.96,orcieresW:0.99,bjelasM:0.83,bjelasW:0.83,sellaneveaM:1.41,sellaneveaW:1.45,zauchenseeM:0.67,zauchenseeW:0.68,chatelM:1.18,chatelW:1.28,sarntalM:0.89,sarntalW:0.93,testM:0.78,testW:0.8},KFS={beaverM:1.52,beaverW:1.55,groedenM:0.61,groedenW:0.53,bormioM:0.63,bormioW:0.74,wengenM:0.41,wengenW:0.41,kitzM:0.64,kitzW:0.61,garmischM:0.52,garmischW:0.49,cortinaM:1.1,cortinaW:1.19,saalbachM:0.52,saalbachW:0.52,kvitfjellM:0.62,kvitfjellW:0.71,sunvalleyM:0.61,sunvalleyW:0.65,stmoritzM:0.93,stmoritzW:1,courchevelM:0.54,courchevelW:0.6,fassaM:0.54,fassaW:0.47,lenzerheideM:0.99,lenzerheideW:1.16,narvikM:0.72,narvikW:0.65,cransM:0.58,cransW:0.53,snowbasinM:2.1,snowbasinW:2.08,regionalM:0.66,regionalW:0.79,fiszellM:0.67,fiszellW:0.73,fisgrandM:0.65,fisgrandW:0.77,zinalM:0.41,zinalW:0.58,caterinaM:0.44,caterinaW:0.57,passthurnM:0.77,passthurnW:0.67,orcieresM:0.56,orcieresW:0.64,bjelasM:0.9,bjelasW:0.7,sellaneveaM:2.2,sellaneveaW:2.3,zauchenseeM:0.9,zauchenseeW:0.9,chatelM:1.03,chatelW:1.02,sarntalM:1.04,sarntalW:1.18,testM:0.83,testW:0.75},SGS={narvik:.8,stmoritz:.68,zauchensee:.72,zinal:.85,groeden:1.05,garmisch:1.2,wengen:.85,sunvalley:.82,bormio:.94,saalbach:.9},DHS={wengen:.62,groeden:.62,sellanevea:.38,crans:.75,kitz:.85,regional:.9,zinal:.9,zauchensee:.8};
// Fahrverluste je Technikhang, damit die Siegerzeiten echter Rennen trotz des größeren Torversatzes stimmen
var KWT={soeldenGSM:0.5,soeldenGSW:0.5,leviGSM:0.5,leviGSW:0.5,gurglGSM:0.5,gurglGSW:0.5,copperGSM:0.75,copperGSW:0.89,killingtonGSM:1,killingtonGSW:1.03,beaverGSM:0.5,beaverGSW:0.61,valdisereGSM:0.5,valdisereGSW:0.5,groedenGSM:0.38,groedenGSW:0.38,altabadiaGSM:1.09,altabadiaGSW:1.09,campiglioGSM:0.5,campiglioGSW:0.5,kranjskaGSM:0.5,kranjskaGSW:0.5,adelbodenGSM:0.5,adelbodenGSW:0.5,wengenGSM:0.5,wengenGSW:0.5,kitzGSM:0.5,kitzGSW:0.5,schladmingGSM:0.92,schladmingGSW:0.97,garmischGSM:1,garmischGSW:1.03,kronplatzGSM:0.5,kronplatzGSW:0.5,cortinaGSM:0.38,cortinaGSW:0.38,saalbachGSM:0.8,saalbachGSW:0.92,areGSM:0.55,areGSW:0.64,sunvalleyGSM:1.17,sunvalleyGSW:1.14,courchevelGSM:1,courchevelGSW:1,gosauGSM:0.61,gosauGSW:0.58,flachauGSM:1.09,flachauGSW:1.06,fassaGSM:0.5,fassaGSW:0.5,jasnaGSM:0.5,jasnaGSW:0.61,chamonixGSM:0.5,chamonixGSW:0.5,soldeuGSM:0.89,narvikGSM:0.83,narvikGSW:0.83,cransGSM:0.26,cransGSW:0.28,snowbasinGSM:0.5,snowbasinGSW:0.5,testGSM:0.5,testGSW:0.5,regionalGSM:0.5,regionalGSW:0.5,fiszellGSM:0.5,fiszellGSW:0.5,fisgrandGSM:0.5,fisgrandGSW:0.5,suomuGSM:0.5,suomuGSW:0.5,zinalGSM:0.5,zinalGSW:0.5,valloireGSM:0.5,valloireGSW:0.5,obereggenGSM:0.5,obereggenGSW:0.5,turnauGSM:0.28,turnauGSW:0.28,verbierGSM:0.5,verbierGSW:0.5,lamolinaGSM:0.72,lamolinaGSW:0.78,baqueiraGSM:0.5,baqueiraGSW:0.5,berchtesGSM:0.5,berchtesGSW:0.83,stantonGSM:0.92,stantonGSW:0.97,mayrhofenGSM:0.5,mayrhofenGSW:0.5,hippachGSM:0.5,hippachGSW:0.5,valcenisGSM:0.5,valcenisGSW:0.5,sestriereGSM:0.5,sestriereGSW:0.5,shahdagGSM:0.5,shahdagGSW:0.5,oberjochGSM:0.5,oberjochGSW:0.5,haslibergGSM:0.5,haslibergGSW:0.5,soeldenSLM:1.28,soeldenSLW:1.28,leviSLM:0.89,leviSLW:0.89,gurglSLM:1.09,gurglSLW:1.11,copperSLM:1.09,copperSLW:1.06,killingtonSLM:1.11,killingtonSLW:1.09,beaverSLM:1.09,beaverSLW:1.09,valdisereSLM:1.17,valdisereSLW:1.11,groedenSLM:0.8,groedenSLW:0.8,altabadiaSLM:0.95,altabadiaSLW:0.95,campiglioSLW:0.92,kranjskaSLM:1.03,kranjskaSLW:1.03,wengenSLM:0.89,wengenSLW:0.83,kitzSLM:0.95,kitzSLW:0.92,schladmingSLM:1.06,schladmingSLW:1.06,garmischSLM:0.97,garmischSLW:0.89,kronplatzSLM:1.09,kronplatzSLW:1.06,cortinaSLM:0.83,cortinaSLW:0.83,saalbachSLM:0.8,saalbachSLW:0.8,areSLM:0.86,areSLW:0.83,sunvalleySLW:1.03,courchevelSLM:0.92,courchevelSLW:0.92,gosauSLM:0.8,gosauSLW:0.83,flachauSLM:0.86,flachauSLW:0.86,fassaSLM:0.89,fassaSLW:0.92,jasnaSLM:0.95,jasnaSLW:0.92,chamonixSLM:0.8,chamonixSLW:0.8,soldeuSLM:0.83,soldeuSLW:0.83,narvikSLM:0.83,narvikSLW:0.83,cransSLM:0.83,cransSLW:0.86,snowbasinSLM:0.83,snowbasinSLW:0.8,testSLW:0.97,regionalSLM:0.95,regionalSLW:0.95,fiszellSLM:1.03,fisgrandSLM:1.03,fisgrandSLW:1.03,suomuSLM:0.78,suomuSLW:0.78,zinalSLM:1.03,valloireSLM:1.03,obereggenSLM:0.97,obereggenSLW:0.95,turnauSLM:0.97,turnauSLW:0.97,verbierSLM:0.89,verbierSLW:0.89,lamolinaSLW:0.97,baqueiraSLM:0.83,baqueiraSLW:0.8,berchtesSLM:1.03,berchtesSLW:1.03,stantonSLM:0.83,stantonSLW:0.86,mayrhofenSLM:1.03,hippachSLM:0.8,hippachSLW:0.8,valcenisSLM:0.83,valcenisSLW:0.83,sestriereSLM:1.06,sestriereSLW:1.09,shahdagSLM:0.86,shahdagSLW:0.86,oberjochSLW:0.97,haslibergSLM:0.8,haslibergSLW:0.8,soldeuGSW:0.95};
var COURSE_CACHE=new Map(),TRACKS={},GRADS={};
// Einheitliche Streckendefinition in Metern: Originaldaten aus tracks.js, sonst aus den Kurzangaben des Ortes abgeleitet
function trackDef(vid,disc,sex){const sp=disc==='SG'||disc==='DH';if(sp&&sex==='W'&&SPEED[vid+'W'])return SPEED[vid+'W']; // eigene Damenstrecke
  const k=vid+(sp?'s':disc);if(TRACKS[k])return TRACKS[k];if(!sp&&TECHG[k])return TRACKS[k]=TECHG[k];const v=VENUES[vid];let D;
  if(sp){if(SPEED[vid])D=SPEED[vid];else{const o=v.s;if(!o)return null;const L=o.len,m=x=>Math.round(x*L);D={L,kf:o.kf||1,drop:o.drop||0,sg:o.sg||Math.round(L*.72),w:o.w||Math.round(L*.07),g:o.prof.map((p,i)=>[m(i/(o.prof.length-1)),p]),b:o.bends.map(([p,d])=>[m(p),130,d*1.25]),j:o.jumps.map(([p,H,n])=>[m(p),H,n]),sec:o.sec.map(([p,n])=>[m(p),n]),rocks:(o.rocks||[]).map(m)};}}
  else{const o=v.t;if(!o)return null;const T=TECH[vid]||{},z=T[disc]||[DP[disc].L*o.len,0],L=Math.round(z[0]),m=x=>Math.round(x*L),pr=T.prof||o.prof;let mx=Math.max(...pr),sc=T.mx?T.mx/mx:1;D={real:T.real&&T[disc],am:disc==='GS'?T.am:0,L,drop:z[1],g:pr.map((p,i)=>[m(i/(pr.length-1)),p*(p>mx*.8?sc:1)]),b:(T.bends||o.bends).map(([p,d])=>[m(p),Math.min(110,L*.16),d]),j:[],sec:(T.sec||o.sec).map(([p,n])=>[m(p),n]),c:T.c&&disc==='GS'?[[L*.45,L*.22,T.c]]:null};}
  return TRACKS[k]=D;}
// Name der Piste, wenn eine Disziplin oder die Damen woanders fahren als auf der Hauptpiste des Ortes
function pisteName(vid,disc,sex){const D=trackDef(vid,disc,sex);return D&&D.pn||VENUES[vid].piste;}
// Gefälle je Meter (Sinus des Hangwinkels), auf den echten Höhenunterschied abgeglichen, Steilstücke bleiben erhalten
function gradOf(D,k){if(GRADS[k])return GRADS[k];const n=D.L+1;let g=new Float32Array(n);const si=p=>p/100/Math.sqrt(1+p*p/1e4);
  if(D.a){for(let q=0;q<D.a.length-1;q++){const [m0,h0]=D.a[q],[m1,h1]=D.a[q+1];for(let s=m0;s<=m1&&s<n;s++)g[s]=(h0-h1)/(m1-m0);}for(let ps=0;ps<2;ps++){const b=new Float32Array(n),w=22;for(let s=0;s<n;s++){let t=0,c=0;for(let q=-w;q<=w;q+=2){const x=s+q;if(x>=0&&x<n){t+=g[x];c++;}}b[s]=t/c;}g=b;}}
  else{let q=0;const G=D.g;for(let s=0;s<n;s++){while(q<G.length-2&&s>G[q+1][0])q++;const f=clamp((s-G[q][0])/(G[q+1][0]-G[q][0]),0,1);g[s]=si(lerp(G[q][1],G[q+1][1],f*f*(3-2*f)));}}
  const keep=new Float32Array(n);for(const [m,W,p] of D.x||[]){const a=si(p);for(let s=Math.max(0,m-W);s<Math.min(n,m+W);s++){const w=sstep(W,W*.35,Math.abs(s-m));g[s]=lerp(g[s],Math.max(g[s],a),w);keep[s]=Math.max(keep[s],w);}}
  // Steilstück genauer als das Höhenmodell: Mehrgefälle direkt davor und dahinter ausgleichen, damit die Seehöhen stimmen
  if(D.r){const g0=new Float32Array(n);for(let q=0;q<D.a.length-1;q++){const [m0,h0]=D.a[q],[m1,h1]=D.a[q+1];for(let s=m0;s<=m1&&s<n;s++)g0[s]=(h0-h1)/(m1-m0);}for(const [m,W] of D.x||[]){const A=Math.max(0,m-W-150),B=Math.min(n,m+W+150);for(let it=0;it<6;it++){let E=0,Z=0;for(let s=A;s<B;s++){E+=g[s]-g0[s];Z+=(1-keep[s])*Math.max(0,g[s]-.05);}if(Math.abs(E)<.3||Z<1)break;const f=clamp(E/Z,-.4,.4);for(let s=A;s<B;s++)g[s]-=f*(1-keep[s])*Math.max(0,g[s]-.05);}}}
  if(D.drop){const mx=Math.max(...g);for(let it=0;it<30;it++){let t=0;for(let s=0;s<n;s++)t+=g[s];const e=D.drop/t-1;if(Math.abs(e)<.0004)break;for(let s=0;s<n;s++){const fr=(1-keep[s])*Math.pow(clamp(1-g[s]/mx,0,1),.6);g[s]=clamp(g[s]+e*fr*(.12+g[s])*1.7,.045,mx);}}}
  return GRADS[k]=g;}
function natSpline(X,Y,n){ // natürlicher kubischer Spline durch die Tor-Durchfahrten = Linie mit der kleinsten Krümmung
  const m=X.length,a=new Float64Array(m),b=new Float64Array(m),c=new Float64Array(m),d=new Float64Array(m),M=new Float64Array(m);
  b[0]=b[m-1]=1;for(let i=1;i<m-1;i++){const h0=X[i]-X[i-1],h1=X[i+1]-X[i];a[i]=h0;b[i]=2*(h0+h1);c[i]=h1;d[i]=6*((Y[i+1]-Y[i])/h1-(Y[i]-Y[i-1])/h0);}
  for(let i=1;i<m;i++){const w=a[i]/b[i-1];b[i]-=w*c[i-1];d[i]-=w*d[i-1];}
  M[m-1]=d[m-1]/b[m-1];for(let i=m-2;i>=0;i--)M[i]=(d[i]-c[i]*M[i+1])/b[i];
  const u=new Float32Array(n),u1=new Float32Array(n),u2=new Float32Array(n);let k=0;
  for(let s=0;s<n;s++){const x=clamp(s,X[0],X[m-1]);while(k<m-2&&x>X[k+1])k++;const h=X[k+1]-X[k],A=(X[k+1]-x)/h,B=1-A;
    u[s]=A*Y[k]+B*Y[k+1]+((A*A*A-A)*M[k]+(B*B*B-B)*M[k+1])*h*h/6;u1[s]=(Y[k+1]-Y[k])/h+((3*B*B-1)*M[k+1]-(3*A*A-1)*M[k])*h/6;u2[s]=A*M[k]+B*M[k+1];}
  return {u,u1,u2};}
// Aufsprunghang: Hinter der Kante wird der Hang bis zur Zielweite T steiler (e = Mehrgefälle), damit die Fahrer wie in echt weit fliegen und weich landen. Danach gleicht ein flacheres Stück die Höhe wieder aus
function landing(x,T,e){const a=T*.8,b=T*1.25,c=b+30,E=a/2+(b-a)+15,G=Math.max(90,T*2.6);if(x<a)return e*x/a;if(x<b)return e;if(x<c)return e*(1-sstep(0,1,(x-b)/30));return x<c+G?-e*E/G*(1-Math.cos((x-c)/G*6.28318)):0;}
// Speedstrecken werden nach dem Stecken probegefahren: Auch wer vor einem Sprung nicht abdrückt und deshalb weiter fliegt, muss das nächste Tor erreichen können.
// Verpasst eine saubere Probefahrt ein Tor, rückt es ein Stück zur Linie der Nachbartore, dann folgt die nächste Probe. Kurse, die gleich bestehen, bleiben unverändert
var PROBE=[[90,.98,.5],[62,.98,.5],[80,.85,.7]],PROBE2=[[94,1.01,.32,1],[82,1.02,.46,3],[88,.96,.55,4],[90,1,.38,6]];// PROBE2: auf Eis, alle Disziplinen
function makeCourse(vid,disc,sex,seed,run){const key=[vid,disc,sex,seed,run||1].join('|');let C=COURSE_CACHE.get(key);if(C)return C;C=setCourse(vid,disc,sex,seed,run);
  if(typeof simRun==='function'){const E=[],test=C=>(C.speed?PROBE.concat(disc==="DH"?PROBE2:[[88,1.03,.3,1],[80,1.04,.4,3],[94,1.04,.34,6],[74,1.02,.45,8]]):disc==='GS'?PROBE2.concat([[88,1.03,.3,1],[80,1.04,.4,3]]):PROBE2).map(([t,k,m,ice])=>simRun(C,perfFrom({tech:t},{disc}),{err:0,errA:0,margin:m,wob:ice?.3+ice*.08:0,react:1,risk:k,press:0},{sn:ice?SNOW.eis:SNOW.kompakt},ice||1)).filter(r=>r.dnf);
    let r=test(C),n=0,B=C,b=r.length,N=C;while(r.length&&n<7&&!(n>3&&B===C)){n++;for(const x of r){const o=N.gates.filter(q=>C.speed?q.k==='o':q.t),j=o.findIndex(q=>q.s>=x.at-3),i=j<0?o.length-1:j;for(const [q,f] of C.speed?[[i-1,.15],[i,.3],[i+1,.15]]:[[i-1,.22],[i,.42],[i+1,.22]])if(o[q]&&Math.abs(o[q].s-x.at)<(C.speed?190:70))E.push([o[q].s,f]);}
      N=setCourse(vid,disc,sex,seed,run,E);r=test(N);if(r.length<b){B=N;b=r.length;}}C=B;C.probe=n;C.rest=b;}
  COURSE_CACHE.set(key,C);if(COURSE_CACHE.size>6)COURSE_CACHE.delete(COURSE_CACHE.keys().next().value);return C;}
function setCourse(vid,disc,sex,seed,run,ease){
  const key=[vid,disc,sex,seed,run||1].join('|');let C;
  const v=VENUES[vid],P=DP[disc],sp=disc==='SG'||disc==='DH',D=trackDef(vid,disc,sex);if(!D)throw Error('Keine Strecke '+vid+' '+disc);
  const r=RNG('gelände|'+vid+(sp?'s':disc)),k=RNG('kurs|'+key),FL0=D.L;
  // Super-G startet weiter unten auf der Abfahrtsstrecke, Damenabfahrt je nach Ort ebenfalls
  const from=disc==='SG'?FL0-D.sg:disc==='DH'&&sex==='W'?(D.w||0):!sp&&sex==='W'&&!D.dam?Math.round(FL0*.07):0,L=Math.round(FL0-from);
  const PRE=60,RUN=130,N=PRE+L+RUN+2; // Vorlauf hinter dem Start und Auslauf im Zielraum
  const kap=new Float32Array(N),sin=new Float32Array(N),h=new Float32Array(N),px=new Float32Array(N),pz=new Float32Array(N),th=new Float32Array(N),cs=new Float32Array(N),hw=new Float32Array(N);
  const at=s=>clamp(Math.round(s+PRE),0,N-1),bends=[];
  // D.r = echte Fahrtrichtung alle 30 m (aus den Geodaten der Piste), sonst einzelne Bögen aus D.b. D.b dient dann nur der Kurssetzung
  if(D.r){const R=D.r,H=new Float32Array(L+1);for(let s=0;s<=L;s++){const q=clamp((s+from)/30,0,R.length-1.001),j=q|0;H[s]=lerp(R[j],R[j+1],q-j)*Math.PI/180;}const w=22;for(let s=0;s<L-15;s++){const d=(H[Math.min(L,s+w)]-H[Math.max(0,s-w)])/(2*w);kap[at(s)]=d*sstep(0,40,s)*sstep(L-15,L-70,s);}for(let ps=0;ps<2;ps++){const b=kap.slice();for(let i=6;i<N-6;i++){let t=0;for(let q=-6;q<=6;q++)t+=b[i+q];kap[i]=t/13;}}}
  for(const [m,W0,d0] of D.b){const big=sp&&Math.abs(d0)>40,W=W0*(D.r?1:big?1.4:sp?1.15:1),deg=d0*(D.r?1:big?.84:1),c=m-from,a=deg*Math.PI/180;if(c<W*.5+15)continue;bends.push({s:c,W,a});if(!D.r)for(let s=Math.max(0,c-W/2)|0;s<c+W/2&&s<L-20;s++)kap[at(s)]+=a/W*(1-Math.cos((s-c+W/2)/W*6.28318));}
  const jumps=[];for(const [m,H,n,T,e] of D.j||[]){const s=m-from;if(s>90&&s<L-70)jumps.push({s:Math.round(s),H:(disc==='SG'?Math.min(.84,H*.9):H*.92)*(sex==='W'?.88:1),n,T:T||0,e:e||0});}
  const waves=[0,1,2,3].map(()=>[r.range(38,86),r.range(0,6.28),sp?r.range(.08,.2):r.range(.03,.09)]),WV=sp?1.5:3;
  const dh=new Float32Array(N),G=gradOf(D,vid+(sp?SPEED[vid+'W']&&sex==='W'?'W':'s':disc));
  for(let i=0;i<N;i++){const s=i-PRE;let g=G[clamp(Math.round(s+from),0,G.length-1)];if(s<0)g=s<-14?.02:lerp(.05,g,.6);if(s>L-12)g=lerp(g,-.02,sstep(L-12,L+62,s));if(s>L+62)g=lerp(-.02,-.13,sstep(L+62,L+RUN,s));
    sin[i]=g;
    let w=0;const en=sstep(10,60,s)*sstep(L+5,L-40,s);const jn=jumps.reduce((q,J)=>Math.min(q,sstep(0,45,Math.max(J.s-60-s,s-J.s-165))),1);for(const [l,ph,A] of waves)w+=A*lerp(1,WV,jn)*en*6.28318/l*Math.cos(s/l*6.28318+ph);
    for(const J of jumps){const x=s-J.s,R=16;if(x>-R&&x<=0)w+=J.H*2*(x+R)/(R*R);else if(x>0&&x<=9)w-=J.H/9*1.0;if(x>0&&x<70)w-=J.H*.035*Math.sin(x/70*Math.PI);if(J.e&&x>0)w-=landing(x,J.T,J.e);}
    dh[i]=Math.max(-.72,-sin[i]+w);}
  for(let i=0;i<N;i++){const s=i-PRE;let w=P.hw*(1+.1*Math.sin(s/160+hashStr(vid)%7)+.07*Math.sin(s/61));for(const [m,W,b] of D.n||[]){const d=Math.abs(s+from-m-W/2)-W/2;w=lerp(Math.min(w,b),w,sstep(0,55,d));}
    for(const [m,W,b] of D.br||[]){const d=Math.abs(s+from-m-W/2)-W/2;w=lerp(Math.max(w,b),w,sstep(0,70,d));}
    if(sp&&D.rocks)for(const q of D.rocks)w*=1-.36*Math.exp(-Math.pow((s+from-q)/42,2));
    hw[i]=w*(s>L-50?lerp(1,1.45,sstep(L-50,L+40,s)):1);
    let c=QQ(s+from,hashStr(vid+'q'),sp);for(const [m,W,t] of D.c||[])c+=(t-c)*sstep(W/2+50,W/2-20,Math.abs(s+from-m));cs[i]=c*sstep(0,60,s)*sstep(L,L-120,s);}
  h[PRE]=0;for(let i=PRE+1;i<N;i++){h[i]=h[i-1]+dh[i];th[i]=th[i-1]+kap[i];const c=Math.sqrt(Math.max(.2,1-dh[i]*dh[i]));px[i]=px[i-1]+Math.sin(th[i])*c;pz[i]=pz[i-1]-Math.cos(th[i])*c;}
  for(let i=PRE-1;i>=0;i--){h[i]=h[i+1]-dh[i];pz[i]=pz[i+1]+1;px[i]=px[i+1];}
  // geglättete Gelände-Krümmung (Druck in Mulden, Entlastung auf Kuppen)
  const dd=new Float32Array(N);for(let i=4;i<N-4;i++)dd[i]=(dh[i+4]+dh[i+3]-dh[i-3]-dh[i-4])/14;
  // --- Kurssetzung ---
  // Der Kurs folgt den Bögen der Piste: vor dem Bogen eher außen, im Bogen innen. bow = geglättete Richtungsänderung (−1 … 1)
  const bow=s=>{let a=0;const w=sp?55:30;for(let i=-w;i<=w;i+=5)a+=kap[at(clamp(s+i,0,L))]*5;return Math.tanh(a/(sp?.5:.28));};
  const gates=[],X=[0],Y=[0];let s=disc==='SL'?14:disc==='GS'?26:sp&&disc==='SG'?46:74,side=k()<.5?1:-1,gi=0,comb=0,ct=0;
  // 2. Durchgang: gleicher Hang, aber neu gesteckt wie von einem zweiten Kurssetzer: Start in die Gegenrichtung, eigener Rhythmus, Kurs auf der anderen Pistenhälfte
  const two=run===2&&!sp,ph0=hashStr([vid,disc,sex,seed,1].join('|'))%6,sty=two?(k()<.5?-1:1):0;if(two)side=RNG('kurs|'+[vid,disc,sex,seed,1].join('|'))()<.5?-1:1;
  const dz=DCH[disc],gf=dz?clamp((L-(disc==='SL'?23:46))/(dz[0]*(D.drop||h[PRE]-h[PRE+L])*L/FL0)/dz[1],dz[2],dz[3]):1;
  // Slalom-Figuren wie im Regelwerk: drei Haarnadeln (h), ein bis zwei Vertikale (v), ein bis zwei verzögerte Tore (b)
  const figs=[];if(disc==='SL'){const F=['h','h','h','v','b'].concat(k()<.5?['v']:[],k()<.6?['b']:[]);for(let i=F.length-1;i>0;i--){const j=k()*(i+1)|0;[F[i],F[j]]=[F[j],F[i]];}F.forEach((f,i)=>figs.push([60+(L-125)*(i+k.range(.1,.75))/F.length,f]));}
  const hard=bends.filter(b=>Math.abs(b.a)>(disc==='SG'?1.05:.75)&&sp&&!jumps.some(J=>Math.abs(J.s-b.s)<b.W*.4+30));
  const free=x=>{for(const J of jumps)if(x>J.s-34&&x<J.s+62)return J;return null;};
  X.push(s*.35);Y.push(0);
  // Abfahrt mit bekannter Fahrlinie: Tore stehen dort, wo sie auf der Karte stehen, je Rennen nur leicht verschoben
  // Abfahrt: Tore nach Messungen im Weltcup gesteckt (rund 79 m Abstand, Bögen mit etwa 60 m Radius, gut die Hälfte der Fahrzeit in der Kurve). Je schneller die Stelle, desto weiter
  let ve=null;if(disc==='DH'&&!(D.t&&D.t[0].length===2)){ve=new Float32Array(L+1);let e2=64;for(let i=1;i<=L;i++){e2=clamp(e2+2*(9.81*(sin[i+PRE]-.045)-DHV*(KFD[vid+sex]||1)*e2),60,1300);ve[i]=Math.sqrt(e2);}
    let a=0,A0=66;const Z=jumps.map(J=>[J.s-30,J.s+66,J]).concat([[L-62,L,null]]);
    for(const [z0,z1,J] of Z){const va=ve[clamp(a+30,0,L)|0],vz=ve[clamp(z0,0,L)|0],aus=J?clamp(vz*1.35,38,62):40;let q=Math.max(a+(a?clamp(va*2.65,58,94):0),A0);const S=[];while(q<z0-aus-6){const v=ve[clamp(q+30,0,L)|0],Q=Math.max(52,v*v/DHA)*k.range(.92,1.1),fl=lerp(.85,1,sstep(.1,.2,(sin[at(q-20)]+sin[at(q)]+sin[at(q+30)])/3)),A=clamp(DHO*(DHS[vid]||1)*k.range(.65,1.4),4,hw[at(q)]-4.5);S.push([q,A*fl*lerp(.35,1,sstep(50,300,q))*lerp(1,.9,sstep(32,35.5,v))*(a&&!S.length?.8:1)]);q+=clamp(Math.max(DHF[vid]||0,lerp(2.5,3.1,sstep(28,35,v)))*Math.sqrt(A*Q),56,112);}
      const rest=z0-aus-6-(S.length?S[S.length-1][0]:q),f=S.length>1?1+Math.max(0,rest)/(S[S.length-1][0]-S[0][0]+60):1;
      for(const [x0,A] of S){const x=S[0][0]+(x0-S[0][0])*f,b=bow(x),yl=Y[Y.length-1],ml=a&&x0===S[0][0]?6*(x-a)*(x-a)/(4*va*va):99,p=clamp(clamp(side*A+b*2.5,-hw[at(x)]+6,hw[at(x)]-6),yl-ml,yl+ml);if(x>z0-aus)break;X.push(Math.max(X[X.length-1]+2,x-P.ap));Y.push(p);gates.push({s:x,p,t:-side,u:0,k:'o',i:gi++});side=-side;}
      if(J){const yl=Y[Y.length-1]||0,xl=gates.length?gates[gates.length-1].s:0,m=6*(J.s-24-xl)**2/(4*vz*vz),u=clamp(clamp(yl*.7,-5,5),yl-m,yl+m);for(const [x,g] of [[J.s-24,1],[J.s+4,0],[J.s+48,0],[J.s+66,1]]){if(x<=X[X.length-1]+6)continue;X.push(x);Y.push(u);if(g)gates.push({s:x,p:u,t:0,u,k:'d',i:gi++});}a=J.s+66;}}
    s=L;}
  else if(disc==='DH'&&D.t){let lx=0;const E=D.t.map(([m,p,t,z])=>({s:m-from+k.range(-5,5),p:p*1.4*k.range(.92,1.08)*(from?clamp((m-from-20)/220,.2,1):1),t,z}));for(const J of jumps)for(const d of [-24,4,48,66])E.push({s:J.s+d,j:J,g:d!==4&&d!==48});E.sort((x,y)=>x.s-y.s);
    for(const e of E){if(e.s<64||e.s>L-55)continue;const J=!e.j&&jumps.find(J=>e.s>J.s-46&&e.s<J.s+84);if(J)continue;if(e.s<=X[X.length-1]+6)continue;if(e.j){if(e.j!==lx){lx=e.j;e.j.uu=clamp(Y[Y.length-1]*.35,-3,3);}X.push(e.s);Y.push(e.j.uu);if(e.g)gates.push({s:e.s,p:e.j.uu,t:0,u:e.j.uu,k:'d',i:gi++});}
      else{const lm=hw[at(e.s)]*.87-6;X.push(e.s-P.ap);const p=clamp(e.p,-lm,lm);Y.push(p);if(!e.z)gates.push({s:e.s,p,t:e.t||-Math.sign(p),u:0,k:'o',i:gi++});}}s=L;}
  while(s<L-(disc==='SL'?9:disc==='GS'?20:disc==='SG'?34:60)){
    const J=sp&&free(s);
    const B=!J&&hard.find(b=>s>b.s-b.W*.62&&s<b.s+b.W*.2);
    if(B){const g0=Math.sign(B.a),h1=Math.max(3,hw[at(B.s)]-6),en=clamp(-g0*h1*.55,-9,9)*.9,ap=clamp(g0*h1*.6,-9,9)*.9,lx=X[X.length-1],q=(x,p,t)=>{if(x<=X[X.length-1]+14||D.r&&jumps.some(J=>x>J.s-62&&x<J.s+72))return;X.push(x);Y.push(p);if(t)gates.push({s:x,p,t,u:0,k:'o',i:gi++});};
      const ly=Y[Y.length-1],d1=B.s-B.W*.5-lx,f1=clamp((d1-25)/125,.12,1),nb=bends.find(b=>b.s>B.s+5),f2=nb&&Math.abs(nb.a)>.45&&Math.sign(nb.a)!==g0?clamp((nb.s-B.s-60)/200,.25,1):1;
      q(B.s-B.W*.5,ly+(en-ly)*f1,0);{const z=gates[gates.length-1];q(B.s,ap*(.55+.45*f1)*(z&&z.k==='d'&&B.s-z.s<115?.6:1),g0);}q(B.s+B.W*.5,en*.8*f2,g0);side=g0;s=Math.max(s+20,B.s+B.W*.5+k.range(P.gap[0],P.gap[1])*.62);continue;}
    if(J){const uu=clamp((Y[Y.length-1]||0)*.35,-3,3);const s0=Math.max(X[X.length-1]+22,J.s-34);for(const [x,g] of [[s0,1],[J.s+4,0],[J.s+48,0],[J.s+66,1]]){if(x<=X[X.length-1]+6)continue;X.push(x);Y.push(uu);if(g)gates.push({s:x,p:uu,t:0,u:uu,k:'d',i:gi++});}
      s=J.s+66+k.range(P.gap[0],P.gap[1])*.95;continue;}
    if(sp){const q=jumps.find(J=>J.s-34>s&&J.s-34<s+(disc==='SG'?42:46));if(q&&gates.length){s=q.s-33.5;continue;}}// kein Richtungstor direkt vor einem Sprungtor
    let A=k.range(P.amp[0],P.amp[1]),g=k.range(P.gap[0],P.gap[1])*gf*(D.gp||1);A*=lerp(1,gf,.8);const steep=sstep(.3,.6,sin[at(s)]);A*=(D.am||1)*(disc==='SG'&&SGS[vid]||1);if(sp)A*=lerp(disc==='DH'?.4:.75,1,sstep(50,disc==='DH'?330:190,s));if(two){const z=sty*Math.sin(s/L*6.28318);g*=1+.045*z;A*=1+.045*z;}if(sp)A*=lerp(disc==='SG'?.85:.6,1,sstep(.12,.3,sin[at(s)]));A*=lerp(disc==='GS'?.88:.93,disc==='GS'?1.26:1,steep);if(disc==='GS')g*=lerp(1.02,.96,steep);if(disc==='SL')g*=1+.11*sstep(.46,.54,sin[at(s)]);/* im steilsten Stück etwas weiter gesteckt, sonst ist mancher Kurs auch fehlerfrei nicht fahrbar */
    if(disc==='SG'&&D.r){let t=0;for(let q=-20;q<=130;q+=10)t+=sin[at(Math.max(5,s-q))]/16;const q=(D.x||[]).some(q=>q[2]>60&&s+from>q[0]-70&&s+from<q[0]+q[1]+190);A*=Math.min(q?.58:1,lerp(1,.55,sstep(.31,.42,t)));}// in und unter den steilsten Stücken weiter und gerader gesteckt
    let del=0;if(disc==='SL'){if(comb<=0&&figs.length&&s>=figs[0][0]){const f=figs.shift()[1];if(f==='b')del=1;else{comb=f==='h'?2:3;ct=comb;}}if(del){g=k.range(12.6,14.2);A*=1.12;}if(comb>0){g=lerp(6.6,7.2,k());A*=.5;comb--;if(comb===0)g=k.range(10.6,11.8);}}
    if(disc==='GS'&&k()<.08){g*=1.22;A*=1.2;}if(disc==='SG'){const z=RNG('rhythmus|'+key+gi)();if(z<.25){g*=1.35;A*=1.9;}else if(z>1-.25){g*=.85;A*=.7;}}{const z=VSZ[disc];A*=z[0]*RNG('versatz|'+key+gi).range(1-z[1],1+z[1]);}
    const lim=hw[at(s)]-3.5-(sp?3:0),ctr=(disc==='SL'?2.2:disc==='GS'?3:2.5)*bow(s)*(two?.7:1)+(disc==='SL'?1.1:disc==='GS'?1.7:sp?2:0)*(two?-1.25:1)*Math.sin(s/(sp?260:95)+(two?ph0:hashStr(key)%6)),p0=clamp(ctr+side*A,-lim,lim);let p=p0;
    // Speed: stehen zwei Tore ungewöhnlich eng oder kommt gleich ein Sprung, wird weniger versetzt gesteckt
    if(sp&&gates.length){const q=gates[gates.length-1],f=clamp((s-q.s)/(P.gap[0]*1.02),.2,1),nj=jumps.some(J=>J.s-34>s&&J.s-34<s+P.gap[0]*.85)?.55:1;p=lerp(q.p,p0,Math.pow(f,1.3)*nj*(q.k==='d'?.62:1));}
    X.push(Math.max(X[X.length-1]+2,s-P.ap));Y.push(p);gates.push({s,p,t:-side,u:0,k:comb>0||ct>0?'v':del?'b':'o',i:gi++});ct=comb;side=-side;
    // in Kurven der Piste folgt die Kurssetzung dem Gelände
    s+=g;}
  for(const [q,f] of ease||[]){let n=0;for(let i=1;i<X.length;i++)if(Math.abs(X[i]-q+P.ap)<Math.abs(X[n]-q+P.ap))n=i;if(n<1)continue;const z=n<X.length-1?lerp(Y[n-1],Y[n+1],(X[n]-X[n-1])/(X[n+1]-X[n-1])):Y[n-1];Y[n]=lerp(Y[n],z,f);}
  X.push(L);Y.push(Y[Y.length-1]*.3);X.push(L+60);Y.push(0);
  // Linie runden: Spline glätten und die Durchfahrten nachführen, damit die Krümmung nicht an jeder Stange spitz zuläuft
  const W=Math.max(1,Math.round((P.gap[0]+P.gap[1])*.5*.17)),YT=Y.slice(),m=L+61;let sm=null;
  for(let it=0;it<5;it++){sm=natSpline(X,Y,m);let a=sm.u;for(let ps=0;ps<3;ps++){const b=new Float32Array(m);let acc=0;const w=W;for(let i=-w;i<=w;i++)acc+=a[clamp(i,0,m-1)];for(let i=0;i<m;i++){b[i]=acc/(2*w+1);acc+=a[Math.min(m-1,i+w+1)]-a[Math.max(0,i-w)];}a=b;}
    sm.u=a;if(it<4)for(let i=1;i<X.length-1;i++)Y[i]+=(YT[i]-a[Math.round(X[i])])*.95;}
  // Sehr enge Bögen minimal entschärfen: Wo die Linie enger als erlaubt würde, rückt das Tor ein Stück zur Verbindungslinie der Nachbartore
  if(KM[disc])for(let ro=0;ro<9;ro++){let n=0;const R=Math.round(P.gap[0]*.3);for(let i=2;i<X.length-2;i++){const c=Math.round(X[i]);let q=0;for(let x=Math.max(2,c-R);x<=Math.min(m-3,c+R);x++)q=Math.max(q,Math.abs((sm.u[x+2]-2*sm.u[x]+sm.u[x-2])/4+kap[x+PRE]));const z=q/(ve?Math.min(KM.DH,DHM/Math.pow(ve[clamp(c,0,L)],2)):KM[disc]*(1-.24*sstep(.36,.56,sin[at(c)])));if(z>1){n++;const f=(X[i]-X[i-1])/(X[i+1]-X[i-1]),d=(lerp(YT[i-1],YT[i+1],f)-YT[i])*Math.min(ve?.25:.12,(z-1)*.6);YT[i]+=d;Y[i]+=d;}}
    if(!n)break;for(let it=0;it<2;it++){sm=natSpline(X,Y,m);let a=sm.u;for(let ps=0;ps<3;ps++){const b=new Float32Array(m);let acc=0;const w=W;for(let i=-w;i<=w;i++)acc+=a[clamp(i,0,m-1)];for(let i=0;i<m;i++){b[i]=acc/(2*w+1);acc+=a[Math.min(m-1,i+w+1)]-a[Math.max(0,i-w)];}a=b;}sm.u=a;if(!it)for(let i=1;i<X.length-1;i++)Y[i]+=(YT[i]-a[Math.round(X[i])])*.95;}}
  for(let i=0;i<m;i++){const a=sm.u[Math.max(0,i-2)],b=sm.u[i],c=sm.u[Math.min(m-1,i+2)];sm.u1[i]=(c-a)/4;sm.u2[i]=(c-2*b+a)/4;}
  const lu=new Float32Array(N),l1=new Float32Array(N),lc=new Float32Array(N);
  for(let i=0;i<=L+60;i++){lu[i+PRE]=sm.u[i];l1[i+PRE]=sm.u1[i];lc[i+PRE]=sm.u2[i]/Math.pow(1+sm.u1[i]*sm.u1[i],1.5)+kap[i+PRE];}
  if(disc==='DH')for(const g of gates)if(g.t){let c=0;for(let i=-12;i<=12;i++)c+=lc[at(g.s-P.ap+i)];if(Math.abs(c)>.05)g.t=Math.sign(c);}
  // Drehstange: fester Abstand innen neben der Linie (P.mar = Mitte zwischen den Ski bis zur Stange). Der Scheitel liegt P.ap Meter vor dem Tor
  for(const g of gates){const i=at(g.s),c=lc[i]-kap[i];if(!g.t)g.t=0;if(g.t){g.p=lu[i];g.u=g.p+g.t*P.mar;}g.w=disc==='DH'&&g.k==='d'?14:P.w;if(g.t)g.w=C_OUT[disc]&&(disc!=='SL'||g===gates[0]||g===gates[gates.length-1])?C_OUT[disc]:99;}
  // Super-G und Abfahrt: auf langen Stücken zusätzliche Tore auf der Linie, damit die Torzahl echten Kursen entspricht. Nicht im Flug
  if(sp){const T=disc==='SG'?50:74,G2=[];gates.forEach((g,n)=>{const a=n?gates[n-1].s:0,d=g.s-a,m=Math.round(d/T)-1;for(let q=1;q<=m;q++){const x=a+d*q/(m+1);if(x<40||jumps.some(J=>x>J.s-12&&x<J.s+58))continue;const uu=lu[at(x)];G2.push({s:x,p:uu,t:0,u:uu,k:'z',w:P.w});}G2.push(g);});gates.length=0;G2.forEach((g,n)=>{g.i=n;gates.push(g);});}
  // Blaue Farblinien links und rechts laufen wie im Weltcup von Torflagge zu Torflagge
  let cl=null,cr=null;if(sp){const K=[[-PRE,-6,6],[4,-5,5]];for(const g of gates){const a=g.t?g.u+g.t*.39:g.u-g.w/2-.39,b=g.t?g.u-g.t*(g.w+.39):g.u+g.w/2+.39;K.push([g.s,Math.min(a,b),Math.max(a,b)]);}K.push([L+4,-9,9],[L+RUN+9,-9,9]);
    cl=new Float32Array(N);cr=new Float32Array(N);let j=0;for(let i=0;i<N;i++){const x=i-PRE;while(j<K.length-2&&K[j+1][0]<x)j++;const A=K[j],B=K[j+1],f=clamp((x-A[0])/Math.max(1,B[0]-A[0]),0,1),e=f*f*(3-2*f),mx=hw[i]-.6;cl[i]=clamp(lerp(A[1],B[1],e),-mx,mx);cr[i]=clamp(lerp(A[2],B[2],e),-mx,mx);}}
  // Gemessenes Tempo echter Rennen an Schlüsselstellen (km/h, D.v) und Gleitstücke (D.k): Dort driften alle Fahrer etwas Tempo weg, mit weichem Übergang davor
  let vc=null,kl=null;if(sp&&D.v){vc=new Float32Array(N).fill(99);for(const [a,b,z] of D.v)for(let i=0;i<N;i++){const x=i-PRE+from,d=Math.max(a-x,x-b,0);if(d<220)vc[i]=Math.min(vc[i],z/3.6+d*(x<a?.115:.3));}}if(sp&&D.k){kl=new Float32Array(N).fill(1);for(const [a,b,f] of D.k)for(let i=0;i<N;i++){const x=i-PRE+from;kl[i]*=lerp(f,1,sstep(0,60,Math.max(a-x,x-b,0)));}}
  const M=P.split,splits=[];for(let i=1;i<=M;i++)splits.push(Math.round(L*(i/(M+1)+(i===1?.0:0))));
  C={key,vid,disc,sex,seed,run:run||1,v,P,L,PRE,N,kap,sin,h,dh,dd,px,pz,th,cs,hw,cl,cr,vc,kl,gates,jumps,lu,l1,lc,splits,
    sec:(D.sec||[]).map(([p,n])=>({s:Math.max(0,p-from),n})).filter((x,i,a)=>!(x.s===0&&a[i+1]&&a[i+1].s===0)),rocks:(sp&&D.rocks||[]).map(q=>q-from).filter(s=>s>40),
    bridge:D.bridge&&D.bridge-from>60?D.bridge-from:0,huts:(D.huts||[]).map(([m,q])=>[m-from,q]).filter(x=>x[0]>30&&x[0]<L-80),kf:disc==='DH'&&KFD[vid+sex]||disc==='SG'&&KFS[vid+sex]||(disc==='SG'&&D.ks||D.kf)||1,kw:sp?1:(D.kf||1)*(KWT[vid+disc+sex]||1),real:!!D.real,geo:!!D.r,maxG:(()=>{let m=0;for(let i=from;i<=FL0;i++)m=Math.max(m,G[i]);return m/Math.sqrt(1-m*m);})(),
    drop:!from&&D.drop?D.drop:h[PRE]-h[PRE+L],speed:sp};
  return C;}
function secName(C,s){let n='';for(const x of C.sec)if(s>=x.s)n=x.n;return n;}
// Weltposition zu (s,u)
function coursePos(C,s,u,o){const q=clamp(s+C.PRE,0,C.N-1.01),i=q|0,f=q-i,j=i+1;o=o||{};const t=lerp(C.th[i],C.th[j],f);
  o.x=lerp(C.px[i],C.px[j],f)+Math.cos(t)*u;o.z=lerp(C.pz[i],C.pz[j],f)+Math.sin(t)*u;o.y=lerp(C.h[i],C.h[j],f)+lerp(C.cs[i],C.cs[j],f)*u;o.th=t;o.dh=lerp(C.dh[i],C.dh[j],f);o.cs=C.cs[i];return o;}
if(typeof module!=='undefined')Object.assign(globalThis,{DP,C_OUT,trackDef,pisteName,makeCourse,secName,coursePos,COURSE_CACHE});
