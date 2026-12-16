// Automatischer Testspieler: drückt Start, springt ab, landet – wie ein Mensch, aber reproduzierbar
window.__autoplay=()=>(()=>{try{
 if(typeof J!=='undefined'&&J&&!J.auto&&!PAUSED&&!J.doneCalled){
  if(J.phase==='ready'&&J.light==='green'&&!window.__pr){press();release();window.__pr=1;return 'start';}
  if(J.phase!=='ready')window.__pr=0;
  if(J.phase==='inrun'&&J.t>0.25&&toMoving()){press();release();return 'takeoff';}
  if(J.phase==='flight'){INPUT=0.15;if(J.st&&J.st.t>0.35&&landMoving()&&J.landPress===null){tryLand();return 'land';}}
  if((J.phase==='landed'||J.phase==='crash'||J.phase==='dsq')&&J.t>2.0&&J.finish){J.finish();return 'finish';}
  return null;}
 if(typeof J!=='undefined'&&J&&J.auto&&!J.doneCalled){if(J.phase==='landed'&&J.t>1.5&&J.finish){J.finish();return 'autofin';}return null;}
 if(typeof CER!=='undefined'&&CER){window.__cer=(window.__cer||0)+1;if(window.__cer>150){window.__cer=0;const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/weiter|fertig|schließen|ok|continue/i.test(b.textContent));if(b){b.click();return 'cer:'+b.textContent.trim().slice(0,20);}}return null;}
 const vis=[...document.querySelectorAll('button')].filter(b=>b.offsetParent!==null&&!b.disabled);
 const pref=[...(window.__PREF||[])];
 for(const sel of pref){const b=vis.find(x=>x.matches(sel));if(b){b.click();return 'click '+sel+' '+b.textContent.trim().slice(0,24);}}
 const p=vis.find(b=>b.classList.contains('primary')&&!/^m[A-Z]/.test(b.id)&&!/^(tutX|cBack|xE)$/.test(b.id));if(p){p.click();return 'primary '+p.textContent.trim().slice(0,24);}
 return 'idle';}catch(e){return 'ERR '+e.message;}})();
