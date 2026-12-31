'use strict';
// ===== 2-Spieler-Karriere: zwei eigene Athleten im selben Weltcup, abwechselnd am selben Gerät =====
// Die Welt (Kalender, Gegner, Wertungen) ist gemeinsam: DBX.duo.W. Jeder Spieler hat seinen eigenen Karrierestand in DBX.duo.S[0|1].
// Solange die 2-Spieler-Karriere offen ist, liegt der Stand des aktiven Spielers in DBX.career, damit alle Karriereseiten unverändert funktionieren.
// Die eigene Einzelkarriere wartet so lange in DUS und kommt auf der Startseite zurück.
var DUA=false,DUS=null,DUN=null;
var duoIdx=()=>DBX.duo.S.indexOf(DBX.career),duoVor=s=>esc(ME(s).n.split(' ')[0]);
function duoIn(i){const D=DBX.duo;if(!DUA){DUS=DBX.career;DUA=true;}D.act=i;DBX.career=D.S[i];HUB.pv=null;}
function duoOut(){if(!DUA)return;DUA=false;DBX.career=DUS;DUS=null;HUB.pv=null;}
var duoCol=i=>i?'#0a55d6':'#e4002b';
// ---- Termine: das nächste Rennen, an dem mindestens einer teilnimmt ----
function duoFit(S,e){return !S.inj||S.inj.w<=(e.day-S.W.day)/7+.9;}
function duoTeil(S,e){return !S.skip.includes(e.id)&&eligible(S,e)&&duoFit(S,e);}
function duoNext(){const D=DBX.duo,W=D.W,sx=ME(D.S[0]).sx;for(const q of W.cal[sx]){if(q.day<W.day||W.ev[q.id])continue;const e=Object.assign({tier:4},q);if(D.S.some(s=>duoTeil(s,e)))return e;}return null;}
// ---- Neue Karriere: erst Spieler 1, dann Spieler 2 im Editor. Beide beginnen im Weltcup und steigen nicht ab ----
SCR.duneu=()=>page('2-Spieler-Karriere',`<div class="slim"><p>Zwei Athleten, ein Weltcup: Ihr fahrt dieselben Rennen und gebt das Handy weiter. Jeder hat sein eigenes Training, Geld, Material und Team.</p>${netAvail()?'<p>Es geht auch auf zwei Handys: In der Karriere auf „Online verbinden“ tippen, dann fahrt ihr gleichzeitig.</p>':''}<section><div class="row"><span class="g"><b>Start direkt im Weltcup</b><small>Beide sind von Anfang an gut genug und steigen nicht ab.</small></span></div><div class="row"><span class="g"><b>Rennen nacheinander</b><small>Gefahren wird nach Startnummer, auf derselben Strecke und gegen dieselben Gegner.</small></span></div><div class="row"><span class="g"><b>Duell</b><small>Das Spiel zählt mit, wer wie oft vorne war.</small></span></div></section><p class="mut">Ihr fahrt im selben Rennen, deshalb beide bei den Herren oder beide bei den Damen. Deine Einzelkarriere bleibt daneben erhalten.</p></div>`,{foot:btn('Spieler 1 anlegen','duNew')+(netAvail()?btn('Mit Code beitreten','go:netj','sec'):'')});
function duoGo(n){NEWC.n=n;if(NEWC.duo===1){DUN=NEWC;const c=newDraft();c.duo=2;c.n=n==='Spieler 2'?'Spieler 1':'Spieler 2';c.sx=DUN.sx;c.nat=DUN.nat;c.bib=11;Object.assign(c.look,{c1:'#0a55d6',helm:'#0a55d6',h:c.sx==='W'?168:180});NEWC=c;CE.t='per';UI.stack=[['home'],['duneu']];draw('create');toast('Jetzt Spieler 2',`${n} ist fertig.`);return;}
  if(!DUN){NEWC=newDraft();return home();}if(NEWC.n===DUN.n){CE.t='per';draw('create');toast('Name schon vergeben','Wählt zwei verschiedene Namen.');return;}
  duoStart(DUN,NEWC);DUN=null;NEWC=newDraft();CE.t='per';CT='over';UI.stack=[['home']];duoIn(0);save('duo');draw('career');}
function duoStart(c1,c2){const sd=Date.now()%1e9,mk=(c,k)=>newCareer(JSON.parse(JSON.stringify(Object.assign({},c,{start:startAt(c),seed:sd+k})))),A=[mk(c1,0),mk(c2,1)],W=A[0].W,b=A[1].W.ath.P;b.id='P2';W.ath.P2=b;A[1].W=W;A[0].mid='P';A[1].mid='P2';
  for(const S of A){const a=ME(S);S.duo=1;S.tier=4;a.b-=3;for(const k in S.at)S.at[k]=clamp(S.at[k]+28,0,86);for(const d of DIDS)a.r[d]=clamp(a.r[d]+29,0,86);S.money=25000;S.xp=lvlXp(6);S.ach={fis:W.year,ec:W.year,wc:W.year};S.offers=[];S.news=[];S.goals=[];S.ent=null;S.entL=undefined;S.entS=null;
    for(const d of DIDS){const L=Object.values(W.ath).filter(x=>x.sx===a.sx&&!x.me&&!x.ret).map(x=>x.wl[d]).sort((x,y)=>y-x);a.wl[d]=Math.max(Math.round(rankPts(myRating(S,d))*.8),(L[30]||0)+1);}
    syncMe(S);}
  A.forEach((S,i)=>addNews(S,'Zu zweit im Weltcup',`${ME(S).n} und ${ME(A[1-i]).n} starten gemeinsam in die Saison ${seasonName(W.year)}.`,'start'));
  DBX.duo={v:1,W,S:A,act:0,vs:[0,0],vj:[0,0],log:[]};for(const S of A){setGoals(S);makeOffers(S);S.ap=3;entPlan(S);}return DBX.duo;}
// ---- Anzeige in der Karriere ----
function duoBar(S){if(!S||!S.duo)return '';const D=DBX.duo;return `<div class="dub">${D.S.map((s,i)=>`<button class="${s===S?'on':''}" style="--c:${duoCol(i)}" data-a="duW:${i}">${flagSvg(ME(s).nat)}<span><b>${esc(ME(s).n)}</b><small>${s.summer?`Sommer: noch ${s.summer}`:s.inj?'Verletzt':s.ap?`${s.ap===1?'1 Aktion':s.ap+' Aktionen'} frei`:'Bereit'}</small></span></button>`).join('')}</div>`;}
function duoCard(){const D=DBX.duo,W=D.W,sx=ME(D.S[0]).sx,st=standings(W,sx,'O'),rk=s=>{const i=st.findIndex(x=>x.a===ME(s));return i<0?null:[i+1,st[i].p];};
  return `<section class="crd duc"><h2>Duell</h2><div class="dus">${D.S.map((s,i)=>`<div style="--c:${duoCol(i)}"><b>${D.vj[i]}</b><span>${duoVor(s)}</span><small>${(q=>q?`Weltcup: ${q[0]}. mit ${q[1]} Punkten`:'Noch keine Punkte')(rk(s))}</small></div>`).join('<i>:</i>')}</div><p class="mut">Gezählt wird, wer im Rennen vorne liegt. Insgesamt steht es ${D.vs[0]} : ${D.vs[1]}.</p>${D.log.slice(0,3).map(l=>`<div class="row"><span class="g"><b>${VENUES[l[0]].n}</b><small>${DISC[l[1]].n}</small></span><span class="v">${[2,3].map(k=>l[k]?l[k]+'.':'–').join(' : ')}</span></div>`).join('')}</section>`;}
// Wer am nächsten Rennen teilnimmt, dazu Aussetzen je Spieler
function duoHin(S,e){const D=DBX.duo;return `<div class="duh">${D.S.map((s,i)=>{const sk=s.skip.includes(e.id),el=eligible(s,e),fit=duoFit(s,e);return `<span style="--c:${duoCol(i)}"><b>${duoVor(s)}</b> ${!el?'nicht qualifiziert':!fit?`verletzt, noch ${Math.max(1,Math.ceil(s.inj.w))} Wochen`:sk?'setzt aus':'fährt mit'}</span>`;}).join('')}${eligible(S,e)&&duoFit(S,e)?`<button class="lnk" data-a="duSk">${S.skip.includes(e.id)?`${duoVor(S)} fährt doch mit`:`${duoVor(S)} setzt aus und erholt sich`}</button>`:''}</div>`;}
// Hinweis über der Rennbesprechung: wer jetzt dran ist
function duoBand(F){if(F.net)return `<div class="dut" style="--c:${duoCol(DBX.duo.S.indexOf(F.S))}">${flagSvg(F.me.nat)}<span><b>${esc(F.me.n)}</b><small>${F.P0.length>1?`${netEr()} fährt gleichzeitig auf dem anderen Handy.`:`${netEr()} ist in diesem Rennen nicht dabei.`}</small></span></div>`;const R=F.R,res=R.run===2?R.r2:R.r1,o=F.P.find(p=>p!==F.cur),da=o&&!res[o.id]&&(R.run!==2||order2(R).some(e=>e.id===o.id)),L=[F.last&&F.last!==F.cur?'Gebt das Handy weiter.':'',!o?'Der andere Spieler ist in diesem Rennen nicht dabei.':da?`Danach fährt ${duoVor(o.S)}.`:''].filter(Boolean).join(' ');return `<div class="dut" style="--c:${duoCol(DBX.duo.S.indexOf(F.S))}">${flagSvg(F.me.nat)}<span><b>${esc(F.me.n)} ist dran</b>${L?`<small>${L}</small>`:''}</span></div>`;}
// Aufgezeichnete Fahrt eines Spielers, falls er selbst gefahren ist
function duoSpur(id){const F=FL,p=(F.P0||F.P).find(p=>p.id===id);return p?F.cur===p&&F.trace||p.spur||null:null;}
var duoLook=id=>lookOf(DBX.duo.S.find(s=>ME(s).id===id));
// ---- Rennen ----
async function duoRace(){const D=DBX.duo,W=D.W,su=D.S.findIndex(s=>s.summer);if(su>=0){duoIn(su);draw('career');toast(`${ME(D.S[su]).n} ist dran`,'Erst das Sommertraining beenden.');return;}
  for(const S of D.S)if(S.ent){const q=entDef(S);entWahl(S,q.o.length-1,1);if(q.k!=='plan'&&S.ent==null)S.ent=null;}
  const e=duoNext();if(!e){draw('career');return;}mark();const d0=W.day;
  await busy('Anreise nach '+VENUES[e.v].n,async()=>{const keep=new Set([e.id]);await advAsync(W,e.day-1,keep);const R=advanceTo(W,e.day,keep),days=Math.max(0,e.day-d0);for(const S of D.S)travelTo(S,e,{days,R});});
  for(const S of D.S)if(S.inj&&S.inj.w<.9)S.inj=null;
  const P=D.S.filter(s=>duoTeil(s,e)&&!s.inj).map(S=>({S,k:D.S.indexOf(S),id:ME(S).id}));if(!P.length){NET.ph='hub';NET.ep++;save('duo');if(netOn())netSend('stop');return ret(1);}
  const sx=ME(P[0].S).sx,R=createRace(W,e,sx,{tier:4,me:P.map(p=>ME(p.S))});R.me=null;R.ki=kiF(kiL(R.disc),R.disc);R.majorName=W.major.n;
  FL={kind:'duo',W,R,P,hum:P.map(p=>p.id),P0:P,after:duoEnd};P.sort((a,b)=>R.list.findIndex(x=>x.id===a.id)-R.list.findIndex(x=>x.id===b.id));duoSet(P[0]);
  if(netOn()){FL.net=1;const F=FL,ich=P.find(p=>p.k===0);duoSet(ich||P[0]);await busy('Konkurrenz ist auf der Strecke',()=>simField(F,1));await netSync(1);netSend('race',netRace());if(e.major&&D.mjI!==W.year&&ich){D.mjI=W.year;ich.S.mjI=0;return mjOpen(ich.S,e);}return duoTurn(1);}
  if(e.major&&D.mjI!==W.year){D.mjI=W.year;for(const S of D.S)S.mjI=0;return mjOpen(P[0].S,e);}duoTurn(1);}
// Alle Angaben des Rennablaufs auf einen Spieler stellen
function duoSet(p){const F=FL,R=F.R,S=p.S;if(F.cur){F.cur.set=F.set;if(F.trace)F.cur.spur=F.trace;}F.cur=p;F.set=p.set;F.setMsg='';F.S=S;DBX.career=S;DBX.duo.act=DBX.duo.S.indexOf(S);F.me=ME(S);F.look=lookOf(S);F.diff=S.diff;F.perf=()=>myPerf(S,R.disc);F.auto=(run,pos)=>autoMyRun(S,R,run,pos);const g=gearFx(S.gear,S.owned,R.disc);F.ski=g.ski;F.vis=g.vis;F.brand=S.brand;F.trace=null;F.sh1=0;}
// Der nächste Spieler, der in diesem Durchgang noch fahren muss. Vor dem 1. Lauf die Besprechung, vor dem 2. Lauf eine kurze Übergabe
function duoTurn(run){const F=FL,R=F.R;R.run=run;const L=run===1?R.list:order2(R),res=run===1?R.r1:R.r2,i=L.findIndex(x=>F.hum.includes(x.id)&&!res[x.id]&&(!F.net||F.P0.find(p=>p.id===x.id).k===netIch()));if(i<0&&F.net)return netNext(run);if(i<0)return run===1&&R.runs===2?duoTurn(2):duoSimRest();
  F.last=F.dran||null;NET.lv=null;duoSet(F.P.find(p=>p.id===L[i].id));F.dran=F.cur;if(run===1){briefing();if(F.net||F.hum.some(h=>R.r1[h])){F.brief=0;$('#app [data-a=back]').remove();}return;}
  UI.cur='race';F.brief=0;$('#race').hidden=true;const t=R.r1[F.me.id].time,b=Math.min(...Object.values(R.r1).filter(x=>x.time!=null).map(x=>x.time)),k=1+Object.values(R.r1).filter(x=>x.time!=null&&x.time<t).length;
  over(`<div class="board"><div class="hd ${hdCls(R)}"><b>${VENUES[R.vid].n}</b><span>2. Durchgang</span></div><div class="bd ana" style="text-align:center">${duoBand(F)}<p style="font-weight:600;font-size:20px;margin:12px 0 4px">Rang ${k} nach dem 1. Lauf</p><p class="tip">${k===1?`Führung mit ${fmtT(t)}`:`${fmtG(r2(t-b))} s hinter der Spitze`}. Startplatz ${i+1} von ${L.length}.</p></div></div><div class="acts">${btn('2. Durchgang fahren','duR2')}${btn('Simulieren','duS2','sec')}</div>`);}
// Nur diesen Lauf dieses Spielers simulieren
async function duoSim(run){const F=FL,R=F.R;F.brief=0;let L,i;await busy('Rennen läuft',async()=>{L=await simField(F,run);i=L.findIndex(e=>e.id===F.me.id);const z=run===1?R.r1:R.r2;if(!z[F.me.id])z[F.me.id]=F.auto(run,i);if(F.net)netFertig(run,z[F.me.id]);});F.trace=null;UI.cur='race';boardStage(run,L,i);}
// Alles, was noch offen ist
async function duoSimRest(){const F=FL,R=F.R;F.brief=0;const offen=r=>F.P.filter(p=>!(r===1?R.r1:R.r2)[p.id]);
  await busy('Rennen läuft',async()=>{for(let r=1;r<=R.runs;r++){R.run=r;const L=await simField(F,r),z=r===1?R.r1:R.r2;for(const p of offen(r)){const i=L.findIndex(e=>e.id===p.id);if(i>=0){duoSet(p);z[p.id]=F.auto(r,i);}}}});finalBoard();}
// ---- nach dem Rennen: jeder Spieler bekommt seine eigene Abrechnung ----
function duoAfter(F,R){const D=DBX.duo;for(const p of F.P){p.sum=afterRace(p.S,R);p.mi=R.final.find(x=>x.e.id===p.id);}
  for(const S of D.S)if(!F.P.some(p=>p.S===S)){if(S.skip.includes(R.ev.id))S.fatigue=clamp(S.fatigue-8,0,100);S.ap=gapAp(S,nextEvent(S));}
  if(F.P.length===2){const r=D.S.map(s=>(R.final.find(x=>x.e.id===ME(s).id)||{}).rk||null);if(r[0]!==r[1]){const w=(r[0]||999)<(r[1]||999)?0:1;D.vs[w]++;D.vj[w]++;}D.log.unshift([R.vid,R.disc,r[0],r[1]]);D.log.length=Math.min(D.log.length,12);}
  const g=F.P.find(p=>p.k===1);if(F.net){F.P=F.P.filter(p=>p.k===0);}F.si=0;if(!F.net)NET.ep++;if(F.P.length)duoSet(F.P[0]);save('duo');if(F.net){NET.ph='hub';netSync(1);netSend('end',{r1:Object.fromEntries(F.hum.map(h=>[h,netE(R.r1[h])])),r2:Object.fromEntries(F.hum.filter(h=>R.r2[h]).map(h=>[h,netE(R.r2[h])])),sum:g?g.sum:null,rec:R.newRec?1:0});}return F.P.length?F.P[0].sum:null;}
// Gast: die eigene Abrechnung kommt vom Gastgeber
function netSum(F){F.fertig=1;F.P=F.P.filter(p=>p.k===1);F.si=0;if(F.P.length)duoSet(F.P[0]);return F.P.length?F.sumG:null;}
function duoSumNext(F){if(++F.si>=F.P.length)return false;const p=F.P[F.si];duoSet(p);F.sum=p.sum;F.mi=p.mi;sumPage();return true;}
function duoEnd(){const D=DBX.duo;FL=null;duoIn(NET.room?netIch():0);save('duo');CT='over';UI.stack=[['home']];draw('career');}
// Beide verletzt: eine Woche weiter
function duoPause(){const D=DBX.duo,W=D.W,d0=W.day,d=Math.min(d0+7,200),R=advanceTo(W,d);for(const S of D.S){travelTo(S,{id:'inj'+d,day:d,tier:0},{days:d-d0,R});}for(const S of D.S)S.ap=gapAp(S,nextEvent(S));NET.ep++;save('duo');UI.redraw();}
// ---- Saisonende ----
async function duoSeasonEnd(){const D=DBX.duo,W=D.W;await busy('Restliche Rennen werden gefahren',()=>advAsync(W,220));const O=D.S.map(finA),E=endSeason(W);D.S.forEach((S,i)=>finB(S,O[i],E));const vj=D.vj;D.vj=[0,0];D.log=[];duoIn(0);NET.ep++;save('duo');if(netOn()){NET.ph='hub';await netSync(1);netSend('season',{O,H:E.H,vj});}duoSeasonPage(O,E.H,vj);}
function duoSeasonPage(O,H,vj){const D=DBX.duo;UI.stack=[['home']];UI.cur='x';setLive(null);FL=null;
  const sx=ME(D.S[0]).sx,nm=D.S.map(s=>ME(s).n),w=k=>H[sx][k].map((x,i)=>`<tr class="${nm.includes(x[0])?'me':''}"><td class="k">${i+1}</td><td>${flagSvg(x[1])}${esc(x[0])}</td><td class="r">${x[2]}</td></tr>`).join(''),win=vj[0]===vj[1]?-1:vj[0]>vj[1]?0:1;
  $('#app').innerHTML=page('Saison '+seasonName(O[0].y),`<div class="hero"><div class="wrap"><div><h2>${win<0?'Das Duell endet unentschieden':`${duoVor(D.S[win])} gewinnt das Duell`}</h2><div>${vj[0]} : ${vj[1]}</div></div></div></div><div class="two">${D.S.map((S,i)=>{const o=O[i];return `<section class="duo1" style="--c:${duoCol(i)}"><h2>${esc(nm[i])}</h2><div class="kv"><div><b>${o.ov?o.ov+'.':'–'}</b><small>Gesamtweltcup</small></div><div><b>${o.pts}</b><small>Punkte</small></div><div><b>${S.hist[0].w}</b><small>Siege</small></div><div><b>${S.hist[0].pd}</b><small>Podestplätze</small></div></div>${o.gl.length?`<p class="good">Kleine Kristallkugel: ${o.gl.map(d=>DISC[d].n).join(', ')}</p>`:''}${o.goals.map(g=>`<div class="row"><span class="g"><b>${g[0]}</b></span><span class="v ${g[1]?'good':'bad'}">${g[1]?'Erreicht':'Verfehlt'}</span></div>`).join('')}</section>`;}).join('')}</div>
   <div class="grid"><section><h2>Gesamtweltcup ${SEX[sx]}</h2><table>${w('O')}</table></section>${DIDS.map(d=>`<section><h2>${DISC[d].n}</h2><table>${w(d)}</table></section>`).join('')}</div>`,{foot:btn('Ins Sommertraining','go:career')});sfx.cheer();}
// Sommertraining: ist einer fertig, kommt der andere dran
function duoSummer(){if(NET.room)return;const D=DBX.duo,i=D.S.findIndex(s=>s.summer);if(i>=0){duoIn(i);toast(`${ME(D.S[i]).n} ist dran`,'Gebt das Handy weiter.');}else duoIn(0);}
async function duoQuit(){if(netGast())return ACT.nlX();if(!await ask('2-Spieler-Karriere beenden?','Der gemeinsame Spielstand wird endgültig gelöscht.','Beenden'))return;await netStop();duoOut();wipe('duo');home();}
Object.assign(ACT,{duGo:()=>{if(!DBX.duo)return go('duneu');duoIn(NET.room?netIch():DBX.duo.act||0);CT='over';go('career');netWieder();},duNew:()=>{NEWC=newDraft();NEWC.duo=1;NEWC.n='Spieler 1';CE.t='per';go('create');},duW:v=>{if(NET.room&&+v!==netIch()){toast(`${netEr()} spielt auf dem anderen Handy`,netOn()?'':'Gerade nicht verbunden');if(netOn()||netGast())return;}duoIn(+v);save('duo');UI.redraw();},
  duSk:()=>{const S=DBX.career,e=nextEvent(S);if(!e)return;const i=S.skip.indexOf(e.id);if(i<0)S.skip.push(e.id);else S.skip.splice(i,1);save('duo');UI.redraw();},duR2:()=>startRun(2),duS2:()=>duoSim(2)});
