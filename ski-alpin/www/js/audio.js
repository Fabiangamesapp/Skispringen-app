'use strict';
// ===== Ton: vollständig synthetisch (Fahrtwind, Kanten, Stangen, Kuhglocken, Publikum, Startsignal) + Kommentator über Sprachausgabe =====
var SND={c:null,on:true,voice:true,vol:.8};
function sndInit(){if(SND.c||!SND.on)return;try{const c=SND.c=new (window.AudioContext||window.webkitAudioContext)();const m=SND.m=c.createGain();m.gain.value=SND.vol;const cp=c.createDynamicsCompressor();m.connect(cp);cp.connect(c.destination);const bus=SND.bus=c.createGain();bus.gain.value=0;bus.connect(m);
    const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;SND.n=n;
    const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(bus);s.start(0,Math.random()*2);return {b,g};};
    SND.wind=loop('bandpass',500,.5);SND.edge=loop('highpass',2600,.4);SND.scr=loop('bandpass',1500,.9);SND.crowd=loop('bandpass',780,.6);sndScene(SND.on3d);}catch(e){SND.c=null;}}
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
function sndRun(v,edge,skid,air,crowd){const c=SND.c;if(!c||!SND.on)return;const t=c.currentTime,s=(p,x)=>p.setTargetAtTime(x,t,.05);s(SND.wind.g.gain,Math.min(.5,v*v*.00042));s(SND.wind.b.frequency,260+v*24);s(SND.edge.g.gain,air?0:Math.min(.16,edge*.0075+v*.0006));s(SND.edge.b.frequency,2200+edge*60);s(SND.scr.g.gain,air?0:Math.min(.42,skid*.5));s(SND.crowd.g.gain,crowd*.22);}
// Dauergeräusche (Fahrtwind, Kante, Rutschen, Publikum) laufen über einen eigenen Regler: nur im Rennen, in der Wiederholung und bei der Siegerehrung offen
function sndScene(on){SND.on3d=on;const c=SND.c;if(!c||!SND.bus)return;const t=c.currentTime,g=SND.bus.gain;g.cancelScheduledValues(t);g.setTargetAtTime(on?1:0,t,on?.08:.05);if(!on)for(const k of ['wind','edge','scr','crowd']){const x=SND[k].g.gain;x.cancelScheduledValues(t);x.setTargetAtTime(0,t,.05);}}
function sndQuiet(){if(SND.c)for(const k of ['wind','edge','scr'])SND[k].g.gain.setTargetAtTime(0,SND.c.currentTime,.12);}
function sndCrowd(x){if(SND.c&&SND.on)SND.crowd.g.gain.setTargetAtTime(x*.3,SND.c.currentTime,.3);}
function tone(f,d,g,type,at){const c=SND.c;if(!c||!SND.on)return;const o=c.createOscillator(),a=c.createGain(),t=c.currentTime+(at||0);o.type=type||'sine';o.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.006);a.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(a);a.connect(SND.m);o.start(t);o.stop(t+d+.02);}
function burst(f,q,d,g){const c=SND.c;if(!c||!SND.on)return;const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain(),t=c.currentTime;s.buffer=SND.n;b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b);b.connect(a);a.connect(SND.m);s.start(t,Math.random());s.stop(t+d);}
var sfx={push:q=>{burst(520,.8,.2,.25+q*.5);tone(150,.1,.12*q,'triangle');},beep:hi=>tone(hi?1320:880,hi?.5:.16,.28,'square'),pole:()=>{burst(1900,2.5,.09,.9);tone(210,.09,.25,'triangle');},land:x=>{burst(140,1,.22,Math.min(1.1,.3+x*.08));},perf:()=>{tone(880,.12,.09);tone(1320,.16,.08,'sine',.05);},split:good=>{tone(good?1046:523,.14,.14);tone(good?1568:392,.22,.13,'sine',.1);},miss:()=>tone(170,.4,.22,'sawtooth'),click:()=>tone(620,.05,.05,'triangle'),
  bell:()=>{for(let i=0;i<9;i++){const t=i*.11+Math.random()*.05,f=540+Math.random()*90;tone(f,.3,.05,'triangle',t);tone(f*2.76,.18,.026,'sine',t);}},horn:()=>{tone(233,.7,.11,'sawtooth');tone(311,.7,.09,'sawtooth');},crash:()=>{burst(300,.6,.8,1.1);burst(1200,.7,.5,.5);},cheer:()=>{if(SND.c){const g=SND.crowd.g.gain,t=SND.c.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(.5,t,.15);g.setTargetAtTime(.1,t+2.6,1);}sfx.bell();}};
var VO={v:null,last:0};
function pickVoice(){try{const L=speechSynthesis.getVoices().filter(v=>v.lang.slice(0,2).toLowerCase()===LG);VO.v=L.find(v=>/markus|yannick|daniel|stefan|conrad|killian|male|viktor/i.test(v.name)&&!/female/i.test(v.name))||L[0]||null;}catch(e){}}
function say(t,force){if(!SND.voice||!SND.on||!window.speechSynthesis)return;try{if(!VO.v)pickVoice();if(!VO.v)return;const n=performance.now();if(speechSynthesis.speaking){if(!force)return;speechSynthesis.cancel();}const u=new SpeechSynthesisUtterance(t);u.voice=VO.v;u.lang=LANGS[LG][1];u.rate=1.14;u.pitch=.92;u.volume=.95;speechSynthesis.speak(u);VO.last=n;}catch(e){}}
function sayStop(){try{speechSynthesis.cancel();}catch(e){}}
if(window.speechSynthesis)try{speechSynthesis.onvoiceschanged=pickVoice;}catch(e){}
