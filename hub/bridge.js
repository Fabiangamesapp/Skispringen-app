/* FabianGames-Brücke: wird beim Bauen in die Kopien der Spiele eingesetzt (scripts/build.mjs), die Quellen bleiben unverändert.
   Zeigt im Hauptmenü des Spiels den Knopf „Alle Spiele“ und regelt in der App die Zurück-Taste.
   C.into: Element, in das Knopf und Rückfrage kommen – beim Skisprung #app, damit beide im Hochformat mitgedreht werden.
   C.zu: Schließen-Knopf einer offenen Liste – die Zurück-Taste schließt erst diese. */
(function(){
  var C=__CFG__,P=null;try{P=window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()?Capacitor.Plugins:null;}catch(e){}
  function home(){location.replace(C.home);}
  var st=document.createElement('style');st.textContent=C.css+'#fgHome{position:fixed;z-index:60;display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 14px 6px 10px;border:0;border-radius:8px;background:rgba(255,255,255,.94);color:#0b1728;font:700 17px/1 "Barlow Condensed",system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 12px rgba(6,16,32,.28)}#fgHome[hidden],#fgAsk[hidden]{display:none}#fgHome i{display:grid;place-items:center;width:23px;height:28px;border-top:7px solid #e4002b;background:#fff;box-shadow:0 0 0 1.5px #0b1728;border-radius:2px;font:800 12px/1 "Barlow Condensed",system-ui,sans-serif;font-style:normal}'
   +'#fgAsk{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(6,16,32,.66);font:400 17px/1.45 Barlow,system-ui,sans-serif}#fgAsk div{background:#fff;color:#0b1728;border-radius:14px;padding:22px;width:min(380px,calc(100vw - 32px));display:grid;gap:10px}#fgAsk b{font:800 28px/1 "Barlow Condensed",system-ui,sans-serif}#fgAsk p{margin:0 0 6px}#fgAsk button{min-height:48px;border:0;border-radius:8px;font:700 19px/1 "Barlow Condensed",system-ui,sans-serif;background:#e4002b;color:#fff}#fgAsk button+button{background:#dbe6f2;color:#0b1728}';
  var b=document.createElement('button');b.id='fgHome';b.type='button';b.hidden=true;b.innerHTML='<i>FG</i><span></span>';b.onclick=home;
  var a=document.createElement('div');a.id='fgAsk';a.hidden=true;a.innerHTML='<div role="dialog"><b></b><p></p><button type="button"></button><button type="button"></button></div>';
  // Texte in der Sprache des Spiels (lang-Angabe der Seite); C.t: weitere Sprachen, sonst Deutsch
  var LG='';function text(){var l=document.documentElement.lang||'de';if(l===LG)return;LG=l;var t=(C.t&&C.t[l])||['Alle Spiele','Zurück zu allen Spielen?','Ein laufender '+C.run+' wird dabei abgebrochen.','Weiterspielen','Zu allen Spielen'];b.lastChild.textContent=t[0];a.firstChild.setAttribute('aria-label',t[1]);['b','p'].forEach(function(q,i){a.querySelector(q).textContent=t[i+1];});a.querySelectorAll('button').forEach(function(q,i){q.textContent=t[i+3];});}
  a.querySelectorAll('button')[0].onclick=function(){a.hidden=true;};a.querySelectorAll('button')[1].onclick=home;
  function menu(){return !!document.querySelector(C.menu);}
  function add(){document.head.appendChild(st);text();var z=C.into&&document.querySelector(C.into)||document.body;z.appendChild(b);z.appendChild(a);setInterval(function(){text();var h=!menu();if(b.hidden!==h)b.hidden=h;},400);}
  if(document.body)add();else document.addEventListener('DOMContentLoaded',add);
  if(P){if(C.free&&P.ScreenOrientation)P.ScreenOrientation.unlock().catch(function(){});
    if(P.App)P.App.addListener('backButton',function(){if(!a.hidden){a.hidden=true;return;}var z=C.zu&&document.querySelector(C.zu);if(z){z.click();return;}if(menu()){home();return;}try{if(window.onAppBack&&window.onAppBack())return;}catch(e){}a.hidden=false;});}
})();
