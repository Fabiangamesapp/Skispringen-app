'use strict';
// ===== Sprachen: Quelltexte sind deutsch, übersetzt wird beim Anzeigen (js/lang-data.js) =====
var LANGS={de:['Deutsch','de-DE'],en:['English','en-GB'],fr:['Français','fr-FR'],it:['Italiano','it-IT'],es:['Español','es-ES']};
var LG='de',LX={},LP=[],LC=new Map(),LMISS=null;
// Zeilen: deutsch | en | fr | it | es. {} im Deutschen ist ein Platzhalter, {1} {2} … in der Übersetzung
function langData(txt){const E=/[.*+?^$()|[\]\\]/g;for(const z of txt.split('\n')){if(!z||z[0]==='#')continue;const a=z.split('|').map(x=>x.trim());if(a.length<2)continue;if(a[0].includes('{}')){const p=a[0].split('{}');LP.push({r:new RegExp('^'+p.map(x=>x.replace(E,'\\$&')).join('([\\s\\S]+?)')+'$'),k:p.reduce((s,x)=>s+x.length,0),p:p.reduce((m,x)=>x.length>m.length?x:m,''),a});}else LX[a[0]]=a;}LP.sort((x,y)=>y.k-x.k);LC.clear();}
var LK=()=>Object.keys(LANGS).indexOf(LG);
function pickL(a){return a[LK()]||a[1];}
function tr(s){if(LG==='de'||typeof s!=='string'||!/[A-Za-zÄÖÜäöüß]{2}/.test(s))return s;let r=LC.get(s);if(r!==undefined)return r;const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s);r=m[1]+trC(m[2])+m[3];if(LC.size>4000)LC.clear();LC.set(s,r);return r;}
function trP(c,lo,hi){for(const q of LP){if(q.k<lo||q.k>=hi||q.p&&!c.includes(q.p))continue;const m=q.r.exec(c);
    // reicht ein Platzhalter über ein Satzende, passt das Muster nicht (außer es endet mit einem Platzhalter)
    if(m&&!(!q.a[0].endsWith('{}')&&m.slice(1).some(x=>/[.!?] [A-ZÄÖÜ]/.test(x))))return pickL(q.a).replace(/\{(\d)\}/g,(_,i)=>tr(m[+i]||''));}return null;}
function trC(s){const c=s.replace(/\s+/g,' '),x=LX[c];if(x)return pickL(x);const col=LG==='fr'?' : ':': ';
  let r=trP(c,14,1e9);if(r!=null)return r;
  let m=/^(.+?[.!?]) ([A-ZÄÖÜ„{0-9].*)$/.exec(c);if(m&&!/^(Dr|St|\d+)\.$/.test(m[1])){const a=m[1],b=LX[a]?pickL(LX[a]):a.endsWith('.')?tr(a.slice(0,-1))+'.':tr(a);return b+' '+tr(m[2]);}
  m=/^(.*\D) (\d{4}\/\d\d)$/.exec(c);if(m)return tr(m[1])+' '+m[2];
  r=trP(c,0,14);if(r!=null)return r;
  if(/.:$/.test(c))return tr(c.slice(0,-1))+col.trimEnd();
  // Aufzählungen: Teile einzeln
  for(const sep of [': ',', ',' (']){const i=c.indexOf(sep);if(i>0){const a=c.slice(0,i),b=c.slice(i+sep.length);if(sep===' ('){if(b.endsWith(')'))return tr(a)+' ('+tr(b.slice(0,-1))+')';continue;}return tr(a)+(sep===': '?col:sep)+tr(b);}}
  if(/\.$/.test(c)&&LX[c.slice(0,-1)])return pickL(LX[c.slice(0,-1)])+'.';if(LMISS)LMISS.add(c);return s;}
// ---- Anzeige: Textknoten übersetzen, bevor der Browser zeichnet ----
var LS=new WeakMap(),LOBS=null,LATT=['aria-label','placeholder'];
function trNode(n){const p=n.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)||p.hasAttribute&&p.hasAttribute('data-nt'))return;const o=LS.get(n),v=n.data;if(o&&o.o===v&&o.l===LG)return;const src=o&&o.o===v?o.s:v,t=tr(src);if(t!==src||o)LS.set(n,{s:src,o:t,l:LG});if(t!==v)n.data=t;}
function trAttr(e){for(const k of LATT)if(e.hasAttribute(k)){const m=LS.get(e)||{},v=e.getAttribute(k),src=m[k]&&m[k][1]===v?m[k][0]:v,t=tr(src);m[k]=[src,t];LS.set(e,m);if(t!==v)e.setAttribute(k,t);}}
function trTree(e){if(e.nodeType===3)return trNode(e);if(e.nodeType!==1)return;trAttr(e);const w=document.createTreeWalker(e,5);let n;while(n=w.nextNode())n.nodeType===3?trNode(n):trAttr(n);}
function setLang(l,first){if(!LANGS[l])l='en';LG=l;LC.clear();document.documentElement.lang=l;if(!first){try{localStorage.setItem('fgski_lang',l);}catch(e){}if(typeof extraPush==='function')extraPush();}
  if(LOBS)LOBS.disconnect();trTree(document.body);if(l!=='de'){LOBS=LOBS||new MutationObserver(L=>{for(const m of L)if(m.type==='characterData')trNode(m.target);else for(const n of m.addedNodes)trTree(n);});LOBS.observe(document.body,{childList:true,subtree:true,characterData:true});}
  if(typeof VO!=='undefined'){VO.v=null;}}
function firstLang(){try{for(const k of ['fgski_lang','skisprung_lang']){const l=localStorage.getItem(k);if(l&&LANGS[l])return l;if(l)return 'en';}}catch(e){}const n=(navigator.language||'de').slice(0,2).toLowerCase();return LANGS[n]?n:'en';}
var dec=s=>LG==='en'?String(s).replace(',','.'):String(s).replace('.',',');
if(typeof module!=='undefined')Object.assign(globalThis,{tr,LANGS,langData,dec});

// Andere Sprache als Deutsch: Übersetzungen so früh wie möglich anfordern, das Menü wartet darauf
if(typeof document!=='undefined'&&firstLang()!=='de'){const e=document.querySelector('script[type="text/nach"][src*="js/lang-data.js"]');if(e){const l=document.createElement('link');l.rel='preload';l.as='script';l.href=e.getAttribute('src');document.head.append(l);}}
