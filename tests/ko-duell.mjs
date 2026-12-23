// Tournee: Meldung „Duell gewonnen/verloren“ muss zum echten Duell-Ergebnis passen (60 simulierte Durchgänge)
import { open } from './lib-browser.mjs';
const S0=await open(process.argv[2]||'app/www',{gfx:'niedrig',w:400,h:225});const pg=S0.pg;
console.log(await pg.evaluate(()=>{const out=[];newCareer('Fabian Test','GER','mittel','m');S.tier='wc';for(const k in S.player.stats)S.player.stats[k]=80;
 const e=EVENTS.findIndex(x=>x.tour);while(S.eventIdx<e)skipEvent('x');let falsch=0,n=0,finN={};
 for(let k=0;k<60;k++){__reseed(k+1);const wx=S.wx;S.wx={[e]:'ruhig'};S.sky={[e]:'klar'};startComp(EVENTS[e],false,false,{});const C=COMP;
  const jump=()=>{while(COMP&&COMP===C&&C.onPlayerDone&&!C.__e){const me=C.order[C.idx];if(!me||me.ai)break;const s=aiJump(HILL,Object.assign({},me,{rating:80}),C.jw(),C.gateRound,C.gate);s.js=s.js||{j:[18,18,18,18,18],lo:0,hi:4,sum:54};s.parts=s.parts||{};C.onPlayerDone(s);document.querySelector('#nx').click();break;}};
  // Quali
  jump();if(C.stage!=='quali'){out.push('?'+C.stage);continue;}document.querySelector('#nx').click();
  if(!C.pairs||!C.pairs.some(p=>p.includes('Fabian Test')))continue;jump();
  const t=document.querySelector('#panel').textContent;const opp=koOpponent('Fabian Test'),r=C.res['Fabian Test'],o=C.res[opp];const win=!r.dsq&&(o.dsq||!o.j.length||r.total>=o.total);
  const says=/gewonnen!/.test(t)?'W':/Lucky Loser“/.test(t)?'L':/kein Lucky/.test(t)?'V':'?';n++;finN[C.order.length]=(finN[C.order.length]||0)+1;if((says==='W')!==win){falsch++;out.push(k+' sagt '+says+' real '+(win?'W':'V'));}}
 return n+' Duelle, falsch gemeldet: '+falsch+' · Finalisten '+JSON.stringify(finN)+' '+out.slice(0,8).join(' | ');}));
console.log('Fehler',S0.errors.slice(0,3).join('|'));await S0.close();
