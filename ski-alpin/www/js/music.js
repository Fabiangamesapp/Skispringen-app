'use strict';
// ===== Musik: eigene Stücke, live im Gerät erzeugt (keine Dateien, kein Download). Alles in D-Dur bzw. h-Moll =====
// menu = Menüs (in der Karriere ruhiger), zitter = Warten auf die letzten Favoriten, sieg = Siegerehrung. Während der Fahrt schweigt die Musik
var MUS={cur:'',n:0,t:0,N:null,lv:0,aus:0,err:0};
var MHZ=m=>440*Math.pow(2,(m-69)/12);
// Akkorde je Takt als MIDI-Noten, tiefster Ton = Bass. Melodie je Takt: [Note, Länge in Vierteln], 0 = Pause
var MSTK={
  menu:{bpm:100,ak:[[38,62,66,69],[37,61,64,69],[35,59,62,66],[43,59,62,67],[38,62,66,69],[45,61,64,69],[43,59,62,67],[45,57,61,64]],
    me:[[[69,2],[74,2]],[[73,1.5],[71,.5],[69,2]],[[71,1.5],[69,.5],[66,2]],[[67,1],[69,1],[71,2]],[[74,1.5],[76,.5],[78,2]],[[76,1.5],[74,.5],[73,2]],[[71,1],[74,1],[71,2]],[[69,3],[0,1]]]},
  sieg:{bpm:96,ak:[[38,62,66,69],[43,62,67,71],[45,61,64,69],[38,62,66,69],[35,59,62,66],[43,59,62,67],[45,61,64,69],[38,62,66,69]],
    me:[[[69,1/3],[69,1/3],[69,1/3],[74,3]],[[71,1],[74,1],[79,2]],[[76,1/3],[76,1/3],[76,1/3],[73,1],[69,2]],[[78,4]],[[74,1.5],[73,.5],[71,2]],[[71,1],[73,1],[74,2]],[[76,2],[73,1],[76,1]],[[74,4]]]},
  zitter:{bpm:112,ak:[[35,59,62,66],[35,59,61,66],[43,59,62,67],[43,59,62,66],[40,59,64,67],[40,55,59,64],[42,59,61,66],[42,58,61,66]]}};
// Mischung: Handylautsprecher geben unter 400 Hz kaum etwas wieder, deshalb tragen Flächen, Zupfer und Horn, nicht der Bass
var MMIX={pad:2.4,zupf:3,bass:.62,dr:.85,horn:2.9};
function musGraph(c,ziel){const N={c,all:[]},g=v=>{const x=c.createGain();x.gain.value=v;N.all.push(x);return x;};N.out=g(0);N.out.connect(ziel);N.dry=g(1);N.dry.connect(N.out);
  // Raumklang aus vier gekoppelten Echos: kostet ein Zehntel eines berechneten Hallraums
  N.rev=g(1);if(GX.q!=='niedrig'){const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=220;hp.frequency.automationRate='k-rate';N.all.push(hp);N.rev.connect(hp);const T=[.0431,.0597,.0743,.0907],D=T.map((t,k)=>{const d=c.createDelay(.2),f=c.createBiquadFilter(),p=sndPanC(c,k%2?.7:-.7),o=g(.34);d.delayTime.value=t;f.type='lowpass';f.frequency.value=3400-k*350;f.frequency.automationRate='k-rate';N.all.push(d,f,p);hp.connect(d);d.connect(f);f.connect(o);o.connect(p);p.connect(N.out);return {d,f};});
    D.forEach((a,k)=>{const x=g(.46),y=g(k%2?-.34:.34);a.f.connect(x);x.connect(D[(k+1)%4].d);a.f.connect(y);y.connect(D[(k+2)%4].d);});}
  const dl=c.createDelay(1),fb=g(.34),dg=g(.5);N.all.push(dl);N.dl=dl;N.ec=g(1);N.ec.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(dg);dg.connect(N.out);dg.connect(N.rev);
  const nb=N.noise=c.createBuffer(1,c.sampleRate*.5|0,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // Spuren mit eigenem Regler, damit Schlagzeug und Horn weich ein- und ausblenden
  N.L={};for(const k of ['pad','zupf','bass','dr','horn'])(N.L[k]=g(MMIX[k])).connect(N.dry);N.L.zupf.connect(N.ec);N.L.pad.connect(N.rev);N.L.horn.connect(N.rev);N.L.horn.connect(N.ec);return N;}
function sndPanC(c,x){if(!c.createStereoPanner)return c.createGain();const p=c.createStereoPanner();p.pan.value=x;return p;}
// Eine Stimme aus einem oder mehreren Oszillatoren, die sich Filter und Hüllkurve teilen. F = Frequenzen, D = Verstimmung
function mOsz(N,to,type,F,t,d,v,a,r,cf,D){if(N.sp&&D){D=[0];v*=1.35;}const c=N.c,e=c.createGain(),O=[];e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+a);if(r<0)e.gain.exponentialRampToValueAtTime(.0005,t+d);else{e.gain.setValueAtTime(v,Math.max(t+a,t+d-r));e.gain.linearRampToValueAtTime(0,t+d);}
  let z=e;if(cf){const b=c.createBiquadFilter();b.type='lowpass';b.Q.value=.6;b.frequency.automationRate='k-rate';b.frequency.setValueAtTime(cf[0],t);b.frequency.linearRampToValueAtTime(cf[1],t+(cf[2]||d*.5));b.frequency.linearRampToValueAtTime(cf[3]||cf[0],t+d);b.connect(e);z=b;}e.connect(to);
  for(const f of [].concat(F))for(const q of D||[0]){const o=c.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=q;o.connect(z);o.start(t);o.stop(t+d+.03);O.push(o);}return O;}
function mRausch(N,to,type,f,q,t,d,v){const c=N.c,s=c.createBufferSource(),b=c.createBiquadFilter(),e=c.createGain();s.buffer=N.noise;b.type=type;b.frequency.value=f;b.Q.value=q;e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(b);b.connect(e);e.connect(to);s.start(t,Math.random()*.2,d+.02);}
function mKick(N,to,t,v,f){const c=N.c,o=c.createOscillator(),e=c.createGain();o.frequency.setValueAtTime(f||150,t);o.frequency.exponentialRampToValueAtTime((f||150)*.34,t+.11);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+.004);e.gain.exponentialRampToValueAtTime(.0005,t+.3);o.connect(e);e.connect(to);o.start(t);o.stop(t+.32);mRausch(N,to,'bandpass',2400,.8,t,.025,v*.5);}
// Horn: weiche Blechstimme mit etwas Vibrato
function mHorn(N,m,t,d,v,hell){const f=MHZ(m),O=mOsz(N,N.L.horn,'sawtooth',f,t,d*.96,v*.5,.05,.12,[f*1.4,Math.min(5200,f*(hell||3.2)),.12,f*1.5],[-5,5]);if(d>.9){const l=N.c.createOscillator(),g=N.c.createGain();l.frequency.value=5.1;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(7,t+.5);l.connect(g);for(const o of O)g.connect(o.detune);l.start(t);l.stop(t+d);}}
// Ein Sechzehntel einplanen. n = laufendes Sechzehntel im Stück
function musStep(N,name,n,t,sp,ruhig){if(GX.q==='niedrig')N.sp=1;const S=MSTK[name],bar=(n>>4),b=bar%8,s=n%16,A=S.ak[b],L=N.L,runde=(bar>>3),bd=sp*16;
  if(name==='menu'){
    if(s===0){mOsz(N,L.pad,'sawtooth',A.slice(1).map(MHZ),t,bd+.25,.03,.35,.5,[700,1700,bd*.6,800],[-7,7]);}
    if(runde%4!==3||b>3){if(s%2===0){const P=[1,3,2,3,1,2,3,2],o=(b%2&&s>=8)?24:12,m=A[P[s>>1]]+o;mOsz(N,L.zupf,'triangle',MHZ(m),t,.42,.085*(s%8===0?1.15:s%4===0?.95:.72),.004,-1);if(!N.sp)mOsz(N,L.zupf,'sine',MHZ(m)*2,t,.16,.02,.003,-1);}}
    if(s===0||s===6||s===8&&b%2===0||s===14&&b%4===3){const m=A[0]<40?A[0]+12:A[0];mOsz(N,L.bass,'triangle',MHZ(m),t,sp*(s===0?5.5:2.4),.17,.01,.06,[700,420,.2]);}
    if(ruhig)return;if(s===0||s===8)mKick(N,L.dr,t,.34);if(s===4||s===12)mRausch(N,L.dr,'bandpass',1900,.8,t,.16,.1);if(s%4===2)mRausch(N,L.dr,'highpass',7800,.5,t,.05,.045);
    if(runde%2===1&&s===0){let q=t;for(const [m,d] of S.me[b]){if(m)mHorn(N,m,q,d*sp*4,.075);q+=d*sp*4;}}
  }else if(name==='sieg'){
    if(s===0){mOsz(N,L.pad,'sawtooth',A.slice(1).map(MHZ),t,bd+.12,.036,.08,.2,[700,1700,.5,900],[-6,6]);let q=t;for(const [m,d] of S.me[b]){mHorn(N,m,q,d*sp*4,.1,4.2);mHorn(N,m-12,q,d*sp*4,.045,4);q+=d*sp*4;}}
    if(s%8===0||s===12&&b%2){const m=A[0]+12;mOsz(N,L.bass,'triangle',MHZ(m),t,sp*4,.16,.01,.08,[800,500,.2]);mKick(N,L.dr,t,s?.3:.46,MHZ(A[0])*2.2);}
    if(b%4===3&&s>=8)mRausch(N,L.dr,'bandpass',2100,.7,t,.09,.03+.012*(s-8));if(s===0&&b%4===0)mRausch(N,L.dr,'highpass',5200,.3,t,1.5,.075);
  }else{
    if(s===0)mOsz(N,L.pad,'sawtooth',A.slice(1).map(MHZ),t,bd+.2,.026,.5,.4,[700,1900,bd*.8,800],[-9,9]);
    if(s%2===0)mOsz(N,L.bass,'sawtooth',MHZ(A[0]+12),t,sp*1.5,s%4?.07:.1,.006,.05,[420,760,.05,300]);
    if(s===0||s===3)mKick(N,L.dr,t,s?.26:.4,120);if(s%4===2)mRausch(N,L.dr,'highpass',7000,.5,t,.035,.04);
    if(b%2===1&&s===12)mRausch(N,L.dr,'bandpass',1500,.8,t,.3,.05);
    if(s%4===0){const m=A[3]+12;mOsz(N,L.zupf,'triangle',MHZ(s===8?m-12:m),t,.34,.085,.004,-1);}
  }}
// Was passt gerade? Musik läuft in Menüs, auf der Tafel beim Zittern und bei der Siegerehrung, sonst ist Ruhe
function musScene(){if(!CFG.mus||!SND.on||document.hidden)return ['',0];
  if(LIVE){if(LIVE.isCer)return ['sieg',.9];if(LIVE instanceof Replay)return LIVE.o.zit?['zitter',.5]:['',0];return FL&&FL.zw&&$('#bd')?['zitter',.75]:['',0];}
  if(FL&&UI.cur==='race')return $('#bd')?FL.zw?['zitter',.75]:['menu',.5]:['',0];
  return ['menu',['home','quick','create'].includes(UI.cur)?.85:.5];}
function musTick(){const c=SND.c;if(!c||c.state!=='running')return;const [w,lv]=musScene(),now=c.currentTime;
  if(MUS.N&&w!==MUS.cur){// ausblenden, dann wechseln
    if(!MUS.aus){MUS.aus=now+(w?.5:.9);MUS.N.out.gain.cancelScheduledValues(now);MUS.N.out.gain.setTargetAtTime(0,now,w?.14:.26);}
    if(now>MUS.aus+.2)musStop();return;}
  if(!w)return;if(MUS.aus){MUS.aus=0;MUS.lv=-1;}
  if(!MUS.N||MUS.N.c!==c){MUS.N=musGraph(c,SND.m);MUS.cur=w;MUS.n=0;MUS.t=now+.12;MUS.lv=-1;MUS.N.dl.delayTime.value=60/MSTK[w].bpm*.75;}
  if(lv!==MUS.lv){const N=MUS.N,s=(p,x)=>{p.cancelScheduledValues(now);p.setTargetAtTime(x,now,.5);};MUS.lv=lv;s(N.out.gain,lv*.62);const r=w==='menu'&&lv<.7;s(N.L.dr.gain,r?0:MMIX.dr);s(N.L.horn.gain,r?0:MMIX.horn);s(N.L.bass.gain,MMIX.bass*(r?.7:1));}
  const sp=60/MSTK[w].bpm/4;if(MUS.t<now-.3)MUS.t=now+.1;while(MUS.t<now+.45){musStep(MUS.N,w,MUS.n++,MUS.t,sp,MUS.lv<.7&&w==='menu');MUS.t+=sp;}}
function musStop(){const N=MUS.N;MUS.N=null;MUS.cur='';MUS.aus=0;if(N)for(const x of N.all)try{x.disconnect();}catch(e){}}
// Geht beim Ton etwas schief (altes Gerät, Ausgabe verloren), schweigt die Musik, das Spiel läuft weiter
if(typeof document!=='undefined')setInterval(()=>{if(MUS.aus<0)return;try{musTick();}catch(e){musStop();if(++MUS.err>4)MUS.aus=-1;}},120);
