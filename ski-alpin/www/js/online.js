'use strict';
// ===== Online: 2-Spieler-Karriere auf zwei Handys =====
// Übertragung wie im Skisprungspiel: kostenlose öffentliche MQTT-Vermittler über WebSocket, alles Ende-zu-Ende verschlüsselt (AES-GCM, Schlüssel aus dem 128-Bit-Raumcode).
// Das Handy von Spieler 1 (Gastgeber) führt Welt, Rennen und Spielstand. Spieler 2 (Gast) bekommt ein vollständiges Abbild, danach nur noch Unterschiede.
// Zwischen den Rennen gehört der Stand von Spieler 2 dem Gast, während eines Rennens dem Gastgeber. Gefahren wird gleichzeitig.
var MQ_URLS=window.MQ_URLS||['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt','wss://test.mosquitto.org:8081/mqtt'];
var MQ_ENC=new TextEncoder(),MQ_DEC=new TextDecoder();
function mqStr(s){const b=MQ_ENC.encode(s);return [b.length>>8,b.length&255,...b];}
function mqPkt(h,body){const L=[];let n=body.length;do{let d=n%128;n=Math.floor(n/128);if(n>0)d|=128;L.push(d);}while(n>0);return new Uint8Array([h,...L,...body]);}
function mqOpen(url,cid,onMsg){return new Promise((res,rej)=>{let ws;try{ws=new WebSocket(url,'mqtt');}catch(e){rej(e);return;}ws.binaryType='arraybuffer';let buf=new Uint8Array(0),done=false;
  const to=setTimeout(()=>{if(!done){done=true;try{ws.close();}catch(_){}rej('timeout');}},7000);
  ws.onopen=()=>{ws.send(mqPkt(0x10,[...mqStr('MQTT'),4,0x02,0,60,...mqStr(cid)]));};
  ws.onerror=()=>{if(!done){done=true;clearTimeout(to);rej('ws');}};
  ws.onclose=()=>{if(!done){done=true;clearTimeout(to);rej('closed');}if(ws.onDrop)ws.onDrop();};
  ws.onmessage=ev=>{const a=new Uint8Array(ev.data),nb=new Uint8Array(buf.length+a.length);nb.set(buf);nb.set(a,buf.length);buf=nb;
    for(;;){if(buf.length<2)break;let m=1,len=0,i=1,d;do{if(i>=buf.length)return;d=buf[i++];len+=(d&127)*m;m*=128;}while(d&128);if(buf.length<i+len)break;
      const h=buf[0],p=buf.slice(i,i+len);buf=buf.slice(i+len);
      if((h>>4)===2){if(!done){done=true;clearTimeout(to);if(p[1]===0)res(ws);else{try{ws.close();}catch(_){}rej('refused');}}}
      else if((h>>4)===3){const tl=(p[0]<<8)|p[1],topic=MQ_DEC.decode(p.slice(2,2+tl)),qos=(h>>1)&3,off=2+tl+(qos?2:0);try{onMsg(topic,MQ_DEC.decode(p.slice(off)));}catch(e){console.error(e);}}}};});}
// ---- Sicherheit: Raumcode mit Prüfzeichen, daraus Raumkennung und Schlüssel ----
var ONL_ALPH='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function onlCheck(s){let k=0;for(let i=0;i<s.length;i++)k+=(i+1)*ONL_ALPH.indexOf(s[i]);return ONL_ALPH[k%31];} /* mod 31 (Primzahl): ein vertipptes Zeichen fällt praktisch immer auf */
function onlNewCode(){const b=new Uint8Array(16);crypto.getRandomValues(b);let bits=0,val=0,out='';
  for(let i=0;i<16;i++){val=((val<<8)|b[i])&0xffff;bits+=8;while(bits>=5){out+=ONL_ALPH[(val>>(bits-5))&31];bits-=5;}}
  if(bits>0)out+=ONL_ALPH[(val<<(5-bits))&31];return out+onlCheck(out);}
function onlNorm(s){return String(s||'').toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'').split('').filter(c=>ONL_ALPH.includes(c)).join('');}
function onlCodeOk(c){return c.length===27&&onlCheck(c.slice(0,26))===c[26];}
function onlFmt(c){return String(c||'').replace(/(.{4})(?=.)/g,'$1-');}
var onlHex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function onlDerive(code,art='fgalpin'){const E=new TextEncoder(),room=onlHex(await crypto.subtle.digest('SHA-256',E.encode(art+'-room|'+code))).slice(0,32);
  const kb=await crypto.subtle.digest('SHA-256',E.encode(art+'-key|'+code)),key=await crypto.subtle.importKey('raw',kb,'AES-GCM',false,['encrypt','decrypt']);return {room,key};}
function onlB64(u){let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);}
function onlUnB64(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
function onlStr(s,n){return String(s==null?'':s).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g,'').slice(0,n||200);}
function onlName(s){return onlStr(s,48).replace(/\s+/g,' ').trim().slice(0,32)||'?';}
// Mengenbegrenzung gegen Nachrichtenfluten
function onlRate(B,cap,per){const now=Date.now();if(B.t==null){B.t=now;B.k=cap;}B.k=Math.min(cap,B.k+(now-B.t)/1000*per);B.t=now;if(B.k<1)return false;B.k-=1;return true;}
// Jede Seite hält zu allen Vermittlern gleichzeitig Kontakt und baut abgerissene Leitungen neu auf
var MQ={use(){return {join:async(name,key)=>{if(!key)throw {code:'nokey'};
  const cid='fgski'+Math.random().toString(36).slice(2,12),base='fabiangames/skialpin/'+name+'/',me=cid,peers={},cbs=[],seen={};let pres=null,hb=null,ping=null,closed=false,tl=0,nr=0,nPeer=0;
  const LK=MQ_URLS.map((u,i)=>({u,i,ws:null,rx:0,pr:0,w:0,to:null,busy:false,RL:{},RLall:{}}));
  const emit=()=>{const now=Date.now(),alt=v=>now-v.t>6500?1:0; /* zuerst, wer gerade lebt, davon der zuletzt Beigetretene: nach dem Neuladen zählt sofort die neue Seite */
    const L=Object.entries(peers).filter(([k,v])=>k!==me&&now-v.t<20000).sort((a,b)=>alt(a[1])-alt(b[1])||b[1].n-a[1].n).map(([k,v])=>({sameTab:false,presence:v.p}));cbs.forEach(c=>{try{c.cb({peers:L});}catch(e){console.error(e);}});};
  const onMsg=(K,topic,txt)=>{K.rx=Date.now();const id=topic.slice(base.length);if(!/^fgski[a-z0-9]{6,12}$/.test(id)||id===me)return;
    if(!txt||txt.length>65536)return; /* leere Nachrichten (Abmelden) zählen nicht – sonst könnte jeder Fremde einen Spieler „abmelden“; die Gegenseite gilt nach 20 s ohne Lebenszeichen als weg */
    if(!peers[id]&&Object.keys(peers).length>=6){const o=Object.entries(peers).sort((a,b)=>a[1].t-b[1].t)[0];if(Date.now()-o[1].t<20000)return;delete peers[o[0]];}if(!onlRate(K.RLall,40,20)||!onlRate(K.RL[id]||(K.RL[id]={}),10,4))return;
    let w;try{w=JSON.parse(txt);}catch(_){return;}if(!w||w.v!==2||typeof w.i!=='string'||typeof w.c!=='string'||w.i.length>24)return;
    let iv,ct;try{iv=onlUnB64(w.i);ct=onlUnB64(w.c);}catch(_){return;}if(iv.length!==12)return;
    crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:MQ_ENC.encode(topic)},key,ct).then(pt=>{let o;try{o=JSON.parse(MQ_DEC.decode(pt));}catch(_){return;}
      if(!o||!o.p||typeof o.t!=='number'||!Number.isFinite(o.t))return;const z=seen[id];if(z!=null&&o.t<z)return; /* überholt oder erneut eingespielt */seen[id]=o.t;
      if(!peers[id]&&Math.abs(Date.now()-o.t)>60000&&!(z!=null&&o.t>z))return; /* alte Restnachricht – oder die Uhr der Gegenseite geht falsch: dann zählt sie, sobald ein neueres Lebenszeichen folgt */
      K.pr=Date.now();const q=peers[id];if(q&&z===o.t){q.t=Date.now();return;}peers[id]={p:o.p,t:Date.now(),n:q?q.n:++nPeer};emit();}).catch(()=>{}); /* falscher Schlüssel oder verändert: verwerfen */};
  const send=(K,body)=>{if(!K.ws||K.ws.readyState!==1)return;try{K.ws.send(mqPkt(0x31,[...mqStr(base+me),...MQ_ENC.encode(body)]));}catch(_){}};
  const pub=(ziel)=>{if(!pres)return;tl=Math.max(Date.now(),tl+1);const iv=crypto.getRandomValues(new Uint8Array(12));
    crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:MQ_ENC.encode(base+me)},key,MQ_ENC.encode(JSON.stringify({p:pres,t:tl}))).then(ct=>{const b=JSON.stringify({v:2,i:onlB64(iv),c:onlB64(new Uint8Array(ct))});(ziel||LK).forEach(K=>send(K,b));}).catch(()=>{});};
  const zu=K=>{const w=K.ws;K.ws=null;if(w){w.onDrop=null;try{w.close();}catch(_){}}};
  const auf=async K=>{if(closed||K.busy||(K.ws&&K.ws.readyState===1))return;clearTimeout(K.to);K.busy=true;
    try{const w=await mqOpen(K.u,cid,(t,x)=>onMsg(K,t,x));K.busy=false;if(closed){try{w.close();}catch(_){}return;}K.ws=w;K.rx=Date.now();K.w=0;w.onDrop=()=>{if(K.ws===w){K.ws=null;spaeter(K);}};
      if(w.readyState!==1){w.onDrop();return;}w.send(mqPkt(0x82,[0,1,...mqStr(base+'+'),0]));pub([K]);}
    catch(e){K.busy=false;K.err=e;spaeter(K);throw e;}};
  const spaeter=K=>{if(closed)return;clearTimeout(K.to);K.w=Math.min(15000,K.w?K.w*1.7:1200);K.to=setTimeout(()=>auf(K).catch(()=>{}),K.w);};
  const pruef=ms=>{for(const K of LK){if(K.ws&&Date.now()-K.rx>ms){zu(K);K.w=0;auf(K).catch(()=>{});}else if(!K.ws&&!K.busy&&ms<9000){K.w=0;auf(K).catch(()=>{});}}}; /* die eigenen Lebenszeichen kommen vom Vermittler zurück: bleibt das aus, ist die Leitung tot, auch wenn sie offen aussieht */
  const wach=()=>{if(!document.hidden&&!closed){pruef(6000);pub();}};
  try{await new Promise((ok,no)=>{let n=LK.length;LK.forEach(K=>auf(K).then(ok,()=>{if(!--n)no();}));});}catch(e){closed=true;LK.forEach(K=>clearTimeout(K.to));throw {code:'offline:'+(LK[0]&&LK[0].err)};}
  hb=setInterval(()=>{pruef(13500);const now=Date.now(),gut=LK.filter(K=>K.ws&&now-K.pr<14000),haupt=gut[0];nr++;pub(haupt&&nr%3?[haupt]:null);emit();},4000); /* spart Daten: steht der Kontakt, geht nur jedes dritte Lebenszeichen über alle Wege */
  ping=setInterval(()=>{for(const K of LK)try{if(K.ws&&K.ws.readyState===1)K.ws.send(new Uint8Array([0xC0,0]));}catch(_){}},25000);
  document.addEventListener('visibilitychange',wach);addEventListener('online',wach);
  return {presence:async p=>{pres=p;pub();},
    onPeers:(cb,err)=>{const o={cb,err};cbs.push(o);setTimeout(emit,0);return ()=>{const i=cbs.indexOf(o);if(i>=0)cbs.splice(i,1);};},
    leave:async()=>{closed=true;clearInterval(hb);clearInterval(ping);document.removeEventListener('visibilitychange',wach);removeEventListener('online',wach);for(const K of LK){clearTimeout(K.to);send(K,'');try{K.ws.send(new Uint8Array([0xE0,0]));}catch(_){}zu(K);}}};}};}};
// ---- Zustand ----
var NET={ver:'3.51',role:null,room:null,code:null,other:null,osid:null,sid:Math.random().toString(36).slice(2,9),out:[],seq:0,lastIn:0,buf:null,base:null,ph:'hub',rdy:0,ordy:0,lv:null,olv:null,mjI:0,ep:1,err:'',eigen:undefined,unsub:null,mt:0,ts:0};
var NET_WEB='https://fabiangamesapp.github.io/Skispringen-app/ski-alpin/spielen/';
var netAvail=()=>!(window.claude&&claude.use)&&typeof WebSocket!=='undefined'&&!!(window.crypto&&crypto.subtle)&&typeof CompressionStream!=='undefined';
var netOn=()=>!!(NET.room&&NET.other&&NET.other.ver===NET.ver),netIch=()=>NET.role==='g'?1:0,netEr=()=>DBX.duo?duoVor(DBX.duo.S[1-netIch()]):'';
var netGast=()=>NET.role==='g';
// Läuft gerade ein Rennen über zwei Handys?
var netF=()=>!!(FL&&FL.net);
// ---- Prüfen: nur einfache Daten, begrenzte Größe, keine Zeichen für HTML ----
function netSan(v,d,B){if(++B.n>9e5||d>16)throw Error('Daten');if(v===null||typeof v==='boolean')return v;if(typeof v==='number')return Number.isFinite(v)?v:0;if(typeof v==='string')return v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>"`\\]/g,'').slice(0,700);
  if(Array.isArray(v))return v.map(x=>netSan(x,d+1,B));if(typeof v==='object'){const o={};for(const k of Object.keys(v)){if(!/^[\w$|.:-]{1,48}$/.test(k)||k==='__proto__'||k==='constructor'||k==='prototype')continue;o[k]=netSan(v[k],d+1,B);}return o;}return null;}
var netN=(v,a,b,z)=>{v=Number(v);return Number.isFinite(v)?clamp(v,a,b):z;};
// ---- Unterschied zweier Spielstände: Objekte je Schlüssel, Listen und Werte im Ganzen ----
function netDiff(a,b){if(a===b)return undefined;const o=x=>x&&typeof x==='object'&&!Array.isArray(x);if(o(a)&&o(b)){const r={};let n=0;for(const k in b){const d=k in a?netDiff(a[k],b[k]):{$v:b[k]};if(d!==undefined){r[k]=d;n++;}}const x=Object.keys(a).filter(k=>!(k in b));if(x.length){r.$x=x;n++;}return n?r:undefined;}return JSON.stringify(a)===JSON.stringify(b)?undefined:{$v:b};}
function netPatch(a,p){if(p&&typeof p==='object'&&'$v' in p)return p.$v;const r=a&&typeof a==='object'?a:{};for(const k in p){if(k==='$x'){for(const x of p.$x)delete r[x];continue;}r[k]=netPatch(r[k],p[k]);}return r;}
var netRund=(k,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*100)/100:v,netKopie=o=>JSON.parse(JSON.stringify(o,netRund));
function netHash(o){const s=JSON.stringify(o);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return s.length+'.'+(h>>>0).toString(36);}
// Reihenfolge der Schlüssel vereinheitlichen, sonst unterscheiden sich die Prüfsummen nach einem Flicken
function netOrd(o){if(Array.isArray(o))return o.map(netOrd);if(o&&typeof o==='object'){const r={};for(const k of Object.keys(o).sort())r[k]=netOrd(o[k]);return r;}return o;}
// ---- Nachrichten: gepackt, in Stücken, jede wird quittiert ----
function netPub(){if(!NET.room)return;const D=DBX.duo;NET.room.presence({r:NET.role,v:1,ver:NET.ver,sid:NET.sid,ack:NET.lastIn,out:NET.out[0]||null,n:D&&D.S?ME(D.S[netIch()]).n:'',lv:NET.lv}).catch(e=>{NET.err=String(e&&e.code||e);});}
async function netSend(t,d){if(!NET.room)return;const q=(NET.kette||Promise.resolve()).then(async()=>{const c=await pack(JSON.stringify(d===undefined?null:d,netRund)),m=30000,n=Math.max(1,Math.ceil(c.length/m)),leer=!NET.out.length;for(let i=0;i<n;i++)NET.out.push({s:++NET.seq,t,i,n,c:c.slice(i*m,(i+1)*m)});if(leer)netPub();}).catch(()=>{});NET.kette=q;return q;}
function netPeers(L){const want=netGast()?'h':'g';let o=null;for(const p of L){const P=p.presence;if(!P||typeof P!=='object'||P.v!==1||P.r!==want||typeof P.sid!=='string'||!/^[a-z0-9]{1,16}$/.test(P.sid)||typeof P.ver!=='string')continue;o=P;break;}
  const was=netOn(),vor=NET.other;NET.other=o?{sid:o.sid,ver:o.ver.slice(0,8),n:onlName(o.n)}:null;if(!o){if(vor)netUi();return;}if(!netOn()){if(!vor)netUi();return;}
  if(o.sid!==NET.osid){NET.osid=o.sid;NET.lastIn=0;NET.buf=null;NET.out=[];NET.ordy=0;NET.olv=null;netNeu();}
  else if(!was&&!netGast()){if(DUA&&NET.ph==='hub'&&!FL&&DBX.duo.act===1&&UI.cur==='career'){duoIn(0);}netSync(0);}
  let ch=false;const ack=Number.isInteger(o.ack)?o.ack:0;while(NET.out.length&&NET.out[0].s<=ack){NET.out.shift();ch=true;}
  const m=o.out;if(m&&Number.isInteger(m.s)&&m.s>NET.lastIn&&typeof m.c==='string'&&m.c.length<=30000&&/^[a-z0-9]{1,8}$/.test(m.t)&&m.n>0&&m.n<=40){NET.lastIn=m.s;ch=true;if(m.i===0)NET.buf={t:m.t,n:m.n,c:[]};const b=NET.buf;if(b&&b.t===m.t&&m.i===b.c.length){b.c.push(m.c);if(b.c.length===b.n){NET.buf=null;netRein(b.t,b.c.join(''));}else if(netWart.on)netWart.on(b.c.length/b.n);}}
  if(o.lv&&typeof o.lv==='object'){const q=[netN(o.lv.r,1,2,1),netN(o.lv.i,-1,9,-1),netN(o.lv.t,0,999,0)];if(!NET.olv||NET.olv.join()!==q.join()){NET.olv=q;netLive();}}
  if(ch)netPub();if(!was)netUi();}
function netRein(t,c){NET.ein=(NET.ein||Promise.resolve()).then(async()=>{const d=netSan(JSON.parse(await unpack(c)),0,{n:0}),f=(netGast()?NETG:NETH)[t];if(f)await f(d);}).catch(e=>{console.warn('Online:',t,e&&e.message);if(netGast()&&(t==='patch'||t==='full'))netSend('want');});}
// ---- Verbinden, merken, trennen ----
async function netStart(role,code){try{const K=await onlDerive(code);NET.room=await MQ.use().join(K.room,K.key);}catch(e){NET.err=String(e&&e.code||e);NET.room=null;return false;}
  Object.assign(NET,{role,code,other:null,osid:null,out:[],lastIn:0,buf:null,base:null,ph:'hub',rdy:0,ordy:0,lv:null,olv:null,kette:null,ein:null});NET.unsub=NET.room.onPeers(ch=>netPeers(ch.peers));netPub();netMerk();clearInterval(NET.mt);NET.mt=setInterval(netMerk,20000);return true;}
function netMerk(){if(NET.room)lsSet('fgski_duell',JSON.stringify({r:NET.role,c:NET.code,t:Date.now()}));}
function netGemerkt(role,max){try{const o=JSON.parse(lsGet('fgski_duell')||'null');return o&&o.r===role&&onlCodeOk(o.c)&&Math.abs(Date.now()-o.t)<max?o.c:null;}catch(e){return null;}}
async function netStop(still){const g=netGast();clearInterval(NET.mt);if(NET.room){if(!still&&netOn()){netSend('bye');await new Promise(r=>setTimeout(r,500));}try{NET.unsub&&NET.unsub();}catch(e){}try{await NET.room.leave();}catch(e){}}lsSet('fgski_duell','');
  if(g&&NET.da){duoOut();if(NET.eigen!==undefined)DBX.duo=NET.eigen;}NET.eigen=undefined;NET.da=0;Object.assign(NET,{room:null,role:null,code:null,other:null,out:[],ph:'hub',rdy:0,ordy:0,base:null});}
// Zurück ins Allein-Spiel: Beim Gastgeber geht es an einem Handy weiter, der Gast landet auf der Startseite
async function netLeave(still){const g=netGast(),r=netF();if(r){const F=FL;if(!g){F.net=0;await netStop(still);if(F.R.final)return;if(!LIVE||!(LIVE instanceof LiveRun)){setLive(null);duoTurn(F.R.run);}return;}setLive(null);FL=null;$('#race').hidden=true;$('#pause').hidden=true;}
  await netStop(still);if(g)home();else if(UI.cur==='netw'){CT='over';UI.stack=[['home']];draw('career');}else if(UI.cur==='career')UI.redraw();}
function netUi(){if(UI.cur==='career'||UI.cur==='netw'||UI.cur==='netj')UI.redraw();else if(netWart.neu)netWart.neu();}
// Gegenseite ist neu da (erstes Mal oder nach dem Neuladen)
function netNeu(){if(!netGast()){netFull(1).then(()=>{if(NET.ph==='race'&&netF())netSend('race',netRace());netSend('rdy',NET.rdy);});}else{NET.ordy=0;if(netF()&&!FL.fertig){setLive(null);FL=null;$('#race').hidden=true;NET.ph='hub';CT='over';UI.stack=[['home']];if(DBX.duo){duoIn(1);draw('career');}toast('Verbindung neu aufgebaut','Das Rennen beginnt von vorn.');}}}
// ---- Abgleich: Gastgeber → Gast ----
// Wer gerade angezeigt wird (act), ist auf jedem Handy anders und gehört nicht zum Abgleich
var netBild=()=>{const o=netSan(netOrd(netKopie(ser('duo'))),0,{n:0});o.act=0;return o;};
async function netFull(o){if(!netOn()||netGast())return;clearTimeout(NET.ts);NET.base=netBild();return netSend('full',{D:NET.base,k:o?++NET.ep:NET.ep});}
async function netSync(o){if(!netOn()||netGast())return;clearTimeout(NET.ts);if(!NET.base)return netFull(o);const b=netBild(),p=netDiff(NET.base,b);NET.base=b;if(o)NET.ep++;if(p||o)return netSend('patch',{p:p||{},k:NET.ep,h:netHash(b)});}
// Wird beim Speichern aufgerufen. Rückgabe true: Der Gast speichert nichts auf seinem Gerät, sein Stand geht zum Gastgeber
function netSave(){if(!NET.room)return false;clearTimeout(NET.ts);if(netGast()){if(!NET.da)return false;if(NET.ph==='hub'&&DBX.duo)NET.ts=setTimeout(netS2,600);return true;}if(DUA&&DBX.duo&&DBX.duo.act===1)NET.ep++;if(NET.ph==='hub')NET.ts=setTimeout(()=>netSync(0),1200);return false;}
function netS2(){clearTimeout(NET.ts);const D=DBX.duo;if(!D||!D.S)return;const S=Object.assign({},D.S[1],{W:undefined}),a=D.W.ath.P2;return netSend('s2',{k:NET.ep,S,a:{n:a.n,r:a.r,look:a.look,bib0:a.bib0}});}
// Gast: Abbild übernehmen. Der Gastgeber zählt k hoch, wenn er auch den Stand von Spieler 2 geändert hat (Rennen, Pause, Saisonende). Ältere Meldungen des Gastes gelten dann nicht mehr
function netNimm(b,k){k=netN(k,0,1e9,0);const o=k!==NET.ep||!NET.da;NET.ep=k;const alt=DBX.duo,neu=Object.assign(JSON.parse(JSON.stringify(b)),{act:1}),S=alt&&NET.da&&alt.S[1],a=S&&alt.W.ath.P2;for(const s of neu.S)s.W=neu.W;if(!o&&S){neu.S[1]=S;S.W=neu.W;for(const k of ['n','r','look','bib0','eff'])neu.W.ath.P2[k]=a[k];}
  if(NET.eigen===undefined)NET.eigen=alt||null;DBX.duo=neu;NET.da=1;if(DUA)DBX.career=neu.S[1];if(FL&&FL.net){FL.W=neu.W;for(const p of FL.P)p.S=neu.S[p.k];if(FL.cur){FL.S=FL.cur.S;FL.me=ME(FL.S);}}}
// ---- Rennen: alles, was der Gast für seinen Lauf braucht ----
var netE=x=>x?{t:x.time,d:x.dnf||0,s:(x.splits||[]).map(r2),v:Math.round(x.vmax||0),p:x.perfect||0,a:Math.round(x.maxAir||0),x:x.pen||0}:null;
function netD(x){if(!x)return null;const t=x.t==null?null:r2(netN(x.t,10,600,600));return {time:t,dnf:t==null?(['Einfädler','Torfehler','Sturz','Sturz ins Netz','Sturz bei der Landung','Aufgegeben'].includes(x.d)?x.d:'Torfehler'):null,splits:(Array.isArray(x.s)?x.s:[]).slice(0,8).map(s=>r2(netN(s,0,600,0))),vmax:netN(x.v,0,200,0),perfect:netN(x.p,0,200,0),maxAir:netN(x.a,0,150,0),pen:netN(x.x,0,99,0),vf:0,turns:0};}
var netAlle=r=>{const o={};for(const k in r)o[k]=netE(r[k]);return o;},netAll2=r=>{const o={};for(const k in r||{}){const x=netD(r[k]);if(x)o[k]=x;}return o;};
function netRace(){const F=FL,R=F.R,c=R.cond;return {e:R.ev,c:{wx:c.wx,snow:c.snow,temp:c.temp,wind:c.wind},seed:R.seed,ki:R.ki,mn:R.majorName,run:R.run,L:R.list.map(e=>e.id),P:F.P0.map(p=>p.k),r1:netAlle(R.r1),r2:netAlle(R.r2)};}
function netBau(m){const D=DBX.duo,W=D.W,e=m.e,sx=ME(D.S[0]).sx;if(!VENUES[e.v]||!DISC[e.disc]||!SNOW[m.c.snow]||!WEATHER[m.c.wx])throw Error('Rennen');const R={ev:e,sx,disc:e.disc,tier:4,cond:Object.assign({},m.c,{sn:SNOW[m.c.snow]}),seed:String(m.seed),runs:DISC[e.disc].runs,vid:e.v,list:m.L.filter(id=>W.ath[id]).map((id,i)=>({id,a:W.ath[id],bib:i+1})),me:null,r1:netAll2(m.r1),r2:netAll2(m.r2),run:m.run===2?2:1,ki:netN(m.ki,.8,2,1),majorName:m.mn};
  const P=m.P.map(k=>({k,S:D.S[k],id:ME(D.S[k]).id}));FL={kind:'duo',net:1,gast:1,W,R,P,P0:P,hum:P.map(p=>p.id),after:duoEnd};const p=P.find(p=>p.k===1);duoSet(p||P[0]);return R;}
// Mein Lauf ist im Ziel: Ergebnis zur Gegenseite. Der Gastgeber braucht es nicht zu schicken, der Gast bekommt es mit der nächsten Runde
function netFertig(run,x){if(NET.room){NET.lv={r:run,i:x.time==null?9:8,t:x.time==null?0:r2(x.time+(run===2&&FL.R.r1[FL.me.id]?FL.R.r1[FL.me.id].time:0))};netPub();}if(netGast())netSend('res',{run,x:netE(x)});}
// Weiter nach dem eigenen Lauf (oder wenn die Gegenseite fertig ist)
function netNext(run){const F=FL,R=F.R,L=run===1?R.list:order2(R),res=run===1?R.r1:R.r2,offen=F.hum.filter(h=>L.some(e=>e.id===h)&&!res[h]);
  if(F.inE)return finalBoard();if(offen.length)return netWart(run);if(netGast()){if(run===1&&R.runs===2?F.in2:F.inE)return run===1&&R.runs===2?netTafel():finalBoard();return netWart(run);}
  if(run===1&&R.runs===2)return netLauf2();netWart.neu=null;finalBoard();}
async function netLauf2(){const F=FL,R=F.R;if(F.in2)return netTafel();R.run=2;await busy('2. Durchgang: Kurs wird neu gesteckt',()=>simField(F,2));if(FL!==F)return;F.in2=1;netSend('r2',{r1:Object.fromEntries(F.hum.map(h=>[h,netE(R.r1[h])])),r2:netAlle(R.r2)});netTafel();}
// Zwischenstand nach dem 1. Lauf mit beiden Spielern
function netTafel(){const F=FL,R=F.R,q=order2(R),ich=F.P0.find(p=>p.k===netIch()),da=ich&&q.some(e=>e.id===ich.id)&&!R.r2[ich.id];R.run=2;netWart.neu=null;UI.cur='race';$('#race').hidden=true;over(`<div class="board"><div class="hd ${hdCls(R)}"><b>${VENUES[R.vid].n}, 1. Lauf</b><span>Zwischenstand</span></div><div class="bd" id="bd">${boardRows(R,1,R.list)}</div></div><div class="acts">${btn(da?'2. Durchgang':'Weiter','nlT2')}</div>`);const m=$('#bd .me');if(m)m.scrollIntoView({block:'center'});if(ich&&!da&&!R.r2[ich.id])toast('Nicht im 2. Durchgang',R.r1[ich.id].time==null?R.r1[ich.id].dnf:'Nur die besten '+q.length+' starten noch einmal.');}
// Warten auf die Gegenseite, mit ihren Zwischenzeiten
function netWart(run){const F=FL,z=()=>{if(FL!==F||!$('#nlW'))return;const o=NET.olv,on=netOn(),e=o&&o[0]===run&&o[1]>=0?o[1]>7?'Ist im Ziel, das Ergebnis kommt gleich':`Zwischenzeit ${o[1]+1}: ${fmtT(o[2])}`:'';$('#nlW').textContent=on?e||'Ist noch nicht im Ziel':'Verbindung unterbrochen, wird neu aufgebaut';};
  UI.cur='race';$('#race').hidden=true;const wer=netEr(),fr=F.hum.some(h=>{const L=run===1?F.R.list:order2(F.R);return h!==ME(DBX.duo.S[netIch()]).id&&L.some(e=>e.id===h)&&!(run===1?F.R.r1:F.R.r2)[h];});
  over(`<div class="board"><div class="hd ${hdCls(F.R)}"><b>${VENUES[F.R.vid].n}</b><span>${F.R.runs===2?run+'. Lauf':DISC[F.R.disc].n}</span></div><div class="bd ana" style="text-align:center"><p style="font-weight:600;font-size:21px;margin:12px 0 4px">${fr?`Warte auf ${wer}`:'Ergebnis wird übertragen'}</p><p class="tip" id="nlW"></p></div></div><div class="acts">${netGast()?btn('Verlassen','nlX','sec'):fr?btn(`Lauf von ${wer} simulieren`,'nlSim','sec'):''}</div>`);netWart.neu=z;netWart.run=run;z();}
// Zwischenzeiten live: eigene melden, fremde neben der Uhr zeigen
function netSplit(i,t){if(!netF()||!NET.room)return;NET.lv={r:FL.R.run,i,t:r2(t)};netPub();netLive();}
function netLive(){if(netWart.neu)netWart.neu();const o=NET.olv,L=LIVE instanceof LiveRun&&netF()?LIVE:null;let e=$('#hDuo');if(!L||!o||o[0]!==FL.R.run||o[1]<0){if(e)e.hidden=true;return;}if(!e){e=document.createElement('div');e.id='hDuo';$('#hTitle').before(e);}
  const i=o[1],m=i>7?null:L.R.splits[i],b=L.o.base||0;e.hidden=false;if(i>7){e.innerHTML=`<b>${netEr()}</b> <span>${i===9?'Ausgeschieden':`Ziel ${fmtT(o[2])}`}</span>`;return;}e.innerHTML=`<b>${netEr()}</b> <span>Z${i+1}</span> <span class="${m==null?'':m+b<=o[2]?'good':'bad'}">${m==null?fmtT(o[2]):fmtG(r2(m+b-o[2]))}</span>`;}
// ---- Nachrichten beim Gastgeber ----
var NETH={
  s2:d=>{if(NET.ph!=='hub'||FL&&FL.hum||!d||d.k!==NET.ep||!d.S||!d.a)return;const D=DBX.duo,A=D.S[1],S=d.S,a=D.W.ath.P2;for(const k in A.at)S.at[k]=netN(S.at&&S.at[k],0,99,A.at[k]);for(const k of ['money','xp'])S[k]=Math.round(netN(S[k],0,1e9,A[k]));for(const [k,m] of [['fatigue',100],['moral',100],['fan',100],['ap',3],['summer',8]])if(S[k]!=null)S[k]=netN(S[k],0,m,A[k]);S.form=netN(S.form,-5,5,0);
    S.owned=(Array.isArray(S.owned)?S.owned:[]).filter(i=>ITEM(i));for(const k in A.gear)if(!S.gear||!ITEM(S.gear[k]))(S.gear=S.gear||{})[k]=A.gear[k];if(!COACHES.some(c=>c.id===S.coach))S.coach='c0';if(!BRANDS.some(b=>b.id===S.brand))S.brand='b0';if(!DIFFS[S.diff])S.diff=A.diff;for(const k of ['skip','news','goals','hist','offers','buf','folg'])if(!Array.isArray(S[k]))S[k]=A[k]||[];
    Object.assign(S,{mode:'career',duo:1,mid:'P2',tier:4,tstat:A.tstat,res:A.res,hist:A.hist,ach:Object.assign({},A.ach,S.ach)});S.W=D.W;D.S[1]=S;a.n=onlName(d.a.n);if(a.n===ME(D.S[0]).n)a.n+=' 2';for(const k of DIDS)a.r[k]=netN(d.a.r&&d.a.r[k],0,99,a.r[k]);if(d.a.look&&typeof d.a.look==='object')a.look=d.a.look;a.bib0=netN(d.a.bib0,1,60,11);syncMe(S);save('duo');if(UI.cur==='career'&&CT==='over')UI.redraw();},
  rdy:d=>{NET.ordy=d?1:0;netUi();netLos();},
  res:d=>{const F=FL;if(!netF()||!d)return;const run=d.run===2?2:1,R=F.R,id=ME(DBX.duo.S[1]).id,res=run===1?R.r1:R.r2;if(!F.hum.includes(id)||res[id]||run>R.run)return;const x=netD(d.x);if(!x)return;res[id]=x;if(netWart.neu&&netWart.run===run)netNext(run);},
  want:()=>netFull(NET.ph==='race'?1:0),bye:async()=>{toast(`${netEr()} hat die Verbindung getrennt`,'Ihr könnt an einem Handy weiterspielen.');await netLeave(1);}};
// ---- Nachrichten beim Gast ----
var NETG={
  full:d=>{if(!d.D||!d.D.W||!d.D.W.ath||!Array.isArray(d.D.S)||d.D.S.length!==2)throw Error('Stand');NET.base=d.D;const neu=!NET.da;netNimm(d.D,d.k);if(neu||UI.cur==='netj'){duoIn(1);CT='over';UI.stack=[['home']];if(UI.cur!=='race')draw('career');sfx.cheer();}else netUi();},
  patch:d=>{if(!NET.base)throw Error('Grundlage');const b=netOrd(netPatch(NET.base,d.p));if(netHash(b)!==d.h){NET.base=null;throw Error('Prüfsumme');}NET.base=b;netNimm(b,d.k);if(NET.ph==='hub'&&UI.cur==='career'&&CT==='over')UI.redraw();},
  rdy:d=>{NET.ordy=d?1:0;netUi();},
  stop:()=>{NET.ph='hub';NET.rdy=NET.ordy=0;duoIn(1);UI.stack=[['home']];if(UI.cur==='netw')draw('career');},
  race:d=>{NET.ph='race';NET.rdy=0;NET.lv=null;NET.olv=null;duoIn(1);const R=netBau(d);if(R.run===2)FL.in2=1;UI.ret={c:'career',s:[['home']]};const S=DBX.duo.S[1];if(R.ev.major&&NET.mjI!==DBX.duo.W.year&&FL.P0.some(p=>p.k===1)&&R.run===1&&!R.r1[FL.me.id]){NET.mjI=DBX.duo.W.year;S.mjI=0;return mjOpen(S,R.ev);}duoTurn(R.run);},
  r2:d=>{const F=FL;if(!netF())return;const R=F.R;Object.assign(R.r1,netAll2(d.r1));R.r2=Object.assign(netAll2(d.r2),R.r2);F.in2=1;if(netWart.neu)netTafel();},
  end:d=>{const F=FL;NET.ph='hub';if(!netF())return;const R=F.R;Object.assign(R.r1,netAll2(d.r1));Object.assign(R.r2,netAll2(d.r2));F.inE=1;F.sumG=d.sum;F.rec=d.rec;if(netWart.neu){netWart.neu=null;finalBoard();}},
  season:d=>{NET.ph='hub';NET.rdy=0;duoIn(1);duoSeasonPage(d.O,d.H,d.vj);},
  bye:async()=>{toast(`${netEr()} hat die Verbindung getrennt`,'Der Spielstand liegt auf dem anderen Handy.');await netLeave(1);}};
// Endstand beim Gast: gewertet hat schon der Gastgeber
function netFinal(R){const f=classify(R);for(const x of f)if(x.rk&&!R.ev.major)x.p=R.ev.fin&&x.rk>15?0:WCP[x.rk-1]||0;R.newRec=!!FL.rec;return R.final=f;}
// ---- Bereit: Beide müssen das nächste Rennen freigeben ----
function netReady(v){NET.rdy=v?1:0;if(netGast()&&v)netS2();netSend('rdy',NET.rdy);if(v){if(UI.cur!=='netw')go('netw');netLos();}}
async function netLos(){if(netGast()||!NET.rdy||!NET.ordy||NET.ph!=='hub'||!netOn())return;NET.rdy=NET.ordy=0;NET.ph='race';NET.lv=NET.olv=null;duoIn(0);UI.stack=[['home']];UI.cur='career';UI.arg=null;if(duoNext())await duoRace();else await duoSeasonEnd();}
SCR.netw=()=>{const D=DBX.duo,e=duoNext(),on=netOn();return page('Gleich geht es los',`<div class="slim">${D.S.map((s,i)=>{const r=i===netIch()?NET.rdy:NET.ordy;return `<div class="dut" style="--c:${duoCol(i)};opacity:${r?1:.55}">${flagSvg(ME(s).nat)}<span><b>${esc(ME(s).n)}</b><small>${r?'Bereit':i===netIch()?'':on?s.summer?'Noch im Sommertraining':'Noch in der Vorbereitung':'Nicht verbunden'}</small></span></div>`;}).join('')}<p class="mut">${e?`Sobald ihr beide bereit seid, beginnt das Rennen in ${VENUES[e.v].n}. Ihr fahrt gleichzeitig, jeder auf seinem Handy.`:'Sobald ihr beide bereit seid, wird die Saison abgeschlossen.'}</p></div>`,{foot:btn('Noch nicht bereit','back','sec')});};
// ---- Karte in der Karriere, Beitreten ----
function netCard(){if(NET.room){const on=netOn(),alt=NET.other&&NET.other.ver!==NET.ver;
    if(netGast())return `<section class="crd nlc"><h2>Online</h2><p class="${on?'good':'bad'}">${on?`Verbunden mit ${netEr()}`:'Verbindung unterbrochen, wird neu aufgebaut'}</p><p class="mut">Der Spielstand liegt auf dem Handy von ${netEr()}.</p>${btn('Verlassen','nlX','sec sm')}</section>`;
    return `<section class="crd nlc"><h2>Online</h2>${on?`<p class="good">${netEr()} ist verbunden und fährt auf dem eigenen Handy.</p>`:alt?'<p class="bad">Das andere Handy hat eine andere Version des Spiels. Bitte beide aktualisieren.</p>':`<p>Auf dem anderen Handy: „2-Spieler-Karriere“, „Mit Code beitreten“ und diesen Code eingeben. Oder schick die Einladung.</p>`}<p class="nlk" data-nt>${onlFmt(NET.code)}</p><div class="grid g2">${navigator.share?btn('Einladung senden','nlShare','sm'):''}${btn('Einladung kopieren','nlCopy',(navigator.share?'sec ':'')+'sm')}${btn('Trennen','nlX','sec sm')}</div></section>`;}
  if(!netAvail())return window.claude&&claude.use?'<section class="crd"><h2>Auf zwei Handys</h2><p class="mut">Online zu zweit geht auf der Website und in der Android-App, nicht hier in Claude.</p></section>':'';
  return `<section class="crd nlc"><h2>Auf zwei Handys</h2><p class="mut">Jeder fährt auf seinem eigenen Handy, gleichzeitig im selben Rennen.</p><div class="grid g2">${btn('Online verbinden','nlHost','sm')}${btn('Mit Code beitreten','go:netj','sec sm')}</div></section>`;}
function netEinl(){const b=location.protocol==='https:'&&!window.Capacitor?location.origin+location.pathname:NET_WEB;return tr('Fahr mit mir die 2-Spieler-Karriere in Ski Alpin World Cup.')+'\n'+b+'#duell='+NET.code+'\nCode: '+onlFmt(NET.code);}
SCR.netj=()=>{const m=/[#&]duell=([0-9A-Za-z-]{20,60})/.exec(location.hash||''),v=NET.tip!=null?NET.tip:m?onlFmt(onlNorm(m[1])):onlFmt(netGemerkt('g',864e5)||'');return page('Mit Code beitreten',`<div class="slim">${netAvail()?`<p>Den Code bekommst du von Spieler 1. In seiner 2-Spieler-Karriere tippt er auf „Online verbinden“.</p><label class="field"><span>Code</span><input type="text" id="nlC" value="${esc(v)}" data-i="nlT" maxlength="400" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"></label>${NET.meld?`<p class="bad">${NET.meld}</p>`:''}${NET.room?`<p class="mut">${NET.other&&!netOn()?'Das andere Handy hat eine andere Version des Spiels. Bitte beide aktualisieren.':NET.other?'Verbunden. Der Spielstand wird übertragen.':'Verbunden mit dem Dienst. Warte auf Spieler 1.'}</p>`:'<p class="mut">Groß- und Kleinschreibung und Bindestriche sind egal. Deine eigenen Spielstände bleiben erhalten.</p>'}<p class="mut">Die Verbindung läuft verschlüsselt über öffentliche Vermittlungsserver. Mehr dazu steht in der Datenschutzerklärung.</p>`:'<p>Auf diesem Gerät ist die Online-Verbindung nicht möglich. Nimm die Website oder die Android-App.</p>'}</div>`,{foot:netAvail()?NET.room?btn('Abbrechen','nlX','sec'):btn('Beitreten','nlJoin'):''});};
async function netHost(){const c=netGemerkt('h',432e5)||onlNewCode();let ok;await busy('Verbinde',async()=>{ok=await netStart('h',c);});if(!ok){toast('Keine Verbindung','Prüft, ob beide Handys Internet haben, und versucht es noch einmal.');}UI.redraw();}
// Ganze Einladung eingefügt? Dann zählt nur der Code darin
async function netJoin(){const e=String($('#nlC')?$('#nlC').value:NET.tip),m=/duell=([0-9A-Za-z-]+)/.exec(e),c=m?onlNorm(m[1]).slice(0,27):onlNorm(e);NET.tip=onlFmt(c);if(!onlCodeOk(c)){NET.meld=c.length<27?'Der Code ist zu kurz. Er hat 27 Zeichen.':'Der Code stimmt nicht. Bitte auf Tippfehler prüfen.';return UI.redraw();}NET.meld='';NET.da=0;NET.eigen=undefined;let ok;await busy('Verbinde',async()=>{ok=await netStart('g',c);});if(!ok)NET.meld='Keine Verbindung. Prüft, ob beide Handys Internet haben, und versucht es noch einmal.';else{try{if(/duell=/.test(location.hash))history.replaceState(history.state,'',location.pathname+location.search);}catch(e){}}UI.redraw();}
// Nach dem Neuladen wieder verbinden: Gastgeber beim Öffnen der 2-Spieler-Karriere, Gast gleich beim Start
function netWieder(){if(NET.room||NET.bz||!netAvail())return;const c=netGemerkt('h',432e5);if(!c)return;NET.bz=1;netStart('h',c).then(()=>{NET.bz=0;netUi();});}
function netBoot(){if(!netAvail())return;if(/[#&]duell=/.test(location.hash||'')){NET.tip=null;return go('netj');}const c=netGemerkt('g',6e5);if(c){NET.tip=onlFmt(c);go('netj');netJoin();}}
Object.assign(ACT,{nlHost:()=>netHost(),nlJoin:()=>netJoin(),nlT:v=>{NET.tip=v;},nlX:async()=>{if(NET.other&&!await ask('Verbindung trennen?',netGast()?'Du kannst mit demselben Code wieder beitreten.':'Ihr könnt an einem Handy weiterspielen und euch später neu verbinden.','Trennen'))return;NET.tip=null;NET.meld='';await netLeave();if(UI.cur==='netj')UI.redraw();},
  nlCopy:async()=>{try{await navigator.clipboard.writeText(netEinl());toast('Einladung kopiert','Schick sie deinem Mitspieler.');}catch(e){toast('Kopieren nicht möglich','Schreib den Code ab oder nutze „Einladung senden“.');}},nlShare:()=>{navigator.share({text:netEinl()}).catch(()=>{});},
  nlT2:()=>duoTurn(2),nlSim:()=>{const F=FL;if(!netF()||netGast())return;const run=netWart.run,R=F.R,S=DBX.duo.S[1],id=ME(S).id,L=run===1?R.list:order2(R),res=run===1?R.r1:R.r2;if(!res[id])res[id]=autoMyRun(S,R,run,L.findIndex(e=>e.id===id));netNext(run);}});
