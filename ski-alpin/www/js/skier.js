'use strict';
// ===== 3D-Skifahrer: gehäutetes Athletenmodell mit eigener Pose (inverse Kinematik), Ski, Schuhe, Stöcke =====
var SK={ready:false,parts:{},B:{}};
(function(){
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  // Die Geometrie liegt spaltenweise als Differenzen vor: gleiche Werte, ein Viertel weniger Download
  function unpackAth(){const raw=atob(ATH3D.bin),u8=new Uint8Array(ATH3D.len),dv=new DataView(u8.buffer);let q=0;
    const d16=(at,n,st)=>{let v=0;for(let i=0;i<n;i++){const z=raw.charCodeAt(q+i)|raw.charCodeAt(q+n+i)<<8;v=v+((z>>>1)^-(z&1))&65535;dv.setUint16(at+i*st,v,true);}q+=2*n;};
    for(const k in ATH3D.parts){const p=ATH3D.parts[k],n=p.nv;if(!n)continue;for(let c=0;c<3;c++)d16(p.P+c*2,n,6);for(let c=0;c<3;c++){let v=0;for(let i=0;i<n;i++)u8[p.N+i*3+c]=v=v+raw.charCodeAt(q++)&255;}
      for(const a of [p.J,p.W])for(let c=0;c<4;c++)for(let i=0;i<n;i++)u8[a+i*4+c]=raw.charCodeAt(q++);for(let c=0;c<2;c++)d16(p.T+c*2,n,4);d16(p.I,p.ni,2);}return u8.buffer;}
  function decode(){if(SK.ready)return;const b=unpackAth();ATH3D.names.forEach((n,i)=>SK.B[n]=i);SK.rest=ATH3D.pos.map(p=>v(p[0],p[1],p[2]));
    for(const n in ATH3D.parts){const p=ATH3D.parts[n];if(!p.nv)continue;const q=new Int16Array(b,p.P,p.nv*3),P=new Float32Array(p.nv*3);for(let i=0;i<P.length;i++)P[i]=q[i]/15000;const g=new THREE.BufferGeometry();
      const N8=new Int8Array(b,p.N,p.nv*3),W=new Uint8Array(b,p.W,p.nv*4),J=new Uint8Array(b,p.J,p.nv*4);
      g.setAttribute('position',new THREE.BufferAttribute(P,3));const N=new Float32Array(p.nv*3);for(let i=0;i<N.length;i++)N[i]=N8[i]/127;g.setAttribute('normal',new THREE.BufferAttribute(N,3));
      const WF=new Float32Array(p.nv*4),JF=new Uint16Array(p.nv*4);for(let i=0;i<p.nv;i++){let s=0;for(let k=0;k<4;k++)s+=W[i*4+k];for(let k=0;k<4;k++){WF[i*4+k]=W[i*4+k]/(s||1);JF[i*4+k]=Math.min(22,J[i*4+k]);}}
      g.setAttribute('skinIndex',new THREE.BufferAttribute(JF,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(WF,4));const T=new Uint16Array(b,p.T,p.nv*2),TF=new Float32Array(p.nv*2);for(let i=0;i<TF.length;i++)TF[i]=T[i]/65535;g.setAttribute('uv',new THREE.BufferAttribute(TF,2));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,p.I,p.ni).slice(),1));SK.parts[n]=g;}
    SK.ready=true;}
  // Ski-Geometrie mit Taillierung und aufgebogener Schaufel
  function skiGeo(L,wf){const n=26,P=[],U=[],I=[];const fr=.53;for(let i=0;i<=n;i++){const t=i/n,z=(t-(1-fr))*L,a=Math.abs(t-.46)/.54;let w=lerp(.033,.049*wf,Math.pow(clamp(a,0,1),1.7));if(t>.95)w*=Math.sqrt(Math.max(.04,1-Math.pow((t-.95)/.05,2)));if(t<.02)w*=.8;const y=t>.86?Math.pow((t-.86)/.14,2.0)*.1:t<.04?Math.pow((.04-t)/.04,2)*.012:0,h=lerp(.02,.007,a);
      for(const [sx,yy] of [[-1,0],[-1,h],[1,h],[1,0]]){P.push(sx*w,y+yy,z);U.push(sx*.5+.5,t);}}
    for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;I.push(a,a+4,b,b,a+4,b+4);}I.push(0,1,2,0,2,3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);const h=g.toNonIndexed();h.computeVertexNormals();return h;}
  function skiTex(c,brand){const k=document.createElement('canvas');k.width=64;k.height=1024;const x=k.getContext('2d');x.fillStyle=c[0];x.fillRect(0,0,64,1024);x.fillStyle=c[1];x.beginPath();x.moveTo(0,0);x.lineTo(64,0);x.lineTo(64,230);x.lineTo(0,330);x.fill();x.beginPath();x.moveTo(0,1024);x.lineTo(64,1024);x.lineTo(64,860);x.lineTo(0,800);x.fill();x.save();x.translate(32,560);x.rotate(-Math.PI/2);x.textAlign='center';x.textBaseline='middle';x.font='900 46px "Barlow Condensed",Arial';x.fillStyle=c[1];x.fillText(brand,-190,2);x.fillText(brand,230,2);x.restore();const t=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
  function bibTex(no,spons,big){const k=document.createElement('canvas');k.width=256;k.height=256;const x=k.getContext('2d');x.fillStyle=big&&big.bg||'#fff';x.fillRect(0,0,256,256);x.fillStyle=big&&big.c||'#e4002b';x.fillRect(0,0,256,44);x.fillRect(0,226,256,30);x.fillStyle='#fff';x.font='800 27px "Barlow Condensed",Arial';x.textAlign='center';x.fillText((spons||'FABIANGAMES').toUpperCase().slice(0,18),128,32,236);x.font='700 20px "Barlow Condensed",Arial';x.fillText(big&&big.t||'WORLD CUP',128,248,230);x.fillStyle='#101623';x.font='900 176px "Barlow Condensed",Arial';x.textBaseline='middle';x.fillText(String(no),128,140,230);const t=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
  const PAT={nat:0,blitz:1,welle:2,zacken:3};
  function suitMat(o){const m=new THREE.MeshStandardMaterial({roughness:.52,metalness:.04});const U={c1:{value:new THREE.Color(o.c1)},c2:{value:new THREE.Color(o.c2)},c3:{value:new THREE.Color(o.c3)},gl:{value:new THREE.Color(o.glove)},bib:{value:o.bib},pat:{value:PAT[o.pat]||0},hasBib:{value:o.bib?1:0}};m.userData.U=U;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vR;varying vec3 vRn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;vRn=normal;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vR;varying vec3 vRn;uniform vec3 c1,c2,c3,gl;uniform sampler2D bib;uniform int pat;uniform float hasBib;float ss(float a,float b,float x){return smoothstep(a,b,x);}').replace('#include <color_fragment>',`
        vec3 p=vR;float ax=abs(p.x);vec3 c=c1;float leg=step(p.y,.93);
        if(pat==0){float d=p.y+ax*.9;c=mix(c,c2,ss(.0,.012,sin(p.y*9.+ax*7.)*.5-.18)*step(.93,p.y)*step(.2,ax));c=mix(c,c2,leg*ss(.004,.0,abs(ax-.165+(p.y-.5)*.05)-.028));c=mix(c,c3,leg*ss(.004,.0,abs(p.y-.56+ax*.5)-.03));}
        else if(pat==1){float z=abs(fract(p.y*3.2)-.5)*.22;c=mix(c,c2,ss(.004,.0,abs(ax-.1-z*(1.-leg*.3)-(.05*(1.-leg)))-.026));c=mix(c,c3,ss(.004,.0,abs(ax-.17-z)-.012));}
        else if(pat==2){float w=sin(p.y*16.+p.x*9.+p.z*12.);c=mix(c,c2,ss(.25,.32,w));c=mix(c,c3,ss(.86,.9,w));}
        else{float w=abs(fract(p.y*5.+abs(fract(p.x*7.+p.z*3.)-.5)*1.4)-.5);c=mix(c,c2,ss(.3,.31,w));c=mix(c,c3,step(p.y,.42)*ss(.16,.17,w));}
        float torso=step(ax,.235)*step(.985,p.y)*step(p.y,1.475);
        if(hasBib>.5&&torso>.5&&ax<.2+(1.42-p.y)*.06){vec2 q=vec2((p.z>-.01?-p.x:p.x)/.38+.5,(p.y-1.0)/.44);q.x=1.-q.x;c=(q.x>.01&&q.x<.99&&q.y>.0&&q.y<1.)?texture2D(bib,q).rgb:vec3(.93);if(p.y>1.445)c=vec3(.88,.05,.12);}
        c=mix(c,gl,step(.575,ax));c=mix(c,vec3(.02),ss(.0055,.003,abs(p.y-.93))*(1.-hasBib)*.6);
        float cr=sin(p.y*70.+sin(p.x*30.)*2.)*ss(.12,.0,abs(p.y-.49))*.06+sin(p.y*55.+p.z*30.)*ss(.1,.0,abs(p.y-.9))*.05;diffuseColor.rgb=c*(1.+cr);`);};return m;}
  const box=(w,h,d,c,x,y,z,r)=>{const g=new THREE.BoxGeometry(w,h,d,2,2,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i)/w*2,Y=p.getY(i)/h*2,Z=p.getZ(i)/d*2,k=1-(r==null?.12:r)*(Math.abs(X*Y)+Math.abs(Y*Z)*.7+Math.abs(X*Z)*.8)*.5;p.setXYZ(i,p.getX(i)*k+(x||0),p.getY(i)*k+(y||0),p.getZ(i)*k+(z||0));}g.computeVertexNormals();const C=new THREE.Color(c),a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){a[i*3]=C.r;a[i*3+1]=C.g;a[i*3+2]=C.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;};
  function merge(L){const o={p:[],n:[],c:[]};for(let g of L){g=g.index?g.toNonIndexed():g;o.p.push(...g.attributes.position.array);o.n.push(...g.attributes.normal.array);o.c.push(...g.attributes.color.array);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));return g;}
  SK.box=box;SK.merge=merge;
  function cylC(r1,r2,h,s,c,m){const g=new THREE.CylinderGeometry(r1,r2,h,s);if(m)g.applyMatrix4(m);const C=new THREE.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=C.r;a[i+1]=C.g;a[i+2]=C.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;}
  SK.cylC=cylC;
  const T1=new THREE.Matrix4(),Q1=new THREE.Quaternion();
  // Drehung, die (d0,r0) auf (d1,r1) abbildet
  const e1=v(),e2=v(),e3=v(),MA=new THREE.Matrix4(),MB=new THREE.Matrix4();
  function frame(M,a,b){e1.copy(a).normalize();e2.copy(b).addScaledVector(e1,-b.dot(e1));if(e2.lengthSq()<1e-8){e2.set(Math.abs(e1.x)<.8?1:0,Math.abs(e1.x)<.8?0:1,0);e2.addScaledVector(e1,-e2.dot(e1));}e2.normalize();e3.crossVectors(e1,e2);M.makeBasis(e1,e2,e3);return M;}
  function rot(M,d0,r0,d1,r1){frame(MA,d1,r1);frame(MB,d0,r0);MB.transpose();return M.multiplyMatrices(MA,MB);}

  class Skier{
    constructor(o){decode();o=o||{};this.o=o;const g=this.g=new THREE.Group();this.bones=ATH3D.names.map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;b.matrixWorldAutoUpdate=false;return b;});
      const inv=SK.rest.map(p=>new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z));this.sk=new THREE.Skeleton(this.bones,inv);this.R=this.bones.map(()=>new THREE.Matrix4());this.P=SK.rest.map(p=>p.clone());
      const look=o.look||{},c=NAT[o.nat]||NAT.AUT,h=RNG((o.n||'x')+'look');let a=c[3],b=c[2];if(b==='#fff')b='#f4f6f8';
      this.bib=o.bib?bibTex(o.bib,o.spons,o.bibStyle):null;this.gloveC=look.glove||'#15181f';
      const mats={body:suitMat({c1:look.c1||a,c2:look.c2||b,c3:look.c3||'#12161f',glove:this.gloveC,bib:this.bib,pat:look.suit||h.pick(['nat','blitz','zacken','nat'])}),
        head:new THREE.MeshStandardMaterial({map:tex('face',1),color:look.skin||'#ffffff',roughness:.75}),shell:new THREE.MeshStandardMaterial({color:look.helm||h.pick([a,'#f4f6f8','#12161f',a]),roughness:.22,metalness:.05}),
        parts:new THREE.MeshStandardMaterial({color:'#1b1f27',roughness:.6}),frame:new THREE.MeshStandardMaterial({color:'#14171d',roughness:.55}),lens:new THREE.MeshPhongMaterial({color:look.lens||h.pick(['#ff8a1c','#2c7dff','#8b5cf6','#22b573']),specular:'#ffffff',shininess:160,emissive:look.lens||'#803010',emissiveIntensity:.18}),
        neck:new THREE.MeshStandardMaterial({color:look.c1||a,roughness:.7}),tail:new THREE.MeshStandardMaterial({color:look.hair||h.pick(['#5a3a20','#c79a55','#2a1d14','#8a5a2e']),roughness:.8})};this.mats=mats;
      this.meshes=[];for(const n in mats){if(n==='tail'&&!o.fem)continue;const m=new THREE.SkinnedMesh(SK.parts[n],mats[n]);m.bindMode='detached';m.bind(this.sk,new THREE.Matrix4());m.frustumCulled=false;m.castShadow=true;m.receiveShadow=n!=='lens';g.add(m);this.meshes.push(m);}
      // Schuhe
      const bc=look.boot||'#f2f3f5',vm=this.vm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42});
      const low=merge([box(.112,.115,.325,bc,0,.06,.045,.32),box(.104,.02,.33,'#15181f',0,.004,.045),box(.12,.014,.03,'#9aa0ab',0,.1,.1),box(.12,.014,.03,'#9aa0ab',0,.085,.15)]);
      const cuff=merge([cylC(.066,.074,.25,12,bc,new THREE.Matrix4().makeScale(1,1,1.12).setPosition(0,.1,.004)),cylC(.069,.069,.026,12,'#15181f',new THREE.Matrix4().makeScale(1,1,1.12).setPosition(0,.225,.004)),box(.15,.018,.05,'#9aa0ab',0,.07,.045),box(.15,.018,.05,'#9aa0ab',0,.15,.045)]);
      const gs=skiGeo({SL:1.65,GS:1.93,SG:2.1,DH:2.18}[o.disc]||1.9,o.disc==='SL'?1.22:o.disc==='GS'?1.08:.98),ic=(ITEM(o.ski||'')||{}).col||h.pick([['#ffd400','#111'],['#0a58d8','#fff'],['#e01020','#111'],['#f4f4f4','#c8102e'],['#111','#22b573']]);
      const sm=new THREE.MeshStandardMaterial({map:skiTex(ic,o.brand||h.pick(['FALKE','NORDKANT','VOLARE','SPITZKEHRE'])),roughness:.3,side:THREE.DoubleSide});const plate=merge([box(.062,.022,.62,'#15181f',0,.026,.02),box(.07,.05,.07,'#c9ced6',0,.05,.235),box(.075,.06,.1,'#c9ced6',0,.05,-.16)]);
      this.ski=[0,1].map(()=>{const s=new THREE.Group();const a=new THREE.Mesh(gs,sm),b=new THREE.Mesh(plate,vm);a.castShadow=b.castShadow=true;s.add(a,b);g.add(s);return s;});
      this.low=[0,1].map(()=>{const m=new THREE.Mesh(low,vm);m.castShadow=true;m.matrixAutoUpdate=false;g.add(m);return m;});this.cuff=[0,1].map(()=>{const m=new THREE.Mesh(cuff,vm);m.castShadow=true;m.matrixAutoUpdate=false;g.add(m);return m;});
      const sp=o.disc==='SG'||o.disc==='DH',cv=new THREE.CatmullRomCurve3(sp?[v(0,.12,0),v(0,-.2,0),v(0,-.52,-.13),v(0,-.98,-.1)]:[v(0,.12,0),v(0,-.5,0),v(0,-1.05,0)]);const pg=new THREE.TubeGeometry(cv,14,.0085,6),pm=new THREE.MeshStandardMaterial({color:look.pole||h.pick(['#e4002b','#222','#c9ced6']),roughness:.35,metalness:.3});
      const bk=new THREE.ConeGeometry(.035,.05,8);bk.translate(0,sp?-.93:-.99,sp?-.1:0);const gr=new THREE.CylinderGeometry(.017,.015,.13,8);
      this.pole=[0,1].map(()=>{const p=new THREE.Group();const a=new THREE.Mesh(pg,pm),b=new THREE.Mesh(bk,pm),c=new THREE.Mesh(gr,new THREE.MeshStandardMaterial({color:'#15181f',roughness:.8}));a.castShadow=true;p.add(a,b,c);g.add(p);return p;});
      if(o.disc==='SL'){const gd=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8,0,6.3,0,1.7),new THREE.MeshStandardMaterial({color:look.glove||'#e4002b',roughness:.4}));gd.scale.set(.7,1,.8);gd.rotation.x=1.1;gd.position.set(0,-.01,.045);this.pole.forEach(p=>p.add(gd.clone()));}
      if(look.h||look.b){const k=clamp((look.h||(o.fem?168:180))/(o.fem?168:180),.88,1.12);g.scale.set(k*(1+(look.b||0)*.055),k,k*(1+(look.b||0)*.04));}
      this.st={roll:0,tk:0,crouch:.5,air:0,pf:0,hit:0,hs:0,ph:0,yaw:0,ext:0};this.pose({mode:'stand'},1);}
    setBone(n,R,p){const i=SK.B[n],M=this.bones[i].matrixWorld;M.copy(R);M.setPosition(p);this.P[i].copy(p);this.R[i].copy(R);}
    // Kindgelenk mit der Drehung des Elternknochens
    joint(par,ch,out){const a=SK.B[par],b=SK.B[ch];return out.subVectors(SK.rest[b],SK.rest[a]).applyMatrix4(this.R[a]).add(this.P[a]);}
    limb(root,mid,end,p0,target,pole,refRest,o){ // zweigliedrige IK, gibt Drehungen zurück
      const r=SK.rest,L1=r[SK.B[mid]].distanceTo(r[SK.B[root]]),L2=r[SK.B[end]].distanceTo(r[SK.B[mid]]),d=v().subVectors(target,p0);let D=clamp(d.length(),.25*(L1+L2),.999*(L1+L2));d.normalize();const x=(L1*L1+D*D-L2*L2)/(2*D),h=Math.sqrt(Math.max(0,L1*L1-x*x)),n=v().copy(pole).addScaledVector(d,-pole.dot(d)).normalize(),k=v().copy(p0).addScaledVector(d,x).addScaledVector(n,h),e=v().copy(p0).addScaledVector(d,D);
      const R=new THREE.Matrix4(),d0=v().subVectors(r[SK.B[mid]],r[SK.B[root]]),dq=v().subVectors(k,p0);rot(R,d0,refRest,dq,o&&o.elbow?v().copy(n).negate():n);this.setBone(root,R,p0);const d2=v().subVectors(r[SK.B[end]],r[SK.B[mid]]),dr=v().subVectors(e,k);const R2=new THREE.Matrix4();rot(R2,d2,refRest,dr,o&&o.elbow?v().copy(d):n);this.setBone(mid,R2,k);return {k,e,R2};}
    // q: {roll, tk 0–1, load, air, brake, steer, v, mode}
    pose(q,dt){const s=this.st,z=q.snap?1:Math.min(1,dt*9),o=this.o,mode=q.mode||'ski',SL=o.disc==='SL';s.ph+=dt;
      if(this.anim)return this.anim(this,dt,s.ph);s.fa=null;
      const roll0=clamp(q.roll||0,-1.08,1.08);s.roll+=(roll0-s.roll)*Math.min(1,dt*13);/* In langen Kurven geht die Hocke auf */s.tk+=((q.tk||0)*(1-.5*sstep(.32,.66,Math.abs(s.roll)))-s.tk)*z;s.air+=((q.air?1:0)-s.air)*Math.min(1,dt*8);s.hit=Math.max(0,s.hit-dt*3.2);s.pf+=((q.brake?1:0)-s.pf)*Math.min(1,dt*10);s.ext+=((q.ext||0)-s.ext)*Math.min(1,dt*6);s.psi=(s.psi||0)+(clamp(q.psi||0,-.95,.95)-(s.psi||0))*Math.min(1,dt*9);s.pb=(s.pb||0)+((q.pu!=null?1:0)-(s.pb||0))*Math.min(1,dt*14);if(q.pu!=null)s.pq=q.pu<0?0:q.pu<.55?sstep(0,.55,q.pu):1-sstep(.62,1,q.pu)*.9;
      // Flug: Nach dem Absprung öffnet sich die Hocke, Oberkörper und Arme halten die Balance. Kurz vor dem Aufsetzen strecken sich die Beine dem Boden entgegen (lz), um danach abzufedern
      s.at=q.air?(s.at||0)+dt:Math.max(0,(s.at||0)-dt*3);s.lz=(s.lz||0)+((q.lz||0)-(s.lz||0))*Math.min(1,dt*11);const fl=s.air*sstep(.12,.45,s.at),lz=s.lz*s.air;
      const tk=s.tk*(1-.45*fl),rl=s.roll,ar=Math.abs(rl),sg=Math.sign(rl)||1,bounce=(q.shake||0)*Math.sin(s.ph*47)*.012;
      const w=lerp(lerp(SL?.17:.2,.16,tk),.225,ar)+s.pf*.02;
      const Rz=new THREE.Matrix4().makeRotationZ(rl),Rs=new THREE.Matrix4().makeRotationZ(rl*1.02);
      // Rolle positiv = Neigung zur linken Körperseite (−X nach unten?): makeRotationZ(+) kippt +Y nach −X, also zur rechten Seite des Fahrers
      // Beine nach Messungen an Weltcup-Läufern: beim Umkanten beide gebeugt, im Schwung das Außenbein lang (Knie um 130°), das Innenbein stark gebeugt (um 67°)
      const tn=sstep(.12,.85,ar),hh=lerp(lerp(SL?.61:.665,SL?.605:.605,tn)-clamp((q.load||1)-1.2,0,1)*.02,.5,tk)+s.air*(.02-tk*.03)+lz*.1+bounce+s.ext*.17,back=lerp(lerp(-.13,-.17,tn),-.2,tk)-s.pf*.05;
      const hip=v(0,hh+.09,0).applyMatrix4(Rz);hip.z=back;hip.y=Math.max(hip.y,.36);
      const adv=[.5,-.5].map(k=>k*.18*clamp(rl*1.6,-1,1)); // innerer Ski leicht voraus
      const foot=[0,1].map(i=>{const sx=i?-1:1,inner=(sx<0?1:-1)*sg>0;const f=v(sx*w,.07+(s.air>.4?Math.sin(s.ph*3+i)*.01:0),adv[i]*(-1)*1.0);if(ar>.25&&inner)f.x+=-0;if(q.step){const p=(((q.step.p+(i===q.step.up?0:.5))%1)+1)%1,o=p<.5?-.085+.34*p:.085-.34*(p-.5);f.x+=o*(q.step.up?-1:1);f.y+=p<.5?Math.sin(p*6.283)*.13:0;}return f;});
      const ankle=foot.map((f,i)=>v(0,.092,-.035).applyMatrix4(Rs).add(f));
      // Becken und Wirbelsäule
      const lean=lerp(lerp(SL?.74:.76,.64,tn),1.2,tk)+(s.air-fl)*.12-lz*.05-(s.ext>0?s.ext*.38:s.ext*.1)+s.pf*.1+s.pb*lerp(-.12,.62,s.pq||0),tr=rl*lerp(SL?.42:.62-.13*tn,.55,tk)/* je tiefer der Schwung, desto stärker knickt die Hüfte ab: Schultern bleiben flacher als die Beine */,yaw=-rl*.1*(1-tk)+s.psi*lerp(SL?.62:.42,.12,tk);
      const mk=(p,r,y)=>new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p,y,r,'ZYX'));
      const pel=mk(lean*.62,lerp(rl,tr,.45),yaw*.45),sp1=mk(lean*.86,lerp(rl,tr,.75),yaw*.7),sp2=mk(lean*1.06,tr,yaw*.88),sp3=mk(lean*1.2,tr*.92,yaw);
      const hc=v(0,SK.rest[SK.B['L Thigh']].y,0),p0=v().copy(hip);
      this.setBone('Pelvis',pel,p0);const t=v();this.setBone('Spine',sp1,this.joint('Pelvis','Spine',t));this.setBone('Spine1',sp2,this.joint('Spine','Spine1',t));this.setBone('Spine2',sp3,this.joint('Spine1','Spine2',t));
      const look=(q.look||0),hd=mk(lerp(.12,.5,tk)-s.ext*.1,tr*.35,look-rl*.12*(1-s.pf)+yaw*.8);this.setBone('Neck',mk(lerp(.45,1.02,tk)-s.ext*.2,tr*.65,look*.4+yaw*.9),this.joint('Spine2','Neck',t));this.setBone('Head',hd,this.joint('Neck','Head',t));this.setBone('MJaw',hd,this.joint('Head','MJaw',t));
      this.legs(foot,ankle,Rs,rl,s);
      // Arme
      const ch=this.P[SK.B.Spine2],F=v(0,0,1);[0,1].forEach(i=>{const sx=i?-1:1,S=i?'R':'L';this.setBone(S+' Clavicle',sp3,this.joint('Spine2',S+' Clavicle',t));const sh=this.joint(S+' Clavicle',S+' UpperArm',v()).clone();
        const outer=(sx>0?1:-1)*sg>0?1:0,tq=v(sx*lerp(SL?.33:.42,.075,tk),lerp(-.34+ar*.1*(outer?-1:1.6),-.235,tk),lerp(SL?.42:.3,.53,tk));
        if(s.air>.05){const k=Math.max(fl,tk<.5?s.air:0);tq.x+=sx*(.15+.035*Math.sin(s.ph*3.1+i*2.2))*k;tq.y+=(.1+.03*Math.sin(s.ph*2.4+i*1.7))*k;tq.z-=.07*k;}
        if(s.hit>0&&s.hs===i){const h=Math.sin(Math.min(1,s.hit)*3.14);tq.x-=sx*.58*h;tq.z+=.2*h;tq.y+=.2*h;}
        if(s.ext>.02){tq.x=lerp(tq.x,sx*.42,s.ext);tq.y=lerp(tq.y,-.42,s.ext);tq.z=lerp(tq.z,.16,s.ext);}
        if(s.pb>.02){const k=s.pb,f=s.pq||0;tq.x=lerp(tq.x,sx*.3,k);tq.y=lerp(tq.y,lerp(.02,-.46,f),k);tq.z=lerp(tq.z,lerp(.5,-.34,f),k);}
        if(q.cheer){const k=q.cheer;tq.x=lerp(tq.x,sx*(.34+Math.sin(s.ph*7+i)*.04),k);tq.y=lerp(tq.y,.56+Math.sin(s.ph*7)*.05,k);tq.z=lerp(tq.z,.1,k);}
        const tg=v().copy(tq).applyMatrix4(MA.makeRotationZ(tr*.6)).add(v((this.P[SK.B['L Clavicle']].x+this.P[SK.B['L Clavicle']].x*0+ch.x)/1-0,sh.y,ch.z));tg.x=ch.x+tq.x*Math.cos(tr*.6)-tq.y*Math.sin(tr*.6);tg.y=sh.y+tq.y*Math.cos(tr*.6)+tq.x*Math.sin(tr*.6)*.8;
        const el=v(sx*lerp(.9,.55,tk),lerp(-.55,-.75,tk),lerp(-.45,-.1,tk));if(q.cheer)el.lerp(v(sx,-.1,-.2),q.cheer);
        const r=this.limb(S+' UpperArm',S+' Forearm',S+' Hand',sh,tg,el,F,{elbow:1});this.setBone(S+' Hand',r.R2,r.e);
        // Stock
        const hp=v().subVectors(r.e,r.k).normalize(),pp=this.pole[i],grip=v().copy(r.e).addScaledVector(hp,.075);pp.position.copy(grip);const dir=v(sx*lerp(.16,.1,tk),lerp(-.62,-.2,tk)+(q.cheer||0)*1.3,lerp(-.78,-1,tk));if(s.ext>.02)dir.lerp(v(sx*.12,-1,.02),s.ext);if(s.pb>.02)dir.lerp(v(sx*.1,lerp(-1,-.5,s.pq||0),lerp(-.22,-1,s.pq||0)),s.pb);dir.normalize();rot(T1,v(0,-1,0),v(0,0,-1),dir,v(0,-1,0));pp.quaternion.setFromRotationMatrix(T1);});
      }
    legs(foot,ankle,Rs,rl,s){const F=v(0,0,1),t=v();[0,1].forEach(i=>{const S=i?'R':'L',sx=i?-1:1;const th=this.joint('Pelvis',S+' Thigh',v()).clone(),kn=v(-Math.sin(rl)*.55+sx*.06,.1,1);const r=this.limb(S+' Thigh',S+' Calf',S+' Foot',th,ankle[i],kn,F);
        const fw=v(0,0,1),up=v(0,1,0).applyMatrix4(Rs);rot(T1,v(sx*.213,0,.977),v(0,1,0),fw,up);this.setBone(S+' Foot',T1,r.e);this.setBone(S+' Toe0',T1,this.joint(S+' Foot',S+' Toe0',t));
        const m=this.ski[i];m.position.copy(foot[i]).addScaledVector(up,-.07);const wedge=(s.pf||0)*sx*-.1;m.rotation.set(0,wedge,rl*1.02);const base=v().copy(foot[i]).addScaledVector(up,-.036);this.low[i].matrix.copy(Rs).setPosition(base);
        const sd=v().subVectors(r.k,r.e);rot(T1,v(0,1,0),v(0,0,1),sd,fw);this.cuff[i].matrix.copy(T1).setPosition(v().copy(r.e).addScaledVector(sd.normalize(),-.03));});}
    // ---- Sturz: Der Körper fällt aus der letzten Fahrhaltung, rutscht auf der Hüfte oder überschlägt sich, Arme und Beine pendeln nach, am Ende setzt er sich auf ----
    // f: {t Sekunden seit dem Sturz, v, d Seite, roll Überschlag, sit 0–1}. Boden ist y=0 der Gruppe, z zeigt in Fahrtrichtung
    sturz(f,dt){const s=this.st,B=SK.B;if(!s.fa){const Q=n=>new THREE.Quaternion().setFromRotationMatrix(this.R[B[n]]);s.fa={p:this.P[B.Pelvis].clone(),q:['Pelvis','Spine','Spine1','Spine2','Neck','Head'].map(Q),an:['L Foot','R Foot'].map(n=>this.P[B[n]].clone()),ha:['L Hand','R Hand'].map(n=>this.P[B[n]].clone()),rp:0,yaw:0,pi:0,ph:Math.random()*6};}
      const a=s.fa,w=sstep(0,.42,f.t),sit=sstep(0,1,f.sit||0),v=Math.min(1,f.v/20),E=new THREE.Euler(),X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),V3=(x,y,z)=>new THREE.Vector3(x,y,z),Qa=(ax,an)=>new THREE.Quaternion().setFromAxisAngle(ax,an);a.ph+=dt*(1+5*v);const n=(k,j)=>Math.sin(a.ph*(1.1+k*.23)+j*2.1+k);
      // Lage: Kopf zeigt beim Rutschen bergauf, beim Überschlag liegt der Körper quer und rollt um seine Längsachse
      const rs=-f.d;if(f.roll&&f.v>6)a.rp+=rs*clamp(f.v/3.6,0,7.5)*dt;else{const z=f.roll?Math.round(a.rp/6.283)*6.283+f.d*.35:f.d*.95;a.rp+=((sit>0?Math.round(a.rp/6.283)*6.283:z)-a.rp)*Math.min(1,dt*(f.roll?2.6:5));}
      a.yaw+=f.d*(f.roll?.35:1.05)*v*dt;const yaw=(f.roll?f.d*1.571*sstep(0,.7,f.t):0)+a.yaw,pitch=lerp(-1.4+.1*n(1,0)*v,-.42,sit),R=Qa(Y,yaw*(1-sit*.0)).multiply(Qa(X,pitch)).multiply(Qa(Y,a.rp));
      const hop=f.roll?Math.max(0,Math.sin(f.t*6.3))*.42*Math.exp(-f.t*1.1)*v:Math.max(0,Math.sin(f.t*9))*.06*v,h=lerp(.15+.05*Math.abs(Math.sin(a.rp)),.13,sit)+hop,p=a.p.clone().lerp(V3(0,h,0),w);
      const bk=.38+.16*n(2,1)*v-sit*.1,sb=.24*n(3,2)*v,S=[['Pelvis',0],['Spine',.25],['Spine1',.55],['Spine2',.85],['Neck',1],['Head',.7]].map(([nm,k],i)=>{const q=R.clone().multiply(Qa(X,bk*k-(i>3?.25*(1-sit)*(1-.5*v):0))).multiply(new THREE.Quaternion().setFromEuler(E.set(0,0,sb*k)));return a.q[i].clone().slerp(q,w);});
      const M=q=>new THREE.Matrix4().makeRotationFromQuaternion(q),t=V3(0,0,0);this.setBone('Pelvis',M(S[0]),p);this.setBone('Spine',M(S[1]),this.joint('Pelvis','Spine',t));this.setBone('Spine1',M(S[2]),this.joint('Spine','Spine1',t));this.setBone('Spine2',M(S[3]),this.joint('Spine1','Spine2',t));this.setBone('Neck',M(S[4]),this.joint('Spine2','Neck',t));this.setBone('Head',M(S[5]),this.joint('Neck','Head',t));this.setBone('MJaw',M(S[5]),this.joint('Head','MJaw',t));
      const fr=V3(0,0,1).applyQuaternion(S[0]),F=V3(0,0,1),hoch=(q,y)=>{q.y=Math.max(q.y,y);return q;};
      [0,1].forEach(i=>{const sx=i?-1:1,nm=i?'R':'L';
        const k=V3(sx*(.17+.1*v*n(4,i)),-.66+.13*n(5,i)*v+(i?.07:0),.2+.2*n(6,i)*v+(i?.12:0)).applyQuaternion(R).add(p),sz=V3(sx*.2,.15,.6).applyQuaternion(Qa(Y,yaw)),an=hoch(a.an[i].clone().lerp(k.lerp(sz,sit),w),.12);
        const th=this.joint('Pelvis',nm+' Thigh',V3(0,0,0)).clone(),kn=fr.clone().addScaledVector(Y,.35+sit*.9);const r=this.limb(nm+' Thigh',nm+' Calf',nm+' Foot',th,an,kn,F),up=V3(0,0,0).subVectors(r.k,r.e).normalize().lerp(Y,(1-w)),fw=fr.clone().multiplyScalar(w).addScaledVector(F,1-w);up.normalize();fw.addScaledVector(up,-fw.dot(up));if(fw.lengthSq()<.01)fw.copy(F).addScaledVector(up,-F.dot(up));fw.normalize();
        rot(T1,V3(sx*.213,0,.977),Y,fw,up);this.setBone(nm+' Foot',T1,r.e);this.setBone(nm+' Toe0',T1,this.joint(nm+' Foot',nm+' Toe0',t));
        const bs=new THREE.Matrix4().makeBasis(V3(0,0,0).crossVectors(up,fw),up,fw),ft=r.e.clone().sub(V3(0,.092,-.035).applyMatrix4(bs));this.low[i].matrix.copy(bs).setPosition(ft.clone().addScaledVector(up,-.036));const sd=V3(0,0,0).subVectors(r.k,r.e);rot(T1,Y,F,sd,fw);this.cuff[i].matrix.copy(T1).setPosition(r.e.clone().addScaledVector(sd.normalize(),-.03));
        const m=this.ski[i],L=f.ski&&f.ski[i];if(L){m.position.copy(L.p);m.quaternion.copy(L.q);this.g.updateMatrixWorld();m.position.applyMatrix4(T1.copy(this.g.matrixWorld).invert());m.quaternion.premultiply(this.g.getWorldQuaternion(new THREE.Quaternion()).invert());}else{m.position.copy(ft).addScaledVector(up,-.07);m.quaternion.setFromRotationMatrix(bs);}});
      const ch=this.P[B.Spine2];[0,1].forEach(i=>{const sx=i?-1:1,nm=i?'R':'L';this.setBone(nm+' Clavicle',M(S[3]),this.joint('Spine2',nm+' Clavicle',t));const sh=this.joint(nm+' Clavicle',nm+' UpperArm',V3(0,0,0)).clone();
        const hd=V3(sx*(.42+.14*n(7,i)),.1+.3*n(8,i)*v,.16+.22*n(9,i)*v).applyQuaternion(R).add(ch),sz=V3(sx*.4,.1,-.12).applyQuaternion(Qa(Y,yaw)),tg=hoch(a.ha[i].clone().lerp(hd.lerp(sz,sit),w),.07),el=V3(sx*.8,-.3,-.5).applyQuaternion(R);
        const r=this.limb(nm+' UpperArm',nm+' Forearm',nm+' Hand',sh,tg,el,F,{elbow:1});this.setBone(nm+' Hand',r.R2,r.e);const pp=this.pole[i];pp.position.copy(r.e).addScaledVector(V3(0,0,0).subVectors(r.e,r.k).normalize(),.075);const di=V3(sx*.35,-.25,-1+.5*n(5,i)*v).normalize();di.y=Math.max(di.y,-Math.max(0,pp.position.y-.03));di.normalize();rot(T1,V3(0,-1,0),V3(0,0,-1),di,V3(0,-1,0));pp.quaternion.setFromRotationMatrix(T1);});}
    hitArm(side){this.st.hit=1;this.st.hs=side;}
    dispose(){this.g.parent&&this.g.parent.remove(this.g);const teil=new Set(Object.values(SK.parts));this.g.traverse(o=>{if(o.geometry&&!teil.has(o.geometry))o.geometry.dispose();if(o.material&&!Array.isArray(o.material)){const t=o.material.map;if(t&&!t.fest)t.dispose();o.material.dispose();}});for(const n in this.mats)this.mats[n].dispose();if(this.bib)this.bib.dispose();this.sk.dispose&&this.sk.dispose();}
  }
  SK.Skier=Skier;SK.bibTex=bibTex;SK.decode=decode;SK.unpackAth=unpackAth;
})();
var TEXC={};
function tex(n,srgb){if(TEXC[n])return TEXC[n];const im=new Image(),t=new THREE.Texture(im);t.fest=1;/* gemeinsam genutzt, wird nie freigegeben */im.onload=()=>{t.needsUpdate=true;};im.src=TEXDATA[n];if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.flipY=n!=='face';if(n==='snow'){t.wrapS=t.wrapT=THREE.RepeatWrapping;}else if(n!=='face'){t.wrapS=THREE.RepeatWrapping;}return TEXC[n]=t;}
