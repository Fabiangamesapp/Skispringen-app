'use strict';
// ===== Karriere: Klassen, Training, Verträge, Ziele, Entscheidungen, Medien, Verletzungen, Rücktritt =====
var ATTR=[['tech','Technik','Kurvenqualität und Halt','Anlauf → Technik'],['edge','Kanteneinsatz','Tempo beim Umkanten','Absprung → Kante'],['glide','Gleiten','Weniger Reibung und Luftwiderstand','Flugsystem → Gleiten'],['air','Sprung','Saubere Flüge und Landungen','Flug → Sprung'],['bal','Stabilität','Verzeiht Fehler, weniger Stürze','Stabilität'],['fit','Kondition','Mehr Kraft im letzten Drittel','neu']];
var DW={SL:{tech:.35,edge:.35,glide:.05,air:0,bal:.15,fit:.1},GS:{tech:.4,edge:.2,glide:.1,air:.02,bal:.13,fit:.15},SG:{tech:.28,edge:.12,glide:.28,air:.1,bal:.12,fit:.1},DH:{tech:.18,edge:.06,glide:.4,air:.14,bal:.14,fit:.08}};
var COACHES=[
 {id:'c0',n:'Heimtrainer Rupert Stadl',d:'Kennt dich seit der Skischule',cost:0,m:1,sp:null,lvl:1},
 {id:'c1',n:'Greta Lindholm',d:'Technik und Kante',cost:6000,m:1.15,sp:['tech','edge'],lvl:2},
 {id:'c2',n:'Enzo Marchetti',d:'Gleiten und Sprünge für Speedfahrer',cost:9000,m:1.18,sp:['glide','air'],lvl:3},
 {id:'c3',n:'Dr. Ines Kofler',d:'Athletik, weniger Ermüdung und Verletzungen',cost:14000,m:1.18,sp:['fit','bal'],lvl:4,care:1},
 {id:'c4',n:'Hannes Oberwalder',d:'Früherer Gesamtweltcupsieger, stark in allem',cost:42000,m:1.4,sp:null,lvl:7,care:.6}];
var BRANDS=[
 {id:'b0',n:'Talent Junior',d:'Leihmaterial vom Verband',pay:0,win:0,fx:{}},
 {id:'b1',n:'Falke',d:'Schnelle Beläge für Speedfahrer',pay:1,win:1.2,fx:{glide:3}},
 {id:'b2',n:'Spitzkehre',d:'Lebendiger Kantenwechsel',pay:1,win:1.1,fx:{edge:4,grip:.5}},
 {id:'b3',n:'Nordkant',d:'Ruhiger Ski mit viel Griff',pay:1.25,win:.8,fx:{grip:2}},
 {id:'b4',n:'Volare',d:'Hohes Fixum, solides Material',pay:1.7,win:.6,fx:{grip:.7,glide:1}}];
var CAMPS=[{id:'k1',n:'Gletscherwoche Sölden',cost:3500,ap:2,g:['tech','edge'],v:1.7},{id:'k2',n:'Speedcamp Chile',cost:12000,ap:2,g:['glide','air','DH','SG'],v:2.1},{id:'k3',n:'Slalomcamp Neuseeland',cost:11000,ap:2,g:['edge','tech','SL','GS'],v:2.1},{id:'k4',n:'Athletikblock Olympiazentrum',cost:5000,ap:2,g:['fit','bal'],v:2.3}];
// Eigener Stab: vier Rollen in drei Stufen, Gehalt je Saison. Stufe 1 ab Europacup, Stufe 2 und 3 ab Weltcup
var STAB=[{id:'ski',n:'Servicemann',d:'Präpariert Kanten und Belag vor jedem Rennen',c:[12000,45000,220000],w:l=>`Halt und Gleiten +${dec((l*.8).toFixed(1))}`},
 {id:'phy',n:'Physiotherapeut',d:'Du erholst dich schneller und verletzt dich seltener',c:[12000,45000,220000],w:l=>`Erholung +${l*20} %, Verletzungsrisiko −${l*20} %`},
 {id:'ath',n:'Athletiktrainer',d:'Holt aus jeder Einheit mehr heraus',c:[12000,45000,220000],w:l=>`Training bringt ${l*6} % mehr`},
 {id:'man',n:'Manager',d:'Verhandelt mit Sponsoren und Medien',c:[10000,40000,180000],w:l=>`Sponsoren und Medien zahlen ${l*12} % mehr`}];
// Stützpunkt daheim: einmaliger Kauf, gilt für die ganze Karriere
var BASIS=[{id:'kraft',n:'Kraftraum',d:'Training von Kondition und Balance bringt 30 % mehr',cost:120000},{id:'wachs',n:'Wachsraum',d:'Besseres Gleiten in allen Disziplinen',cost:260000},{id:'hang',n:'Eigener Trainingshang',d:'Training aller vier Disziplinen bringt 25 % mehr',cost:800000},{id:'club',n:'Skischule für den Nachwuchs',d:'Deine Beliebtheit fällt nie mehr unter 60',cost:1200000},{id:'reha',n:'Reha-Zentrum',d:'Verletzungen heilen doppelt so schnell',cost:2500000},{id:'hoehe',n:'Höhentrainingszentrum',d:'Über die Saisonpause geht nur halb so viel vom Spitzenniveau verloren',cost:6000000}];
var stf=(S,k)=>(S.stab||{})[k]||0,bas=(S,k)=>!!(S.basis||{})[k];
var stabLk=(S,l)=>l===1?S.tier<2:S.tier<4;
function stabSet(S,id,l){const r=STAB.find(x=>x.id===id),c=r.c[l-1];if(stabLk(S,l)||S.money<c||stf(S,id)===l)return false;S.money-=c;(S.stab=S.stab||{})[id]=l;return true;}
function basisBuy(S,id){const b=BASIS.find(x=>x.id===id);if(S.tier<4||bas(S,id)||S.money<b.cost)return false;S.money-=b.cost;(S.basis=S.basis||{})[id]=S.W.year;if(id==='club')S.fan=Math.max(60,fanOf(S));return true;}
var LVL=x=>{let l=1;while(x>=lvlXp(l+1))l++;return l;},lvlXp=l=>Math.round(90*Math.pow(l-1,1.62));
// Fahrhilfen (Pfeile, Lenkhilfe, Bremshilfe, Torhilfe) gibt es nur auf Leicht. Mittel und Schwer unterscheiden sich allein durch den Ski: lv = wie schnell er reagiert und wie viel er verzeiht (nur beim Selbstfahren, je Disziplin so geeicht, dass gleich gutes Fahren etwa gleich gute Plätze bringt, eq = Ausgleich schwacher Athleten beim Lenken). mg = Abstand der eingeblendeten Slalomlinie zur Stange. vp = Tempogrenze: Vielfaches vom Tempo eines starken Weltcupfahrers, darüber driftet der Ski. dz = Schwunghilfe, dosiert nur den eigenen Druck und ist abschaltbar
var DIFFS={leicht:{n:'Viel Hilfe',boost:{grip:.04,mu:.86,aero:.94,loss:.86,bal:1.5},lv:{SL:{grip:1.4,loss:.5,edge:5,vp:1},GS:{grip:1.1,loss:.78,edge:3,vp:1.01},SG:{grip:1.15,loss:.83,edge:4.5,aero:.98,vp:1},DH:{grip:1.05,loss:.42,edge:4,aero:.98,vp:1.01},eq:.5,kv:.3},cap:1,pen:2,jp:1,assist:.62,cue:1,hu:2.6,ab:1,tol:.5,kx:.1,d:'Alle Fahrhilfen an: Pfeile, Hilfe beim Lenken, beim Bremsen und am Tor, Sprünge drückt der Fahrer von selbst ab. Jeder Torfehler kostet 2 s, auch wenn nur ein Fuß falsch vorbeifährt'},
 mittel:{n:'Etwas Hilfe',boost:{grip:.03,mu:.92,aero:.96,loss:.9,bal:1.25},mg:1.1,ms:{GS:.85,SG:.95,DH:.7},dz:{SL:.65,GS:.7,SG:.7,DH:.6},lv:{eq:1,kv:.6,SL:{grip:1.75,loss:.45,edge:8,bal:1.3,vp:1.01},GS:{grip:1.16,loss:.74,edge:6,bal:1.1,vp:1.01},SG:{grip:1.15,loss:.86,edge:6,bal:1.1,aero:.98,vp:1.01},DH:{grip:1.125,loss:.44,edge:6,bal:1.3,aero:.99,vp:1.005}},cap:1,pen:0,assist:0,hu:2.2,tol:0,kx:.1,d:'Ohne Pfeile, Bremshilfe und Torhilfe. Der Ski reagiert schnell und verzeiht kleine Fehler, ein Torfehler bedeutet Ausscheiden'},
 schwer:{n:'Wenig Hilfe',boost:{grip:.012,mu:.97,aero:.99,loss:.95,bal:1.05},mg:1,ms:{GS:.75,SG:.8,DH:.65},dz:{SL:.5,GS:.65,SG:.6,DH:.42},lv:{eq:.5,kv:.8,SL:{grip:1.6,loss:.5,edge:6,bal:1.2,vp:1},GS:{grip:1.13,loss:.77,edge:4.5,bal:1.1,vp:1},SG:{grip:1.12,loss:.84,edge:5,bal:1.1,aero:.98,vp:1},DH:{grip:1.1,loss:.4,edge:3.5,bal:1.2,aero:.98,vp:1.005}},cap:1.04,pen:0,assist:0,hu:2,tol:0,kx:.07,d:'Ohne Pfeile, Bremshilfe und Torhilfe. Der Ski verzeiht wenig, Überdruck lässt ihn ausbrechen'},
 extrem:{n:'Kaum Hilfe',boost:{grip:0,mu:1,aero:1,loss:1,bal:1},mg:1,ms:{GS:.65,SG:.65,DH:.55},dz:{SL:.45,GS:.58,SG:.55,DH:.35},lv:{eq:.3,kv:.9,SL:{grip:1.6,loss:.6,edge:5,bal:1.1,vp:1},GS:{grip:1.1,loss:.8,edge:4.3,bal:1.05,vp:1},SG:{grip:1.1,loss:.85,edge:4,bal:1.05,aero:.98,vp:1},DH:{grip:1.08,loss:.4,edge:3,bal:1.1,aero:1.01,vp:1}},cap:1.06,pen:0,assist:0,hu:1.8,tol:0,kx:.03,d:'Nur eine schwache Schwunghilfe, kein Hinweis vor Sprüngen. Der Ski verzeiht fast nichts. Nur für geübte Fahrer'}};
// Abstand der gezeigten und angepeilten Linie zur Stange (.5 = Rennlinie): mit Hilfe etwas mehr Luft
function mgOf(df,d){const D=DIFFS[df]||{};return d==='SL'?D.mg||.5:(D.ms||{})[d]||.5;}
// Rückblenden je Lauf, auf jeder Stufe gleich
var RBMAX=3;
function applyDiff(p,k){const b=DIFFS[k].boost;p.grip*=1+b.grip;p.mu*=b.mu;p.aero*=b.aero;p.loss*=b.loss;p.bal*=b.bal;return p;}
function newCareer(o){const W=newWorld('w'+(o.seed||Date.now()));
  const S={v:1,mode:'career',cid:'c'+(o.seed||Date.now()),W,diff:o.diff||'mittel',money:1500,xp:0,tier:0,at:o.start?o.start.at:{tech:49,edge:49,glide:48,air:47,bal:50,fit:50},fatigue:8,form:0,moral:60,inj:null,coach:'c0',brand:'b0',spons:null,offers:[],gear:Object.assign({},DEFAULT_GEAR),owned:Object.values(DEFAULT_GEAR),
    ap:3,skip:[],n1:1,tp:{},tr:[],news:[],goals:[],riv:[],hist:[],ach:{},cup:{},started:W.year,quali:0,tstat:{n:0,p:0,w:0},ovUsed:0};
  const me=mkAth('P',o.n,o.nat,o.sx,2027-(o.age||18),o.start?o.start.r.map(x=>x+(o.age===20?2:o.age===16?-2:0)):[50,50,47,44],{me:1,src:'P',con:70,sty:.5,bib0:o.bib||7,look:o.look||{},wl:{SL:0,GS:0,SG:0,DH:0}});W.ath.P=me;W.seasonMe='P';
  addNews(S,'Willkommen im Kader',`${o.n} startet in die Saison ${seasonName(W.year)}. Erstes Ziel: drei Podestplätze bei den Nachwuchswettbewerben.`,'start');
  setGoals(S);makeOffers(S);entPlan(S);const e1=nextEvent(S);if(e1)W.fr=W.year+e1.id;return S;}
var ME=S=>S.W.ath[S.mid||S.W.seasonMe]; // mid: eigener Athlet in der 2-Spieler-Karriere
function myRating(S,d){const a=S.at,w=DW[d];let s=0;for(const k in w)s+=w[k]*a[k];return .62*s+.38*ME(S).r[d];}
function myPerf(S,d,o){o=o||{};if(S.mode!=='career'){const a=ME(S);const R=a.r[d];return applyDiff(perfFrom({tech:R,edge:R,glide:R,bal:R,air:R,fit:88},{disc:d}),S.diff);}
  const a=S.at,r=ME(S).r[d],c=S.form*.5+(S.moral-50)*.03-Math.max(0,S.fatigue-35)*.075,m=(k,w)=>a[k]*w+r*(1-w)+c,g=gearFx(S.gear,S.owned,d),b=BRANDS.find(x=>x.id===S.brand);for(const k in b.fx)g[k]+=b.fx[k];for(const q of S.buf||[])for(const k in q.f)g[k]=(g[k]||0)+q.f[k];{const l=stf(S,'ski')*.8;g.grip=(g.grip||0)+l;g.glide=(g.glide||0)+l+(bas(S,'wachs')?1.5:0);}
  const p=perfFrom({tech:m('tech',.6),edge:m('edge',.62),glide:m('glide',.65),bal:m('bal',.8),air:m('air',.85),fit:a.fit-S.fatigue*.25},{disc:d,gear:g});return o.raw?p:applyDiff(p,S.diff);}
function myBot(S,d){const R=myRating(S,d);return {err:.75+Math.max(0,86-R)*.012,errA:1,margin:.5+Math.max(0,90-R)*.009,wob:.35+Math.max(0,95-R)*.016,react:1,risk:.95,press:R>60?1:0};}
function syncMe(S){if(S.mode!=='career')return;const a=ME(S);for(const d of DIDS)a.eff=Object.assign(a.eff||{},{[d]:Math.round(myRating(S,d)*10)/10});}
function addNews(S,t,b,k){S.news.unshift({t,b,k:k||'info',d:dateStr(S.W.day,S.W.year)});if(S.news.length>40)S.news.length=40;}
// ---- Terminplan ----
function mySchedule(S){const W=S.W;if(S.mode!=='career'||S.tier===4)return W.cal[ME(S).sx].map(e=>Object.assign({tier:4},e));
  if(S.tier===3){return [{id:'q'+S.quali,day:Math.max(W.day+6,S.quali?W.day+18:0),v:'kranjska',disc:S.qd||'GS',tier:3,q:1}];}
  return lgCal(S.tier,ME(S).sx);}
function doneEv(S,e){return e.tier===4?!!S.W.ev[e.id]:(S.tr||[]).includes(e.id);}
function eligible(S,e){if(S.mode!=='career'||e.tier!==2&&e.tier<4)return true;const a=ME(S),r=myRating(S,e.disc);if(e.tier===2)return r>=Math.min(54,Math.max(...DIDS.map(d=>myRating(S,d)))-14);if(e.major){return S.W.ath&&(a.wl[e.disc]>140||r>=76);}if(e.fin)return (S.W.pts[a.sx][e.disc][a.id]||0)>=60&&standings(S.W,a.sx,e.disc).findIndex(x=>x.a.id===a.id)<25;return r>=58;}
function nextEvent(S){if(S.duo)return duoNext();const now=S.W.day;return mySchedule(S).filter(e=>e.day>=now&&!doneEv(S,e)&&!S.skip.includes(e.id)&&eligible(S,e))[0]||null;}
function upcoming(S,n){const now=S.W.day;return mySchedule(S).filter(e=>e.day>=now&&!doneEv(S,e)&&!S.skip.includes(e.id)).slice(0,n);}
function gapAp(S,e){return e?clamp(1+Math.floor((e.day-S.W.day)/7),1,3):0;}
// Woche weiter: Erholung, Verletzung, Welt läuft mit
// pre: die Welt ist schon weitergelaufen (zu zweit), dann nur noch den Athleten nachziehen
function travelTo(S,e,pre){const W=S.W,days=pre?pre.days:Math.max(0,e.day-W.day),wk=days/7,sx=ME(S).sx;const keep=e.tier===4?new Set([e.id]):null;
  const R=pre?pre.R:advanceTo(W,e.day,keep);if(S.mode==='career'){S.fatigue=clamp(S.fatigue-wk*9*(1+(COACHES.find(c=>c.id===S.coach).care||0)*.4+stf(S,'phy')*.2),0,100);S.form=clamp(S.form*Math.pow(.88,wk)+RNG(W.seed+'f'+W.year+e.id).gauss()*.9*Math.sqrt(wk||.2),-5,5);S.moral=clamp(S.moral+(55-S.moral)*.06*wk,0,100);
    if(S.inj){S.inj.w-=wk*(bas(S,'reha')?2:1);if(S.inj.w<=0){addNews(S,'Wieder fit',`Die Ärzte geben grünes Licht nach ${S.inj.n}.`,'med');S.inj=null;}}}
  if(S.mode==='career')entTag(S);
  for(const r of R){if(r.sx===sx&&r.ev.major&&r.final[0]&&r.final[0].rk===1&&r.disc==='DH')addNews(S,`${r.final[0].e.a.n} holt Gold`,`${DISC.DH.n} bei ${W.major.short}: ${r.final[0].e.a.n} (${r.final[0].e.a.nat}) gewinnt in ${fmtT(r.final[0].t)}.`,'major');}
  return R;}
function gainOf(S,k,base){const cur=k in S.at?S.at[k]:ME(S).r[k],age=ageOf(ME(S),S.W.year),c=COACHES.find(x=>x.id===S.coach),m=c.m*(c.sp&&(c.sp.includes(k))?1.25:1),lv=cur<60?2.1:cur<72?1.55:cur<80?1.05:cur<86?.62:cur<91?.33:cur<95?.16:cur<97?.07:.02;return Math.round(base*lv*m*(.9+vtOf(S)*.002)*planF(S,k)*(1+stf(S,'ath')*.06)*(bas(S,'kraft')&&(k==='fit'||k==='bal')?1.3:1)*(bas(S,'hang')&&DIDS.includes(k)?1.25:1)*(age<22?1.15:age<28?1:age<32?.75:.45)*100)/100;}
function train(S,k){if(S.ap<1||S.inj)return null;S.ap--;const g=gainOf(S,k,1);bump(S,k,g);const OP={SL:'DH',DH:'SL',GS:'DH',SG:'SL'}[k];if(OP&&ME(S).r[OP]>74)bump(S,OP,-g*.45);S.fatigue=clamp(S.fatigue+(S.plan==='B'?9:11),0,100);syncMe(S);
  if(S.fatigue>78&&RNG(S.W.seed+'tr'+S.W.year+S.W.day+S.ap+k)()<.16){S.inj={n:'einer Muskelzerrung',w:2,t:'Muskelzerrung'};addNews(S,'Verletzung im Training','Zu viel Belastung: Muskelzerrung, etwa zwei Wochen Pause.','med');return {g,inj:1};}return {g};}
function bump(S,k,g){if(k in S.at)S.at[k]=Math.round(clamp(S.at[k]+g,0,99)*100)/100;else ME(S).r[k]=Math.round(clamp(ME(S).r[k]+g,0,99)*100)/100;}
function rest(S){if(S.ap<1)return false;S.ap--;S.fatigue=clamp(S.fatigue-26,0,100);S.moral=clamp(S.moral+4,0,100);if(S.inj)S.inj.w-=.6;return true;}
function media(S){if(S.ap<1)return 0;S.ap--;const m=Math.round((250+S.tier*500+(ME(S).st.w)*350+(S.tstat.p)*120)*(.8+S.moral/200)*fanF(S));S.money+=m;S.fan=clamp(fanOf(S)+2,0,100);S.moral=clamp(S.moral+6,0,100);S.fatigue=clamp(S.fatigue+4,0,100);addNews(S,'Medientermin',['Homestory über den Weg vom Übungshang nach oben.','Interview im Wintersport-Podcast: „Ich fahre immer auf Sieg.“','Fototermin mit jungen Fans des Heimatvereins.'][S.W.day%3]+` Honorar: ${fmtM(m)}.`,'media');return m;}
function camp(S,id){const c=CAMPS.find(x=>x.id===id);if(S.ap<c.ap||S.money<c.cost||S.inj)return null;S.ap-=c.ap;S.money-=c.cost;const o=[];for(const k of c.g){const g=gainOf(S,k,c.v*(c.g.length>2?.75:1));bump(S,k,g);o.push([k,g]);}S.fatigue=clamp(S.fatigue+16,0,100);syncMe(S);return o;}
// ---- Startwert: Leistung und bisherige Ergebnisse bestimmen den Platz in der Setzliste und damit die Startnummer ----
function startVal(S,d){if(S.sr&&S.sr[d]!=null)return S.sr[d];const T=TIERS[S.tier],n=S.tstat&&S.tstat.n||0,own=myRating(S,d);if(S.tier>2||!n)return own;
  const a=(S.tp[S.tier]||0)/n;let p=WCP.findIndex(x=>x<=a);if(p<0)p=WCP.length;return Math.max(own,lerp(T.hi-3,T.lo,clamp(p/T.field,0,1)));} // ältere Spielstände: aus dem Punkteschnitt dieser Saison
function noteStart(S,R,rk){const d=R.disc,o=startVal(S,d);S.sr=S.sr||{};if(rk){const L=R.list.filter(e=>!e.a.me).map(e=>e.a.r[d]).sort((a,b)=>b-a),v=L[Math.min(rk-1,L.length-1)]||o;S.sr[d]=Math.round((o*.5+v*.5)*10)/10;}else S.sr[d]=Math.round((o-.4)*10)/10;const w=S.sr[d]-o;if(w>0)for(const k of DIDS)if(k!==d)S.sr[k]=Math.min(S.sr[d],Math.round((startVal(S,k)+w*.35)*10)/10);return [Math.round(o*10)/10,S.sr[d]];}
// ---- Wertungen der Klassen unter dem Weltcup (0 Nachwuchs, 1 FIS, 2 Europacup): Gesamt und je Disziplin, für Herren und Damen. Alle Rennen zählen, auch die ohne eigenen Start ----
function lgBook(W,t,sx){if(!W.lg||W.lg.y!==W.year)W.lg={y:W.year};return W.lg[t+sx]=W.lg[t+sx]||{ev:[],p:{O:{},SL:{},GS:{},SG:{},DH:{}}};}
function lgCal(t,sx){return t===2?EC[sx].map(([d,v,disc],i)=>({id:'e'+i,day:dayOf(d),v,disc,tier:2})):TIERS[t].races.map(([d,v,disc],i)=>({id:'t'+t+'_'+i,day:dayOf(d),v,disc,tier:t}));}
function lgAdd(W,R){const t=R.tier;if(t>2)return;const B=lgBook(W,t,R.sx);if(B.ev.includes(R.ev.id))return;B.ev.push(R.ev.id);for(const x of R.final||classify(R)){const p=x.rk&&!x.e.a.me&&WCP[x.rk-1];if(p)for(const k of ['O',R.disc])B.p[k][x.e.id]=(B.p[k][x.e.id]||0)+p;}}
function lgMissing(W,t,sx,day){const B=lgBook(W,t,sx);return lgCal(t,sx).filter(e=>e.day<day&&!B.ev.includes(e.id));}
function lgSim(W,sx,e){const R=createRace(W,e,sx,{tier:e.tier});simulateRun(W,R,1);if(R.runs===2){R.run=2;simulateRun(W,R,2);}lgAdd(W,R);}
function lgTable(W,t,sx,k,S){const L=Object.entries(lgBook(W,t,sx).p[k]).map(([id,p])=>({a:W.ath[id],p})).filter(x=>x.a);let me=null;
  if(S&&S.mode==='career'&&ME(S).sx===sx&&(S.tier===t||S.tp[t])){me=ME(S);const p=k==='O'?S.tp[t]||0:lgCal(t,sx).reduce((s,e)=>s+(e.disc===k&&S.res&&S.res[e.id]&&WCP[S.res[e.id][0]-1]||0),0);L.push({a:me,p});}
  return L.sort((x,y)=>y.p-x.p||(y.a===me)-(x.a===me));}
var tierMissing=(S,day)=>S.tier>2?[]:lgMissing(S.W,S.tier,ME(S).sx,day),tierSim=(S,e)=>lgSim(S.W,ME(S).sx,e),tierTable=S=>S.tier>2?[]:lgTable(S.W,S.tier,ME(S).sx,'O',S);
// ---- Aufstieg: was noch fehlt ----
var UPN=[3,4,6],UPP=[240,330,620];
function promo(S){const t=S.tier;return t<3?{up:S.up||0,need:UPN[t],p:S.tp[t]||0,pts:UPP[t],late:S.upY===S.W.year&&((S.up||0)>=UPN[t]||(S.tp[t]||0)>=UPP[t])}:null;}
// ---- Rennaufträge: zwei je Rennen, Schwierigkeit nach Startwert ----
var PERF={SL:14,GS:9,SG:6,DH:5};
function raceTasks(S,e){if(S.mode!=='career'||e.q)return [];const r=RNG(S.W.seed+'|auf|'+S.W.year+e.id),t=e.tier,T=TIERS[t],v=startVal(S,e.disc),b=[250,600,1500,1500,5000][t]*(e.major?2:1);
  const ex=t===4?clamp((98-v)*1.5+1,1,40):clamp((T.hi-v)/(T.hi-T.lo)*T.field*.55+1,1,T.field*.8),st=[1,3,5,10,15,20,30],n=st.find(x=>x>=ex*.85)||30,L=[{k:'rk',n,m:Math.round(b*(n<=3?1.3:1)/50)*50}];
  const x=r.int(0,2);L.push(x===0?{k:'clean',n:0,m:Math.round(b*.6/50)*50}:x===1?{k:'perf',n:PERF[e.disc],m:Math.round(b*.6/50)*50}:{k:'gap',n:Math.max({SL:1,GS:1.2,SG:.8,DH:.9}[e.disc],Math.round(ex*.12*10)/10),m:Math.round(b*.7/50)*50});return L;}
function taskText(q){return q.k==='rk'?(q.n===1?'Gewinne das Rennen':`Erreiche die Top ${q.n}`):q.k==='clean'?'Triff alle Tore, ohne Torfehler':q.k==='perf'?`${q.n} perfekte Schwünge in einem Lauf`:`Höchstens ${dec(q.n.toFixed(1))} s hinter dem Sieger`;}
function taskDone(q,x,R){const ok=x.rk!=null;if(q.k==='rk')return ok&&x.rk<=q.n;if(q.k==='clean')return ok&&[x.a,x.b].every(r=>!r||!r.pen);if(q.k==='perf')return [x.a,x.b].some(r=>r&&r.perfect>=q.n);return ok&&r2(x.t-R.final[0].t)<=q.n;}
// ---- Trainerplan: verteilt die freien Aktionen auf Erholung und das, was im nächsten Rennen am meisten bringt ----
function planPick(S,d){const w=DW[d];let b=null,m=-1;for(const k in w){const g=gainOf(S,k,1)*w[k]*.62;if(g>m){m=g;b=k;}}return gainOf(S,d,1)*.38>m?d:b;}
function autoPlan(S){const e=nextEvent(S),d=e?e.disc:bestD(ME(S)),o=[];let n=0;while(S.ap>0&&n++<9){if(S.inj||S.fatigue>48||S.moral<30){rest(S);o.push(['rest']);continue;}const k=planPick(S,d),x=train(S,k);if(!x)break;o.push([k,x.g,x.inj]);}return o;}
// ---- Ziele, Sponsoren ----
var NACH=.18;
var GOALT={pod:(n,t)=>[`${n} Podestplätze (${TIERS[t].n})`],win:(n,t)=>[`${n===1?'Ein Sieg':n+' Siege'} (${TIERS[t].n})`],pts:(n)=>[`${n} Weltcuppunkte sammeln`],top10:n=>[`${n}-mal in die Top 10 fahren`],fin:n=>[`${n} Rennen ins Ziel bringen`],medal:n=>['Eine Medaille beim Großereignis'],ov:n=>[n===1?'Den Gesamtweltcup gewinnen':`Gesamtweltcup: Top ${n}`],globe:n=>[n===1?'Eine kleine Kristallkugel gewinnen':`${n} kleine Kristallkugeln gewinnen`]};
function setGoals(S){const t=S.tier,W=S.W,G=(k,n,r)=>({k,n,t,c:0,r,done:0});let g;if(t<3)g=[G('pod',2,800*(t+1)),G('fin',5,500*(t+1)),G('win',1,1200*(t+1))];
  else{const best=Math.max(...DIDS.map(d=>myRating(S,d)));g=best<78?[G('pts',80,9000),G('top10',1,7000),G('fin',10,5000)]:best<88?[G('pts',450,22000),G('pod',2,20000),G('ov',20,18000)]:(L=>{/* Wer oben steht, bekommt Ziele, die zur letzten Saison passen */const w=clamp(Math.round((L?L.w:0)*.75),4,16),k=clamp(L?L.gl.length:1,1,3),o=L&&L.ov&&L.ov<=2?1:3;return [G('win',w,45000+(w-4)*6000),G('globe',k,60000*k),G('ov',o,o===1?110000:60000)];})(S.hist&&S.hist[0]&&S.hist[0].tier===4?S.hist[0]:null);if(W.major.kind!=='KM'&&best>=78)g.push(G('medal',1,40000));}
  S.goals=g;}
function goalText(g){return GOALT[g.k](g.n,g.t)[0];}
function tickGoals(S,x){for(const g of S.goals){if(g.done)continue;if(g.k==='pod'&&x.rk<=3||g.k==='win'&&x.rk===1||g.k==='top10'&&x.rk&&x.rk<=10||g.k==='fin'&&x.rk||g.k==='medal'&&x.major&&x.rk<=3)g.c++;if(g.k==='pts')g.c+=x.p||0;if(g.c>=g.n&&!['ov','globe'].includes(g.k)){g.done=1;S.money+=g.r;S.xp+=60;S.moral=clamp(S.moral+8,0,100);addNews(S,'Saisonziel erreicht',goalText(g)+`. Prämie: ${fmtM(g.r)}.`,'goal');}}}
function makeOffers(S){const r=RNG(S.W.seed+'of'+S.W.year+S.tier),t=S.tier,/* Der Name zählt, aber nicht grenzenlos: höchstens das 2,6-Fache */f=[.12,.35,1,2.2,5][t]*(1+1.6*(1-Math.exp(-(ME(S).st.w*.05+ME(S).st.p*.02)/1.6))),N=SHARED.sponsors.slice().sort(()=>r()-.5);
  const mk=(n,fix,win,g,b,d)=>({n,fix:Math.round(fix*f/50)*50,win:Math.round(win*f/50)*50,goal:g,bonus:Math.round(b*f/100)*100,d});
  S.offers=[mk(N[0],900,600,null,0,'Fester Betrag je Rennen'),mk(N[1],350,2600,null,0,'Hohe Siegprämie'),mk(N[2],600,900,{k:'pod',n:t===4?3:2},6000,'Zusatzprämie für Podestplätze')];}
function takeSponsor(S,i){const o=S.offers[i];S.spons=Object.assign({c:0},o);S.offers=[];addNews(S,'Neuer Kopfsponsor',`${o.n} wirbt ab sofort auf deinem Helm.`,'media');}
// ---- Entscheidungen: Zwischen den Rennen kommt oft eine Frage auf. Jede Antwort hat Folgen, manche sofort, manche erst Wochen später oder nach dem nächsten Rennen ----
// S.vt = Vertrauen des Trainers (Training bringt mehr oder weniger), S.fan = Beliebtheit (Sponsoren und Medien zahlen mehr oder weniger), beides 0 bis 100
// S.ent = offene Frage, S.entL = getroffene Entscheidungen, S.folg = Folgen mit Datum, S.buf = Wirkung auf den Ski für n Rennen, S.vers = Versprechen und Risiken, die das nächste Rennen auflöst
var vtOf=S=>S.vt==null?50:S.vt,fanOf=S=>S.fan==null?25:S.fan,fanF=S=>(.8+fanOf(S)*.008)*(1+stf(S,'man')*.12);
var planF=(S,k)=>S.plan==='T'?({SL:1.25,GS:1.25,SG:.8,DH:.8}[k]||1):S.plan==='S'?({SL:.8,GS:.8,SG:1.25,DH:1.25}[k]||1):1;
var entU=S=>[150,400,900,1500,3000][S.tier],geldR=x=>Math.round(x/50)*50;
var vz=(n,t)=>(n>0?'+':'−')+Math.abs(n)+' '+t;
// Wirkungen anwenden: m Geld, fr Frische, mo Motivation, fo Form, fan, vt, ap
function wirk(S,o){if(o.m)S.money=Math.max(0,S.money+o.m);if(o.fr)S.fatigue=clamp(S.fatigue-o.fr,0,100);if(o.mo)S.moral=clamp(S.moral+o.mo,0,100);if(o.fo)S.form=clamp(S.form+o.fo,-5,5);if(o.fan)S.fan=clamp(fanOf(S)+o.fan,bas(S,'club')?60:0,100);if(o.vt)S.vt=clamp(vtOf(S)+o.vt,0,100);if(o.ap)S.ap=Math.max(0,S.ap+o.ap);}
// Bekannte Wirkungen als Text für den Knopf
function wirkT(o){const L=[];if(o.ap)L.push(o.ap===-1?'1 Aktion':-o.ap+' Aktionen');if(o.m)L.push((o.m>0?'+':'−')+fmtM(Math.abs(o.m)));if(o.fr)L.push(vz(o.fr,'Frische'));if(o.mo)L.push(vz(o.mo,'Motivation'));if(o.fo)L.push(o.fo>0?'Form steigt':'Form sinkt');if(o.fan)L.push(vz(o.fan,'Fans'));if(o.vt)L.push(vz(o.vt,'Vertrauen des Trainers'));return L.join(', ');}
var spaeter=(S,w,k,x)=>(S.folg=S.folg||[]).push({d:S.W.day+Math.round(w*7),k,x});
var skipNext=S=>{const e=nextEvent(S);if(e&&!S.skip.includes(e.id))S.skip.push(e.id);};
function krank(S,n,t,w){S.inj={n,t,w};addNews(S,'Zwangspause',`${ME(S).n} fällt mit ${n} etwa ${Math.round(w)} Wochen aus.`,'med');}
// Jede Frage: w = wann sie passt, t = Titel, b = Text, o = Antworten [Text, Wirkung w, Hinweis h, Aktion f]. Die letzte Antwort gilt, wenn du ohne Antwort zum Rennen fährst
var ENT={
  plan:{w:()=>0,t:()=>'Wie soll die Saison laufen?',b:()=>'Dein Trainer braucht eine Richtung. Sie gilt für die ganze Saison.',o:()=>[
    {t:'Voll auf Technik',w:{},h:'Training in Slalom und Riesenslalom bringt 25 % mehr, in Super-G und Abfahrt 20 % weniger',f:S=>{S.plan='T';}},
    {t:'Voll auf Speed',w:{},h:'Training in Super-G und Abfahrt bringt 25 % mehr, in Slalom und Riesenslalom 20 % weniger',f:S=>{S.plan='S';}},
    {t:'Breit aufgestellt',w:{},h:'Alle Disziplinen gleich, jede Einheit kostet weniger Frische',f:S=>{S.plan='B';}}]},
  technik:{w:S=>S.at.edge<96&&!(S.folg||[]).some(f=>f.k==='technik'),t:()=>'Technik umstellen?',b:()=>'Dein Trainer will deine Position über dem Ski ändern. Bis das sitzt, dauert es.',o:S=>{const g=Math.max(1.6,gainOf(S,'edge',1.5)+1);return [
    {t:'Umstellen',w:{vt:6},h:`Kanteneinsatz sofort −1, nach fünf Wochen +${dec(g.toFixed(1))}`,f:S=>{bump(S,'edge',-1);spaeter(S,5,'technik',{g});}},
    {t:'So weiterfahren wie bisher',w:{mo:4,vt:-6}}];}},
  knie:{w:S=>S.fatigue>34&&S.tier!==3,t:()=>'Das Knie zwickt',b:()=>'Nach dem Training ist das Knie dick. Der Arzt rät zur Vorsicht.',o:S=>[
    {t:'Behandeln lassen',w:{m:-geldR(entU(S)*1.2),ap:-1},h:'Kein Risiko'},
    {t:'Nächstes Rennen auslassen',w:{fr:30},h:'Kein Risiko, aber keine Punkte',f:skipNext},
    {t:'Durchbeißen',w:{vt:3},h:'Risiko: In einem von drei Fällen fällst du nach dem nächsten Rennen drei Wochen aus',f:S=>{S.vers={k:'knie',p:.33};}}]},
  proto:{w:S=>S.tier>0,t:()=>'Ein Ski aus dem Testlabor',b:()=>'Der neue Belag ist auf dem Prüfstand schnell. Im Rennen kennt ihn niemand.',o:()=>[
    {t:'Im nächsten Rennen testen',w:{},h:'In sechs von zehn Fällen schneller, sonst langsamer. Du erfährst es erst nachher',f:S=>{const ok=RNG(S.W.seed+'|proto|'+S.W.year+S.W.day)()<.6;S.buf.push({k:'proto',f:{glide:ok?3:-3},n:1});S.vers={k:'proto',ok};}},
    {t:'Beim alten Ski bleiben',w:{},h:'Keine Änderung'}]},
  wort:{w:S=>S.tier!==3&&!!nextEvent(S)&&raceTasks(S,nextEvent(S)).length>0,t:()=>'Frage im Fernsehinterview',b:()=>'Der Reporter will wissen, was du dir für das nächste Rennen vornimmst.',o:S=>{const e=nextEvent(S),q=e&&raceTasks(S,e)[0],T=[1,3,5,10,15,20,30],n=T[Math.max(0,T.indexOf(q&&q.n||10)-1)];/* eine Stufe schwerer als der Rennauftrag */return [
    {t:n===1?'Ich gewinne das Rennen':`Ich fahre in die Top ${n}`,w:{},h:'Gelingt es: +10 Fans, +8 Motivation. Sonst: −8 Fans, −8 Motivation',f:S=>{S.vers={k:'wort',n};}},
    {t:'Ich schaue von Lauf zu Lauf',w:{fan:1}}];}},
  gast:{w:S=>!!S.spons,t:()=>'Abend mit dem Sponsor',b:S=>`${S.spons.n} lädt kurz vor dem Rennen Kunden ein und will dich dabeihaben.`,o:S=>[
    {t:'Hingehen',w:{m:geldR(entU(S)*1.6),fr:-10}},
    {t:'Absagen',w:{fr:4},h:'Der Sponsor zahlt ab jetzt 10 % weniger je Rennen',f:S=>{S.spons.fix=Math.round(S.spons.fix*.9/10)*10;}}]},
  jugend:{w:S=>S.ap>0,t:()=>'Besuch im Skiclub',b:()=>'Dein Heimatverein fragt, ob du mit den Kindern trainierst.',o:S=>[
    {t:'Einen Tag mitfahren',w:{ap:-1,fan:6,mo:6}},
    {t:'Dem Verein Geld geben',w:{m:-geldR(entU(S)*.8),fan:3}},
    {t:'Keine Zeit',w:{fan:-3}}]},
  gletscher:{w:S=>S.fatigue<60&&!(S.folg||[]).some(f=>f.k==='gletscher'),t:()=>'Eine Woche auf dem Gletscher',b:()=>'Dort oben liegt perfekter Schnee, aber die dünne Luft macht müde.',o:S=>{const g=gainOf(S,'glide',1.3),h=gainOf(S,'fit',1.1);return [
    {t:'Mitfahren',w:{m:-geldR(entU(S)*2),fr:-18},h:`Nach drei Wochen: Gleiten +${dec(g.toFixed(1))}, Kondition +${dec(h.toFixed(1))}`,f:S=>spaeter(S,3,'gletscher',{g,h})},
    {t:'Zu Hause bleiben',w:{fr:8}}];}},
  service:{w:S=>S.tier>0&&!(S.buf||[]).some(q=>q.k==='service'),t:()=>'Ein Skitechniker ist frei',b:()=>'Er hat schon Weltcupsieger betreut und würde dich fünf Rennen lang begleiten.',o:S=>[
    {t:'Verpflichten',w:{m:-geldR(entU(S)*2.5)},h:'Fünf Rennen lang mehr Halt und besseres Gleiten',f:S=>{S.buf.push({k:'service',f:{grip:1.5,glide:1.5},n:5});}},
    {t:'Zu teuer',w:{},h:'Keine Änderung'}]},
  fieber:{w:S=>S.tier!==3,t:()=>'Schüttelfrost vor der Anreise',b:()=>'In der Nacht hattest du Fieber. Am Morgen geht es etwas besser.',o:()=>[
    {t:'Rennen auslassen',w:{fr:20},h:'Kein Risiko, aber keine Punkte',f:skipNext},
    {t:'Trotzdem starten',w:{fr:-15,fo:-1},h:'Risiko: In einem von vier Fällen liegst du danach zwei Wochen im Bett',f:S=>{S.vers={k:'fieber',p:.25};}}]},
  presse:{w:(S,x)=>!!x&&!(x.rk&&x.rk<=12),t:()=>'Kritik in der Zeitung',b:()=>'Ein Kommentator schreibt, du hättest im Kader nichts verloren.',o:()=>[
    {t:'Auf der Piste antworten',w:{fo:.8,mo:-3},h:'Ein guter Lauf im nächsten Rennen bringt +8 Fans',f:S=>{S.vers={k:'presse'};}},
    {t:'Öffentlich kontern',w:{},h:'Kommt gut an oder geht nach hinten los: +8 oder −10 Fans',f:S=>{const ok=RNG(S.W.seed+'|kont|'+S.W.year+S.W.day)()<.5;wirk(S,{fan:ok?8:-10});return ok?'Der Spruch sitzt, die Leute stehen hinter dir.':'Der Spruch kommt schlecht an.';}},
    {t:'Nicht reagieren',w:{mo:-3}}]},
  show:{w:S=>S.tier>0&&S.fatigue<65,t:()=>'Einladung zum Showrennen',b:()=>'Ein Veranstalter zahlt gut für einen Auftritt unter der Woche.',o:S=>[
    {t:'Antreten',w:{m:geldR(entU(S)*2.2),fan:4,fr:-14},h:'Kleines Risiko: Prellung',f:S=>{if(RNG(S.W.seed+'|show|'+S.W.year+S.W.day)()<.08){krank(S,'einer Prellung','Prellung',1.5);return 'Du stürzt beim Showrennen: Prellung.';}}},
    {t:'Ablehnen',w:{},h:'Keine Änderung'}]},
  hart:{w:S=>S.fatigue>18,t:()=>'Streit um den Trainingsplan',b:()=>'Dein Trainer will drei harte Tage einschieben. Du fühlst dich müde.',o:S=>{const g=gainOf(S,'fit',1.6);return [
    {t:'Mitziehen',w:{fr:-16,vt:8},h:`Kondition +${dec(g.toFixed(1))}`,f:S=>{bump(S,'fit',g);}},
    {t:'Kürzertreten',w:{fr:10,vt:-8}}];}},
  team:{w:S=>S.tier>=2,t:()=>'Der Verband braucht dich',b:()=>'Für das Teamrennen am Wochenende fehlt noch ein Startplatz.',o:()=>[
    {t:'Für das Team fahren',w:{fan:7,vt:4,fr:-12}},
    {t:'Auf mich schauen',w:{fr:4,fan:-5}}]},
  spende:{w:S=>S.money>entU(S)*8,t:()=>'Spendenaufruf nach einer Lawine',b:()=>'Ein Bergdorf sammelt für den Wiederaufbau der Skischule.',o:S=>[
    {t:'Spenden',w:{m:-geldR(S.money*.05),fan:8,mo:5}},
    {t:'Den Aufruf teilen',w:{fan:1}}]},
  hang:{w:S=>S.ap>0&&!(S.buf||[]).some(q=>q.k==='hang'),t:()=>'Noch einmal auf den Hang',b:()=>'Der Rennleiter lässt dich am Vorabend die Strecke in Ruhe ansehen.',o:()=>[
    {t:'Strecke einprägen',w:{ap:-1},h:'Mehr Halt und Stabilität im nächsten Rennen',f:S=>{S.buf.push({k:'hang',f:{grip:1.5,bal:3},n:1});}},
    {t:'Früh ins Bett',w:{fr:10}}]}};
var entOpt=(S,o)=>o.w.m<0&&S.money<-o.w.m?`Es fehlen ${fmtM(-o.w.m-S.money)}`:o.w.ap<0&&S.ap<-o.w.ap?'Keine Aktion frei':'';
var entDef=S=>S.ent&&ENT[S.ent.k]?{k:S.ent.k,t:ENT[S.ent.k].t(S),b:ENT[S.ent.k].b(S),o:ENT[S.ent.k].o(S)}:null;
function entFelder(S){S.buf=S.buf||[];S.folg=S.folg||[];S.entL=S.entL||[];if(S.vt==null)S.vt=50;if(S.fan==null)S.fan=clamp(25+S.tier*5,0,60);}
function entPlan(S){entFelder(S);if(S.entS===S.W.year)return;S.entS=S.W.year;S.ent={k:'plan',d:S.W.day};}
// Nach einem Rennen kommt in etwa zwei von drei Fällen eine neue Frage, die zur Lage passt und zuletzt nicht dran war
function entNeu(S,x){entFelder(S);if(S.ent||S.inj||!nextEvent(S))return;const r=RNG(S.W.seed+'|ent|'+S.W.year+S.W.day+'|'+S.entL.length);if(r()>.68)return;const zu=S.entL.slice(0,8).map(e=>e.k),L=Object.keys(ENT).filter(k=>!zu.includes(k)&&!(S.vers&&['knie','proto','wort','fieber','presse'].includes(k))&&ENT[k].w(S,x));if(L.length)S.ent={k:r.pick(L),d:S.W.day};}
function entWahl(S,i,still){const e=entDef(S);if(!e)return null;const o=e.o[i];if(!o||entOpt(S,o))return null;S.ent=null;wirk(S,o.w);const z=o.f&&o.f(S);S.entL.unshift({k:e.k,t:e.t,a:o.t,d:dateStr(S.W.day,S.W.year),r:typeof z==='string'?z:'',s:still?1:0});if(S.entL.length>30)S.entL.length=30;syncMe(S);return {t:e.t,a:o.t,r:typeof z==='string'?z:wirkT(o.w)};}
// Ergebnis einer Entscheidung nachtragen und melden
function entFolge(S,k,r,t){const e=S.entL.find(q=>q.k===k);if(e)e.r=r;addNews(S,t,r,'ent');return [t,r];}
// Folgen mit Datum
function entTag(S){entFelder(S);for(const f of S.folg.filter(f=>f.d<=S.W.day)){if(f.k==='technik'){bump(S,'edge',f.x.g);entFolge(S,'technik',`Die neue Position sitzt: Kanteneinsatz +${dec(f.x.g.toFixed(1))}.`,'Umstellung geschafft');}
    if(f.k==='gletscher'){bump(S,'glide',f.x.g);bump(S,'fit',f.x.h);entFolge(S,'gletscher',`Die Gletscherwoche wirkt: Gleiten +${dec(f.x.g.toFixed(1))}, Kondition +${dec(f.x.h.toFixed(1))}.`,'Höhentraining zahlt sich aus');}}
  S.folg=S.folg.filter(f=>f.d>S.W.day);syncMe(S);}
// Nach dem Rennen: Versprechen und Risiken auflösen, Wirkungen am Ski laufen aus, Ergebnis verändert die Beliebtheit
function entRace(S,R,x){entFelder(S);const o=[],rk=x.rk,v=S.vers,r=RNG(R.seed+'|folge');wirk(S,{fan:rk===1?5:rk&&rk<=3?3:rk&&rk<=10?1:rk?0:-1,vt:rk&&rk<=10?1:0});
  for(const b of S.buf)b.n--;S.buf=S.buf.filter(b=>b.n>0);
  if(v){S.vers=null;if(v.k==='wort'){const ok=rk&&rk<=v.n;wirk(S,ok?{fan:10,mo:8}:{fan:-8,mo:-8});o.push(entFolge(S,'wort',ok?'Versprochen und geliefert: +10 Fans, +8 Motivation.':'Angekündigt und nicht geschafft: −8 Fans, −8 Motivation.',ok?'Wort gehalten':'Große Worte, kleines Ergebnis'));}
    else if(v.k==='proto'){if(v.ok){S.buf.push({k:'proto',f:{glide:2},n:4});o.push(entFolge(S,'proto','Der Testski war schnell. Du darfst ihn noch vier Rennen fahren.','Testski überzeugt'));}else o.push(entFolge(S,'proto','Der Testski war langsam und geht zurück ins Labor.','Testski enttäuscht'));}
    else if(v.k==='presse'){const ok=rk&&rk<=Math.max(10,Math.round(R.list.length*.25));if(ok)wirk(S,{fan:8});o.push(entFolge(S,'presse',ok?'Antwort auf der Piste gegeben: +8 Fans.':'Die Antwort auf der Piste blieb aus.',ok?'Kritiker verstummen':'Kritik bleibt'));}
    else if(!S.inj){const ko=r()<v.p;if(v.k==='knie'){if(ko)krank(S,'einer Knieverstauchung','Knieverstauchung',3);o.push(entFolge(S,'knie',ko?'Das Knie hat nicht gehalten: drei Wochen Pause.':'Das Knie hat gehalten.',ko?'Knie macht nicht mit':'Glück gehabt'));}
      if(v.k==='fieber'){if(ko)krank(S,'einer Grippe','Grippe',2);o.push(entFolge(S,'fieber',ko?'Aus dem Fieber wurde eine Grippe: zwei Wochen Pause.':'Das Fieber ist überstanden.',ko?'Grippe':'Wieder gesund'));}}}
  return o;}
// Was gerade noch läuft
function entLauf(S){const L=[],w=d=>Math.max(1,Math.ceil((d-S.W.day)/7)),N={service:'Skitechniker',proto:'Testski',hang:'Strecke eingeprägt'};for(const f of S.folg||[]){const n=w(f.d);L.push([f.k==='technik'?'Technik umgestellt':'Gletscherwoche',n===1?'wirkt in einer Woche':`wirkt in ${n} Wochen`]);}
  for(const b of S.buf||[])if(!(b.k==='proto'&&S.vers&&S.vers.k==='proto'))L.push([N[b.k],b.n===1?'noch 1 Rennen':`noch ${b.n} Rennen`]);
  const v=S.vers;if(v)L.push([v.k==='wort'?(v.n===1?'Versprochen: Sieg':`Versprochen: Top ${v.n}`):{knie:'Knie',proto:'Testski',fieber:'Fieber',presse:'Kritik'}[v.k],'entscheidet sich im nächsten Rennen']);
  if(S.plan)L.unshift([{T:'Saisonplan: Technik',S:'Saisonplan: Speed',B:'Saisonplan: breit aufgestellt'}[S.plan],'gilt bis Saisonende']);return L;}
// ---- nach dem Rennen ----
// Noch kein Rennen gefahren: Die Zentrale zeigt dann zuerst das Rennen, die Saisonfrage kommt danach
var neuS=S=>!!S.n1&&!S.duo;
function afterRace(S,R){S.n1=0; // R ist gewertet (commitRace). Liefert Zusammenfassung für die Oberfläche
  const W=S.W,me=ME(S),res=R.final,x=res.find(q=>q.e.id===me.id)||{rk:null,dnf:'DNS'},t=R.tier,rk=x.rk,o={rk,lines:[],up:null};
  if(S.mode!=='career')return o;
  const auf=raceTasks(S,R.ev.tier==null?Object.assign({tier:t},R.ev):R.ev);lgAdd(W,R);o.start=noteStart(S,R,rk);S.res=S.res||{};S.res[R.ev.id]=[rk,x.t,x.t==null?(x.b?'aus2':x.dnf==='nq'?'nq':R.runs===2?'aus1':'aus'):null];
  if(t<4)S.tr.push(R.ev.id);S.fatigue=clamp(S.fatigue+(DISC[R.disc].runs===2?11:9)*(t===2||t===4?.5:1),0,100);S.tstat.n++;
  const pz=rk?Math.round((SHARED.prize[rk-1]||0)*2.4*TIERS[t].pay*(R.ev.major?.6:1)/10)*10:0;let sp=0;if(S.spons){sp+=Math.round((S.spons.fix+(rk===1?S.spons.win:0))*fanF(S)/10)*10;if(S.spons.goal&&rk&&rk<=3){S.spons.c++;if(S.spons.c===S.spons.goal.n){sp+=S.spons.bonus;addNews(S,'Sponsorenziel erfüllt',`${S.spons.n} zahlt den Bonus von ${fmtM(S.spons.bonus)}.`,'goal');}}}
  const br=BRANDS.find(b=>b.id===S.brand),bp=Math.round(br.pay*[60,200,700,900,2600][t])+(rk===1?Math.round(br.win*[200,700,2500,0,14000][t]):0);
  let am=0;o.tasks=auf.map(q=>{const ok=taskDone(q,x,R);if(ok)am+=q.m;return [taskText(q),q.m,ok];});S.money+=pz+sp+bp+am;o.money=[pz,sp,bp,am];S.done=(S.done||0)+o.tasks.filter(q=>q[2]).length;const pts=t===4?(x.p||0):rk?(WCP[rk-1]||0):0;if(t<4&&t!==3)S.tp[t]=(S.tp[t]||0)+pts;o.pts=pts;
  const xp=Math.round(o.tasks.filter(q=>q[2]).length*12+(rk?Math.max(4,34-rk)*(.6+t*.32):6)+(rk===1?30:0)+(R.ev.major&&rk<=3?90:0));const l0=LVL(S.xp);S.xp+=xp;o.xp=xp;if(LVL(S.xp)>l0){o.lvl=LVL(S.xp);S.moral=clamp(S.moral+4,0,100);}
  const g=gainOf(S,R.disc,rk?.55:.3);bump(S,R.disc,g);o.gain=g;
  if(rk&&rk<=3)S.tstat.p++;if(rk===1)S.tstat.w++;
  S.form=clamp(S.form+(rk?clamp((14-rk)*.12,-1,1.5):-1.2),-5,5);S.moral=clamp(S.moral+(rk?clamp((16-rk)*.7,-7,11):-8),0,100);
  if(rk&&t===4)S.best=Math.min(S.best||99,rk);
  tickGoals(S,{rk,p:t===4?x.p||0:0,major:R.ev.major});
  // Verletzungsrisiko nur bei Sturz
  if(x.dnf&&/Sturz/.test(x.dnf)){const r=RNG(R.seed+'inj'),c=COACHES.find(q=>q.id===S.coach),p=(R.disc==='DH'?.5:R.disc==='SG'?.42:.2)*(1-.35*(c.care||0))*(1-stf(S,'phy')*.2)*(S.diff==='leicht'?.5:1);
    if(r()<p){const k=r.pick([['einer Prellung','Prellung',1.5],['einer Handfraktur','Handfraktur',3],['einer Knieverstauchung','Knieverstauchung',5],['einer Schulterverletzung','Schulterverletzung',4],['einem Kreuzbandriss','Kreuzbandriss',22]].slice(0,r()<.13?5:4));S.inj={n:k[0],t:k[1],w:k[2]};o.inj=S.inj;addNews(S,'Verletzt nach Sturz',`${me.n} fällt mit ${k[0]} etwa ${Math.round(k[2])} Wochen aus.`,'med');}}
  raceNews(S,R,x);const up=checkUp(S,R,rk);if(up)o.up=up;checkAch(S,R,x);o.ent=entRace(S,R,x);syncMe(S);S.ap=gapAp(S,nextEvent(S));entNeu(S,x);return o;}
var ART={SL:'den Slalom',GS:'den Riesenslalom',SG:'den Super-G',DH:'die Abfahrt'},IMD={SL:'im Slalom',GS:'im Riesenslalom',SG:'im Super-G',DH:'in der Abfahrt'};
function raceNews(S,R,x){const V0=VENUES[R.vid].n,d=DISC[R.disc].n,w=R.final[0]&&R.final[0].e.a,n=ME(S).n,T=R.tier===4?(R.ev.major?S.W.major.short:'Weltcup'):TIERS[R.tier].n;let t,b;
  if(x.rk===1){t=`Sieg in ${V0}!`;b=`${n} gewinnt ${ART[R.disc]} (${T})${R.final[1]&&R.final[1].t?` mit ${fmtG(R.final[1].t-x.t).slice(1).replace('.',',')} s Vorsprung auf ${R.final[1].e.a.n}`:''}.`;}
  else if(x.rk<=3&&x.rk){t=`Podest in ${V0}`;b=`Platz ${x.rk} für ${n}, nur ${fmtG(x.t-R.final[0].t).slice(1).replace('.',',')} s hinter ${w.n}.`;}
  else if(x.rk){if(x.rk>15&&R.tier===4)return;t=`${V0}: Rang ${x.rk}`;b=`${n} belegt ${IMD[R.disc]} Platz ${x.rk}. Sieger: ${w.n} (${w.nat}).`;}
  else{if(x.dnf==='nq')return;t=`Ausfall in ${V0}`;b=`${x.dnf}: ${n} sieht das Ziel nicht. ${w?`Es gewinnt ${w.n}.`:''}`;}
  addNews(S,t,b,'race');}
function checkUp(S,R,rk){const t=S.tier;if(t===3&&R.ev.q){S.quali++;S.tr.push(R.ev.id);if(rk&&rk<=5){S.tier=4;for(const d of DIDS){const L=Object.values(S.W.ath).filter(a=>a.sx===ME(S).sx&&!a.me&&!a.ret).map(a=>a.wl[d]).sort((a,b)=>b-a);ME(S).wl[d]=Math.max(ME(S).wl[d]||0,Math.round(rankPts(myRating(S,d))*.8),(L[30]||0)+1);} // wie echte Aufsteiger: etwa Startnummer 31
   promote(S);return 4;}addNews(S,'Qualifikation verpasst','Für den Weltcup-Startplatz braucht es einen Rang unter den ersten fünf. In rund drei Wochen gibt es die nächste Chance.','info');return null;}
  if(t<2&&rk&&rk<=3){S.up=(S.up||0)+1;}if(t===2&&rk&&rk<=5)S.up=(S.up||0)+(rk<=3?1:.5);
  const need=UPN[t],pts=UPP[t];if(t<3&&((S.up||0)>=need||(S.tp[t]||0)>=pts)){if(S.upY===S.W.year&&!R.end)return null; // höchstens ein Aufstieg je Winter, der nächste zum Saisonende
    S.upY=S.W.year;S.up=0;S.tier=t+1;if(S.tier===3)S.qd=['SL','GS'].reduce((a,b)=>myRating(S,b)>myRating(S,a)?b:a);promote(S);return S.tier;}return null;}
function promote(S){const T=TIERS[S.tier];addNews(S,`Aufstieg: ${T.long}`,S.tier===3?'Eine starke Saison im Europacup: Jetzt geht es um einen festen Weltcup-Startplatz. Rang fünf oder besser genügt.':S.tier===4?`${ME(S).n} ist im Weltcup angekommen.`:`Ab sofort startest du bei: ${T.long}.`,'up');S.money+=[0,1500,5000,8000,25000][S.tier];makeOffers(S);setGoals(S);}
// ---- Saisonende ----
function finishSeason(S){const o=finA(S);return finB(S,o,endSeason(S.W));}
// Abrechnung vor und nach dem Jahreswechsel der Welt, zu zweit einmal je Spieler
function finA(S){const W=S.W,me=ME(S),sx=me.sx;advanceTo(W,220);const o={y:W.year,tier:S.tier};
  const st=standings(W,sx,'O'),i=st.findIndex(x=>x.a===me);o.ov=i>=0?i+1:null;o.pts=i>=0?st[i].p:0;o.gl=DIDS.filter(d=>{const s=standings(W,sx,d);return s[0]&&s[0].a===me;});o.wins=me.st.w;o.top=st.slice(0,3).map(x=>[x.a.n,x.a.nat,x.p]);
  if(S.mode==='career'){for(const g of S.goals)if(!g.done){if(g.k==='ov'&&o.ov&&o.ov<=g.n||g.k==='globe'&&o.gl.length>=g.n){g.done=1;S.money+=g.r;S.xp+=80;}}
    o.goals=S.goals.map(g=>[goalText(g),g.done]);S.hist.unshift({y:W.year,tier:S.tier,ov:o.ov,p:o.pts,n:S.tstat.n,w:S.tstat.w,pd:S.tstat.p,gl:o.gl.slice(),tp:S.tp[S.tier]||0});}
  if(S.mode==='career'&&S.tier===4){if(o.gl.length)unlock(S,'glob');if(o.ov===1)unlock(S,'big');if(me.st.ov+(o.ov===1?1:0)>=5)unlock(S,'big5');}
  if(S.mode==='career'&&S.tier<3&&S.tstat.n){const L=tierTable(S),i=L.findIndex(q=>q.a===me);o.tt=[i+1,L.length];if(i===0){const m=[1000,3000,12000][S.tier];S.money+=m;addNews(S,'Gesamtsieg: '+TIERS[S.tier].n,`${me.n} gewinnt die Gesamtwertung. Prämie: ${fmtM(m)}.`,'up');}}
  if(S.mode==='career'&&S.tier<3)o.up=checkUp(S,{end:1,ev:{}},null)||undefined;
  return o;}
function finB(S,o,E){const W=S.W,me=ME(S);o.H=E.H;o.ret=E.retired.map(a=>[a.n,a.nat,a.st.w]);
  if(S.mode==='career'){if(o.ov===1){addNews(S,'Gesamtweltcup gewonnen!','Die große Kristallkugel gehört dir.','up');}
    if(S.tier===4&&!S.duo&&o.pts<25&&S.hist[0].n>=5){S.tier=2;S.up=1;addNews(S,'Zurück in den Europacup','Zu wenige Weltcuppunkte: Der Verband setzt dich vorerst im Europacup ein.','info');o.down=1;}
    // Ganz oben zu bleiben kostet Training: Werte über 88 lassen über den Jahreswechsel etwas nach, je höher, desto mehr. Alle vier Disziplinen auf Höchstniveau zu halten, gelingt deshalb kaum
    {let hoch=0;const ab=x=>{if(x<=88)return x;hoch=Math.max(hoch,x);return Math.round((x-(x-88)*NACH*(bas(S,'hoehe')?.5:1))*100)/100;};for(const k in S.at)S.at[k]=ab(S.at[k]);for(const d of DIDS)me.r[d]=ab(me.r[d]);if(hoch>90&&!S.nl){S.nl=1;addNews(S,'Oben bleiben ist Arbeit','Über die Saisonpause geht vom Spitzenniveau etwas verloren. Im Sommertraining holst du es zurück. Entscheide, welche Disziplinen dir wichtig sind.','info');}}
    const age=ageOf(me,W.year);if(age>30){const f=(age-30)*.35;for(const k in S.at)S.at[k]=Math.round(Math.max(40,S.at[k]-f*(k==='fit'||k==='air'?1.3:.7))*100)/100;for(const d of DIDS)me.r[d]=Math.max(40,me.r[d]-f*.6);}
    const c=COACHES.find(x=>x.id===S.coach);if(c.cost){if(S.money>=c.cost)S.money-=c.cost;else{S.coach='c0';addNews(S,'Trainerwechsel',`${c.n} ist nicht mehr bezahlbar.`,'info');}}
    for(const r of STAB){const l=stf(S,r.id);if(!l)continue;if(S.money>=r.c[l-1])S.money-=r.c[l-1];else{S.stab[r.id]=0;addNews(S,'Stab verkleinert',`Für das Gehalt fehlt das Geld: ${r.n} verlässt das Team.`,'info');}}
    S.tr=[];S.skip=[];S.res={};S.tp={};S.tstat={n:0,p:0,w:0};S.fatigue=0;S.form=0;S.inj=S.inj&&S.inj.w>26?Object.assign(S.inj,{w:S.inj.w-26}):null;S.spons=null;S.quali=S.tier===3?0:S.quali;makeOffers(S);setGoals(S);S.summer=8;S.folg=[];S.buf=[];S.vers=null;S.ent=null;S.entS=null;S.plan=null;S.ap=0;if(age>=34)o.old=age;}
  else{S.tr=[];S.skip=[];}
  syncMe(S);return o;}
function summerTrain(S,k){if(!S.summer)return 0;S.summer--;const g=gainOf(S,k,1.25);bump(S,k,g);syncMe(S);if(!S.summer){S.ap=gapAp(S,nextEvent(S));entPlan(S);}return g;}
function retire(S){const W=S.W,me=ME(S);me.ret=W.year;const s=hofScore(me.st);hofAdd(W,me);S.retired={y:W.year,s,rank:legendRank(s)};addNews(S,'Karriereende',`${me.n} beendet die Karriere. Status: ${S.retired.rank}.`,'up');return S.retired;}
function legendRank(s){return s>=2600?'Unsterbliche Legende':s>=1200?'Legende des Skisports':s>=500?'Weltklasse':s>=160?'Weltcup-Größe':s>=20?'Weltcupfahrer':'Rennläufer';}
// ---- Erfolge ----
var ACH=[['first','Erster Sieg','Gewinne ein Rennen in der Karriere',800],['fis','FIS-Fahrer','Steige zu den FIS-Rennen auf',500],['ec','Europacup','Steige in den Europacup auf',1500],['wc','Im Weltcup','Erreiche den Weltcup',5000],['wcp','Punkteränge','Fahre im Weltcup unter die Top 30',2500],['wcpod','Weltcup-Podest','Stehe im Weltcup auf dem Podest',9000],['wcwin','Weltcupsieger','Gewinne ein Weltcuprennen (schaltet den Goldhelm frei)',20000],['kitz','Streif-Sieger','Gewinne die Abfahrt in Kitzbühel',40000,'M'],['lau','Lauberhorn-Sieger','Gewinne die Abfahrt in Wengen',40000,'M'],['tof','Tofana-Siegerin','Gewinne die Abfahrt in Cortina d’Ampezzo',40000,'W'],['kan','Kandahar-Siegerin','Gewinne die Abfahrt in Garmisch-Partenkirchen',40000,'W'],['ren','Rentier aus Levi','Gewinne den Slalom in Levi, der Sieger bekommt dort ein Rentier',15000],['all4','Allrounder','Weltcup-Podest in allen vier Disziplinen',60000],['glob','Kleine Kugel','Gewinne eine Disziplinenwertung',50000],['big','Große Kristallkugel','Gewinne den Gesamtweltcup',120000],['wmg','Weltmeister','Gold bei einer WM',60000],['olg','Olympiasieger','Gold bei Olympischen Winterspielen',100000],['rec','Streckenrekord','Stelle einen Streckenrekord auf',5000],['ten','Zehn Siege','Zehn Weltcupsiege',40000],['w50','Fünfzig Siege','Fünfzig Weltcupsiege',150000],['rek','Rekordsieger','Mehr Weltcupsiege als jeder andere in der Geschichte',300000],['big5','Fünf große Kugeln','Gewinne fünfmal den Gesamtweltcup',300000],['gold5','Goldsammler','Fünf Goldmedaillen bei WM und Olympia',250000],['v140','140 km/h','Erreiche in einem Rennen 140 km/h',3000],['perf','Rhythmusgefühl','20 perfekte Entlastungen in einem Lauf',2000]];
function unlock(S,k){if(S.ach[k])return;S.ach[k]=S.W.year;const a=ACH.find(x=>x[0]===k);S.money+=a[3];S.xp+=40;(S.toast=S.toast||[]).push([a[1],a[2],a[3]]);if(k==='wcwin'&&!S.owned.includes('helm3'))S.owned.push('helm3');}
// Erfolge, die es für diesen Athleten gibt: Damen fahren nicht in Kitzbühel und Wengen, dafür in Cortina und Garmisch
var achL=S=>ACH.filter(a=>!a[4]||a[4]===(S?ME(S).sx:'M'));
function checkAch(S,R,x){const rk=x.rk,t=R.tier,z=ME(S).st;if(z.gl)unlock(S,'glob');if(z.ov)unlock(S,'big');if(z.w>=50){unlock(S,'w50');if(!S.ach.rek&&z.w>Math.max(0,...Object.values(S.W.ath).filter(a=>a.sx===ME(S).sx&&a!==ME(S)).map(a=>a.st.w),...S.W.hof.filter(h=>h.sx===ME(S).sx&&!h.me).map(h=>h.w)))unlock(S,'rek');}if(z.ol[0]+z.wm[0]>=5)unlock(S,'gold5');if(rk===1)unlock(S,'first');if(S.tier>=1)unlock(S,'fis');if(S.tier>=2)unlock(S,'ec');if(S.tier>=4)unlock(S,'wc');
  if(t===4&&rk){if(x.p)unlock(S,'wcp');if(rk<=3){unlock(S,'wcpod');S.pd=S.pd||{};S.pd[R.disc]=1;if(DIDS.every(d=>S.pd[d]))unlock(S,'all4');}if(rk===1){unlock(S,'wcwin');if(!R.ev.major&&R.disc==='SL'&&R.vid==='levi')unlock(S,'ren');if(!R.ev.major&&R.disc==='DH'&&R.vid==='kitz')unlock(S,'kitz');if(!R.ev.major&&R.disc==='DH'&&R.vid==='wengen')unlock(S,'lau');if(ME(S).sx==='W'&&!R.ev.major&&R.disc==='DH'){if(R.vid==='cortina')unlock(S,'tof');if(R.vid==='garmisch')unlock(S,'kan');}if(R.ev.major==='WM')unlock(S,'wmg');if(R.ev.major==='OL')unlock(S,'olg');}if(ME(S).st.w>=10)unlock(S,'ten');}
  if(R.newRec&&rk===1)unlock(S,'rec');for(const r of [x.a,x.b])if(r){if(r.vmax>=140)unlock(S,'v140');if(r.perfect>=20)unlock(S,'perf');}}
// ---- Saisonmodus: mit einem beliebigen Athleten die Weltcupsaison fahren ----
function newSeasonMode(o){const W=newWorld('s'+(o.seed||Date.now()));let id=o.id;if(o.custom){const a=customAth(o.custom);W.ath[a.id]=a;for(const d of DIDS)a.wl[d]=Math.round(rankPts(a.r[d]));id=a.id;}W.ath[id].me=1;W.seasonMe=id;
  return {v:1,mode:'season',cid:'s'+(o.seed||Date.now()),W,diff:o.diff||'mittel',news:[],goals:[],riv:[],skip:[],tr:[],ach:{},tier:4,money:0,gear:Object.assign({},DEFAULT_GEAR),owned:Object.values(DEFAULT_GEAR),hist:[],tstat:{n:0,p:0,w:0}};}
function customAth(c){return mkAth('c'+c.id,c.n,c.nat,c.sx,c.b||2000,DIDS.map(d=>c.r[d]),{src:'C',con:c.con||75,sty:c.sty||.6,pot:Math.min(99,Math.max(...DIDS.map(d=>c.r[d]))+3),look:c.look||{},wl:{SL:0,GS:0,SG:0,DH:0}});}
// Rennen simulieren lassen statt selbst fahren
function autoMyRun(S,R,run,pos){const e=R.list.find(x=>x.id===ME(S).id),C=raceCourse(R,run);return kiRun(simRun(C,S.mode==='career'?myPerf(S,R.disc,{raw:1}):aiPerf(e.a,R.disc,{r:RNG(R.seed+'me'+run)}).perf,S.mode==='career'?myBot(S,R.disc):aiPerf(e.a,R.disc,{r:RNG(R.seed+'mb'+run)}).bot,R.cond,R.seed+'|me|'+run,{wear:Math.min(1,pos/45)}),R.ki);}
if(typeof module!=='undefined')Object.assign(globalThis,{STAB,BASIS,stf,bas,stabLk,stabSet,basisBuy,ATTR,DW,COACHES,BRANDS,CAMPS,LVL,lvlXp,DIFFS,RBMAX,applyDiff,newCareer,ME,myRating,myPerf,myBot,mySchedule,nextEvent,upcoming,travelTo,train,rest,media,camp,makeOffers,takeSponsor,ENT,entPlan,entNeu,entWahl,entOpt,entLauf,afterRace,finishSeason,summerTrain,retire,legendRank,ACH,newSeasonMode,autoMyRun,setGoals,goalText,addNews,customAth,gapAp,eligible,startVal,lgBook,lgCal,lgAdd,lgMissing,lgSim,lgTable,tierMissing,tierSim,tierTable,promo,raceTasks,taskText,taskDone,autoPlan,planPick,afterRace,syncMe,bump,gainOf,unlock});
