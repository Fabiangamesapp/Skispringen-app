'use strict';
// ===== Stammdaten Ski Alpin. Nationen, Punkte, Preisgeld, Nachwuchsnamen und Skispringer kommen aus shared.js =====
if(typeof module!=='undefined'&&typeof SHARED==='undefined')globalThis.SHARED=require('./shared.js');
var DISC={
  SL:{id:'SL',n:'Slalom',runs:2,c:'#1267d6'},
  GS:{id:'GS',n:'Riesenslalom',runs:2,c:'#0f8a5f'},
  SG:{id:'SG',n:'Super-G',runs:1,c:'#c26a00'},
  DH:{id:'DH',n:'Abfahrt',runs:1,c:'#d81e2c'}};
var DIDS=['SL','GS','SG','DH'];
var SEX={M:'Herren',W:'Damen'};
// Nationen: gemeinsame Tabelle + Länder, die es nur im Alpin-Feld gibt
var NAT=Object.assign({},SHARED.nations,{
  BRA:['🇧🇷','Brasilien','#ffdf00','#009739'],GBR:['🇬🇧','Großbritannien','#fff','#012169'],CRO:['🇭🇷','Kroatien','#fff','#c8102e'],BEL:['🇧🇪','Belgien','#ffd90c','#111'],
  NZL:['🇳🇿','Neuseeland','#fff','#00247d'],ALB:['🇦🇱','Albanien','#111','#e41e20'],AND:['🇦🇩','Andorra','#fedd00','#10069f'],ESP:['🇪🇸','Spanien','#f1bf00','#aa151b']});
var natName=n=>{const x=NAT[n]||['',n];if(typeof LG==='undefined'||LG==='de')return x[1];const k=LG+n;if(natName[k])return natName[k];try{const c=[...x[0]].map(q=>String.fromCharCode(q.codePointAt(0)-0x1f1e6+65)).join('');return natName[k]=new Intl.DisplayNames([LANGS[LG][1]],{type:'region'}).of(c);}catch(e){return x[1];}};
var CONT={USA:'AM',CAN:'AM',BRA:'AM',JPN:'AS',KAZ:'AS',CHN:'AS',NZL:'AS'};
var contOf=n=>CONT[n]||'EU', CONT_N={EU:'Europa',AM:'Amerika',AS:'Asien/Ozeanien'};
// Flaggen als SVG (Emoji-Flaggen fehlen unter Windows)
var FLAG=(()=>{const h=(...c)=>c.map((x,i)=>`<path fill="${x}" d="M0 ${20/c.length*i}h30v${20/c.length+.1}H0z"/>`).join(''),v=(...c)=>c.map((x,i)=>`<path fill="${x}" d="M${30/c.length*i} 0h${30/c.length+.1}v20H${30/c.length*i}z"/>`).join('');
  const nc=(b,o,i)=>`<path fill="${b}" d="M0 0h30v20H0z"/><path fill="${o}" d="M8 0h6v20H8zM0 7h30v6H0z"/>`+(i?`<path fill="${i}" d="M9.7 0h2.6v20H9.7zM0 8.7h30v2.6H0z"/>`:'');
  const uk='<path fill="#012169" d="M0 0h30v20H0z"/><path stroke="#fff" stroke-width="4" d="M0 0l30 20M30 0L0 20"/><path stroke="#c8102e" stroke-width="1.6" d="M0 0l30 20M30 0L0 20"/><path fill="#fff" d="M12 0h6v20h-6zM0 7h30v6H0z"/><path fill="#c8102e" d="M13.3 0h3.4v20h-3.4zM0 8.3h30v3.4H0z"/>';
  const star=(x,y,r,f)=>{let d='';for(let i=0;i<10;i++){const a=-1.5708+i*.62832,q=i%2?r*.4:r;d+=(i?'L':'M')+(x+q*Math.cos(a)).toFixed(1)+' '+(y+q*Math.sin(a)).toFixed(1);}return `<path fill="${f}" d="${d}z"/>`;};
  return {GER:h('#111','#d00','#ffce00'),AUT:h('#ed2939','#fff','#ed2939'),SLO:h('#fff','#005da4','#ed1c24')+'<path fill="#005da4" stroke="#ed1c24" stroke-width=".6" d="M5 4h6v5q-1 3-3 4-2-1-3-4z"/><path fill="#fff" d="M5.6 9.6L8 6l2.4 3.6L8 12z"/>',NOR:nc('#ba0c2f','#fff','#00205b'),
  JPN:'<path fill="#fff" d="M0 0h30v20H0z"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>',POL:h('#fff','#dc143c'),SUI:'<path fill="#d52b1e" d="M0 0h30v20H0z"/><path fill="#fff" d="M13 4h4v4h4v4h-4v4h-4v-4H9V8h4z"/>',FIN:nc('#fff','#003580'),SWE:nc('#006aa7','#fecc00'),
  USA:'<path fill="#fff" d="M0 0h30v20H0z"/>'+[0,2,4,6,8,10,12].map(i=>`<path fill="#b22234" d="M0 ${i*1.54}h30v1.54H0z"/>`).join('')+'<path fill="#3c3b6e" d="M0 0h13v10.8H0z"/>'+[2,5,8,11].map(x=>[2,5.4,8.8].map(y=>`<circle cx="${x}" cy="${y}" r=".7" fill="#fff"/>`).join('')).join(''),
  ITA:v('#009246','#fff','#ce2b37'),EST:h('#0072ce','#111','#fff'),FRA:v('#0055a4','#fff','#ef4135'),BUL:h('#fff','#00966e','#d62612'),CZE:h('#fff','#d7141a')+'<path fill="#11457e" d="M0 0l15 10L0 20z"/>',
  KAZ:'<path fill="#00afca" d="M0 0h30v20H0z"/><circle cx="15" cy="9" r="4" fill="#fec50c"/><path stroke="#fec50c" fill="none" stroke-width="1.3" d="M8 13q7 5 14 0"/>',TUR:'<path fill="#e30a17" d="M0 0h30v20H0z"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.3" cy="10" r="4" fill="#e30a17"/>'+star(18.5,10,2.4,'#fff'),
  CAN:'<path fill="#d52b1e" d="M0 0h30v20H0z"/><path fill="#fff" d="M7.5 0h15v20h-15z"/><path fill="#d52b1e" d="M15 3l1.6 3 1.8-.8-.6 4 2.4-1.8.5 1.5 2 .1-1.4 2.6.8.9-4 1.6.3 1.4-2.8-.4V17h-1.2v-1.9l-2.8.4.3-1.4-4-1.6.8-.9L7.300 9l2-.1.5-1.5 2.400 1.800-.6-4 1.800.8z"/>',
  SVK:h('#fff','#0b4ea2','#ee1c25')+'<path fill="#ee1c25" stroke="#fff" d="M5 5h8v6q-1 4-4 5-3-1-4-5z"/><path fill="#fff" d="M8.500 7h1v2h2v1h-2v3h-1v-3h-2V9h2z"/>',ROU:v('#002b7f','#fcd116','#ce1126'),UKR:h('#0057b7','#ffd700'),CHN:'<path fill="#de2910" d="M0 0h30v20H0z"/>'+star(6,6,3.400,'#ffde00')+star(12,3,1.200,'#ffde00')+star(13.500,6,1.200,'#ffde00')+star(12,9,1.200,'#ffde00'),
  BRA:'<path fill="#009739" d="M0 0h30v20H0z"/><path fill="#fedd00" d="M15 2l12 8-12 8L3 10z"/><circle cx="15" cy="10" r="4.200" fill="#012169"/>',GBR:uk,NZL:'<path fill="#00247d" d="M0 0h30v20H0z"/><g transform="scale(.5)">'+uk+'</g>'+star(23,5,1.500,'#cc142b')+star(20,10,1.500,'#cc142b')+star(26,9,1.300,'#cc142b')+star(23,16,1.700,'#cc142b'),
  CRO:h('#ff0000','#fff','#171796')+'<path fill="#fff" d="M11 5h8v7q-1 3-4 4-3-1-4-4z"/>'+[0,1,2,3].map(i=>[0,1,2,3].map(j=>(i+j)%2?'':`<path fill="#f00" d="M${11+i*2} ${5+j*2}h2v2h-2z"/>`).join('')).join(''),BEL:v('#111','#fae042','#ed2939'),ALB:'<path fill="#e41e20" d="M0 0h30v20H0z"/><path d="M15 4l1.500 2 2.500-1-1 2 4 1-2 1.500 2 2-3 .5 1 2-3-.5-2 3-2-3-3 .5 1-2-3-.5 2-2-2-1.500 4-1-1-2 2.500 1z"/>',AND:v('#10069f','#fedd00','#d50032'),
  ESP:'<path fill="#aa151b" d="M0 0h30v20H0z"/><path fill="#f1bf00" d="M0 5h30v10H0z"/>'};})();
var flagSvg=n=>`<svg class="fl" viewBox="0 0 30 20" aria-label="${natName(n)}">${FLAG[n]||''}</svg>`;

// ===== Alpin-Feld Saisonstart 2026/27: Namen erfunden bzw. deutlich verfremdet, Werte = Leistungsniveau im Spiel =====
// [Name, Nation, Jahrgang, SL, GS, SG, DH, Fahrstil 0 sicher … 1 Attacke]
var ALPIN_M=[
['Marek Oderbach','SUI',1997,46,97,97,95,.8],['Flurin von Elmers','SUI',2001,40,72,93,96,.7],['Aurel Monnard','SUI',2000,40,66,88,92,.6],['Lorin Mellard','SUI',1996,94,92,70,58,.5],['Theo Tummler','SUI',1989,50,88,72,55,.4],
['Tino Neffner','SUI',1996,90,62,40,38,.7],['Dario Juhl','SUI',1993,87,60,40,38,.4],['Roman Zellhofer','SUI',1992,83,55,40,38,.5],['Gion Cavelti','SUI',1992,50,86,82,66,.6],['Lukas Ehrner','SUI',1993,68,84,62,50,.5],
['Stevan Rogatti','SUI',1994,40,68,90,88,.5],['Jules Morisset','SUI',1992,48,79,83,89,.7],['Nils Hinterberg','SUI',1995,40,52,82,87,.8],['Aleandro Miggler','SUI',2002,40,64,84,89,.7],['Lennart Hächinger','SUI',2005,60,79,74,66,.6],
['Torjus Haugland','NOR',1996,94,88,60,50,.6],['Atlo Mac Gregg','NOR',2000,95,89,55,48,.8],['Henning Kristund','NOR',1994,93,92,58,46,.3],['Askil Kilvik','NOR',1992,42,72,88,89,.8],['Frode Møllberg','NOR',2000,48,80,90,87,.6],
['Adrik Seiersten','NOR',1994,42,66,88,86,.6],['Andor Stein Ohlsen','NOR',2001,84,92,68,52,.7],['Eivind Solhaug','NOR',2000,84,64,45,40,.6],['Ottar Sandvold','NOR',2001,82,62,45,40,.7],
['Luan Pinheiro Brakken','BRA',2000,93,94,62,46,.9],
['Emanuel Föllner','AUT',1992,91,82,50,42,.9],['Mirko Schwarnegg','AUT',1995,85,92,88,76,.6],['Valentin Kriechbaum','AUT',1991,42,72,92,91,.6],['Ruben Haslacher','AUT',1997,46,88,91,86,.7],['Steffen Brennauer','AUT',1991,46,91,66,48,.5],
['Pauli Feuerlein','AUT',1996,48,88,72,50,.5],['Severin Babinger','AUT',1996,40,60,87,88,.8],['Jonathan Strolzer','AUT',1992,85,72,58,48,.4],['Flavio Gstrobl','AUT',1997,91,68,45,40,.6],['Mischa Mattner','AUT',1993,87,60,42,38,.5],
['Damian Hemmeter','AUT',1991,40,54,80,87,.5],['Steffen Eichlinger','AUT',2000,42,62,83,85,.6],['Lucian Feuringer','AUT',2001,52,83,85,75,.6],['Josua Stürmler','AUT',2001,83,72,50,42,.6],
['Domenico Parigi','ITA',1989,40,64,89,92,.7],['Gianni Franzoso','ITA',2001,50,81,93,93,.8],['Florin Schiedler','ITA',1995,40,54,82,90,.6],['Matteo Cassella','ITA',1990,40,60,88,87,.6],['Alexis Vanazzi','ITA',1999,89,87,52,42,.8],
['Lucio De Alpini','ITA',1990,48,87,66,50,.5],['Tomaso Salvari','ITA',1995,84,55,40,38,.6],['Fausto Della Vetta','ITA',2000,66,84,68,52,.7],
['Clément Noirelle','FRA',1997,96,64,45,40,.9],['Alexandre Pintaud','FRA',1991,66,86,82,60,.4],['Niels Allégrand','FRA',1994,40,62,86,88,.7],['Cédric Sarrasol','FRA',1994,42,72,87,89,.9],['Stéphane Amiard','FRA',1998,89,62,42,38,.6],
['Léon Angelet','FRA',1998,58,91,62,48,.7],['Thibault Favereau','FRA',1994,52,87,68,50,.6],['Pascal Rassier','FRA',1998,86,55,40,38,.6],
['Lino Strackner','GER',1992,91,74,45,40,.5],['Antonius Grammler','GER',1998,62,86,64,48,.6],['Alexis Schmiedinger','GER',1994,64,86,58,45,.5],['Silas Jochberg','GER',1996,40,56,81,83,.6],['Fabio Gratzinger','GER',1997,60,83,66,48,.5],['Bastian Holzmayr','GER',1993,82,58,42,38,.4],['Lenz Vogtmann','GER',2002,42,58,78,82,.6],
['Rylan Cockburn-Siebert','USA',1992,42,76,88,89,.6],['Rover Radmoss','USA',1998,56,89,80,60,.7],['Sammy Negomeier','USA',1998,40,62,83,85,.7],['Jarrod Gallbergh','USA',1995,40,56,80,84,.5],['Bennett Ritchfield','USA',2000,85,60,42,38,.7],
['Jamie Crawshaw','CAN',1997,46,76,88,89,.6],['Camden Alexson','CAN',1997,40,58,83,88,.7],['Jeffry Readmond','CAN',1997,44,66,83,82,.5],
['Žiga Kranjčar','SLO',1992,52,89,66,50,.5],['Mitja Hrovatin','SLO',1995,42,70,84,87,.7],['Marin Čatar','SLO',1992,40,54,80,85,.8],
['Kristian Jakobsberg','SWE',1994,89,58,42,38,.9],['Edvin Hallvik','FIN',1999,86,60,42,38,.5],['Alben Popkov','BUL',1997,91,60,42,38,.6],['Filko Zubaković','CRO',1993,72,89,62,48,.7],['Samo Kolegar','CRO',1999,85,74,50,42,.7],['Arnaud Marchelle','BEL',1997,88,56,42,38,.6],
['Davis Rydell','GBR',1990,83,50,40,38,.4],['Lawrence Taybridge','GBR',1996,83,52,40,38,.6],['Jordi Verdera','AND',1995,50,86,60,44,.6],['Jaume Salarrull','ESP',1998,84,60,42,38,.7]];
var ALPIN_W=[
['Mikayla Shefferson','USA',1995,98,92,78,70,.4],['Brianna Johnstone','USA',1996,40,58,87,91,.8],['Laurel Macugan','USA',2002,46,72,89,86,.8],['Polly Moltzer','USA',1994,88,90,58,46,.7],['Jacky Wilderson','USA',1992,40,54,80,86,.6],['Nora OʼBrannon','USA',1997,76,86,64,50,.6],['Kathy Hensgen','USA',1999,68,80,80,70,.5],
['Carmina Raster','SUI',1999,94,93,60,48,.6],['Wilma Holdenried','SUI',1993,92,84,80,66,.4],['Corinne Suttner','SUI',1994,40,64,87,89,.5],['Mélanie Mellard','SUI',1998,91,82,56,46,.6],['Jasmina Flurina','SUI',1993,40,56,83,86,.6],['Mallory Blancpain','SUI',2003,46,78,88,85,.7],['Valeria Kaspari','SUI',1996,48,84,62,48,.5],['Jeannine Schmidtli','SUI',2000,42,64,83,87,.7],['Elena Christener','SUI',1999,86,78,50,42,.6],
['Juliane Scheibner','AUT',1998,62,95,66,50,.7],['Kathrin Liensinger','AUT',1997,90,83,55,44,.5],['Corinna Hüttinger','AUT',1992,40,66,90,92,.6],['Marianne Puchinger','AUT',1992,40,62,88,89,.6],['Arianna Redinger','AUT',1995,44,70,89,87,.6],['Katja Truppner','AUT',1996,89,84,50,42,.6],['Karoline Huberl','AUT',1995,88,64,45,40,.5],['Madlen Eggler','AUT',2001,42,64,82,87,.7],['Nadja Ortlinger','AUT',1996,40,60,84,87,.7],['Steffi Brunnauer','AUT',1994,46,85,72,52,.6],['Liesa Hörhagen','AUT',2001,83,70,48,40,.6],
['Sonia Goggiardi','ITA',1992,44,84,93,95,.9],['Fiorenza Brignoli','ITA',1990,60,94,94,90,.8],['Lauretta Pirovella','ITA',1997,42,70,88,90,.7],['Eliana Curtini','ITA',1991,42,72,87,85,.5],['Marina Bassetti','ITA',1996,56,89,85,76,.5],['Lana Della Rosa','ITA',1999,85,84,55,44,.5],['Nicoletta Delagostini','ITA',1998,40,60,82,87,.6],['Asia Zanaro','ITA',1996,52,83,72,55,.5],
['Emilia Aichberg','GER',2003,89,86,93,94,.7],['Leni Dürnberger','GER',1991,91,82,48,40,.4],['Kiara Weidhaus','GER',1996,40,56,88,91,.7],['Fabienne Dorigotti','GER',1997,54,82,70,54,.6],['Jessika Hilzberg','GER',2000,82,62,44,40,.6],
['Zrinka Ljubanović','CRO',2004,93,88,55,44,.7],['Leonora Popovac','CRO',1997,88,68,45,40,.6],['Laria Colturini','ALB',2006,92,93,70,55,.7],
['Katja Vikhoff','NOR',1998,42,72,88,91,.7],['Tea Stjernberg','NOR',1996,74,89,62,48,.6],['Minna Holtermann','NOR',1995,86,85,55,44,.6],['Marthe Monsrud','NOR',1999,42,68,83,84,.6],['Birte Westerhoff','NOR',2001,84,64,46,40,.7],
['Selma Hektorsson','SWE',1992,86,93,62,48,.6],['Annika Svenning','SWE',1991,90,60,44,40,.4],['Cornelia Öhlander','SWE',2005,86,80,52,42,.7],['Estella Alphander','SWE',1996,78,84,66,50,.5],
['Alicia Robertshaw','NZL',2001,52,95,92,84,.8],['Estera Ledová','CZE',1995,42,80,89,90,.8],['Ilona Štuhar','SLO',1990,40,60,83,86,.6],['Nela Dvornica','SLO',2001,85,86,56,44,.6],['Andrina Slokan','SLO',1997,85,72,48,42,.6],
['Romy Miradoux','FRA',1994,42,72,89,87,.7],['Laurine Gauchet','FRA',1995,40,62,85,85,.6],['Clarisse Direnz','FRA',1995,58,85,62,48,.6],['Maryse Lamourette','FRA',1998,83,60,44,40,.6],
['Martyna Gąsior','POL',1994,56,89,66,50,.6],['Valentine Grenoir','CAN',1996,50,90,84,82,.7],['Laurette St-Germond','CAN',1994,86,62,44,40,.6],['Alma Nullmeier','CAN',1998,84,70,48,42,.5],['Perla Vlčková','SVK',1995,91,88,60,48,.6],['Thea Louisa Björnsen','ESP',1998,72,80,60,48,.6]];
// Legenden für die simulierte Vorgeschichte der Spielwelt (erfunden): [Name, Nation, Jahrgang, bestes Niveau SL/GS/SG/DH]
var LEGENDS_M=[['Marius Hirschbichler','AUT',1989,98,98,72,55],['Benedikt Feuzinger','SUI',1987,40,70,90,97],['Askel Lund Svendal','NOR',1982,60,88,97,97],['Pietro Fillinger','ITA',1982,50,74,90,93],['Ketil Jansberg','NOR',1985,42,86,96,94],['Hanno Reichelsberg','AUT',1980,42,80,94,92],['Mathis Mayerhofer','AUT',1990,42,82,94,96],['Frieder Neureiner','GER',1984,95,86,50,42],['Tad Ligetsen','USA',1984,60,97,84,60],['Thorben Dressler','GER',1993,40,64,84,94],['Joscha Ferstl','GER',1988,40,62,88,86],['Maxim Franzl','AUT',1989,40,60,84,93],['Jean-Bastien Granger','FRA',1984,93,70,45,40],['Vincent Muffat','FRA',1989,86,87,62,48]];
var LEGENDS_W=[['Linda Vonnberg','USA',1984,56,80,96,98],['Larissa Gutmann','SUI',1991,46,93,96,93],['Tilda Weirathner','AUT',1989,42,86,94,92],['Annette Veithner','AUT',1989,66,95,95,90],['Tisa Mazelj','SLO',1983,84,93,92,91],['Viola Rebensteiner','GER',1989,46,95,92,87],['Freja Hansgård','SWE',1985,94,82,50,42],['Tamara Worlay','FRA',1989,56,95,76,50],['Ragna Mowindal','NOR',1992,48,91,90,88],['Nicola Schmidhofner','AUT',1989,40,64,92,93],['Michaela Gisinger','SUI',1993,86,84,86,88],['Verena Velezová','SVK',1992,90,74,46,40]];
var EXTRA_NAMES={BRA:[['Rafael','Bruno'],['Teixeira','Carvalho']],GBR:[['Oliver','Harry','Jack'],['Whitlock','Marsh','Doyle']],CRO:[['Ivan','Luka','Marko'],['Babić','Horvat','Perić']],BEL:[['Lucas','Milan'],['Peeters','Claes']],NZL:[['Liam','Noah'],['Hughes','Walker']],ALB:[['Ardit'],['Hoxha']],AND:[['Marc','Àlex'],['Ribera','Casal']],ESP:[['Pablo','Hugo'],['Ortega','Prat']],SWE:[['Oskar','Elias','Axel','Hugo','Emil'],['Nyberg','Lindqvist','Sandell','Ekman','Holm']],CHN:[['Wei','Jun'],['Zhao','Lin']]};
var EXTRA_NAMES_W={BRA:['Beatriz','Camila'],GBR:['Emily','Charlotte','Grace'],CRO:['Ana','Petra','Lucija'],BEL:['Emma','Louise'],NZL:['Ruby','Olivia'],ALB:['Elira'],AND:['Júlia','Laia'],ESP:['Lucía','Carla'],SWE:['Ebba','Elsa','Maja','Wilma']};
// Anteil der Nationen am alpinen Nachwuchs
var NATW={SUI:1,AUT:1,ITA:.85,FRA:.75,NOR:.7,GER:.6,USA:.6,CAN:.45,SLO:.4,SWE:.5,CRO:.2,CZE:.2,FIN:.25,SVK:.12,POL:.12,BUL:.08,GBR:.15,AND:.1,ESP:.12,NZL:.06,JPN:.1,BEL:.06,ROU:.03,UKR:.03,EST:.04,KAZ:.02,TUR:.02};

// ===== Austragungsorte =====
// theme: Gelände/Bäume/Berge · prof: Gefälle in % entlang der Strecke · jumps: [Lage 0–1, Kantenhöhe m, Name] · bends: [Lage, Grad] · sec: [Lage, Name]
var V=(id,n,nat,piste,theme,o)=>Object.assign({id,n,nat,piste,theme,sky:'klar',tree:.8,vill:0,sun:[.5,.55]},o);
var VENUES={};[
V('soelden','Sölden','AUT','Rettenbachferner','gletscher',{tree:0,alt:3040,sun:[.7,.5],t:{len:1.02,prof:[28,38,58,62,50,38,30,20],bends:[[.35,14],[.7,-18]],sec:[[0,'Startflachstück'],[.3,'Steilhang'],[.75,'Zielhang']]}}),
V('levi','Levi','FIN','Levi Black','nordisch',{tree:1,sky:'daemm',night:1,alt:440,sun:[.1,.9],t:{len:.98,prof:[24,26,30,50,54,46,26],bends:[[.5,8]],sec:[[0,'Flacher Start'],[.45,'Steilhang'],[.85,'Ziel Levi']]}}),
V('gurgl','Gurgl','AUT','Kirchenkar','gletscher',{tree:.05,alt:2475,sun:[.3,.6],t:{len:1,prof:[34,44,38,34,46,42,30],bends:[[.4,-10]],sec:[[.1,'Kirchenkar'],[.6,'Übergang']]}}),
V('copper','Copper Mountain','USA','Copper','rockies',{tree:.9,alt:3300,t:{len:1,prof:[30,40,44,36,42,34,24],bends:[[.5,16]],sec:[[.4,'Andyʼs Encore']]}}),
V('killington','Killington','USA','Superstar','rockies',{tree:1,sky:'wolken',alt:1000,sun:[.4,.4],vill:.3,t:{len:.97,prof:[30,34,28,48,54,46,30],bends:[[.3,10]],sec:[[.45,'Headwall']]}}),
V('beaver','Beaver Creek','USA','Birds of Prey','rockies',{tree:.95,alt:3483,wald:[[-1,0,1930],[-1,2080,2300],[1,0,690],[1,760,1290],[1,1450,1570],[1,1690,2260]],sun:[.6,.5],t:{len:1.02,prof:[30,44,52,40,46,36,28],bends:[[.5,20]],sec:[[.3,'The Brink']]},
  s:{len:2700,prof:[14,16,30,58,52,40,38,42,36,34,40,30,18],jumps:[[.2,.5,'The Brink'],[.52,.9,'Peregrine'],[.68,1.1,'Golden Eagle'],[.9,1,'Red Tail']],bends:[[.12,24],[.3,-34],[.45,28],[.62,-22],[.78,26]],sec:[[0,'Flyway'],[.18,'The Brink'],[.35,'Talon Turn'],[.52,'Peregrine'],[.66,'Golden Eagle'],[.86,'Red Tail Jump']]}}),
V('valdisere','Val d’Isère','FRA','Face de Bellevarde','alpen',{tree:.35,alt:2100,sun:[.2,.45],vill:.6,t:{len:1.03,prof:[44,52,56,48,60,52,36],bends:[[.3,22],[.65,-26]],sec:[[.1,'Bellevarde'],[.5,'Steilwand'],[.85,'Zielhang']]}}),
V('groeden','Gröden','ITA','Saslong','dolomiten',{tree:.8,wald:[[-1,940,1220],[-1,1380,2080],[-1,3040,3240],[1,280,360],[1,1040,1200],[1,2160,2580],[1,2920,3360]],alt:2249,sun:[.55,.5],s:{len:2750,prof:[34,42,30,24,34,28,22,26,34,40,28,20],jumps:[[.18,.7,'Spinel'],[.4,.8,'Mauersprung'],[.52,1.25,'Kamelbuckel'],[.575,1.0,'Kamelbuckel'],[.8,.6,'Nucia']],bends:[[.15,20],[.35,-24],[.66,30],[.75,-30],[.88,16]],sec:[[0,'Spinel'],[.36,'Mauer'],[.5,'Kamelbuckel'],[.63,'Ciaslat-Wiese'],[.86,'Zielschuss']]}}),
V('altabadia','Alta Badia','ITA','Gran Risa','dolomiten',{tree:1,alt:1871,sun:[.15,.4],vill:.3,t:{len:1.02,prof:[36,50,60,54,46,58,40],bends:[[.3,-18],[.6,20]],sec:[[.1,'Gran Risa'],[.35,'Katzenkopf'],[.8,'Zielhang']]}}),
V('campiglio','Madonna di Campiglio','ITA','Canalone Miramonti','dolomiten',{tree:.95,night:1,sky:'nacht',alt:1715,vill:.6,t:{len:.95,prof:[30,42,36,52,58,50,34],bends:[[.45,10]],sec:[[.5,'Canalone']]}}),
V('bormio','Bormio','ITA','Stelvio','alpen',{tree:.85,wald:[[-1,40,220],[-1,500,1300],[-1,2180,2320],[-1,2560,2740],[-1,2820,3160],[1,140,220],[1,300,800],[1,880,1320],[1,1420,1720],[1,1820,2300],[1,2540,2960],[1,3100,3180]],alt:2268,sun:[.05,.32],s:{len:2900,prof:[56,48,40,34,42,38,46,36,30,48,42,24],jumps:[[.14,.8,'La Rocca'],[.46,.6,'Ciuk'],[.76,1.15,'San Pietro']],bends:[[.1,-20],[.25,36],[.4,-34],[.58,32],[.7,-24],[.88,18]],sec:[[0,'Startschuss'],[.12,'La Rocca'],[.3,'Canalino Sertorelli'],[.45,'Carcentina'],[.74,'San-Pietro-Sprung'],[.88,'Zielhang']]}}),
V('kranjska','Kranjska Gora','SLO','Podkoren 3','alpen',{tree:.95,alt:1215,sun:[.35,.4],vill:.2,t:{len:1,prof:[28,34,40,36,52,58,40],bends:[[.4,16],[.7,-10]],sec:[[.6,'Podkoren-Steilhang']]}}),
V('adelboden','Adelboden','SUI','Chuenisbärgli','alpen',{tree:.45,alt:1730,sun:[.6,.45],vill:.8,crowd:1.5,t:{len:1.03,prof:[32,38,30,44,36,56,62,54],bends:[[.3,-14],[.55,12]],sec:[[0,'Chuenisbärgli'],[.7,'Zielhang'],[.9,'Hexenkessel']]}}),
V('wengen','Wengen','SUI','Lauberhorn','eiger',{tree:.45,wald:[[-1,1920,2000],[-1,2140,2300],[-1,2380,2660],[-1,2920,3060],[-1,4060,4300],[1,2320,3440],[1,4080,4360]],alt:2315,sun:[.5,.5],vill:.5,crowd:1.3,t:{len:.98,prof:[34,46,52,40,48,56,38],bends:[[.5,-14]],sec:[[.3,'Jungfrau'],[.75,'Zielhang']]},
  s:{len:3150,prof:[26,30,36,62,48,24,20,16,30,44,40,26,24,56,40],jumps:[[.21,1.05,'Hundschopf'],[.27,.7,'Minschkante'],[.6,.8,'Wasserstation'],[.85,.8,'Silberhornsprung']],bends:[[.1,-24],[.24,40],[.33,-44],[.4,46],[.52,-20],[.7,26],[.88,-30],[.93,28]],rocks:[.205],sec:[[0,'Russisprung'],[.18,'Hundschopf'],[.26,'Minschkante'],[.31,'Kernen-S'],[.45,'Wasserstation'],[.64,'Hanegg-Schuss'],[.82,'Silberhornsprung'],[.88,'Ziel-S']]}}),
V('kitz','Kitzbühel','AUT','Streif / Ganslern','alpen',{tree:.9,wald:[[-1,560,840],[1,540,920],[1,1120,1240],[1,1820,1900],[1,2120,2260],[1,2860,2980]],alt:1665,sun:[.45,.38],vill:1,crowd:1.6,t:{len:1,prof:[38,46,34,54,42,56,40],bends:[[.3,14],[.6,-16]],sec:[[0,'Ganslernhang'],[.45,'Steilhang'],[.8,'Zielschuss']]},
  s:{len:2850,prof:[50,74,64,46,58,30,18,14,22,20,30,64,46,34,14],jumps:[[.055,1.35,'Mausefalle'],[.62,.8,'Seidlalmsprung'],[.79,1.05,'Hausbergkante'],[.945,1.15,'Zielsprung']],bends:[[.09,-26],[.13,34],[.2,-42],[.3,18],[.5,-20],[.68,24],[.82,30],[.86,-26]],sec:[[0,'Startschuss'],[.045,'Mausefalle'],[.11,'Karussell'],[.17,'Steilhang'],[.27,'Brückenschuss'],[.4,'Gschöss'],[.52,'Alte Schneise'],[.6,'Seidlalm'],[.7,'Lärchenschuss'],[.77,'Hausbergkante'],[.86,'Traverse'],[.93,'Zielschuss']]}}),
V('schladming','Schladming','AUT','Planai','alpen',{tree:.95,night:1,sky:'nacht',alt:1000,vill:.9,crowd:1.8,t:{len:1.03,prof:[30,40,36,48,44,54,58,40],bends:[[.35,-12]],sec:[[0,'Planai'],[.6,'Zielhang'],[.88,'Hexenkessel']]}}),
V('garmisch','Garmisch-Partenkirchen','GER','Kandahar','alpen',{tree:.95,wald:[[-1,280,660],[-1,960,1720],[-1,1800,2180],[-1,2500,2640],[-1,2760,2900],[-1,3140,3320],[1,120,300],[1,520,700],[1,920,1160],[1,1240,1980],[1,2240,2680],[1,2780,2920],[1,3000,3330]],alt:1690,sun:[.35,.4],vill:.4,sky:'wolken',t:{len:.98,prof:[30,42,48,40,46,38,26],bends:[[.5,18]],sec:[[.5,'Gudiberg']]},
  s:{len:2800,prof:[38,46,34,28,40,48,36,30,58,66,44,26],jumps:[[.1,.7,'Tröglhang'],[.44,.7,'Himmelreich'],[.86,1.0,'Tauber-Schuss']],bends:[[.14,28],[.26,-34],[.4,24],[.55,-30],[.7,38],[.8,-34]],sec:[[0,'Startschuss'],[.09,'Tröglhang'],[.27,'Stegerwaldkurve'],[.42,'Himmelreich'],[.56,'Kramersprung'],[.68,'Hölle'],[.78,'FIS-Schneise'],[.85,'Tauber-Schuss']]}}),
V('kronplatz','Kronplatz','ITA','Erta','dolomiten',{tree:.95,alt:1605,sun:[.4,.4],t:{len:1.02,prof:[34,52,60,44,56,61,42],bends:[[.3,20],[.6,-22]],sec:[[.2,'Erta'],[.7,'Fleckalm-Wand']]}}),
V('cortina','Cortina d’Ampezzo','ITA','Olympia delle Tofane','dolomiten',{tree:.55,wald:[[-1,1480,1660],[-1,2100,2220],[-1,2400,2560],[1,740,900],[1,1000,1540],[1,1680,1960]],alt:2320,sun:[.65,.5],vill:.5,t:{len:1,prof:[30,40,46,40,50,42,28],bends:[[.5,14]],sec:[[.4,'Labirinti']]},
  s:{len:2500,prof:[40,64,50,34,40,44,30,26,34,40,28,18],jumps:[[.27,.7,'Duca dʼAosta'],[.55,.8,'Delta'],[.84,.9,'Rumerlo']],bends:[[.2,-22],[.36,34],[.5,-30],[.64,24],[.76,-28],[.9,12]],rocks:[.13],sec:[[0,'Start Pomedes'],[.09,'Tofana-Schuss'],[.27,'Duca dʼAosta'],[.52,'Delta'],[.64,'Gran Curvone'],[.83,'Rumerlo']]}}),
V('saalbach','Saalbach','AUT','Schneekristall','alpen',{tree:.9,wald:[[-1,1040,1420],[-1,1480,1640],[-1,2460,2560],[1,2480,2640]],alt:1984,sun:[.5,.5],vill:.6,t:{len:1,prof:[34,46,50,44,48,40,28],bends:[[.4,-16]],sec:[[.4,'Zwölferkogel']]},
  s:{len:2700,prof:[44,54,48,36,42,46,38,40,48,44,34,20],jumps:[[.12,.7,'Panoramasprung'],[.48,.8,'Schneekristall'],[.82,.9,'Zielsprung']],bends:[[.18,30],[.32,-32],[.46,28],[.6,-30],[.76,26]],sec:[[0,'Start Zwölfer'],[.12,'Panoramasprung'],[.46,'Schneekristall'],[.66,'Zwölferkogel-Nord'],[.82,'Zielhang']]}}),
V('kvitfjell','Kvitfjell','NOR','Olympiabakken','nordisch',{tree:.75,wald:[[-1,360,600],[-1,1300,2140],[-1,2400,2800],[1,200,1020],[1,1200,1400],[1,1480,1560],[1,1780,1900],[1,1960,2260],[1,2320,2500],[1,2580,2840]],alt:1020,sun:[.55,.3],s:{len:2650,prof:[36,46,32,28,40,36,34,26,38,44,32,18],jumps:[[.13,.8,'Russi-Sprung'],[.45,.7,'Elgtråkket'],[.7,.7,'Bjørnsvingen'],[.86,.9,'Målspranget']],bends:[[.2,-28],[.34,30],[.52,-26],[.66,32],[.8,-24]],sec:[[0,'Start Kvitfjell'],[.12,'Russi-Sprung'],[.42,'Elgtråkket'],[.64,'Bjørnsvingen'],[.85,'Målspranget']]}}),
V('are','Åre','SWE','Olympia','nordisch',{tree:.7,alt:900,sky:'daemmw',sun:[.6,.2],vill:.5,lake:1,t:{len:1,prof:[34,44,40,50,46,52,32],bends:[[.45,14]],sec:[[.3,'Störtloppet'],[.75,'Målhanget']]}}),
V('sunvalley','Sun Valley','USA','Challenger','rockies',{tree:.8,wald:[[-1,60,380],[-1,1440,1760],[-1,1940,2420],[1,0,560],[1,740,840],[1,1080,1240],[1,1720,2100],[1,2300,2459]],alt:2677,sun:[.7,.6],t:{len:1.02,prof:[36,46,42,48,44,38,26],bends:[[.5,-16]],sec:[[.4,'Greyhawk']]},
  s:{len:2750,prof:[34,44,46,40,44,46,42,38,44,40,32,20],jumps:[[.22,.8,'Lookout'],[.55,.9,'Mid River Run'],[.84,.8,'Greyhawk']],bends:[[.15,26],[.3,-30],[.48,26],[.64,-28],[.8,22]],sec:[[0,'Bald Mountain'],[.2,'Lookout'],[.52,'Warm Springs Face'],[.82,'Greyhawk']]}}),
V('stmoritz','St. Moritz','SUI','Corviglia','alpen',{tree:.15,wald:[],alt:2840,sun:[.75,.55],lake:1,s:{len:2450,prof:[72,58,40,34,38,44,34,30,40,36,24],jumps:[[.24,.7,'Mauer'],[.5,.7,'Corviglia'],[.78,.8,'Lärchensprung']],bends:[[.16,24],[.32,-30],[.46,28],[.62,-30],[.76,24]],sec:[[0,'Freier Fall'],[.2,'Mauer'],[.44,'Corviglia'],[.62,'Reinalter'],[.78,'Lärchensprung']]}}),
V('courchevel','Courchevel','FRA','Émile-Allais / LʼÉclipse','alpen',{tree:.8,wald:[[-1,1640,1760],[-1,2040,2160],[-1,2300,2540],[-1,2600,2760],[1,1300,2020],[1,2160,2300],[1,2960,3080]],alt:2235,sun:[.35,.5],vill:.6,night:0,t:{len:.95,prof:[32,40,46,42,50,40,28],bends:[[.5,10]],sec:[[.5,'Stade Émile-Allais']]},
  s:{len:2850,prof:[42,56,50,38,46,42,52,44,40,54,40,20],jumps:[[.14,.9,'Mur de la Loze'],[.4,.9,'Canyon'],[.66,.8,'La Forêt'],[.87,1.1,'Saut du Praz']],bends:[[.2,-30],[.34,32],[.48,-28],[.6,30],[.76,-32]],sec:[[0,'Départ de la Loze'],[.12,'Mur de la Loze'],[.38,'Canyon'],[.62,'La Forêt'],[.86,'Le Praz']]}}),
V('gosau','Dachstein West','AUT','Gosau','alpen',{tree:.95,alt:1450,sun:[.3,.45],vill:.3,t:{len:1,prof:[30,42,46,38,48,40,28],bends:[[.45,14]],sec:[[.4,'Hornspitz']]}}),
V('flachau','Flachau','AUT','Hermann-Hang','alpen',{tree:.9,night:1,sky:'nacht',alt:1100,vill:.6,crowd:1.3,t:{len:.98,prof:[30,40,44,38,48,46,30],bends:[[.5,-10]],sec:[[.6,'Zielhang']]}}),
V('fassa','Val di Fassa','ITA','La Volata','dolomiten',{tree:.7,alt:2460,sun:[.55,.45],s:{len:2350,prof:[46,54,42,36,48,40,34,44,40,22],jumps:[[.2,.8,'Col Margherita'],[.55,.8,'Volata'],[.82,.8,'San Pellegrino']],bends:[[.15,26],[.32,-30],[.5,28],[.68,-26],[.84,16]],sec:[[0,'Col Margherita'],[.5,'La Volata'],[.8,'San Pellegrino']]}}),
V('jasna','Jasná','SVK','Lukovo','ost',{tree:.75,alt:1900,sky:'grau',sun:[.2,.45],t:{len:1.02,prof:[36,48,44,52,46,50,32],bends:[[.35,16],[.65,-14]],sec:[[.3,'Lukovo'],[.75,'Biela Púť']]}}),
V('chamonix','Chamonix','FRA','Verte des Houches','eiger',{tree:.85,alt:1340,sky:'wolken',sun:[.4,.3],vill:.5,t:{len:.96,prof:[30,38,44,40,50,46,30],bends:[[.5,12]],sec:[[.5,'La Verte']]}}),
V('lenzerheide','Lenzerheide','SUI','Silvano Beltrametti','alpen',{tree:.8,wald:[[-1,1820,1900],[1,1380,1520],[1,1640,1720],[1,1820,1920]],alt:2257,sun:[.5,.5],vill:.3,s:{len:2400,prof:[46,52,40,36,46,42,34,42,38,22],jumps:[[.25,.8,'Scalottas'],[.6,.7,'Beltrametti'],[.83,.8,'Zielsprung']],bends:[[.18,-26],[.35,30],[.52,-28],[.7,28]],sec:[[0,'Piz Scalottas'],[.55,'Beltrametti'],[.82,'Zielhang']]}}),
V('soldeu','Soldeu','AND','Àliga','pyrenaeen',{tree:.85,alt:2100,sun:[.65,.55],t:{len:1.02,prof:[38,50,46,54,48,44,28],bends:[[.4,-18],[.7,14]],sec:[[.3,'Àliga'],[.75,'Mur final']]}}),
V('narvik','Narvik','NOR','Narvikfjellet','nordisch',{tree:.3,alt:1000,sky:'daemmw',sun:[.7,.15],lake:1,vill:.8,t:{len:1,prof:[36,44,42,48,44,40,24],bends:[[.5,14]],sec:[[.5,'Fjordhanget']]},
  s:{len:2500,prof:[44,52,42,34,42,46,36,34,42,30,16],jumps:[[.2,.8,'Fjellheisen'],[.52,.8,'Fjordspranget'],[.82,.9,'Målspranget']],bends:[[.16,28],[.32,-30],[.5,24],[.66,-30],[.8,22]],sec:[[0,'Linkentoppen'],[.2,'Fjellheisen'],[.5,'Fjordspranget'],[.82,'Mål']]}}),
V('crans','Crans-Montana','SUI','Piste Nationale','alpen',{tree:.6,wald:[[-1,2140,2220],[-1,2620,2980],[-1,3120,3300],[1,2180,2260],[1,2520,2600],[1,2680,2840],[1,3120,3400]],alt:2514,sun:[.8,.55],vill:.7,crowd:1.5,t:{len:1.02,prof:[36,48,44,50,46,52,30],bends:[[.4,16]],sec:[[.3,'Nationale'],[.8,'Barzettes']]},
  s:{len:2650,prof:[42,52,46,38,44,48,40,36,46,42,34,20],jumps:[[.17,.9,'Cry dʼEr'],[.42,.8,'Nationale'],[.62,.8,'La Barme'],[.85,1.0,'Barzettes']],bends:[[.14,-26],[.28,32],[.44,-28],[.58,30],[.74,-28]],sec:[[0,'Cry dʼEr'],[.38,'Nationale'],[.6,'La Barme'],[.84,'Barzettes']]}}),
V('snowbasin','Snowbasin','USA','Grizzly','rockies',{tree:.6,alt:2835,sun:[.6,.55],t:{len:1,prof:[34,46,50,42,46,40,26],bends:[[.5,14]],sec:[[.4,'Wildflower']]},s:{len:2750,prof:[66,58,44,38,46,42,36,44,50,40,20],jumps:[[.2,.9,'Flintlock'],[.5,.8,'Trappers Loop'],[.84,1,'Slingshot']],bends:[[.15,28],[.3,-32],[.46,30],[.62,-30],[.78,26]],sec:[[0,'Ephraimʼs Face'],[.2,'Flintlock'],[.5,'Trappers Loop'],[.82,'Slingshot']]}}),
V('regional','Hochegg','AUT','Übungshang','alpen',{tree:.9,alt:1300,vill:.3,crowd:.25,t:{len:.72,prof:[26,30,32,30,34,28,20],bends:[[.5,8]],sec:[]},s:{len:1500,prof:[28,34,30,28,32,28,18],jumps:[[.5,.4,'Waldsprung']],bends:[[.25,20],[.6,-22]],sec:[]}}),
V('fiszell','Hintertal','AUT','FIS-Strecke','alpen',{tree:.85,alt:1650,vill:.3,crowd:.35,t:{len:.88,prof:[28,36,40,34,42,36,24],bends:[[.5,12]],sec:[]},s:{len:2000,prof:[32,40,36,32,38,36,30,20],jumps:[[.3,.6,'Rosskopf'],[.72,.6,'Zielsprung']],bends:[[.2,24],[.45,-26],[.7,22]],sec:[]}}),
V('fisgrand','Valbella Nord','SUI','Nordhang','gletscher',{tree:.3,alt:2100,crowd:.3,sky:'wolken',t:{len:.9,prof:[32,40,44,38,44,36,24],bends:[[.45,-14]],sec:[]},s:{len:2050,prof:[36,42,38,34,40,36,30,20],jumps:[[.4,.6,'Kante'],[.75,.6,'Zielsprung']],bends:[[.2,-24],[.5,28],[.75,-20]],sec:[]}})
].forEach(v=>VENUES[v.id]=v);
// ===== Kalender 2026/27 (nach veröffentlichtem Weltcup-Kalender, Stand Dezember 2026; Absagen und Verlegungen eingearbeitet) =====
var CAL_M=[['25.10','soelden','GS'],['15.11','levi','SL'],['22.11','gurgl','SL'],['29.11','copper','GS'],['04.12','beaver','DH'],['05.12','beaver','SG'],['06.12','beaver','GS'],['12.12','valdisere','GS'],['13.12','valdisere','SL'],['17.12','groeden','DH'],['18.12','groeden','SG'],['19.12','groeden','DH'],['20.12','altabadia','GS'],['21.12','altabadia','SL'],['23.12','campiglio','SL'],['28.12','bormio','DH'],['29.12','bormio','SG'],['02.01','kranjska','GS'],['03.01','kranjska','SL'],['09.01','adelboden','GS'],['10.01','adelboden','SL'],['15.01','wengen','SG'],['16.01','wengen','DH'],['17.01','wengen','SL'],['22.01','kitz','SG'],['23.01','kitz','DH'],['24.01','kitz','SL'],['26.01','schladming','GS'],['27.01','schladming','SL'],['30.01','chamonix','SL'],['*','GE','*'],['20.02','garmisch','DH'],['21.02','garmisch','SG'],['27.02','saalbach','DH'],['28.02','saalbach','SG'],['06.03','kvitfjell','DH'],['07.03','kvitfjell','SG'],['13.03','are','GS'],['14.03','are','SL'],['20.03','sunvalley','DH',1],['21.03','sunvalley','SG',1],['24.03','sunvalley','GS',1],['25.03','sunvalley','SL',1]];
var CAL_W=[['24.10','soelden','GS'],['14.11','levi','SL'],['21.11','gurgl','SL'],['28.11','killington','GS'],['29.11','copper','SL'],['11.12','beaver','DH'],['12.12','beaver','DH'],['13.12','beaver','SG'],['18.12','stmoritz','SG'],['22.12','courchevel','SL'],['28.12','gosau','GS'],['29.12','gosau','SL'],['04.01','flachau','GS'],['05.01','flachau','SL'],['09.01','fassa','DH'],['10.01','fassa','SG'],['15.01','cortina','DH'],['16.01','cortina','DH'],['17.01','cortina','SG'],['19.01','kronplatz','GS'],['20.01','kronplatz','GS'],['23.01','jasna','GS'],['24.01','jasna','SL'],['29.01','kranjska','GS'],['30.01','kranjska','SL'],['*','GE','*'],['20.02','lenzerheide','SG'],['21.02','lenzerheide','SG'],['27.02','garmisch','DH'],['28.02','garmisch','DH'],['06.03','soldeu','GS'],['07.03','soldeu','SL'],['12.03','narvik','DH'],['13.03','narvik','SG'],['20.03','sunvalley','DH',1],['21.03','sunvalley','SG',1],['23.03','sunvalley','GS',1],['25.03','sunvalley','SL',1]];
// Großereignisse: WM 2027 Crans-Montana, 2029 Narvik; Winterspiele 2030 Courchevel/Val d’Isère, 2034 Snowbasin. Danach fiktiv.
var MAJOR=y=>{ // y = Jahr des Februars
  if((y-2030)%4===0){const o=(((y-2030)/4)%3+3)%3;return {kind:'OL',n:'Olympische Winterspiele '+y,short:'Olympia '+y,...[{host:'Französische Alpen',s:'courchevel',t:'valdisere',sexT:0},{host:'Salt Lake City',s:'snowbasin',t:'snowbasin'},{host:'Schweiz',s:'crans',t:'adelboden'}][o]};}
  if(y%2){const r={2027:'crans',2029:'narvik'}[y]||['saalbach','are','cortina','courchevel'][((y-2031)/2%4+4)%4];return {kind:'WM',n:'Ski-Weltmeisterschaften '+y,short:'WM '+y,host:VENUES[r].n,s:r==='are'?'kvitfjell':r,t:r};}
  const r=['garmisch','saalbach','beaver'][((y-2028)/4%3+3)%3];return {kind:'KM',n:'Kontinentalmeisterschaften '+y,short:'KM '+y,host:VENUES[r].n,s:r,t:r};};
var MAJOR_DAYS=[['02.02','SG'],['06.02','DH'],['12.02','GS'],['14.02','SL']];
// Unterklassen (Karriere)
var TIERS=[
 {id:0,n:'Nachwuchs',long:'Nachwuchswettbewerbe',lo:38,hi:58,field:24,pay:.004,pts:1,races:[['14.11','regional','GS'],['28.11','regional','SL'],['12.12','fiszell','GS'],['09.01','regional','SG'],['23.01','fiszell','SL'],['20.02','regional','GS'],['06.03','fiszell','SG']]},
 {id:1,n:'FIS-Rennen',long:'FIS-Rennen',lo:46,hi:68,field:32,pay:.02,pts:1,races:[['07.11','fisgrand','GS'],['21.11','fiszell','SL'],['05.12','fisgrand','SG'],['19.12','fiszell','GS'],['05.01','fisgrand','SL'],['18.01','fiszell','DH'],['31.01','fisgrand','GS'],['21.02','fiszell','SG'],['13.03','fisgrand','SL']]},
 {id:2,n:'Europacup',long:'Europacup',lo:58,hi:80,field:40,pay:.1,pts:1,races:[['28.11','fisgrand','GS'],['05.12','gosau','SL'],['11.12','lenzerheide','SG'],['17.12','saalbach','DH'],['20.12','kronplatz','GS'],['05.01','jasna','SL'],['12.01','fassa','SG'],['20.01','flachau','SL'],['28.01','saalbach','DH'],['20.02','soldeu','GS'],['06.03','kvitfjell','SG'],['14.03','are','SL']]},
 {id:3,n:'Weltcup-Qualifikation',long:'Weltcup-Qualifikation',lo:66,hi:84,field:20,pay:.05,pts:0,races:[]},
 {id:4,n:'Weltcup',long:'Weltcup',lo:74,hi:98,field:50,pay:1,pts:1,races:[]}];

// ===== Schnee und Wetter =====
var SNOW={
  eis:{n:'Eisig',grip:.93,mu:.028,rough:1,d:'Hart und schnell, Kante ist alles'},
  kompakt:{n:'Kompakt',grip:1,mu:.033,rough:.5,d:'Ideale Rennpiste'},
  griffig:{n:'Griffig',grip:1.04,mu:.037,rough:.3,d:'Viel Halt, etwas langsamer'},
  weich:{n:'Weich',grip:.92,mu:.047,rough:.7,d:'Sulzig, tiefe Spuren'},
  neu:{n:'Neuschnee',grip:.89,mu:.052,rough:.4,d:'Stumpf, wenig Halt'}};
var WEATHER={sonne:{n:'Sonne',fog:0,ic:'sun'},wolken:{n:'Bewölkt',fog:.12,ic:'cloud'},schnee:{n:'Schneefall',fog:.55,ic:'snow'},nebel:{n:'Nebel',fog:.8,ic:'fog'}};
var snowOf=id=>SNOW[id]||SNOW.kompakt;

// ===== Ausrüstung: Eigenschaften in Prozentpunkten auf die Fahrphysik =====
// grip Kantengriff · glide Gleiten · edge Kantenwechsel · aero Luftwiderstand · bal Balance · vis Sicht (l = Licht s/w/n)
var CATS=[['ski','Ski'],['pole','Skistöcke'],['helmet','Helme'],['goggle','Skibrillen'],['suit','Rennanzüge'],['glove','Handschuhe'],['boot','Schuhe']];
var ITEMS=[
 ['ski0','ski','Talent Junior','Solider Einstieg für alle Disziplinen',0,1,{},['#f4f4f4','#c8102e']],
 ['skiSL','ski','Spitzkehre SL 165','Kurzer Radius: starker Kantenwechsel im Slalom',2600,2,{SL:{grip:2,edge:5}},['#ffd400','#111']],
 ['skiGS','ski','Schwung GS 188','Ruhig und griffig im Riesenslalom',3200,3,{GS:{grip:3,edge:2}},['#0a58d8','#fff']],
 ['skiSP','ski','Falke Speed 212','Gleitet stark in Super-G und Abfahrt',4800,4,{SG:{glide:4,grip:1},DH:{glide:5}},['#e01020','#111']],
 ['skiSL2','ski','Spitzkehre SL Werksski','Aggressiv getunt, verlangt Balance',14000,7,{SL:{grip:4,edge:8,bal:-2}},['#ffd400','#e4002b']],
 ['skiGS2','ski','Schwung GS Werksski','Voller Zug aus der Kurve',18000,8,{GS:{grip:5,edge:4,glide:1}},['#0a58d8','#ffd400']],
 ['skiSP2','ski','Falke Speed Werksski','Schnellster Belag im Paket',26000,9,{SG:{glide:6,grip:2},DH:{glide:8}},['#111','#e01020']],
 ['pole0','pole','Alu-Stock','Stabil und einfach',0,1,{},['#c0c4cc']],
 ['pole1','pole','Carbon SL mit Handschutz','Schnellerer Rhythmus im Slalom',900,2,{SL:{edge:2}},['#222']],
 ['pole2','pole','Speed-Stock, gebogen','Liegt in der Hocke am Körper an',1500,4,{SG:{aero:1.5},DH:{aero:2}},['#e4002b']],
 ['pole3','pole','Carbon Pro','Leicht und windschlüpfig',5200,7,{all:{edge:1.5,aero:1.5}},['#0a55d6']],
 ['helm0','helmet','Junior','Schützt zuverlässig',0,1,{},['#f2f4f7','#c8102e']],
 ['helm1','helmet','Race Shell','Glattere Schale',1100,2,{all:{aero:1}},['#111','#e4002b']],
 ['helm2','helmet','Aero FIS','Im Windkanal entwickelt',4200,5,{all:{aero:2.2}},['#0a55d6','#fff']],
 ['helm3','helmet','Gold Edition','Belohnung für den ersten Weltcupsieg',0,99,{all:{aero:2.6}},['#d9a520','#111'],'wcwin'],
 ['gog0','goggle','Allround Orange','Für jedes Licht brauchbar',0,1,{vis:{s:1,w:1,n:1}},['#ff8a1c']],
 ['gog1','goggle','Sonne Spiegelblau','Klar bei Sonne, dunkel bei Flachlicht',650,2,{vis:{s:3,w:0,n:-1}},['#2c7dff']],
 ['gog2','goggle','Flachlicht Rosé','Zeigt Wellen bei Nebel und Schneefall',750,3,{vis:{s:0,w:3,n:1}},['#ff6fae']],
 ['gog3','goggle','Nachtlinse klar','Für Flutlichtrennen',750,3,{vis:{s:-1,w:1,n:3}},['#d6f0ff']],
 ['gog4','goggle','Photochrom Pro','Passt sich jedem Licht an',5600,7,{vis:{s:3,w:3,n:3}},['#8b5cf6']],
 ['suit0','suit','Verbandsanzug','Standard der Mannschaft',0,1,{},['nat']],
 ['suit1','suit','Race Suit 2','Straffer Stoff, weniger Flattern',1800,3,{all:{aero:1.5}},['blitz']],
 ['suit2','suit','Aero Suit 4','Strukturierte Oberfläche',7800,6,{all:{aero:3}},['welle']],
 ['suit3','suit','Aero Suit 6 Pro','Maßanzug aus dem Windkanal',21000,9,{all:{aero:4.2}},['zacken']],
 ['glo0','glove','Teamhandschuh','Warm',0,1,{},['#111']],
 ['glo1','glove','Protektor SL','Räumt Stangen sauber ab',700,2,{SL:{bal:4}},['#e4002b']],
 ['glo2','glove','Race Leder','Guter Griff am Stock',2100,5,{all:{bal:3}},['#f4f4f4']],
 ['boot0','boot','Flex 110','Verzeihend',0,1,{all:{bal:2}},['#f4f4f4']],
 ['boot1','boot','Flex 130','Direkter auf der Kante',1900,3,{all:{edge:3}},['#e4002b']],
 ['boot2','boot','Flex 150 Race','Kompromisslos direkt',8800,6,{all:{edge:5,grip:1.5,bal:-1}},['#0a55d6']],
 ['boot3','boot','Flex 160 Maßschuh','Vom Orthopädietechniker angepasst',19000,9,{all:{edge:6,grip:2.5}},['#111']]
].map(a=>({id:a[0],cat:a[1],n:a[2],d:a[3],price:a[4],lvl:a[5],fx:a[6],col:a[7],need:a[8]||null}));
var ITEM=id=>ITEMS.find(i=>i.id===id);
var DEFAULT_GEAR={ski:'ski0',pole:'pole0',helmet:'helm0',goggle:'gog0',suit:'suit0',glove:'glo0',boot:'boot0'};
// Ski kommen als Paar je Disziplin zum Einsatz: aus allen gekauften Ski wird automatisch der beste für die Disziplin gewählt
function gearFx(gear,owned,disc){const r={grip:0,glide:0,edge:0,aero:0,bal:0,vis:{s:0,w:0,n:0},ski:'ski0'};const add=f=>{if(!f)return;for(const k in f)if(k!=='vis')r[k]+=f[k];};
  let best=-1;for(const id of owned||[]){const it=ITEM(id);if(!it||it.cat!=='ski')continue;const f=it.fx[disc]||{},sc=(f.grip||0)*1.2+(f.edge||0)*.5+(f.glide||0)+(f.aero||0)+(f.bal||0)*.2;if(sc>best){best=sc;r.ski=id;}}
  for(const c in gear){const it=ITEM(c==='ski'?r.ski:gear[c]);if(!it)continue;add(it.fx.all);add(it.fx[disc]);if(it.fx.vis)r.vis=it.fx.vis;}return r;}
if(typeof module!=='undefined')Object.assign(globalThis,{DISC,DIDS,SEX,NAT,natName,contOf,CONT_N,FLAG,flagSvg,ALPIN_M,ALPIN_W,LEGENDS_M,LEGENDS_W,EXTRA_NAMES,EXTRA_NAMES_W,NATW,VENUES,CAL_M,CAL_W,MAJOR,MAJOR_DAYS,TIERS,SNOW,WEATHER,snowOf,CATS,ITEMS,ITEM,DEFAULT_GEAR,gearFx});
