'use strict';
// ===== Start, Hauptschleife, Menühintergrund =====
var MENU=null,LASTT=0,menuOn=false,menuBusy=false;
function menuScene(on){menuOn=on;if(MENU instanceof CharScene){MENU.dispose();MENU=null;}if(on&&!LIVE)startMenu();else if(MENU&&!on){MENU.dispose();MENU=null;}}
async function startMenu(){if(MENU||menuBusy||!GX.ok)return;menuBusy=true;try{await frame2();const C=makeCourse('altabadia','GS','M','menue',1),cond={wx:'sonne',snow:'kompakt',sn:SNOW.kompakt,wind:0};SK.decode();const W=loadWorld(C,cond,{});const x=simRun(C,perfFrom({tech:97},{disc:'GS'}),{err:0,errA:0,margin:.45,wob:.3,react:1,risk:.97,press:1},cond,4,{trace:1});if(menuOn&&!LIVE)MENU=new MenuScene(C,x.trace);}finally{menuBusy=false;}}
// Bildrate: Auf Bildschirmen mit 120 oder 144 Hz reicht jedes zweite Bild. Das halbiert Rechenlast und Akkuverbrauch. „Maximum“ in den Einstellungen nutzt alle Bilder
var HZ={ms:16.7,t:0,k:0};
function sparBild(t){HZ.ms+=(clamp(t-HZ.t,2,40)-HZ.ms)*.04;HZ.t=t;const n=CFG.fps==='max'?1:HZ.ms<9.6?Math.max(2,Math.round(16.7/HZ.ms)):1;HZ.k=(HZ.k+1)%n;if(HZ.k)return true;
  // Pause: Das Bild steht, es genügt hin und wieder eines. Vorschau aus dem Bild gescrollt: gar keines
  if(LIVE&&LIVE.paused&&HZ.p===LIVE&&GX.w===HZ.w&&GX.h===HZ.h){HZ.i=(HZ.i+1)%12;return HZ.i>0;}HZ.p=LIVE&&LIVE.paused?LIVE:null;HZ.i=0;HZ.w=GX.w;HZ.h=GX.h;
  if(!LIVE&&MENU instanceof CharScene){const e=$('#stage'),r=e&&e.getBoundingClientRect();if(!r||r.bottom<0||r.top>innerHeight)return true;}return false;}
function loop(t){requestAnimationFrame(loop);if(sparBild(t))return;const dt=Math.min(.1,(t-LASTT)/1000||.016);LASTT=t;if(!GX.ok||GX.lost||document.hidden)return;const o=LIVE||MENU;
  if(!o){return;}if(o===MENU&&GX.q==='niedrig'){loop.k=(loop.k||0)+1;if(loop.k%2)return;}
  try{o.frame(o===MENU&&GX.q==='niedrig'?dt*2:dt);}catch(e){if(!loop.err){loop.err=1;console.error(e);}}
  // Erst anpassen, dann zeichnen: Eine neue Auflösung leert das Bild, sonst blitzt es dunkel auf
  gfxAdapt(dt);if(GX.world&&GX.scene){GX.world.lod(GX.cam);GX.r.render(GX.scene,GX.cam);}}
function autoQual(){try{const g=JSON.parse(lsGet('fgski_qa')||'null');if(g&&QUAL[g[0]]&&Date.now()-g[1]<12096e5)return g[0];}catch(e){}try{const c=document.createElement('canvas').getContext('webgl2')||document.createElement('canvas').getContext('webgl'),e=c&&c.getExtension('WEBGL_debug_renderer_info'),n=e?c.getParameter(e.UNMASKED_RENDERER_WEBGL):'',mem=navigator.deviceMemory||6,cores=navigator.hardwareConcurrency||4,mob=/iPhone|iPad|Android/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent));
    if(/SwiftShader|llvmpipe|Mali-(4|T|G3|G5[0-2])|Adreno.*[345]\d\d|PowerVR/i.test(n)||mem<=3)return 'niedrig';if(mob)return /Apple|Adreno.*7[3-9]\d|Adreno.*8\d\d|Mali-G(71[05]|72\d|9)/i.test(n)&&cores>=6?'hoch':'mittel';return /NVIDIA|Radeon|Apple|Arc/i.test(n)?'hoch':'mittel';}catch(e){return 'mittel';}}
// ---- Nachladen: Das Menü steht nach etwa einem Viertel der Daten. 3D, Bilder, Athlet und Ton folgen, während man es schon sieht ----
var NL={L:{},fertig:false,klick:null};if(typeof GX==='undefined')window.GX={ok:false};
var nlTag=n=>$(`script[type="text/nach"][src*="js/${n}.js"]`);
function teil(n){const e=nlTag(n);if(!e)return Promise.resolve();return NL.L[n]||(NL.L[n]=new Promise((ok,no)=>{let k=0;const go=()=>{const s=document.createElement('script');s.src=e.getAttribute('src');s.onload=ok;s.onerror=()=>{s.remove();if(++k<4)setTimeout(go,700*k);else{delete NL.L[n];no(Error(n));}};document.head.append(s);};go();}));}
function vorab(n){const e=nlTag(n);if(!e||NL.L[n])return;const l=document.createElement('link');l.rel='preload';l.as='script';l.href=e.getAttribute('src');document.head.append(l);}
// Lädt und wiederholt auf Antippen, falls das Netz weg ist
async function mitNetz(f){for(;;)try{return await f();}catch(e){const L=$('#load'),K=L.classList.contains('klein');L.classList.remove('klein');L.classList.add('halt');$('#loadT').textContent=LG==='de'&&firstLang()!=='de'?'No connection. Tap to try again.':'Keine Verbindung. Zum Wiederholen tippen.';await new Promise(r=>L.addEventListener('click',r,{once:true}));L.classList.remove('halt');$('#loadT').textContent='Lade …';if(K&&!NL.klick)L.classList.add('klein');}}
var laden3D=()=>{vorab('skier');vorab('gfx');return Promise.all(['three.min','textures','athlete3d'].map(teil)).then(()=>teil('skier')).then(()=>teil('gfx'));};
// Tippt man vor dem Ende des Ladens, merkt sich das Spiel den Knopf und führt ihn danach aus
document.addEventListener('click',e=>{if(NL.fertig||!$('#load').classList.contains('klein'))return;const b=e.target.closest('#app [data-a]');if(!b)return;e.stopPropagation();e.preventDefault();NL.klick=b.dataset.a;$('#load').classList.remove('klein');},true);
async function nachRest(){try{await teil('lang-data');if(LG!=='de')setLang(LG,1);await teil('audio-data');if(SND.c)sndLoad();}catch(e){}window.FG_BEREIT=1;dispatchEvent(new Event('fg-bereit'));}
async function boot(){const l0=firstLang();if(l0!=='de')await mitNetz(()=>teil('lang-data'));setLang(l0,1);applyMode();new MutationObserver(applyMode).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',applyMode);}catch(e){}
  loadP(.1,'Spielstand wird geladen');loadAll();{let ok=0;const x=cloudExtra().then(()=>{if(ok){SND.on=!!CFG.snd;SND.voice=!!CFG.voice;applyMode();if(DBX.quick)Object.assign(QK,DBX.quick);if(UI.cur==='home')UI.redraw();}});await Promise.race([x,new Promise(r=>setTimeout(r,window.claude&&claude.use?3500:0))]);ok=1;applyMode();}if(DBX.quick)Object.assign(QK,DBX.quick);SND.on=!!CFG.snd;SND.voice=!!CFG.voice;
  try{await Promise.race([Promise.all([document.fonts.load('800 40px "Barlow Condensed"'),document.fonts.load('600 16px Barlow')]),new Promise(r=>setTimeout(r,1200))]);}catch(e){}
  bindInput();UI.stack=[];draw('home');if(nlTag('three.min')){$('#load').classList.add('klein');$('#loadT').textContent='Strecke wird geladen';await mitNetz(laden3D);}
  loadP(.3);await frame2();
  try{gfxInit($('#gl'),CFG.q&&QUAL[CFG.q]?CFG.q:autoQual());}catch(e){NL.fertig=true;$('#load').classList.remove('klein');loadOff();$('#app').innerHTML='<div class="scr"><div class="body"><h1>3D-Grafik nicht verfügbar</h1><p>Dieses Gerät oder dieser Browser unterstützt kein WebGL. Bitte einen aktuellen Browser verwenden.</p></div></div>';return;}
  GX.onRestore=()=>{const w=GX.world;if(!w)return;toast('Grafik wiederhergestellt');};
  addEventListener('resize',gfxSize);addEventListener('orientationchange',()=>setTimeout(gfxSize,250));loadP(.55);await frame2();
  $('#bPause').onclick=()=>{if(LIVE&&LIVE.pause)LIVE.pause();};$('#bCam').onclick=()=>LIVE&&LIVE.nextCam&&LIVE.nextCam();
  $('#repCam').onclick=()=>LIVE&&LIVE.nextCam();$('#repSlow').onclick=e=>{if(!(LIVE instanceof Replay))return;LIVE.rate=LIVE.rate===1?.3:1;e.target.textContent=LIVE.rate===1?'Zeitlupe':'Normal';};$('#repEnd').onclick=()=>{if(FL&&FL.wt)clearTimeout(FL.wt);repEnd();};
  $('#pause').onclick=async e=>{const b=e.target.closest('[data-p]');if(!b)return;const k=b.dataset.p;if(k==='resume')LIVE.resume();else if(k==='rb')LIVE.rbPause();else if(k==='set')pauseSet();else if(k==='back')pauseMain();else if(k==='restart'){if(FL.restart){$('#pause').hidden=true;FL.restart();}}else{$('#pause').hidden=true;const F=FL;if(F.solo){F.after();return;}LIVE.resume();const R=LIVE.R;R.done=true;R.dnf='Aufgegeben';LIVE.end();}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(LIVE&&LIVE.pause)LIVE.pause();if(SND.c)SND.c.suspend();SND.ck=null;SND.wk=0;sndSession(false);sayStop();}else sndResume();});
  menuScene(true);await startMenu();loadP(1);loadOff();$('#load').classList.remove('klein');requestAnimationFrame(loop);requestAnimationFrame(()=>requestAnimationFrame(()=>$('#vorbild').classList.add('weg')));
  NL.fertig=true;cloudInit();netBoot();ligBoot();nachRest();if(NL.klick){const b=$(`#app [data-a="${NL.klick}"]`);NL.klick=null;if(b)b.click();}}
// App-Hülle: Zurück-Taste (true = im Spiel erledigt) und Gerätetemperatur (0 normal … 3 heiß)
window.onAppBack=()=>{if($('.modal [data-n]')){back();return true;}
  if(LIVE instanceof LiveRun){if(!$('#pSet').hidden&&!$('#pause').hidden)pauseMain();else if(LIVE.paused)LIVE.resume();else if(LIVE.rw&&LIVE.rw.sel)LIVE.rbCancel();else LIVE.pause();return true;}
  if(LIVE instanceof Replay){$('#repEnd').click();return true;}if(LIVE&&LIVE.isCer){ACT.cerEnd();return true;}if(UI.cur==='home')return false;
  if(UI.cur==='race'&&!(FL&&FL.brief)){const b=$('#app [data-a=anB]')||$('#app [data-a=soE]')||$('#app [data-a=scE]')||$('#app [data-a=sumOk]')||$('#app [data-a=fbNext]')||$('#app [data-a=bdNext]');if(b)b.click();return true;}back();return true;};
// Zurück-Geste im Browser: Vorratseinträge im Verlauf, damit sie im Spiel eine Ebene zurückführt statt die Seite zu verlassen
(()=>{if(window.Capacitor)return;const N=4;let at=0;document.addEventListener('click',()=>{try{while(at<N)history.pushState({fg:++at},'');}catch(e){at=N;}});addEventListener('popstate',e=>{at=e.state&&e.state.fg||0;if(LIVE||UI.cur!=='home'||$('.modal')){window.onAppBack();if(!at)try{history.pushState({fg:at=1},'');}catch(x){}}else try{history.go(-at-1);}catch(x){}});})();
window.setThermal=l=>{GX.cap=l>=3?.6:l>=2?.8:1;if(GX.ok&&GX.rs>GX.cap){GX.rs=GX.cap;gfxSize();}};
new MutationObserver(()=>{const p=$('#pause [data-p=restart]');if(p)p.hidden=!(FL&&FL.restart);}).observe($('#pause'),{attributes:true});
boot();
