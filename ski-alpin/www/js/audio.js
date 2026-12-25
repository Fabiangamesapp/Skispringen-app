'use strict';
// ===== Ton: Publikum, Applaus, Kanten, Rutschen, Stangen und Landungen aus echten Aufnahmen (audio-data.js), Fahrtwind und Signale berechnet, Kommentator über Sprachausgabe =====
var SND={c:null,on:true,voice:true,vol:.8};
// Dauergeräusche: low/wind = Fahrtwind tief/hoch, edge = Kante, scr = Rutschen, crowd = Publikum, bells = Kuhglocken
var SLOOP=['low','wind','edge','scr','crowd','bells'];
function sndInit(){if(SND.c||!SND.on)return;try{const c=SND.c=new (window.AudioContext||window.webkitAudioContext)();const m=SND.m=c.createGain();m.gain.value=SND.vol;const cp=c.createDynamicsCompressor();cp.threshold.value=-15;cp.knee.value=12;cp.ratio.value=5;cp.attack.value=.004;cp.release.value=.2;m.connect(cp);cp.connect(c.destination);
    const dk=SND.dk=c.createGain();dk.connect(m);const bus=SND.bus=c.createGain();bus.gain.value=0;const sc=SND.sc=c.createGain();bus.connect(sc);sc.connect(dk);SND.clips=[];SND.n=SND.n||sndNoise(c);
    const loop=(k,type,f,q,x)=>{const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;b.connect(g);const p=sndPanner(x||0);g.connect(p);p.connect(bus);const o=SND[k]={b,g,p,s:null};sndSource(k);return o;};
    loop('low','lowpass',260,.3);loop('wind','bandpass',900,.45);loop('edge','lowpass',6000,.3);loop('scr','lowpass',5000,.3);loop('crowd','lowpass',1500,.3);loop('bells','lowpass',4000,.3);sndScene(SND.on3d);sndLoad();}catch(e){SND.c=null;}}
// Rauschen für den Wind: wenig Höhen, in Stereo, ohne hörbare Wiederholung
function sndNoise(c){const sr=c.sampleRate,T=5,n=sr*T|0,f=sr*.5|0,B=c.createBuffer(2,n,sr);for(let ch=0;ch<2;ch++){const x=new Float32Array(n+f),d=B.getChannelData(ch);let a=0,b=0,e=0;for(let i=0;i<n+f;i++){const w=Math.random()*2-1;a=.99765*a+w*.099046;b=.963*b+w*.2965164;e=.57*e+w*1.0526913;x[i]=(a+b+e+w*.1848)*.17;}for(let i=0;i<n;i++)d[i]=i<f?x[i]*Math.sqrt(i/f)+x[n+i]*Math.sqrt(1-i/f):x[i];}return B;}
function sndPanner(x){const c=SND.c;if(!c.createStereoPanner)return c.createGain();const p=c.createStereoPanner();p.pan.value=x;return p;}
// Quelle einer Schleife (neu) starten. Solange die Aufnahme noch nicht entpackt ist, springt das Rauschen ein
function sndSource(k){const c=SND.c,o=SND[k],q=SND.smp&&SND.smp[k],s=c.createBufferSource();if(o.s)try{o.s.stop();o.s.disconnect();}catch(e){}s.loop=true;if(q){s.buffer=q.b;s.loopStart=.12;s.loopEnd=.12+q.T;}else s.buffer=SND.n;s.connect(o.b);s.start(0,q?.12+Math.random()*q.T:Math.random()*4);o.s=s;}
function sndLoad(){if(SND.smp){return;}if(SND.ld||typeof SNDD==='undefined')return;SND.ld=1;const R={},K=Object.keys(SNDD),dec=k=>new Promise((ok,no)=>{const t=atob(SNDD[k][1]),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);const p=SND.c.decodeAudioData(u.buffer,ok,no);if(p&&p.then)p.then(ok,no);}).then(b=>{R[k]={b,T:SNDD[k][0]};if(k==='one'){const d=b.getChannelData(0),sr=b.sampleRate;R.tab={};for(const n in SNDD.one[0])R.tab[n]=SNDD.one[0][n].map(([a,l])=>{// Kompression verschiebt den Einsatz um einige Millisekunden: Beginn des Schlags suchen, damit er genau im Moment der Berührung kommt
          let i=a*sr|0,e=Math.min(d.length,(a+l)*sr|0),pk=0;for(let j=i;j<e;j++)pk=Math.max(pk,Math.abs(d[j]));while(i<e&&Math.abs(d[i])<pk*.05)i++;return [Math.max(0,i/sr-.002),l-.1];});}});
  Promise.all(K.map(dec)).then(()=>{SND.smp=R;if(SND.c)for(const k of SLOOP)if(R[k])sndSource(k);}).catch(()=>{SND.ld=0;});}
// Ausschnitt einer Schleife mit Ein- und Ausblenden, etwa Jubel im Ziel
function clip(k,d,g,i,o,x){const c=SND.c,q=SND.smp&&SND.smp[k];if(!c||!SND.on||!q)return;const s=c.createBufferSource(),a=c.createGain(),p=sndPanner(x||0),t=c.currentTime;s.buffer=q.b;s.loop=true;s.loopStart=.12;s.loopEnd=.12+q.T;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+i);a.gain.setValueAtTime(g,t+Math.max(i,d-o));a.gain.linearRampToValueAtTime(0,t+d);s.connect(a);a.connect(p);p.connect(SND.dk);s.start(t,.12+Math.random()*q.T);s.stop(t+d+.05);const e={a,s,sc:SND.on3d};SND.clips.push(e);s.onended=()=>{SND.clips=SND.clips.filter(z=>z!==e);};}
// Einzelgeräusch: zufällige Variante, nie zweimal dieselbe hintereinander
// Bei einem Schlag tritt das Dauergeräusch für einen Moment zurück, damit er deutlich zu hören ist
function dip(a,d){const c=SND.c;if(!c||!SND.sc)return;const g=SND.sc.gain,t=c.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(a,t,.006);g.setTargetAtTime(1,t+d,.05);}
function shot(n,g,rt,x){const c=SND.c,q=SND.smp;if(!c||!SND.on||!q||!q.tab)return false;const L=q.tab[n];let i=Math.random()*L.length|0;if(L.length>1&&i===SND['l_'+n])i=(i+1)%L.length;SND['l_'+n]=i;const s=c.createBufferSource(),a=c.createGain(),p=sndPanner(clamp(x||0,-1,1)),t=c.currentTime;s.buffer=q.one.b;s.playbackRate.value=rt||1;a.gain.value=g;s.connect(a);a.connect(p);p.connect(SND.m);s.start(t,L[i][0],L[i][1]);return true;}
// iPhone: Ohne Angabe schaltet der Stummschalter alle Spielgeräusche ab (nur die Sprachausgabe bliebe hörbar).
// „playback“ stellt das Spiel mit Videos gleich; ältere Geräte brauchen dafür ein stilles, laufendes Audioelement.
function sndSession(on){try{if(navigator.audioSession){navigator.audioSession.type=on?'playback':'auto';return;}if(!/iP(hone|ad|od)/.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return;
    if(!SND.el&&on){const n=4000,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,s)=>{for(let i=0;i<s.length;i++)b[o+i]=s.charCodeAt(i);};w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);
      SND.el=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));SND.el.loop=true;SND.el.setAttribute('playsinline','');}
    if(SND.el){if(on){const p=SND.el.play();if(p)p.catch(()=>{});}else SND.el.pause();}}catch(e){}}
function sndResume(){if(!SND.on||document.hidden)return;sndSession(true);const c=SND.c;if(c&&c.state!=='running'&&c.state!=='closed'){const p=c.resume();if(p)p.catch(()=>{});}}
// Nach Anruf, Sprachansage oder App-Wechsel hält iOS den Ton an: bei der nächsten Berührung wieder starten
for(const n of ['touchend','pointerup','keydown'])addEventListener(n,sndCheck,{passive:true,capture:true});
// Manchmal bleibt die Tonausgabe danach tot, obwohl sie „läuft“: Die Audio-Uhr steht oder das Aufwecken greift nicht. Dann bei der nächsten Berührung neu aufbauen
function sndCheck(){const c=SND.c;if(!c||!SND.on||document.hidden)return;const n=performance.now(),k=SND.ck;
  if(c.state!=='running'){if(SND.wk&&n-SND.wk>900)return sndNew();if(!SND.wk)SND.wk=n;sndResume();SND.ck=null;return;}
  SND.wk=0;if(k&&k.c===c&&n-k.n>700){if(c.currentTime-k.t<.05)return sndNew();SND.ck=null;}if(!SND.ck)SND.ck={c,n,t:c.currentTime};}
function sndNew(){const c=SND.c;SND.c=null;SND.ck=null;SND.wk=0;try{const p=c.close();if(p)p.catch(()=>{});}catch(e){}sndInit();sndResume();}
function sndSet(on){SND.on=on;if(!on)sndSession(false);if(!on&&SND.c){SND.m.gain.value=0;}else if(on){sndInit();if(SND.m)SND.m.gain.value=SND.vol;sndResume();}}
// Schnee: wie hell die Kante klingt und wie laut sie kratzt
var SNSND={eis:[11500,1.25],kompakt:[8500,1],weich:[4600,.72],neu:[3000,.5]};
function sndRun(v,edge,skid,air,crowd){const c=SND.c;if(!c||!SND.on)return;const t=c.currentTime,s=(p,x,q)=>p.setTargetAtTime(x,t,q||.05),[hf,hl]=SNSND[SND.sn]||SNSND.kompakt,V=Math.min(1.35,v/30),mv=Math.min(1,v/11);
  // Böen und Flattern am Helm, bei Tempo stärker; in der Luft fällt der Schnee weg und der Wind wird freier
  const gu=1+(.13*Math.sin(t*1.9)+.1*Math.sin(t*3.7+1)+.1*Math.sin(t*7.3+2)*V)*Math.min(1,V*1.6),w=gu*(air?1.18:1);
  s(SND.low.g.gain,Math.min(.8,V*V*.66)*w);s(SND.low.b.frequency,130+v*8);s(SND.wind.g.gain,Math.min(.6,Math.pow(V,2.3)*.5)*w);s(SND.wind.b.frequency,(520+v*30)*(.9+.1*gu));
  const e=Math.min(1.5,edge/20),ca=Math.pow(e,1.35)*.9*mv;s(SND.edge.g.gain,air?0:(ca+.1*mv+.07*Math.min(1,v/30))*hl,air?.015:.035);s(SND.edge.b.frequency,hf*(.42+.58*Math.min(1,e)));s(SND.edge.s.playbackRate,SND.smp?clamp(.72+v*.012+e*.12,.6,1.6):1);
  s(SND.scr.g.gain,air?0:Math.min(1.7,Math.pow(Math.max(0,skid),.85)*1.7)*Math.min(1,v/7)*(.6+.4*hl),.04);s(SND.scr.b.frequency,hf*.75);s(SND.scr.s.playbackRate,SND.smp?clamp(.7+v*.014,.6,1.5):1);
  sndCrowd(crowd);s(SND.dk.gain,window.speechSynthesis&&speechSynthesis.speaking?.62:1,.12);}
// Dauergeräusche laufen über einen eigenen Regler: nur im Rennen, in der Wiederholung und bei der Siegerehrung offen
function sndScene(on){SND.on3d=on;const c=SND.c;if(!c||!SND.bus)return;const t=c.currentTime,g=SND.bus.gain;g.cancelScheduledValues(t);g.setTargetAtTime(on?1:0,t,on?.08:.05);if(!on){for(const k of SLOOP){const x=SND[k].g.gain;x.cancelScheduledValues(t);x.setTargetAtTime(0,t,.05);}for(const e of SND.clips)if(e.sc){e.a.gain.cancelScheduledValues(t);e.a.gain.setTargetAtTime(0,t,.08);try{e.s.stop(t+.6);}catch(z){}}}}
function sndQuiet(){if(SND.c)for(const k of ['low','wind','edge','scr'])SND[k].g.gain.setTargetAtTime(0,SND.c.currentTime,.12);}
// Publikum: weit weg dumpf und leise, nah hell und laut; Glocken mischen sich dazu. x = Seite der Fangruppe
function sndCrowd(x){const c=SND.c;if(!c||!SND.on)return;const t=c.currentTime,s=(p,y)=>p.setTargetAtTime(y,t,.18);x=clamp(x,0,1.1);s(SND.crowd.g.gain,Math.pow(x,1.35)*1.9);s(SND.crowd.b.frequency,650+Math.pow(x,1.4)*8500);s(SND.bells.g.gain,Math.pow(x,1.5)*1.05);s(SND.bells.b.frequency,1500+x*7000);}
function sndSide(x){if(SND.c)for(const k of ['crowd','bells'])if(SND[k].p.pan)SND[k].p.pan.setTargetAtTime(x,SND.c.currentTime,.3);}
function tone(f,d,g,type,at){const c=SND.c;if(!c||!SND.on)return;const o=c.createOscillator(),a=c.createGain(),t=c.currentTime+(at||0);o.type=type||'sine';o.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.006);a.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(a);a.connect(SND.m);o.start(t);o.stop(t+d+.02);}
function burst(f,q,d,g){const c=SND.c;if(!c||!SND.on)return;const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain(),t=c.currentTime;s.buffer=SND.n;b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b);b.connect(a);a.connect(SND.m);s.start(t,Math.random());s.stop(t+d);}
var sfx={push:q=>{if(!shot('push',.45+q*.55,.94+Math.random()*.14))burst(520,.8,.2,.25+q*.5);},beep:hi=>tone(hi?1320:880,hi?.5:.16,.22,'triangle'),
  pole:x=>{if(shot('pole',1.15+Math.random()*.25,.92+Math.random()*.2,x))dip(.42,.07);else{burst(1900,2.5,.09,.9);tone(210,.09,.25,'triangle');}},
  land:x=>{if(shot('land',Math.min(1.4,.45+x*.1),1.08-Math.min(.25,x*.025)))dip(.55,.1);else burst(140,1,.22,Math.min(1.1,.3+x*.08));},
  perf:()=>{tone(880,.12,.09);tone(1320,.16,.08,'sine',.05);},split:good=>{tone(good?1046:523,.14,.14);tone(good?1568:392,.22,.13,'sine',.1);},miss:()=>tone(170,.4,.18,'sawtooth'),click:()=>tone(620,.05,.05,'triangle'),
  bell:x=>clip('bells',2.6,.55,.15,1.2,x),horn:()=>{tone(233,.7,.09,'sawtooth');tone(311,.7,.07,'sawtooth');tone(466,.6,.03,'sawtooth');},
  crash:()=>{if(!shot('crash',1.15,.96+Math.random()*.08)){burst(300,.6,.8,1.1);burst(1200,.7,.5,.5);}},
  cheer:()=>{clip('crowd',5,1.15,.35,2.4);clip('appl',5.6,.85,.7,2.4);clip('bells',4.6,.7,.2,2);}};
var VO={v:null,last:0};
function pickVoice(){try{const L=speechSynthesis.getVoices().filter(v=>v.lang.slice(0,2).toLowerCase()===LG);VO.v=L.find(v=>/markus|yannick|daniel|stefan|conrad|killian|male|viktor/i.test(v.name)&&!/female/i.test(v.name))||L[0]||null;}catch(e){}}
function say(t,force){if(!SND.voice||!SND.on||!window.speechSynthesis)return;try{if(!VO.v)pickVoice();if(!VO.v)return;const n=performance.now();if(speechSynthesis.speaking){if(!force)return;speechSynthesis.cancel();}const u=new SpeechSynthesisUtterance(t);u.voice=VO.v;u.lang=LANGS[LG][1];u.rate=1.14;u.pitch=.92;u.volume=.95;speechSynthesis.speak(u);VO.last=n;}catch(e){}}
function sayStop(){try{speechSynthesis.cancel();}catch(e){}}
if(window.speechSynthesis)try{speechSynthesis.onvoiceschanged=pickVoice;}catch(e){}
