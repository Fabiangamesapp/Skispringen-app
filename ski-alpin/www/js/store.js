'use strict';
// ===== Speichern: localStorage mit Sicherungskopie, dazu Claude-Konto (wenn die Seite dort läuft) und Export als Text =====
var DBX={career:null,season:null,champ:null,custom:[],pb:{},ghost:{},quick:null};
var SKEY={career:'fgski_career',season:'fgski_season',champ:'fgski_champ',custom:'fgski_custom',pb:'fgski_pb',ghost:'fgski_ghost',quick:'fgski_quick'};
var MEMS={};
function lsGet(k){try{const v=localStorage.getItem(k);return v==null?MEMS[k]||null:v;}catch(e){return MEMS[k]||null;}}
function lsSet(k,v){MEMS[k]=v;try{localStorage.setItem(k,v);return true;}catch(e){return false;}}
function save(w){const o=DBX[w];if(o&&o.W)o.savedAt=Date.now();const j=JSON.stringify(o,(k,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*100)/100:v);
  if(w==='career'){const old=lsGet(SKEY.career);if(old&&old.length>200&&Date.now()-(save.b||0)>6e4){save.b=Date.now();try{localStorage.setItem(SKEY.career+'_b',old);}catch(e){}}}
  const ok=lsSet(SKEY[w],j);if(!ok&&!save.warn){save.warn=1;toast('Speicher voll oder gesperrt','Dein Fortschritt bleibt nur bis zum Schließen erhalten. Sichere ihn in den Einstellungen als Text.');}cloudPush(w);return ok;}
function loadAll(){for(const k in SKEY){const v=lsGet(SKEY[k]);if(!v)continue;try{const o=JSON.parse(v);if(o)DBX[k]=o;}catch(e){if(k==='career'){try{DBX.career=JSON.parse(lsGet(SKEY.career+'_b'));}catch(_){}}}}migrate();}
// 2.7: Tore nach FIS-Regel neu gesteckt, dazu echtes Tempo auf den Abfahrten. Alte Rekorde und Bestzeiten passen nicht mehr dazu
function migrate(){if(DBX.career)delete DBX.career.tb;for(const w of ['career','season']){const W=DBX[w]&&DBX[w].W;if(!W)continue;if(W.cv!==6){W.rec={};W.cv=6;}
    // 2.8 bis 3.1: Technikhänge aus Geodaten, Bahnrekorde dort beginnen neu
    // 3.19: Sprungweiten und Tempo nach Messwerten. Wo die Strecke deutlich langsamer wurde, beginnen die Rekorde neu
    if(W.tg!==9){for(const k in W.rec)if(/^(garmisch|groeden)\|(DH|SG)|^cortina\|DH/.test(k))delete W.rec[k];}
    if(!(W.tg>=8)){for(const k in W.rec){const [v,d,x]=k.split('|'),sp=d==='DH'||d==='SG';if(v==='narvik'||v==='snowbasin'||v==='crans'&&(!sp||x==='W')||!sp&&['saalbach','cortina'].includes(v)||d==='GS'&&['garmisch','courchevel'].includes(v))delete W.rec[k];}if(!(W.tg>=7)){for(const k in W.rec)if(['mayrhofen','hippach','valcenis','oberjoch','hasliberg','shahdag','zauchensee','chatel','sarntal'].includes(k.split('|')[0]))delete W.rec[k];if(!(W.tg>=6)){for(const k in W.rec){const p=k.split('|');if(['caterina','passthurn','orcieres','sellanevea','bjelas','zinal'].includes(p[0])&&/DH|SG/.test(p[1]))delete W.rec[k];}if(!(W.tg>=5)){const neu=['suomu','turnau','verbier','lamolina','baqueira','stanton'].concat(W.tg===4?[]:['altabadia','fassa','obereggen','zinal','sestriere','valloire','berchtes'],W.tg>=3?[]:['beaver','copper','killington','sunvalley','courchevel','chamonix','gosau','jasna','soldeu'],W.tg>=2?[]:['kitz','gurgl','flachau','garmisch','are']);for(const k in W.rec){const p=k.split('|');if(TECHG[p[0]+p[1]]&&(!W.tg||neu.includes(p[0])&&p[0]+p[1]!=='altabadiaGS'))delete W.rec[k];}}}}}W.tg=9;
    // Narvik hat die Rennen im März 2027 abgesagt, gefahren wird in Kvitfjell
    if(W.year===2027&&W.cal&&W.cal.W)for(const e of W.cal.W)if(e.v==='narvik'&&!e.major&&!(W.ev||{})[e.id])e.v='kvitfjell';}
  const alt=k=>{const p=k.split('|');return !k.endsWith(p[3]==='leicht'?'|6':'|7')||TECHG[p[0]+p[1]]&&p[4]!=='t'+(TECHG[p[0]+p[1]].ver||'');};
  for(const k in DBX.pb)if(alt(k))delete DBX.pb[k];for(const k in DBX.ghost)if(alt(k)||!DBX.ghost[k].d)delete DBX.ghost[k];}
function wipe(w){DBX[w]=w==='custom'?[]:w==='pb'||w==='ghost'?{}:null;try{localStorage.removeItem(SKEY[w]);}catch(e){}delete MEMS[SKEY[w]];cloudPush(w);}
async function pack(json){const cs=new CompressionStream('gzip'),w=cs.writable.getWriter();w.write(new TextEncoder().encode(json));w.close();const u=new Uint8Array(await new Response(cs.readable).arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}
async function unpack(d){const b=atob(d),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const ds=new DecompressionStream('gzip'),w=ds.writable.getWriter();w.write(u);w.close();return new Response(ds.readable).text();}
// Konto-Speicher: gleiche Technik wie im Skisprungspiel, eigener Ablageort
var CLD={ok:false,ref:{},t:{},txt:'Auf diesem Gerät gespeichert'};
async function cloudInit(){if(!window.claude||!claude.use)return;try{const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);const uid=user?await user.id():null;if(!db||!uid)return;for(const w of ['career','season'])CLD.ref[w]=db.doc('data/users/'+uid+'/ski_'+w);CLD.ok=true;CLD.txt='Im Claude-Konto gesichert';
    for(const w of ['career','season']){const s=await CLD.ref[w].get();const o=s&&s.exists?s.data():null,loc=DBX[w];if(o&&o.d&&(!loc||o.ts>(loc.savedAt||0)+1500)&&UI.cur==='home'){try{const j=await unpack(o.d);DBX[w]=JSON.parse(j);migrate();lsSet(SKEY[w],j);UI.redraw();}catch(e){}}else if(loc&&(!o||(loc.savedAt||0)>o.ts+1500))cloudPush(w);}}catch(e){CLD.ok=false;CLD.txt='Konto-Speicher nicht erreichbar, auf dem Gerät gespeichert';}}
function cloudPush(w){if(!CLD.ok||!CLD.ref[w])return;clearTimeout(CLD.t[w]);CLD.t[w]=setTimeout(async()=>{try{const o=DBX[w];if(!o){await CLD.ref[w].set({d:'',ts:Date.now()});return;}const d=await pack(JSON.stringify(o));if(d.length<240000)await CLD.ref[w].set({d,ts:o.savedAt||Date.now(),v:1});else CLD.txt='Spielstand zu groß für das Konto, auf dem Gerät gespeichert';}catch(e){CLD.txt='Konto-Speicher nicht erreichbar, auf dem Gerät gespeichert';}},2500);}
async function exportSave(){return 'FGSKI1:'+await pack(JSON.stringify({career:DBX.career,season:DBX.season,custom:DBX.custom,pb:DBX.pb}));}
async function importSave(t){t=t.trim();if(!t.startsWith('FGSKI1:'))throw Error('Kein gültiger Spielstand');const o=JSON.parse(await unpack(t.slice(7)));if(o.career&&(!o.career.W||!o.career.W.ath))throw Error('Spielstand beschädigt');for(const k of ['career','season','custom','pb'])if(o[k]!=null)DBX[k]=o[k];migrate();for(const k of ['career','season','custom','pb'])if(o[k]!=null)save(k);}
var DEMO=null;function WORLD(){if(DBX.career&&DBX.career.W)return DBX.career.W;if(DBX.season&&DBX.season.W)return DBX.season.W;return DEMO||(DEMO=newWorld('demo2026'));}
