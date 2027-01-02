'use strict';
// ===== Weltcup-Welt: Athleten, Startlisten, Rennsimulation, Wertungen, Saisonwechsel, Historie =====
var WCP=SHARED.wcPoints, SEASON_START_DAY=0;
var DAYM=[31,30,31,31,28,31,30];// Okt … Apr
function dayOf(d){const [t,m]=d.split('.').map(Number),k=m>=10?m-10:m+2;let s=0;for(let i=0;i<k;i++)s+=DAYM[i];return s+t-1;}
function dateOf(day){let k=0;while(k<6&&day>=DAYM[k]){day-=DAYM[k];k++;}return [day+1,(k+9)%12+1];}
function dateStr(day,y){const [t,m]=dateOf(day);return String(t).padStart(2,'0')+'.'+String(m).padStart(2,'0')+'.'+(m>=10?y-1:y);}
var seasonName=y=>(y-1)+'/'+String(y%100).padStart(2,'0');
var ageOf=(a,y)=>y-1-a.b;
function mkAth(id,n,nat,sx,b,r,o){return Object.assign({id,n,nat,sx,b,r:{SL:r[0],GS:r[1],SG:r[2],DH:r[3]},pot:0,sty:.5,con:70,form:0,conf:50,inj:0,src:'A',st:{w:0,p:0,t10:0,pt:0,n:0,gl:0,ov:0,ol:[0,0,0],wm:[0,0,0],km:[0,0,0]}},o||{});}
function bestR(a){return Math.max(a.r.SL,a.r.GS,a.r.SG,a.r.DH);}
function bestD(a){return DIDS.reduce((x,d)=>a.r[d]>a.r[x]?d:x,'SL');}
function genName(sx,nat,r,used){const N=SHARED.namesM[nat]||EXTRA_NAMES[nat]||SHARED.namesM.GER,F=sx==='W'?(SHARED.namesW[nat]||EXTRA_NAMES_W[nat]||SHARED.namesW.GER):N[0];
  for(let i=0;i<40;i++){let l=r.pick(N[1]);if(sx==='W'&&nat==='CZE'&&!/á$/.test(l))l=l.replace(/ý$/,'á').replace(/([^áý])$/,'$1ová');const n=r.pick(F)+' '+l;if(!used.has(n)){used.add(n);return n;}}
  const n=r.pick(F)+' '+r.pick(N[1])+'-'+r.pick(N[1]);used.add(n);return n;}
function pickNat(r){let t=0;for(const k in NATW)t+=NATW[k];let x=r()*t;for(const k in NATW){x-=NATW[k];if(x<0)return k;}return 'AUT';}
function discProfile(r,top,spec){ // verteilt ein Leistungsniveau auf Disziplinen: Techniker, Speedfahrer, Allrounder
  const o={tech:[0,-4,-24,-36],speed:[-34,-16,-2,0],gs:[-22,0,-8,-22],all:[-8,-1,-1,-6],sl:[0,-18,-34,-38],dh:[-38,-26,-5,0]}[spec];return o.map(d=>Math.round(clamp(top+d+r.gauss()*2,30,98)*10)/10);}
var SPECS=['tech','speed','gs','all','sl','dh'];
function newTalent(W,sx,y,r,used,o){o=o||{};const nat=o.nat||pickNat(r),age=o.age||r.int(16,18),top=o.top||r.range(42,58),pot=o.pot||clamp(74+Math.abs(r.gauss())*10.5,68,99);
  return mkAth(o.id||'n'+(W.nid++),genName(sx,nat,r,used),nat,sx,y-1-age,discProfile(r,top,r.pick(SPECS)),{pot:Math.round(pot),sty:Math.round(r()*10)/10,con:Math.round(r.range(50,82)),src:'N'});}
function newWorld(seed){
  const r=RNG(seed),W={v:1,cv:11,tg:9,seed,year:2027,nid:1,ath:{},rec:{},hist:[],hof:[],day:0,pts:null,ev:{},log:[]},used=new Set();
  const add=a=>{W.ath[a.id]=a;used.add(a.n);};
  for(const [sx,L] of [['M',ALPIN_M],['W',ALPIN_W]])L.forEach((a,i)=>{const h=RNG('a|'+a[0]),r4=a.slice(3,7),top=Math.max(...r4),age=2026-a[2];
    add(mkAth('a'+sx+i,a[0],a[1],sx,a[2],r4,{sty:a[7],con:Math.round(62+h()*28),pot:Math.round(clamp(top+(age<24?6:age<27?3:0)+h()*2,top,99)),wr:0}));});
  // Athleten aus dem Skisprungspiel: starten als Quereinsteiger im Unterbau und können aufsteigen
  const jump=(L,sx,p)=>L.forEach((a,i)=>{const h=RNG('j|'+a[0]),b=a[3]||2026-h.int(20,29),top=clamp(50+(a[2]-66)*.82+h()*3,46,77),sp=h()<.6?h.pick(['speed','dh','all']):h.pick(['gs','tech','sl']);
    add(mkAth(p+i,a[0],a[1],sx,b,discProfile(h,top,sp),{sty:Math.round(h()*10)/10,con:Math.round(55+h()*28),pot:Math.round(clamp(top+(2028-b<8?0:0)+(26-(2026-b))*1.3*(a[4]||1)+h()*4,top,94)),src:'J',jr:a[2]}));});
  jump(SHARED.jumpersM,'M','jM');jump(SHARED.jumperTalentsM,'M','jT');jump(SHARED.jumpersW,'W','jW');
  for(const sx of ['M','W']){for(let i=0;i<34;i++){const t=r.range(60,77);add(newTalent(W,sx,2027,r,used,{age:r.int(19,28),top:t,pot:clamp(t+r.range(0,10),0,92)}));}
    for(let i=0;i<36;i++)add(newTalent(W,sx,2027,r,used));}
  makeHistory(W,r);startSeason(W);return W;}
var rankPts=x=>Math.max(0,x-70)*Math.max(0,x-70)*1.15; // Startwert für die Startliste aus dem Leistungsniveau
function startSeason(W){
  W.day=0;W.pts={};W.nat={M:{},W:{}};W.ev={};W.major=MAJOR(W.year);W.medals={};W.medalLog=[];
  for(const sx of ['M','W']){W.pts[sx]={O:{},SL:{},GS:{},SG:{},DH:{}};}
  for(const id in W.ath){const a=W.ath[id];if(!a.wl)a.wl={};for(const d of DIDS)a.wl[d]=Math.round((a.wl[d]==null?rankPts(a.r[d]):a.wl[d]*.72+rankPts(a.r[d])*.28));a.inj=Math.max(0,(a.inj||0)-20);a.form=0;}
  W.cal={M:buildCal(W,'M'),W:buildCal(W,'W')};}
function buildCal(W,sx){
  const M=W.major,out=[];const cal=sx==='M'?CAL_M:CAL_W;
  cal.forEach((c,i)=>{if(c[1]==='GE'){MAJOR_DAYS.forEach(([d,disc],k)=>{out.push({id:sx+'G'+k,day:dayOf(d)+(sx==='W'?-1:0),v:DISC[disc].runs===1?M.s:M.t,disc,major:M.kind});});}
    else out.push({id:sx+i,day:dayOf(c[0]),v:c[1],disc:c[2],fin:c[3]||0});});
  return out.sort((a,b)=>a.day-b.day);}
// ---- Rennen ----
function eventCond(W,ev,sx){const r=RNG(W.seed+'|w|'+W.year+'|'+ev.v+'|'+ev.day),v=VENUES[ev.v];const x=r();let w=x<.52?'sonne':x<.76?'wolken':x<.92?'schnee':'nebel';if(nightOf(v,ev.disc)&&w==='sonne')w='wolken';
  const s=r();const late=ev.day>150;let sn=w==='schnee'?(s<.45?'neu':'griffig'):late?(s<.5?'weich':s<.75?'griffig':'kompakt'):s<.3?'eis':s<.72?'kompakt':'griffig';
  if(W.fr===W.year+ev.id){w='sonne';sn='kompakt';}// das allererste Karriererennen: gute Sicht, normaler Schnee
  return {wx:w,snow:sn,sn:SNOW[sn],wind:Math.round(r.range(-1.8,1.8)*10)/10,temp:Math.round((late?1:-6)+r.range(-7,5))};}
// Abgleich mit FIS-Ergebnislisten 2025 und 2026: ERR = Fehlerhäufigkeit je Durchgang (Ausfälle), WCT = wie stark der hintere Teil des Weltcupfeldes zurückfällt
var ERR={SL:[1.5,.8],GS:[1.65,.85],SG:[2.45,.95],DH:[1.45,.9]},FALL={SL:[.0016,.001],GS:[.0055,.003],SG:[.0075,0],DH:[.0055,0]},WCT={SL:.6,GS:.9,SG:.2,DH:.15};
function aiPerf(a,disc,o){const r=o.r,home=o.nat===a.nat?.5:0,day=r.gauss()*(1.9-a.con*.0115)*1.9;
  let R=a.r[disc]+a.form*.45+(a.conf-50)*.022+home+day;if(o.wc&&R<86)R=86-(86-R)*WCT[disc];const em=o.run?ERR[disc][o.run-1]:1,h=RNG(a.id+'s'),q=()=>(h()-.5)*5;
  const p={tech:R+q(),edge:R+q(),glide:R+q()+(a.sty-.5)*1.5,bal:R+q()-(a.sty-.5)*8,air:R+q(),fit:80+q()*2};
  return {perf:perfFrom(p,{disc}),bot:{err:(.55+(100-a.con)*.017+a.sty*.55+Math.max(0,82-R)*.012)*(o.big?1.08:1)*em,errA:1,margin:.62-a.sty*.32+Math.max(0,90-R)*.009,wob:.3+Math.max(0,96-R)*.017,react:1,risk:.9+a.sty*.11,press:R>72?1:0,fall:FALL[disc][(o.run||1)-1]*(.55+(100-a.con)*.017+Math.max(0,82-R)*.012)*(o.wc?1:.6)},R};}
function startList(W,ev,sx,o){o=o||{};const disc=ev.disc,all=Object.values(W.ath).filter(a=>a.sx===sx&&!a.ret&&!(a.inj>0)&&!a.me);const r=RNG(W.seed+'|sl|'+W.year+ev.id);let L,size;
  if(o.tier!=null&&o.tier<4){const T=TIERS[o.tier];size=T.field;const c=(T.lo+T.hi)/2;L=all.filter(a=>a.r[disc]>=T.lo-4&&a.r[disc]<=T.hi&&(bestR(a)<=T.hi+3)&&(!o.nat||a.nat===o.nat||o.tier!==3));
    L=L.map(a=>[a,Math.abs(a.r[disc]-c)*.05+r()*1.6-(ageOf(a,W.year)<21&&o.tier<2?.5:0)-(a.src==='C'?9:0)]).sort((x,y)=>x[1]-y[1]).slice(0,size).map(x=>x[0]).sort((x,y)=>y.r[disc]-x.r[disc]);
    // Eigener Athlet: Platz in der Setzliste nach Startwert (Leistung und bisherige Ergebnisse), die ersten 15 werden ausgelost
    if(o.me){L=L.filter(a=>a.id!==o.me.id);if(L.length>=size)L.pop();const sv=o.sv==null?o.me.r[disc]:o.sv,i=L.findIndex(a=>a.r[disc]<sv);L.splice(i<0?L.length:i,0,o.me);}
    const k=L.slice(0,15).map(a=>[r(),a]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);L=k.concat(L.slice(15));}
  else{size=ev.fin?25:ev.major?56:disc==='SL'?66:disc==='GS'?66:disc==='SG'?60:55;const q=ev.major?4:9,cnt={};
    L=all.filter(a=>a.r[disc]>=(ev.major?60:62)&&(ev.major!=='KM'||contOf(a.nat)===(o.cont||'EU')));L.sort((x,y)=>(y.wl[disc]+y.r[disc]*4)-(x.wl[disc]+x.r[disc]*4));
    if(ev.fin)L.sort((x,y)=>(W.pts[sx][disc][y.id]||0)-(W.pts[sx][disc][x.id]||0)||y.wl[disc]-x.wl[disc]);
    L=L.filter(a=>{cnt[a.nat]=(cnt[a.nat]||0)+1;return cnt[a.nat]<=(ev.fin?99:q)||(a.src==='C');}).slice(0,size);}
  if(o.me&&!(o.tier<4)){const M=[].concat(o.me);L=L.filter(a=>!M.some(m=>m.id===a.id));while(L.length+M.length>size)L.pop();L.push(...M);L.sort((x,y)=>((y.wl||{})[disc]||0)-((x.wl||{})[disc]||0));}
  if(!(o.tier<4)){const sh=a=>a.map(x=>[r(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);L=sh(L.slice(0,15)).concat(sh(L.slice(15,30)),L.slice(30));}
  return L;}
function createRace(W,ev,sx,o){o=o||{};const cond=o.cond||eventCond(W,ev,sx),disc=ev.disc,seed=o.seed||W.year+'-'+ev.id,L=o.list||startList(W,ev,sx,o);
  return {ev,sx,disc,tier:o.tier==null?4:o.tier,cond,seed,runs:DISC[disc].runs,vid:ev.v,list:L.map((a,i)=>({id:a.id,a,bib:i+1})),me:o.me||null,r1:{},r2:{},run:1};}
function raceCourse(R,run){return makeCourse(R.vid,R.disc,R.sx,R.seed,run||R.run);}
// Stärke der Gegner 0–110 wie in Rennspielen: 100 = Tempo echter Weltcuprennen, darunter sind alle Gegner gleichmäßig langsamer, darüber etwas schneller.
// Je Disziplin geeicht, damit derselbe Spieler überall etwa dieselbe Stufe braucht. Die Reihenfolge der Gegner untereinander bleibt
var KIC={SL:.95,GS:1,SG:.7,DH:.4};
function kiF(l,d){const x=100-clamp(l,0,110);return 1+KIC[d]*(x>0?.0015*x+5e-6*x*x+2e-7*x*x*x:.003*x);}
function kiInv(f,d){let a=0,b=110;for(let i=0;i<20;i++){const m=(a+b)/2;kiF(m,d)>f?a=m:b=m;}return Math.round((a+b)/2);}
function kiRun(x,f){if(f&&f!==1){if(x.time!=null)x.time=r2(x.time*f);x.splits=x.splits.map(t=>t*f);x.tdt*=f;}return x;}
// Vergleichszeit der Teststrecke: Median eines Fahrers mit Stärke 88, so wie ihn auch das Rennen fährt
function kiRef(C,cond){const T=[];for(let i=0;i<9;i++){const r=RNG('einstufung'+i),a={id:'t',nat:'-',con:80,sty:.5,form:0,conf:55,r:{SL:88,GS:88,SG:88,DH:88}},x=aiPerf(a,C.disc,{r}),q=simRun(C,x.perf,x.bot,cond,'einstufung'+i,{});if(q.time!=null)T.push(q.time);}T.sort((a,b)=>a-b);return T[T.length>>1];}
function entrySim(W,R,e,run,pos,trace){const C=raceCourse(R,run),r=RNG(R.seed+'|'+e.id+'|'+run),x=aiPerf(e.a,R.disc,{r,nat:VENUES[R.vid].nat,big:!!R.ev.major,run,wc:R.tier===4});
  return kiRun(simRun(C,x.perf,x.bot,R.cond,R.seed+'|b|'+e.id+run,{wear:Math.min(1,pos/45),trace}),R.ki);}
function order2(R){ // zweiter Durchgang: Top 30 in umgekehrter Reihenfolge
  const L=R.list.filter(e=>R.r1[e.id]&&R.r1[e.id].time!=null).sort((x,y)=>R.r1[x.id].time-R.r1[y.id].time||x.bib-y.bib);return L.slice(0,R.list.length<30?Math.max(15,Math.ceil(R.list.length*.6)):30).reverse();}
function simulateRun(W,R,run,skip){const L=run===1?R.list:order2(R),res=run===1?R.r1:R.r2;L.forEach((e,i)=>{if(skip&&skip===e.id)return;if(!res[e.id])res[e.id]=entrySim(W,R,e,run,i);});return L;}
// Ohne Rang: erst Ausfälle im 2. Lauf, dann nicht Qualifizierte, zuletzt Ausfälle im 1. Lauf
var grp=x=>x.t!=null?0:x.b?1:x.dnf==='nq'?2:3;
function classify(R,upTo){ // Endstand bzw. Zwischenstand
  const two=R.runs===2,o=[];for(const e of R.list){const a=R.r1[e.id],b=R.r2[e.id];let t=null,dnf=null;if(!a)continue;if(a.time==null)dnf=a.dnf;else if(!two||upTo===1)t=a.time;else if(b){if(b.time==null)dnf=b.dnf;else t=r2(a.time+b.time);}else if(R.run===2||R.fin2){dnf='nq';}else t=a.time;o.push({e,t,dnf,a,b});}
  o.sort((x,y)=>(x.t==null)-(y.t==null)||x.t-y.t||grp(x)-grp(y)||(x.a.time!=null&&y.a.time!=null?x.a.time-y.a.time:0)||x.e.bib-y.e.bib);let last=null,rk=0;o.forEach((x,i)=>{if(x.t==null){x.rk=null;return;}if(x.t!==last){rk=i+1;last=x.t;}x.rk=rk;});return o;}
function recKey(R){return R.vid+'|'+R.disc+'|'+R.sx;}
function commitRace(W,R){ // Punkte, Statistik, Form, Verletzungen; gibt die Endwertung zurück
  const res=classify(R),d=R.disc,sx=R.sx,wc=R.tier===4&&!R.free,M=R.ev.major,rr=RNG(R.seed+'|post');let awards=[];
  for(const x of res){const a=x.e.a;if(a.st&&wc)a.st.n++;
    if(x.dnf&&x.dnf.startsWith&&x.dnf.startsWith('Sturz')&&!a.me&&wc&&rr()<.13)a.inj=rr.int(2,rr()<.25?26:7);
    if(wc&&!a.me){const exp=clamp(Math.round((98-a.r[d])*1.6)+1,1,40),rk=x.rk||38;a.conf=clamp(a.conf+clamp((exp-rk)*.45,-5,7),10,95);}
    if(x.rk==null||!wc)continue;
    if(M){if(x.rk<=3){const k=M==='OL'?'ol':M==='WM'?'wm':'km';if(a.st)a.st[k][x.rk-1]++;(W.medals[a.nat]=W.medals[a.nat]||[0,0,0])[x.rk-1]++;W.medalLog.push([sx,d,x.rk,a.id,a.n,a.nat]);awards.push(a);}continue;}
    const p=(R.ev.fin&&x.rk>15)?0:(WCP[x.rk-1]||0);x.p=p;
    if(p){for(const k of ['O',d])W.pts[sx][k][a.id]=(W.pts[sx][k][a.id]||0)+p;W.nat[sx][a.nat]=(W.nat[sx][a.nat]||0)+p;if(a.st)a.st.pt+=p;}
    if(a.wl)a.wl[d]=Math.round(a.wl[d]*.93+p*1.1+2);
    if(a.st){if(x.rk===1)a.st.w++;if(x.rk<=3)a.st.p++;if(x.rk<=10)a.st.t10++;}}
  if(wc&&res[0]&&res[0].rk===1){const k=recKey(R),b=R.runs===2?res.reduce((m,x)=>[x.a,x.b].reduce((q,y)=>y&&y.time!=null&&(!q||y.time<q.t)?{t:y.time,n:x.e.a.n,nat:x.e.a.nat,y:W.year}:q,m),null):{t:res[0].t,n:res[0].e.a.n,nat:res[0].e.a.nat,y:W.year};
    if(b&&(!W.rec[k]||b.t<W.rec[k].t)){R.newRec=!!W.rec[k];W.rec[k]=b;}}
  if(wc){W.ev[R.ev.id]=res.slice(0,10).map(x=>x.rk?[x.e.id,x.t]:null).filter(Boolean);const mi=R.me&&res.find(x=>x.e.id===R.me.id);if(mi)W.ev[R.ev.id].me=[mi.rk,mi.t,mi.dnf];}
  R.done=true;R.final=res;return res;}
function simEvent(W,ev,sx){const R=createRace(W,ev,sx,{});simulateRun(W,R,1);if(R.runs===2){R.run=2;simulateRun(W,R,2);}commitRace(W,R);return R;}
function weekly(W,days){const r=RNG(W.seed+'|f|'+W.year+W.day);const w=days/7;for(const id in W.ath){const a=W.ath[id];if(a.ret||a.me)continue;a.form=clamp(a.form*Math.pow(.86,w)+r.gauss()*1.35*Math.sqrt(w),-6,6);a.conf+=(50-a.conf)*.04*w;if(a.inj>0)a.inj=Math.max(0,a.inj-w);else if(r()<.0011*w)a.inj=r.int(1,8);}}
// Welt bis zu einem Tag weiterlaufen lassen; skipId = Rennen, das der Spieler selbst fährt
function advanceTo(W,day,skip){const L=[];for(const sx of ['M','W'])for(const ev of W.cal[sx])if(!W.ev[ev.id]&&ev.day<=day&&!(skip&&skip.has(ev.id)))L.push([ev,sx]);L.sort((a,b)=>a[0].day-b[0].day);const out=[];
  for(const [ev,sx] of L){if(ev.day>W.day){weekly(W,ev.day-W.day);W.day=ev.day;}out.push(simEvent(W,ev,sx));}
  if(day>W.day){weekly(W,day-W.day);W.day=day;}return out;}
function standings(W,sx,k){const p=W.pts[sx][k];return Object.keys(p).map(id=>({a:W.ath[id],p:p[id]})).filter(x=>x.a).sort((x,y)=>y.p-x.p||x.a.n.localeCompare(y.a.n));}
function nationTable(W,sx){const o={};for(const s of sx?[sx]:['M','W'])for(const n in W.nat[s])o[n]=(o[n]||0)+W.nat[s][n];return Object.entries(o).sort((a,b)=>b[1]-a[1]);}
function medalTable(m){return Object.entries(m).sort((a,b)=>b[1][0]-a[1][0]||b[1][1]-a[1][1]||b[1][2]-a[1][2]);}
function seasonDone(W){return ['M','W'].every(s=>W.cal[s].every(e=>W.ev[e.id]));}
function endSeason(W){ // Kristallkugeln, Archiv, Alterung, Rücktritte, neue Talente
  const H={y:W.year,ge:W.major.short,kind:W.major.kind};const r=RNG(W.seed+'|end|'+W.year);
  for(const sx of ['M','W']){H[sx]={};for(const k of ['O',...DIDS]){const s=standings(W,sx,k);H[sx][k]=s.slice(0,3).map(x=>[x.a.n,x.a.nat,x.p]);if(s[0]&&s[0].a.st){if(k==='O')s[0].a.st.ov++;else s[0].a.st.gl++;}}}
  H.nc=nationTable(W).slice(0,3);H.md=medalTable(W.medals).slice(0,5);H.ml=W.medalLog.filter(m=>m[2]===1).map(m=>[m[0],m[1],m[4],m[5]]);W.hist.unshift(H);if(W.hist.length>60)W.hist.pop();
  const used=new Set(Object.values(W.ath).map(a=>a.n)),y=W.year+1,news=[];
  for(const id in W.ath){const a=W.ath[id];if(a.me||a.ret)continue;ageStep(a,y,r);const age=ageOf(a,y),best=bestR(a);
    if(age>=32&&r()<(age-31)*.085+(best<74?.2:0)||age>=40||(age>=27&&best<62&&r()<.3)){a.ret=W.year;if(a.st.w>=5||a.st.ol[0]||a.st.wm[0])news.push(a);hofAdd(W,a);}}
  for(const id in W.ath){const a=W.ath[id];if(a.ret&&a.ret<W.year-1&&!a.me)delete W.ath[id];}
  breite(W,y);
  for(const sx of ['M','W']){const n=Object.values(W.ath).filter(a=>a.sx===sx&&!a.ret).length,k=clamp(200-n,16,40);for(let i=0;i<k;i++){const a=newTalent(W,sx,y,r,used);W.ath[a.id]=a;}}
  W.year=y;startSeason(W);return {H,retired:news};}
// Breite an der Spitze: Fehlt nach Rücktritten ein starker Jahrgang, rücken Läufer aus der zweiten Reihe auf. So bleibt der Kampf um die Top 10 und die Punkte über viele Saisons etwa gleich eng
var BREIT=[[4,93],[10,90],[20,86],[30,82.5]];
function breite(W,y){for(const sx of ['M','W'])for(const d of DIDS){const L=Object.values(W.ath).filter(a=>a.sx===sx&&!a.ret&&!a.me).sort((p,q)=>q.r[d]-p.r[d]);
  for(let i=2;i<45&&i<L.length;i++){const a=L[i],age=ageOf(a,y);if(age>33)continue;let z=BREIT[BREIT.length-1][1]-Math.max(0,i+1-30)*.35;for(let k=0;k<BREIT.length;k++)if(i+1<=BREIT[k][0]){const p=k?BREIT[k-1]:[1,96];z=lerp(p[1],BREIT[k][1],(i+1-p[0])/(BREIT[k][0]-p[0]));break;}
    const f=z-a.r[d];if(f>.4){const g=Math.min(2.6,f*.55);a.r[d]=Math.round((a.r[d]+g)*10)/10;a.pot=Math.max(a.pot,Math.round(bestR(a)));}}}}
function ageStep(a,y,r){const age=ageOf(a,y);for(const d of DIDS){const pk=d==='SL'?27:d==='GS'?28:30;let x=a.r[d];if(age<=pk){const cap=a.pot-(bestR(a)-x);x+=Math.max(0,cap-x)*(age<21?.36:.3)+r.gauss()*.8;}else if(age>pk+3)x-=.5+(age-pk-3)*.42+Math.abs(r.gauss())*.7;else x+=r.gauss()*.9;a.r[d]=Math.round(clamp(x,30,98.5)*10)/10;}}
function hofScore(st){return st.w*10+st.p*3+st.gl*45+st.ov*110+st.ol[0]*120+st.ol[1]*45+st.ol[2]*30+st.wm[0]*70+st.wm[1]*28+st.wm[2]*18;}
function hofAdd(W,a){const s=hofScore(a.st);if(s>=260||a.me){W.hof.push({n:a.n,nat:a.nat,sx:a.sx,y:W.year,s,w:a.st.w,g:a.st.gl,o:a.st.ov,ol:a.st.ol.slice(),wm:a.st.wm.slice(),me:a.me?1:0});W.hof.sort((x,y)=>y.s-x.s);if(W.hof.length>60)W.hof.length=60;}}
// ---- Vorgeschichte 2014/15 bis 2025/26: mit Leistungsniveaus schnell durchgerechnet ----
function makeHistory(W,r){
  const leg=[];for(const [sx,L] of [['M',LEGENDS_M],['W',LEGENDS_W]])L.forEach((l,i)=>leg.push(mkAth('l'+sx+i,l[0],l[1],sx,l[2],l.slice(3,7),{src:'L',con:78,sty:.6})));
  const pool=leg.concat(Object.values(W.ath).filter(a=>a.src==='A'));
  const lv=(a,d,y)=>{const age=y-1-a.b;if(age<17)return 0;let x=a.r[d];if(a.src==='L'){x-=Math.max(0,24-age)*1.7+Math.max(0,age-33)*2.1;if(age>38||(age>35&&a.r[d]<97))return 0;}else{const now=2026-a.b;if(now>32&&age<=33)x+=Math.min(98-x,(now-32)*.9)*(a.r[d]>84?1:.2);x-=Math.max(0,25-age)*(a.pot>94?1.5:2.1);}return x;};
  for(let y=2015;y<=2026;y++){const H={y,sim:1},M=y===2018||y===2022||y===2026?'OL':y%2?'WM':null;H.kind=M||'KM';H.ge=(M==='OL'?'Olympia ':M==='WM'?'WM ':'')+(M?y:'');const nc={},md={};H.ml=[];
    for(const sx of ['M','W']){const P={O:{},SL:{},GS:{},SG:{},DH:{}},P0=pool.filter(a=>a.sx===sx);
      for(const d of DIDS){const F=P0.map(a=>[a,lv(a,d,y)]).filter(x=>x[1]>66);const run=()=>F.map(([a,x])=>[a,x+r.gauss()*2.5-(r()<(d==='SL'?.2:.11)?60:0)]).sort((p,q)=>q[1]-p[1]);
        for(let k=0;k<9;k++){run().slice(0,30).forEach(([a,x],i)=>{if(x<40)return;const p=WCP[i];P.O[a.id]=(P.O[a.id]||0)+p;P[d][a.id]=(P[d][a.id]||0)+p;nc[a.nat]=(nc[a.nat]||0)+p;a.st.pt+=p;a.st.n++;if(!i)a.st.w++;if(i<3)a.st.p++;if(i<10)a.st.t10++;});}
        if(M)run().slice(0,3).forEach(([a],i)=>{a.st[M==='OL'?'ol':'wm'][i]++;(md[a.nat]=md[a.nat]||[0,0,0])[i]++;if(!i)H.ml.push([sx,d,a.n,a.nat]);});}
      const by={};pool.forEach(a=>by[a.id]=a);H[sx]={};for(const k in P){const s=Object.entries(P[k]).sort((p,q)=>q[1]-p[1]).slice(0,3);H[sx][k]=s.map(([id,p])=>[by[id].n,by[id].nat,p]);if(s[0]){if(k==='O')by[s[0][0]].st.ov++;else by[s[0][0]].st.gl++;}}}
    H.nc=Object.entries(nc).sort((a,b)=>b[1]-a[1]).slice(0,3);H.md=medalTable(md).slice(0,5);W.hist.unshift(H);}
  const y0=W.year;for(const l of leg){W.year=Math.min(2026,l.b+37);hofAdd(W,l);}W.year=y0;}
if(typeof module!=='undefined')Object.assign(globalThis,{WCP,dayOf,dateOf,dateStr,seasonName,ageOf,mkAth,bestR,bestD,newTalent,newWorld,startSeason,buildCal,eventCond,aiPerf,startList,createRace,raceCourse,entrySim,order2,simulateRun,classify,commitRace,simEvent,weekly,advanceTo,standings,nationTable,medalTable,seasonDone,endSeason,hofScore,hofAdd,recKey,genName,pickNat,rankPts,SPECS,discProfile});
