'use strict';
// ===== Fahrphysik. Spieler und jeder KI-Fahrer laufen durch dieselbe Funktion stepRun() =====
// Tordurchfahrt nach Regel: beide Füße zwischen den Stangen. FP = Platz, den der innere Fuß neben der Fahrermitte braucht, FO = der äußere (gemessen an der 3D-Figur). Ein Fuß auf der falschen Seite = Torfehler. PC = ab hier kostet die Berührung Tempo
var OV=[1.7,.3];// überzogener Schwung: Bremsung in m/s² und Gleichgewicht je Sekunde
var FP={SL:.21,GS:.23,SG:.24,DH:.24},FO=.3,PC={SL:.45,GS:.62,SG:.8,DH:.9};
var HT={SL:.085,GS:.112,SG:.135,DH:.16},HR={SL:.16,GS:.24,SG:.3,DH:.36},G0=9.81,KG=.35,KL=.5,HB=.1,HD=.5,LK4=[.55,1.05,1.6,2.3],LK9=[.4,.8,1.2,1.6,2,2.5,3,3.6,4.3];
// Leistungsprofil 0–100 je Bereich → Faktoren der Physik (88 = Weltcup-Schnitt)
function perfFrom(a,o){o=o||{};const f=k=>(a[k]==null?a.tech:a[k])-88;const g=o.gear||{};
  return {ag:1+.0017*f('tech'),ae:Math.max(.55,1+.006*f('edge')),grip:(1+.0017*f('tech'))*(1+(g.grip||0)*.0045),loss:Math.max(.5,1-({SL:.004,GS:.0052,SG:.0036,DH:.002}[o.disc]||.005)*f('tech'))*(1-(g.grip||0)*.0034-(g.edge||0)*.0021),edge:Math.max(.55,1+.006*f('edge'))*(1+(g.edge||0)*.012),
    mu:Math.max(.6,1-.0042*f('glide'))*(1-(g.glide||0)*.0095),aero:Math.max(.8,1-.0013*f('glide'))*(1-(g.aero||0)*.0048),bal:Math.max(.45,1+.007*f('bal'))*(1+(g.bal||0)*.02),
    air:Math.max(.5,1+.006*f('air')),fat:clamp(1-(a.fit==null?85:a.fit)/100,0,1),boost:o.boost||0};}
// Selbst gefahren: cm = Lenkreserve, um wie viel enger als der KI-Ski der eigene Ski bei vollem Druck dreht. eq = wie weit die Schwäche des Athleten beim Lenken ausgeglichen wird (1 = ein schwacher Athlet lenkt sich wie ein Weltcupfahrer, er bleibt nur langsamer)
function newRun(C,perf,cond,o){o=o||{};let cm=1,vp=0;const vg=perf.grip;if(o.lv){const l=o.lv[C.disc]||{},eq=o.lv.eq||0;perf=Object.assign({},perf);for(const k in l)if(k==='cm')cm=l.cm;else if(k==='vp')vp=l.vp;else perf[k]*=l[k];if(eq&&perf.ag<1)perf.grip*=lerp(1,1/perf.ag,eq);if(eq&&perf.ae<1)perf.edge*=lerp(1,1/perf.ae,eq);if(eq)perf.bal=lerp(perf.bal,Math.max(perf.bal,l.bal||1),eq);}return {C,cm,vg,vr:vp&&o.hu?paceOf(C,cond):null,vp:vp*(1+.6*((perf.ag||1)-1)),p:perf,sn:cond.sn,wind:cond.wind||0,wear:o.wear||0,s:0,u:0,v:o.v0==null?1.1:o.v0,pu:-9,np:0,psi:0,e:0,P:0,tk:0,air:false,y:C.h[C.PRE],vy:0,at:0,bal:1,t:0,skid:0,al:0,uw:0,lat:0,load:1,g:0,sp:0,
  splits:[],vmax:0,pen:0,done:false,dnf:null,ev:null,cap:o.cap==null?1.04:o.cap,penalty:o.penalty||0,noFail:!!o.noFail,help:(o.tol||0)*{SL:2.1,GS:2.6,SG:3,DH:3.4}[C.disc],kt:0,impact:0,perfect:0,turns:0,hu:(o.hu||0)*(C.speed?.5:1),as:o.hu&&(C.disc==='SL'||C.disc==='GS')?(o.as>.8?.5:o.as||0)*(C.disc==='SL'?1:.4):0,airD:0,jumpS:0,maxAir:0,hk:o.hu?o.kx||0:0,ov:0,kv:o.hu?(o.lv&&o.lv.kv||1):0};}
// Sichtbares Rutschen 0..1: Kante über der Haftgrenze, quergestellter Ski oder überzogener Schwung
function slipOf(R){return R.air?0:Math.max(R.skid,R.al*1.5,R.ov*.9);}
// Renntempo: Geschwindigkeit eines starken Weltcupfahrers Meter für Meter (gleiche Physik, gleiche Strecke). vp = ab welchem Vielfachen davon der selbst gefahrene Ski driftet
function paceOf(C,cond){if(C.pace)return C.pace;const o=new Float32Array(C.N).fill(99);try{const r=simRun(C,perfFrom({tech:92},{disc:C.disc}),{err:0,errA:0,margin:.5,wob:0,react:1,risk:.97,press:1},{sn:cond.sn},1,{trace:1}),T=r.trace;if(!r.dnf){let a=0;for(let i=0;i<=C.L;i++){while(a+20<T.length&&T[a+10]<i)a+=10;o[i+C.PRE]=T[a+5];}
  // über gut zwei Tore glätten, damit das Tempo im einzelnen Schwung frei bleibt
  const w=Math.round(C.P.gap[0]*1.2),p=o.slice();for(let i=0;i<=C.L;i++){let s=0,n=0;for(let j=Math.max(0,i-w);j<=Math.min(C.L,i+w);j++){s+=p[j+C.PRE];n++;}o[i+C.PRE]=s/n;}}}catch(e){}return C.pace=o;}
// Tempo an Schlüsselstellen: über dem Messwert echter Rennen bremst das Driften, je schneller, desto stärker
function vcap(m,v){return v>m?Math.min(6.5,(v-m)*1.5):0;}
// Lenken im Flug in m/s², Driften im Riesenslalom in m/s²: Ist ein Bogen enger, als Tempo und Kante hergeben, rutscht der Ski beim Drücken weg und der Fahrer wird langsamer, statt das Tor zu verpassen
var AIRS=3.2,DRI=4;
// Abstoß aus dem Starthaus: Kraft 0–1, wirkt bei wenig Tempo am stärksten; zu hastiges Nachsetzen verpufft
var PUSH_MAX=6,PUSH_S={SL:11,GS:22,SG:42,DH:48};
// Sprung ohne Abdrücken: Anteil des Absprungs, den die Beine von selbst schlucken [Anteil, m/s]. Gedrückt wären es .55 und .6
var JP=[.42,.4];
function pushOpen(R){return !R.done&&!R.air&&R.np<PUSH_MAX&&R.s<PUSH_S[R.C.disc]&&R.v<11.5&&R.t<5&&(!R.np||R.t-R.pu<1.5);}
function pushOff(R,k){const gap=R.t-R.pu;if(!pushOpen(R))return 0;const q=k*clamp(gap/.42,.15,1),d=2.05*q*Math.max(0,1-R.v/12.5);R.v+=d;R.pu=R.t;R.np++;return q;}
function stepRun(R,dt,st,br,tk){
  const C=R.C,P=C.P,p=R.p,q=clamp(R.s+C.PRE,0,C.N-2),i=q|0,f=q-i,j=i+1;
  const kap=C.kap[i],dh=C.dh[i]+(C.dh[j]-C.dh[i])*f,sn=R.sn,v=R.v,cp=Math.cos(R.psi),sp=Math.sin(R.psi);
  const tired=1-p.fat*.07*sstep(.35,1,R.s/C.L);R.ev=null;
  R.tk+=clamp(+tk-R.tk,-dt*4,dt*(R.g>=C.gates.length?5.5:2.6));
  let c=0,acc;const kd=(P.kU+(P.kT-P.kU)*R.tk)*C.kf*(C.kl?C.kl[i]:1)*p.aero*(C.sex==='W'?1.13:1)*(1+(v>1?R.wind*.018:0));
  if(!R.air){
    // Kantenwechsel: Der Körper kippt über die Ski, dabei fällt der Druck kurz unter das Körpergewicht (Weltcup-Messung: 0,8-fach) und baut sich im Schwung wieder auf
    R.uw*=Math.exp(-dt/P.Tu);const load=clamp((Math.sqrt(1-dh*dh)+v*v*C.dd[i]/G0)*(1-.3*R.uw),.12,2.7);R.load+=(load-R.load)*Math.min(1,dt*12);
    const soft=Math.abs(R.u)>C.hw[i]?1:0,wear=1-R.wear*(sn.rough*.05);
    const G=(1+KG*R.as)*(R.hk?1+R.hk*sstep(.72,1.02,Math.abs(C.lc[i])*v*v/P.grip):1)*P.grip*p.grip*sn.grip*tired*wear*(.52+.48*Math.min(R.load,1.45))*(soft?.62:1);
    const lim=R.lim=Math.min(1,R.cap*G/(v*v*P.cMax*R.cm+.5)),tgt=br?clamp(st,-1,1):clamp(st,-lim,lim),k=((tgt*R.e<=0||Math.abs(tgt)<Math.abs(R.e))?1.75:1)*(R.hu?1.55:1);
    // Anstellwinkel: Verlangt der Fahrer abrupt mehr Kante, als der Ski schon hat, stellt er quer und bremst; allmählicher Druck schneidet sauber
    {const mi=tgt*R.e<0||Math.abs(tgt)>Math.abs(R.e)?Math.abs(tgt-R.e):0,at=P.al*clamp((mi-.3)/.8,0,1.15);R.al+=(at-R.al)*Math.min(1,dt*(at>R.al?30:P.ad));}
    // Mensch: der Kantwinkel folgt dem Finger gedämpft (schnell am Anfang, weich am Ende), KI: gleichmäßig
    if(R.hu)R.e+=(tgt-R.e)*(1-Math.exp(-dt*p.edge*tired*(Math.abs(tgt)<Math.abs(R.e)||tgt*R.e<0?1.55:1)/HT[C.disc]));else R.e+=clamp(tgt-R.e,-dt*k*p.edge*tired/P.eT,dt*k*p.edge*tired/P.eT);
    const cd=R.e*P.cMax*R.cm*(1-.4*R.tk),lat=v*v*Math.abs(cd);let sk=0;
    if(lat>G){const ov=lat/G-1;c=Math.sign(cd)*G/(v*v)*(1-.16*Math.min(ov,1));sk=Math.min(1,ov*2.4);}else c=cd;
    if(br)sk=Math.max(sk,.55);R.skid+=(sk-R.skid)*Math.min(1,dt*9);
    const la=Math.min(lat,G);R.lat=la*Math.sign(cd);
    acc=-G0*dh*cp-(sn.mu*P.mf*p.mu+P.mx)*G0*R.load*(1+(soft?2.8:0)+R.wear*sn.rough*.35)-kd*v*v-p.loss*(C.kw+(C.disc==='GS'?.7*sstep(.34,.48,-dh):0))*(R.hu&&C.disc==='SL'?R.hk?.78:.9:1)*(1-KL*R.as)*((P.loss*la+P.mt)*la*(1+R.skid*.6)+Math.sin(R.al)*(la+3))-R.skid*4.2-(br?Math.min(6,v*.45):0)-(soft?.02*v*v*.25:0)-(R.sc||0)-(R.vr&&R.t>4?vcap(R.vr[i]*R.vp,v):0)-(C.vc?vcap(C.vc[i]*Math.pow(R.vg,1.4),v):0);
    // Belastung während der Kurve, Entlastung beim Kantenwechsel
    const sg=R.e>.22?1:R.e<-.22?-1:0;
    if(sg&&sg===R.sgn)R.P=Math.min(1.7,R.P+dt/P.Tp*(la/G));
    else if(R.sgn&&!sg||sg&&sg!==R.sgn){if(R.P>.3){const ql=Math.exp(-Math.pow((R.P-.85)/.3,2));R.v+=P.reb*ql*(1-R.skid);R.uw=Math.min(1,.3+R.P*.65);R.turns++;R.ev='turn';R.q=ql;if(ql>.8)R.perfect++;}R.P=0;}
    R.sgn=sg;if(R.P>1.35&&!R.hu)acc-=1.1*(R.P-1.35);
    // Mensch: Wer den Schwung zu lange hält, überzieht ihn. Der Ski schmiert weg, das kostet Tempo und Gleichgewicht, bis der Fahrer loslässt
    if(R.hu){const o=sg?clamp((R.P-1.12)/.45,0,1):0;R.ov+=(o-R.ov)*Math.min(1,dt*(o>R.ov?6:9));acc-=OV[0]*R.ov*R.kv;R.bal-=dt*OV[1]*R.ov*R.kv/p.bal;}
    R.bal+=dt*(.2*p.bal-R.skid*.62/p.bal-(C.speed?sn.rough*.05*(v/30):0)-(soft?.5:0)-(R.load>2.3?.25:0)-(br&&Math.abs(R.e)>.8&&v>20?.2:0));if(R.bal>1)R.bal=1;
    // Mensch: ohne Tastendruck dreht der Ski zurück in die Falllinie
    // Flacher Ski gleitet geradeaus weiter. Erst wenn länger niemand lenkt, zieht er langsam Richtung Tal
    if(R.hu){R.fl=Math.abs(tgt)>.06?0:(R.fl||0)+dt;c-=R.hu*HB*R.psi*sstep(HD,HD+.6,R.fl)/Math.max(3,v);}
    c+=-.3*G0*(-dh)*sp/(v*v+9)-G0*C.cs[i]*.32/(v*v+30);
  }else{acc=-kd*v*v*1.05;/* Mensch: im Flug lässt sich die Richtung mit Körper und Ski noch etwas ändern, damit die Landung nicht schon beim Absprung feststeht */c=R.hu?clamp(st,-1,1)*AIRS*Math.min(1,R.at*4)/Math.max(100,v*v):0;R.e*=1-Math.min(1,dt*3);R.lat=0;R.skid*=.9;R.al*=.9;R.ov*=.9;R.uw=0;R.at+=dt;R.P=0;R.sgn=0;}
  R.v=Math.max(.6,v+acc*dt);const vv=R.v,sd=vv*cp/Math.max(.35,1-kap*R.u);
  R.psi=clamp(R.psi+vv*c*dt-kap*sd*dt,-1.35,1.35);const s0=R.s,u0=R.u;
  R.s+=sd*dt;R.u+=vv*sp*dt;R.t+=dt;if(vv>R.vmax)R.vmax=vv;
  // Torhilfe (nur Mensch, je nach Schwierigkeit): schiebt kurz vor dem Tor sanft auf die richtige Seite, statt eine falsche Durchfahrt gelten zu lassen
  if(R.help&&!R.air){const g=C.gates[R.g];if(g&&g.t){const tt=(g.s-R.s)/Math.max(3,sd);if(tt>0&&tt<.6){const d=g.t*(g.u-(R.u+vv*Math.sin(R.psi)*tt)),nd=FP[C.disc]+.14-d;if(nd>0&&nd<R.help)R.u-=g.t*Math.min(nd/Math.max(tt,.06),C.speed?3.4:C.disc==='GS'?2.8:2.5)*dt;}}}
  // senkrecht: Abheben, Flug, Landung
  {const q2=clamp(R.s+C.PRE,0,C.N-2),a=q2|0,g=q2-a,hg=C.h[a]+(C.h[a+1]-C.h[a])*g,vg=(C.dh[a]+(C.dh[a+1]-C.dh[a])*g)*sd;
    if(!R.air){const vy=dh*sd,yb=R.y+(R.vyg==null?vy:R.vyg)*dt-.5*G0*dt*dt;
      if(C.speed&&yb>hg+.004&&vv>12){const up=(R.vyg||vy)-vg,dr=R.press||!C.jumps.some(j=>R.s>j.s-30&&R.s<j.s+14);/* Bodenwellen schluckt jeder von selbst, abdrücken muss man nur an den Sprüngen */R.air=true;R.at=0;R.jumpS=R.s;R.vy=(R.vyg||vy)-(dr?up*.55+.6:up*JP[0]+JP[1]);R.y=Math.max(hg,yb-(dr?.05:0));R.ev='jump';}
      else{R.y=hg;R.vyg=vg;}}
    else{R.vy-=G0*dt;R.y+=R.vy*dt;if(R.y<=hg){// Die Beine federn: über 6 m/s zählt nur noch knapp die Hälfte des zusätzlichen Aufpralls
        const i0=Math.max(0,vg-R.vy),im=i0<6?i0:6+(i0-6)*.42;R.air=false;R.y=hg;R.vyg=vg;R.impact=im;R.airD=R.s-R.jumpS;if(R.airD>R.maxAir)R.maxAir=R.airD;
        if(R.at>.22){R.ev='land';{const sa=-dh,ste=sstep(.3,.55,sa);if(ste)R.v+=ste*.75*clamp(vv*Math.sqrt(1-sa*sa)-R.vy*sa-vv,0,6);}// im Steilhang wird Fallhöhe zu Tempo
        R.v-=Math.min(2.2,Math.max(0,im-1.2)*.28)/p.air;R.bal-=Math.min(.8,Math.max(0,im-3.2)*.105/p.air*(1+Math.abs(R.psi)*1.2)*(R.tk>.6?1:1.15));}
        else R.ev=null;}}}
  // Tore
  const g=C.gates[R.g];if(g&&R.s>=g.s){const w=(g.s-s0)/Math.max(1e-6,R.s-s0),uu=u0+(R.u-u0)*w;R.g++;R.last=g;R.gd=0;
    if(g.t){const d=g.t*(g.u-uu);R.gd=d;const hit=PC[C.disc],min=FP[C.disc];
      if(d<min||d>g.w-FO){R.gm=g.i;if(R.noFail){R.ev='miss';R.ms=(R.ms||0)+1;}else if(R.penalty){R.pen+=R.penalty;R.ev='miss';}else{R.dnf=d<min&&d>-.45&&C.disc==='SL'?'Einfädler':'Torfehler';R.done=true;}}
      else if(d<hit&&!R.air){R.ev=R.ev||'pole';R.hitG=g.i;if(C.disc==='SL')R.v-=.06;else if(C.disc==='GS'){R.v-=.14;R.bal-=.03/p.bal;}else{R.v-=.45;R.bal-=.16/p.bal;}}}
    else{const d=uu-g.u;R.gd=d;if(Math.abs(d)>g.w*.5-FO){if(R.noFail){R.ev='miss';R.ms=(R.ms||0)+1;}else if(R.penalty){R.pen+=R.penalty;R.ev='miss';}else{R.dnf='Torfehler';R.done=true;}}else if(Math.abs(d)>g.w*.5-FO-.3){R.v-=.5;R.bal-=.16;R.hitG=g.i;R.ev='pole';}}}
  if(R.sp<C.splits.length&&R.s>=C.splits[R.sp]){R.splits.push(R.t-(R.s-C.splits[R.sp])/Math.max(1,sd)+R.pen);R.sp++;R.ev='split';}
  if(!R.done){const out=Math.abs(R.u)-C.hw[i];
    if(out>5.2){if(R.noFail){R.u=Math.sign(R.u)*(C.hw[i]+5);R.psi*=-.3;R.v*=.6;}else{R.done=true;R.dnf='Sturz ins Netz';}}
    if(R.bal<=0){if(R.noFail)R.bal=.4;else{R.done=true;R.dnf=R.ev==='land'?'Sturz bei der Landung':'Sturz';}}
    if(R.t>240){R.done=true;R.dnf='Zeitlimit';}
    if(R.s>=C.L){R.done=true;R.time=r2(R.t-(R.s-C.L)/Math.max(1,sd)+R.pen);R.vf=R.v;}}
  return R;}
// ===== Steuerung der KI: folgt der Ideallinie, plant Tempo voraus, macht individuelle Fehler =====
function newBot(C,b,seed){const r=RNG(seed),er=new Float32Array(C.gates.length+2);let slip=-1;
  const P=C.P;for(let i=0;i<C.gates.length;i++){if(r()<P.err*b.err){er[i]=(r()<.8?-1:.55)*(C.gates[i].t||1)*P.errA*(.35+Math.abs(r.gauss())*.8)*b.errA;}}
  const B={b,er,j1:r.range(-1,1),j2:r.range(0,6),r};
  // Verkanter oder Innenski: kostet Gleichgewicht und Tempo, im schlimmsten Fall folgt ein Sturz. Eigener Zufall, damit die Linienfehler gleich bleiben
  if(b.fall){const q=RNG(seed+'|sturz');B.fa=new Float32Array(C.gates.length+2);for(let i=2;i<C.gates.length;i++)if(q()<b.fall)B.fa[i]=.38+Math.abs(q.gauss())*.52;}return B;}
function botInput(R,B,o){const C=R.C,P=C.P,v=R.v,b=B.b,i0=clamp(R.s+C.PRE|0,0,C.N-2),la=i=>clamp((R.s+i+C.PRE)|0,0,C.N-2);
  const g=C.gates[R.g],pg=R.g>0?C.gates[R.g-1]:null;let off=0;
  if(g){const e=B.er[R.g];if(e){off+=e*sstep(g.s-(P.gap[0]*1.0),g.s-2,R.s);}if(R.g>0&&B.er[R.g-1])off+=B.er[R.g-1]*(1-sstep(pg.s,pg.s+P.gap[0]*.9,R.s));off-=g.t*b.margin*P.mb;}
  off+=B.j1*b.wob*P.mb*Math.sin(R.s/(P.gap[0]*2.7)+B.j2);
  const a=la(v*P.lead*b.react),i2=la(v*.12),tu=C.lu[i2]+off,Lc=Math.max(C.speed?7.2:2.6,v*.3);
  const dpsi=Math.atan(C.l1[i2])-R.psi,eu=tu-(R.u+v*Math.sin(R.psi)*.12);
  const cc=C.lc[a]+eu/(Lc*Lc)*1.15+dpsi/Lc*1.7;
  // Tempo: vor engen Stellen rechtzeitig driften
  const Gm=P.grip*R.p.grip*R.sn.grip*b.risk;let br=0;const dc=(C.speed?3.1:3.6)-(C.speed?0:Math.max(0,-C.dh[i0]-.4)*10);for(const d of C.speed?LK9:LK4){const x=v*d,k=Math.abs(C.lc[la(x)]);if(k>1e-4&&v*v>Gm/k+2*dc*Math.max(0,x-v*.3)){br=1;break;}}
  if(R.air)br=0;
  const need=Math.abs(cc)*v*v;o.st=clamp(cc/(P.cMax*R.cm),-1,1);o.br=br&&need<Gm*.7?1:0;o.tk=!o.br&&(need<(C.speed?7.5:4)||R.air)&&v>(C.disc==='SL'?99:C.disc==='GS'?17:8)&&R.t-R.pu>.45?1:0;
  if(R.g>=C.gates.length&&R.t>5){o.tk=1;o.br=0;}R.press=R.C.speed&&b.press>.5;return o;}
// Fährt ein ganzes Rennen am Stück (Startliste, Zuschauermodus, Weltsimulation). trace: Aufzeichnung für 3D-Wiedergabe
function simRun(C,perf,b,cond,seed,o){o=o||{};const R=newRun(C,perf,cond,{wear:o.wear,cap:1.02}),B=newBot(C,b,seed),I={st:0,br:0,tk:0},dt=o.dt||1/40;let n=0;const T=o.trace?[]:null;
  let ga=0;while(!R.done){if(R.np<5&&R.t>=R.np*.6)pushOff(R,b.push||.88);if(B.fa&&R.g!==ga){ga=R.g;const f=B.fa[ga];if(f&&!R.air){R.bal-=f;R.v-=f*1.1;R.skid=Math.max(R.skid,Math.min(.8,f*.8));}}if(n%2===0)botInput(R,B,I);stepRun(R,dt,I.st,I.br,I.tk);n++;if(T&&n%2===0)T.push(R.s,R.u,R.y,R.psi,R.lat,R.v,R.tk,R.air?1:0,Math.max(R.skid,R.al*1.5),R.load);}
  return {time:R.dnf?null:R.time,dnf:R.dnf,at:R.s,splits:R.splits,vmax:R.vmax*3.6,vf:R.v*3.6,perfect:R.perfect,turns:R.turns,maxAir:R.maxAir,trace:T,tdt:dt*2};}
// Ideallinie als gefahrene Spur: eine fehlerfreie Fahrt mit derselben Physik. u = seitliche Lage je Meter, q = Kurvendruck 0–1
// mg = Abstand zur Stange (.5 = Rennlinie). Die eingeblendete Linie hält auf Mittel und Schwer etwas mehr Abstand, damit ein kleiner Fehler nicht gleich ein Einfädler ist
function idealTrack(C,cond,mg){mg=mg||.5;const ck='idt'+mg;if(C[ck])return C[ck];const u=C.lu.slice(),q=new Float32Array(C.N);let r=null;try{r=simRun(C,perfFrom({tech:90},{disc:C.disc}),{err:0,errA:0,margin:mg,wob:0,react:1,risk:.97,press:1},{sn:cond.sn},1,{trace:true,dt:1/60});}catch(e){}
  if(r&&!r.dnf){const T=r.trace;for(let a=0;a+19<T.length;a+=10){const s0=T[a],s1=T[a+10];for(let i=Math.max(0,Math.ceil(s0));i<=s1&&i<=C.L;i++){const f=(i-s0)/Math.max(1e-6,s1-s0);u[i+C.PRE]=T[a+1]+(T[a+11]-T[a+1])*f;q[i+C.PRE]=Math.min(1.2,Math.abs(T[a+4]+(T[a+14]-T[a+4])*f)/C.P.grip);}}}
  else for(let i=0;i<C.N;i++)q[i]=Math.abs(C.lc[i])*C.P.vs*C.P.vs/C.P.grip;
  return C[ck]={u,q};}
if(typeof module!=='undefined')Object.assign(globalThis,{idealTrack,perfFrom,newRun,stepRun,newBot,botInput,simRun,G0});

// Tastendruck → Kantwinkel: kurzer Druck = sanfter Schwung, längeres Halten = voller Zug
function keyEdge(R,k,dt,w){if(k!==R.kk){R.kk=k;R.kt=0;}if(!k)return 0;R.kt+=dt;return k*(w==null?1:w)*(.55+.45*sstep(0,HR[R.C.disc],R.kt));}
// Daumen auf der Bildschirmhälfte → Druckstärke (f = 0 Mitte, 1 Rand). Je enger die Tore stehen, desto früher zieht der Ski voll: Im Slalom zählt nur, wie lange man drückt
var TW={SL:[.95,.25],GS:[.75,.45],SG:[.5,.55],DH:[.4,.6]};
function thumb(d,f){const t=TW[d]||TW.DH;return lerp(t[0],1,clamp((f-.1)/t[1],0,1));}
// Rechnet die Fingerstellung (0–1) auf den Halt um, den Ski und Tempo gerade hergeben: ganz außen = an der Haltegrenze
// Vorwarnung am Tor: rechnet den laufenden Schwung ein kurzes Stück voraus. Ergebnis: Richtung, in die sofort gelenkt werden muss (-1/1), sonst 0

var GW={SL:.42,GS:.46,SG:.55,DH:.62};
function gateWarn(R,W){const C=R.C,g=C.gates[R.g];if(!g||!g.t||R.air||R.done)return 0;const v=Math.max(3,R.v);let T=(g.s-R.s)/Math.max(3,v*Math.cos(R.psi));if(T<.06||T>(W||GW[C.disc]))return 0;const n=Math.max(1,Math.ceil(T/.04)),h=T/n,w=R.lat/v,k=C.kap[clamp(Math.round(R.s+C.PRE),0,C.N-1)]*v;let u=R.u,a=R.psi;for(let i=0;i<n;i++){a+=(w-k*Math.cos(a))*h;u+=v*Math.sin(a)*h;}const d=g.t*(g.u-u),z=C.speed?.25:.12;return d+(R.help||0)*.7<FP[C.disc]-z?-g.t:d>g.w-FO+z?g.t:0;}
function gripSteer(R,st){return st*(R.lim||1);}
// Automatische Hocke: sobald kaum Kurvendruck anliegt
// Nach dem letzten Tor geht es in jeder Disziplin in der Hocke ins Ziel, im Slalom sonst nur auf längeren geraden Stücken
function autoTuck(R,br){if(!br&&R.g>=R.C.gates.length&&R.t>5)return Math.abs(R.lat)<13?1:0;if(R.C.disc==='SL')return !br&&R.v>9&&(R.fl||0)>.4&&Math.abs(R.lat)<3?1:0;if(br||R.v<(R.C.speed?7:14)||R.t-R.pu<.5)return 0;const x=Math.abs(R.lat)+Math.abs(R.kt&&R.kk?R.kt*(R.C.speed?1.5:4):0);R.ti=x<(R.C.speed?8.5:5)?(R.ti||0)+1:0;return R.air||R.ti>(R.C.speed?5:12)?1:0;}
// Lenkhilfe: dosiert nur, was der Spieler selbst lenkt (a = Stärke 0–1). Ohne Eingabe lenkt niemand
// d = Disziplin: Im Slalom folgen die Tore im Sekundentakt, deshalb fängt die Hilfe dort zu langes oder zu spätes Drücken stärker ab
// Zu schnell für den nächsten Bogen: Mit Hilfe rutscht der Fahrer selbst etwas Tempo weg, bis der Ski den Bogen wieder halten kann
function scrub(R,need,a,d){if(!a){const x=Math.abs(need)/Math.max(.1,R.lim||1)-1.12;R.sc=R.hu&&d==='GS'&&!R.air&&x>0&&R.e*need>0?Math.min(1,x*2)*DRI:0;return;}const x=Math.abs(need)/Math.max(.1,R.lim||1)-1.12;R.sc=a&&!R.air&&(d==='SL'||d==='GS')&&x>0?Math.min(1,x*3)*Math.min(1,a*1.7)*(d==='SL'?6.5:5):0;}
// Zu früh losgelassen: Der angefangene Schwung wird noch einen Augenblick zu Ende gefahren (nur mit Hilfe, nie ohne eigenen Druck davor)
var NK={SL:.2,GS:.16};
function carryOn(R,st,need,a,d,dt){if(st){R.ls=Math.sign(st);R.lt=0;return st;}R.lt=(R.lt||0)+dt;const T=(NK[d]||0)*Math.min(1,a*1.7);return a&&R.ls&&R.lt<T&&need*R.ls>.12?need*Math.min(1,a*1.6):0;}
// Stärke der Hilfe je Disziplin: Slalom braucht am meisten, weil jeder Schwung nur knapp eine Sekunde dauert
function helpFor(d,a){return a?Math.min(.92,a*({SL:1.65,GS:1.35}[d]||1)):0;}
var AH={SL:[1.25,.25],GS:[.72,.45],SG:[.65,.62],DH:[.5,.62]};
function assistSteer(st,need,a,d){if(!a||!st)return st;const h=AH[d]||[.35,.62];if(st*need>0){const n=Math.abs(need)*1.08,s=Math.abs(st),t=n>s?Math.min(1,n):Math.max(n,s*h[1]);return Math.sign(st)*lerp(s,t,Math.min(1,a*(d==='SL'?1.35:1)));}return st*(1-Math.min(.9,a*h[0]));}
if(typeof module!=='undefined')Object.assign(globalThis,{FP,FO,PC,TW,thumb,helpFor,scrub,carryOn,gripSteer,pushOff,pushOpen,PUSH_MAX,assistSteer,keyEdge,autoTuck});
