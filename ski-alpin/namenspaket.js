'use strict';
// ===== Namenspaket: Zusatzdatei, die der Spieler selbst als Code einfügt (gleicher Ablageort und gleiches Format wie im Skisprungspiel) =====
// Liegt bewusst neben ski-alpin/www und wird erst beim Bauen vor js/main.js eingefügt (scripts/build.mjs): die Spielquellen bleiben unverändert.
// Ohne Code ändert sich nichts. Mit Code: Namen und Jahrgänge in den Fahrerlisten tauschen, bevor eine Spielwelt entsteht, Spielstände beim Laden umstellen (geht in beide Richtungen).
(() => {
  const KEY = 'fg_paket';
  // window.FG_PAKET: fest mitgeliefertes Paket (nur in privaten Fassungen), gilt, solange auf dem Gerät keines liegt
  let PK = (() => { let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} const f = window.FG_PAKET, g = f && f.v === 1; if (o && o.p && o.p.v === 1) return g ? { on: o.on, p: f } : o; return g ? { on: 1, p: f } : null; })(), ON = !!(PK && PK.on);
  const repl = P => { const M = new Map(P), K = [...M.keys()].sort((a, b) => b.length - a.length); if (!K.length) return s => s;
    const rx = new RegExp('(?:' + K.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?!\\p{L})', 'gu'), L = /\p{L}/u; return s => s.replace(rx, (m, i, t) => i && L.test(t[i - 1]) ? m : M.get(m)); };
  // p.n: [Name im Spiel, echter Name]. p.j: Skispringer, die im Spiel als Quereinsteiger fahren, werden durch Skirennläufer ersetzt: [Name im Spiel, Ersatz, Nation, Jahrgang oder 0]
  const ersatz = () => new Map((PK.p.j || []).map(q => [q[0], q]));
  const listen = () => { if (!ON) return; const M = new Map(PK.p.n), Y = PK.p.y || {}, J = ersatz(); for (const [f, e] of PK.p.n) if (J.has(f)) J.set(e, J.get(f));
    for (const L of [ALPIN_M, ALPIN_W, LEGENDS_M, LEGENDS_W]) for (const a of L) { const e = M.get(a[0]); if (!e) continue; a[0] = e; if (Y[e]) a[2] = Y[e]; }
    for (const L of [SHARED.jumpersM, SHARED.jumperTalentsM, SHARED.jumpersW]) for (const a of L || []) { const q = J.get(a[0]); if (q) { a[0] = q[1]; a[1] = q[2]; if (q[3]) a[3] = q[3]; } else if (M.has(a[0])) a[0] = M.get(a[0]); } };
  listen();
  // Spielstände bei jedem Laden abgleichen: jede bekannte Schreibweise (Name im Spiel, frühere Namen aus p.o, echter Name, Ersatz) wird zur gerade gültigen.
  // Geschützt sind nur selbst erstellte Athleten, nicht ein Fahrer aus den Listen, mit dem man eine Saison spielt
  const W = ['career', 'duo', 'season', 'champ', 'pb', 'ghost'], LISTE = /^[aj][MTW]\d+$/;
  const eigene = () => { const s = new Set((DBX.custom || []).map(c => c && c.n)); for (const w of ['career', 'season']) { const x = DBX[w] && DBX[w].W; if (x && x.ath && !LISTE.test(x.seasonMe) && x.ath[x.seasonMe]) s.add(x.ath[x.seasonMe].n); } const d = DBX.duo && DBX.duo.W; if (d && d.ath && d.ath.P2) for (const k of ['P', 'P2']) s.add(d.ath[k].n); return s; };
  const um = () => { if (!PK) return; duoOut(); const J = ersatz(), own = eigene(), alt = new Map(), P = [], neu = !!PK.p.j;
    for (const [a, f] of PK.p.o || []) alt.has(f) ? alt.get(f).push(a) : alt.set(f, [a]);
    for (const [f, e] of PK.p.n) { const q = J.get(f), z = ON ? (q ? q[1] : e) : f; if (own.has(z)) continue; for (const n of new Set([f, e, ...(q ? [q[1]] : []), ...(alt.get(f) || [])])) if (n !== z && !own.has(n)) P.push([n, z]); }
    const f = repl(P), L = new Map([...SHARED.jumpersM, ...SHARED.jumperTalentsM, ...SHARED.jumpersW].map(a => [a[0], a]));
    for (const w of W) { const o = w === 'duo' ? DBX.duo && ser('duo') : DBX[w]; if (!o || typeof o !== 'object') continue; try { const t = JSON.stringify(o), u = f(t), n = u === t ? o : JSON.parse(u), A = n.W && n.W.ath || {};
      // Nation und Jahrgang der Quereinsteiger passend zum Namen, das Original bleibt in jo gemerkt
      for (const id in A) if (/^j/.test(id) && LISTE.test(id)) { const x = A[id], a = ON && neu && L.get(x.n); if (a && !x.jo) { x.jo = [x.nat, x.b]; x.nat = a[1]; if (a[3]) x.b = a[3]; } else if (!a && x.jo) { [x.nat, x.b] = x.jo; delete x.jo; } }
      DBX[w] = n; if (w === 'duo') for (const q of n.S) q.W = n.W; } catch (e) {} } };
  const mig = migrate; migrate = function () { um(); return mig(); };
  // Code prüfen und ablegen: nur Text und Zahlen, keine Zeichen für HTML
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  async function lesen(txt) { const m = /FGP1\.([\w+/-]{40,})\.([0-9a-z]{4,8})/.exec(String(txt || '').replace(/\s+/g, '')); if (!m) throw Error('Das ist kein gültiger Paket-Code.'); if (hash(m[1]) !== m[2]) throw Error('Der Code ist unvollständig oder verändert. Bitte noch einmal komplett kopieren.');
    if (typeof DecompressionStream === 'undefined') throw Error('Dieses Gerät ist zu alt für Paket-Codes.');
    const p = JSON.parse(await unpack(m[1].replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - m[1].length % 4) % 4)));
    let n = 0; const ok = v => { if (++n > 60000) return false; if (typeof v === 'string') return v.length < 200 && !/[<>"\\&`]/.test(v); if (typeof v === 'number') return isFinite(v); if (Array.isArray(v)) return v.every(ok); if (v && typeof v === 'object') return Object.entries(v).every(([a, b]) => a !== '__proto__' && ok(a) && ok(b)); return false; };
    if (!p || p.v !== 1 || !Array.isArray(p.n) || !ok(p) || !p.n.every(q => Array.isArray(q) && q.length === 2 && q.every(x => typeof x === 'string' && x.length > 3))) throw Error('Das ist kein gültiger Paket-Code.');
    let fest = true; try { localStorage.setItem(KEY, JSON.stringify({ on: 1, p })); fest = !!localStorage.getItem(KEY); } catch (e) { fest = false; }
    PK = { on: 1, p }; ON = true; listen(); um(); DEMO = null; for (const w of W) if (DBX[w]) save(w); return fest; } // gilt sofort, ohne Neustart
  // Einstellungen > Spielstand
  const cb = cfgBody; cfgBody = function (t, pz) { const h = cb(t, pz); if (t !== 'save' || pz) return h;
    return h + `<h2 style="margin-top:26px">Namenspaket</h2><p>${PK ? (ON ? 'Paket ist eingeschaltet' : 'Paket ist ausgeschaltet') + ': <span data-nt>' + esc(PK.p.t || '') + (PK.p.d ? ', ' + esc(PK.p.d) : '') + '</span>' : 'Ein Paket-Code tauscht Namen und Jahrgänge in beiden Spielen aus. Deine Spielstände bleiben erhalten und werden umgestellt.'}</p><div class="grid">${btn('Paket-Code einfügen', 'pkI', 'sec')}${PK ? btn(ON ? 'Paket ausschalten' : 'Paket einschalten', 'pkT', 'sec') : ''}</div>`; };
  Object.assign(ACT, {
    pkT: () => { try { localStorage.setItem(KEY, JSON.stringify({ on: ON ? 0 : 1, p: PK.p })); } catch (e) {} location.reload(); },
    pkI: () => { const m = modal(`<h2>Paket-Code einfügen</h2><textarea id="pkC" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="FGP1. …" style="width:100%;height:130px;user-select:text;-webkit-user-select:text;font-size:16px"></textarea><p class="mut" id="pkM" role="status">Einfügen genügt, der Code wird sofort übernommen.</p><button class="btn" data-y>Kopierten Code einfügen</button><label class="btn sec" style="cursor:pointer;text-align:center"><span>Datei auswählen</span><input type="file" id="pkF" accept=".txt,text/plain" hidden></label><button class="btn sec" data-n>Abbrechen</button>`);
      let lauf = false; const f = m.querySelector('#pkC'), go = async t => { if (lauf) return; lauf = true; try { const fest = await lesen(t); m.remove(); toast('Paket übernommen', fest ? 'Die Namen gelten ab sofort.' : 'Hier lässt sich nichts speichern, die Namen gelten bis zum Schließen.'); if (UI.cur === 'cfg') UI.redraw(); } catch (x) { lauf = false; toast('Das hat nicht geklappt', x.message); } };
      f.oninput = () => { if (f.value.trim().length >= 20) go(f.value); };
      // Knopf: Code aus der Zwischenablage; wo das nicht erlaubt ist, hilft der Hinweis
      const holen = async () => { if (f.value.trim()) return go(f.value); let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) {} if (t.trim()) return go(t); m.querySelector('#pkM').textContent = 'Halte das Feld gedrückt und tippe auf Einfügen.'; f.focus(); };
      m.querySelector('#pkF').onchange = e => { const f = e.target.files && e.target.files[0]; if (f) f.text().then(go); };
      m.onclick = e => { if (e.target.closest('[data-n]')) m.remove(); if (e.target.closest('[data-y]')) holen(); }; } });
  langData(`
Namenspaket|Name pack|Pack de noms|Pacchetto nomi|Paquete de nombres
Paket ist eingeschaltet|Pack is switched on|Le pack est activé|Il pacchetto è attivo|El paquete está activado
Paket ist ausgeschaltet|Pack is switched off|Le pack est désactivé|Il pacchetto è disattivato|El paquete está desactivado
Paket ist eingeschaltet:|Pack is switched on:|Le pack est activé :|Il pacchetto è attivo:|El paquete está activado:
Paket ist ausgeschaltet:|Pack is switched off:|Le pack est désactivé :|Il pacchetto è disattivato:|El paquete está desactivado:
Ein Paket-Code tauscht Namen und Jahrgänge in beiden Spielen aus. Deine Spielstände bleiben erhalten und werden umgestellt.|A pack code swaps names and birth years in both games. Your saves are kept and converted.|Un code de pack change les noms et les années de naissance dans les deux jeux. Tes sauvegardes sont conservées et adaptées.|Il codice di un pacchetto cambia nomi e anni di nascita in entrambi i giochi. I tuoi salvataggi restano e vengono adattati.|Un código de paquete cambia nombres y años de nacimiento en ambos juegos. Tus partidas se conservan y se adaptan.
Paket-Code einfügen|Paste pack code|Coller le code du pack|Incolla codice pacchetto|Pegar código del paquete
Paket einschalten|Switch pack on|Activer le pack|Attiva pacchetto|Activar paquete
Paket ausschalten|Switch pack off|Désactiver le pack|Disattiva pacchetto|Desactivar paquete
Kopierten Code einfügen|Paste copied code|Coller le code copié|Incolla il codice copiato|Pegar el código copiado
Einfügen genügt, der Code wird sofort übernommen.|Just paste it, the code is applied right away.|Il suffit de le coller, le code est appliqué aussitôt.|Basta incollarlo, il codice viene applicato subito.|Basta con pegarlo, el código se aplica al instante.
Halte das Feld gedrückt und tippe auf Einfügen.|Press and hold the box, then tap Paste.|Appuie longuement sur le champ, puis touche Coller.|Tieni premuto il campo e tocca Incolla.|Mantén pulsado el campo y toca Pegar.
Datei auswählen|Choose file|Choisir un fichier|Scegli file|Elegir archivo
Paket übernommen|Pack imported|Pack importé|Pacchetto importato|Paquete importado
Die Namen gelten ab sofort.|The names apply right away.|Les noms sont actifs dès maintenant.|I nomi valgono da subito.|Los nombres valen desde ahora.
Hier lässt sich nichts speichern, die Namen gelten bis zum Schließen.|Nothing can be stored here, the names apply until you close the game.|Rien ne peut être enregistré ici, les noms restent actifs jusqu’à la fermeture.|Qui non si può salvare nulla, i nomi valgono fino alla chiusura.|Aquí no se puede guardar nada, los nombres valen hasta cerrar el juego.
Das ist kein gültiger Paket-Code.|That is not a valid pack code.|Ce n’est pas un code de pack valide.|Questo non è un codice pacchetto valido.|No es un código de paquete válido.
Der Code ist unvollständig oder verändert. Bitte noch einmal komplett kopieren.|The code is incomplete or altered. Please copy all of it again.|Le code est incomplet ou modifié. Copie-le à nouveau en entier.|Il codice è incompleto o modificato. Copialo di nuovo per intero.|El código está incompleto o modificado. Cópialo de nuevo entero.
Dieses Gerät ist zu alt für Paket-Codes.|This device is too old for pack codes.|Cet appareil est trop ancien pour les codes de pack.|Questo dispositivo è troppo vecchio per i codici dei pacchetti.|Este dispositivo es demasiado antiguo para los códigos de paquete.
`);
  window.NAMENSPAKET = { an: ON, lesen };
})();
