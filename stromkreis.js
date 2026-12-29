{
'use strict';
const P = window.Physik, C = window.Stromkreis, X = window.TEXTE7, $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NAMEN = ['Sicherheit', 'Stromkreis', 'Leiter', 'Zwei Lampen', 'Schalter', 'Deuten', 'Nachweis'];
const NIVEAU = { 1: 'Kreis (geführt)', 2: 'Dreieck (teilweise geführt)', 3: 'Quadrat (offen)' };
const BUCHSE = { 'bat+': 'Batterie (+)', 'bat-': 'Batterie (–)', s1a: 'Schalter 1 links', s1b: 'Schalter 1 rechts', s2a: 'Schalter 2 links', s2b: 'Schalter 2 rechts', l1a: 'Lampe 1 links', l1b: 'Lampe 1 rechts', l2a: 'Lampe 2 links', l2b: 'Lampe 2 rechts', pa: 'Probenhalter links', pb: 'Probenhalter rechts', w1m: 'Wechselschalter 1 einzelne Buchse', w1a: 'Wechselschalter 1 Weg A', w1b: 'Wechselschalter 1 Weg B', w2m: 'Wechselschalter 2 einzelne Buchse', w2a: 'Wechselschalter 2 Weg A', w2b: 'Wechselschalter 2 Weg B' };
const SCHRITTAUFGABEN = { 1: ['einfach'], 2: ['einfach'], 3: ['probe'], 4: ['reihe', 'parallel'], 5: ['und', 'oder', 'wechsel'], 6: ['parallel'], 7: ['parallel'] };
const ALLE = Object.keys(C.AUFGABEN), SPEICHER = 'physiklabor-stromkreis-1', STELLUNG = [[0, 0], [1, 0], [0, 1], [1, 1]];
const WEG = Object.fromEntries(ALLE.map(a => [a, C.anordnung(a)]));

const neuerCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHKLMNPRSTUVWXYZ23456789'[Math.floor(Math.random() * 30)]).join('');
const neu = (niveau = 1, code = neuerCode()) => ({
  versuch: 'stromkreis', code, niveau, einfach: false, schritt: 1, aktiv: 'einfach', text: '', kuerzel: '',
  bau: Object.fromEntries(ALLE.map(a => [a, { kabel: [], ok: false, versuche: 0, fehler: [], hilfen: 0 }])),
  stoffe: {}, stoffFehler: 0, antwort: {}, gruppe: {}, tab: { und: ['', '', '', ''], oder: ['', '', '', ''] }, tabGeprueft: {},
});
// Gespeicherte oder geladene Stände können verändert sein: nur bekannte Felder in erwarteter Form übernehmen.
function lies(d) {
  if (!d || typeof d !== 'object' || d.versuch !== 'stromkreis' || typeof d.code !== 'string') return null;
  const g = v => Number.isFinite(+v) ? Math.max(0, Math.min(9999, Math.round(+v))) : 0, zw = (v, a, b) => Math.max(a, Math.min(b, g(v)));
  const s = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', aus = (v, l) => l.includes(v) ? v : '', liste = v => Array.isArray(v) ? v.slice(0, 200) : [];
  const n = neu(zw(d.niveau, 1, 3), s(d.code, 8).toUpperCase() || neuerCode());
  n.einfach = d.einfach === true; n.schritt = zw(d.schritt, 1, 7); n.text = s(d.text, 9000); n.kuerzel = s(d.kuerzel, 20); n.stoffFehler = g(d.stoffFehler);
  n.aktiv = aus(d.aktiv, SCHRITTAUFGABEN[n.schritt]) || SCHRITTAUFGABEN[n.schritt][0];
  for (const a of ALLE) {
    const b = d.bau?.[a] || {}, da = C.AUFGABEN[a].teile.flatMap(t => C.TEILE[t].buchsen);
    n.bau[a] = { kabel: liste(b.kabel).filter(k => Array.isArray(k) && k.length === 2 && k[0] !== k[1] && k.every(x => da.includes(x))), ok: false, versuche: g(b.versuche), fehler: liste(b.fehler).filter(f => Object.hasOwn(X.fehlerkurz, f)), hilfen: zw(b.hilfen, 0, 3) };
    n.bau[a].ok = b.ok === true && C.pruefe(a, n.bau[a].kabel).ok;
  }
  for (const k in C.STOFFE) if (d.stoffe?.[k]) n.stoffe[k] = { v: aus(d.stoffe[k].v, ['ja', 'nein']), b: aus(d.stoffe[k].b, ['ja', 'nein']), getestet: d.stoffe[k].getestet === true };
  for (const g2 in X.fragen) {
    n.gruppe[g2] = { geprueft: d.gruppe?.[g2]?.geprueft === true, versuche: g(d.gruppe?.[g2]?.versuche) };
    for (const q of X.fragen[g2]) n.antwort[q.id] = aus(d.antwort?.[q.id], antworten(q).map(a => a[0]));
  }
  for (const k of ['und', 'oder']) { n.tab[k] = [0, 1, 2, 3].map(i => aus(d.tab?.[k]?.[i], ['an', 'aus'])); n.tabGeprueft[k] = { geprueft: d.tabGeprueft?.[k]?.geprueft === true, versuche: g(d.tabGeprueft?.[k]?.versuche) }; }
  return n;
}
function antworten(q) { return q.a === 'zeichen' ? Object.entries(X.zeichen) : q.a; }
let S = neu();
try { S = lies(JSON.parse(localStorage.getItem(SPEICHER))) || S; } catch {}
let wahl = null, meldung = {}, ansicht = '3d', loeschfrage = false, szene = null, downloads = null, stoff = null, schalter = {}, entfernt = {};
const sichern = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(S)); } catch {} };
const t = a => a[S.einfach ? 1 : 0];
const B = () => S.bau[S.aktiv], teile = a => C.AUFGABEN[a].teile;
const zustand = () => ({ teile: teile(S.aktiv), kabel: B().kabel, schalter, entfernt, stoff, code: S.code });
const steckbar = () => S.schritt >= 2 && S.schritt <= 5;

// ---------- Schaltplan ----------
const ST = 'fill="none" stroke="#141a2e" stroke-width="3"', tx = (x, y, s, g = 16, an = 'middle') => `<text x="${x}" y="${y}" text-anchor="${an}" font-size="${g}" fill="#141a2e">${s}</text>`;
function symbol(typ, name, p, z = {}) { // p: Buchsenorte
  const [[x0, y0], [x1, y1]] = p, h = y0 === y1, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const leitung = d => h ? `<path d="M${x0} ${y0}H${mx - d}M${mx + d} ${y0}H${x1}" ${ST}/>` : `<path d="M${x0} ${y0}V${my - d}M${x0} ${my + d}V${y1}" ${ST}/>`;
  const text = name ? h ? tx(mx, y0 - 27, name) : tx(x0 + 24, my + 5, name, 15, 'start') : '';
  if (typ === 'batterie') return leitung(6) + `<path d="M${mx - 6} ${y0 - 20}v40" ${ST}/><path d="M${mx + 6} ${y0 - 10}v20" fill="none" stroke="#141a2e" stroke-width="7"/>` + tx(mx - 24, y0 - 8, '+', 20) + tx(mx + 24, y0 - 8, '–', 20) + (name ? tx(mx, y0 - 30, name) : '');
  if (typ === 'lampe') return leitung(19) + `<circle cx="${h ? mx : x0}" cy="${my}" r="19" fill="${z.hell > 0.05 ? `rgba(255,196,0,${0.25 + 0.75 * z.hell})` : '#fff'}" stroke="#141a2e" stroke-width="3"/>` + (z.raus ? tx(mx, my + 5, 'raus', 13) : `<path d="M${mx - 13} ${my - 13}l26 26m0-26l-26 26" ${ST}/>`) + text;
  if (typ === 'schalter') return leitung(24) + (h ? `<path d="M${mx + 24} ${y0}L${z.zu ? `${mx - 24} ${y0}` : `${mx - 20} ${y0 - 20}`}" ${ST}/>` : `<path d="M${x0} ${my + 24}L${z.zu ? `${x0} ${my - 24}` : `${x0 - 20} ${my - 20}`}" ${ST}/>`) + (name ? tx(x0 + 14, my + 5, name.replace('Schalter ', 'S'), 16, 'start') : '');
  if (typ === 'probe') return leitung(26) + `<rect x="${x0 - 15}" y="${my - 26}" width="30" height="52" fill="none" stroke="#141a2e" stroke-width="2.5" stroke-dasharray="5 4"/>` + text.replace(name, 'Probe');
  const [bx, by] = p[2]; // Wechselschalter: p = Mitte, A, B
  return `<path d="M${x0} ${y0}v30M${x1} ${y1}v-28M${bx} ${by}v-28M${x0} ${y0 + 30}L${z.zu ? bx : x1} ${y1 - 28}" ${ST}/>` + tx(x1 - 4, y1 - 12, 'A', 14, 'end') + tx(bx + 4, by - 12, 'B', 14, 'start');
}
const wegspeicher = {};
function wege(a, kabel) {
  const k = JSON.stringify(kabel); wegspeicher[a] ||= {};
  return wegspeicher[a][k] ||= WEG[a].wege2d(teile(a), kabel).map(w => 'M' + w.map(p => p.join(' ')).join('L'));
}
function plan(a, kabel, bedienbar, e) {
  const p = C.AUFGABEN[a].p, da = teile(a);
  return `<svg viewBox="0 0 620 420" role="${bedienbar ? 'group' : 'img'}" aria-label="Schaltplan ${X.aufgabe[a][0]}" font-family="Atkinson Hyperlegible,Verdana,sans-serif">`
    + wege(a, kabel).map((d, i) => `<path d="${d}" fill="none" stroke="${bedienbar ? KABELFARBEN[i % 6] : '#141a2e'}" stroke-width="${bedienbar ? 5 : 3}" stroke-linejoin="round"/>`).join('')
    + da.map(n => symbol(C.ORT[n].typ, C.TEILE[n].name, C.TEILE[n].buchsen.map(b => p[b]), bedienbar ? { hell: e.hell[n], zu: schalter[n], raus: entfernt[n] } : {})).join('')
    + da.flatMap(n => C.TEILE[n].buchsen).map(id => {
      const [x, y] = p[id], n = kabel.filter(w => w.includes(id)).length;
      if (!bedienbar) return n > 1 ? `<circle cx="${x}" cy="${y}" r="5" fill="#141a2e"/>` : '';
      return `<g role="button" tabindex="0" data-buchse="${id}" id="p-${id}" aria-pressed="${wahl === id}" aria-label="Buchse ${BUCHSE[id]}, ${n} Kabel"><circle class="hof" cx="${x}" cy="${y}" r="20" fill="${wahl === id ? '#ffc400' : 'transparent'}"/><circle cx="${x}" cy="${y}" r="9" fill="${n ? '#141a2e' : '#fff'}" stroke="#141a2e" stroke-width="3"/></g>`;
    }).join('') + '</svg>';
}

// ---------- Prüfstand ----------
const richtig = g => !!S.gruppe[g]?.geprueft && X.fragen[g].every(q => S.antwort[q.id] === q.r);
const stoffliste = () => Object.keys(C.STOFFE).filter(k => C.STOFFE[k].ab <= S.niveau);
const stoffOk = k => !!S.stoffe[k]?.b && (S.stoffe[k].b === 'ja') === C.leitet(k, S.code);
const SOLL = { und: ['aus', 'aus', 'aus', 'an'], oder: ['aus', 'an', 'an', 'an'] };
const tabOk = k => !!S.tabGeprueft[k]?.geprueft && S.tab[k].every((v, i) => v === SOLL[k][i]);
const fertig = {
  1: () => richtig('sicher'), 2: () => richtig('zeichen') && S.bau.einfach.ok, 3: () => S.bau.probe.ok && stoffliste().every(stoffOk) && richtig('leiter'),
  4: () => S.bau.reihe.ok && S.bau.parallel.ok && richtig('lampen'), 5: () => S.bau.und.ok && S.bau.oder.ok && tabOk('und') && tabOk('oder') && richtig('schalter'),
  6: () => richtig('deuten') && S.text.trim().length > 15, 7: () => false,
};

// ---------- Bereiche ----------
const m = k => meldung[k] ? `<div class="meldung ${meldung[k][0]}" role="alert">${esc(meldung[k][1])}</div>` : '';
const sage = (k, art, text) => { meldung = { [k]: [art, text] }; };
const weiter = () => `<div class="knoepfe"><button type="button" class="haupt" data-a="weiter" id="weiter">Weiter</button></div>`;
const zwischen = () => `<div class="knoepfe"><button type="button" data-a="speichern" id="speichern">Zwischenstand speichern</button></div>${m('nachweis')}`;
const pause = () => fertig[S.schritt]() ? `<div class="meldung gut">${t(X.meldung.pause)}</div>` : '';
const sicher = () => loeschfrage ? `<div class="meldung fehler">Alle Eingaben werden gelöscht. Hast du gespeichert? <div class="knoepfe"><button type="button" data-a="neuja" id="neuja">Alles löschen</button><button type="button" data-a="neunein" id="neunein">Behalten</button></div></div>` : '';
const ZEICHENBILD = { batterie: symbol('batterie', '', [[10, 32], [110, 32]]), lampe: symbol('lampe', '', [[10, 32], [110, 32]]), schalter: symbol('schalter', '', [[10, 32], [110, 32]]) };
const frage = (q, g) => {
  const gp = S.gruppe[g]?.geprueft, w = S.antwort[q.id];
  return `<fieldset class="frage"><legend>${t(q.f)}</legend>${q.bild ? `<svg class="zeichen" viewBox="0 0 120 64" role="img" aria-label="Schaltzeichen">${ZEICHENBILD[q.bild]}</svg>` : ''}<div class="${antworten(q).every(a => t(a[1]).length < 14) ? 'auswahl' : ''}">${antworten(q).map(([v, s]) => `<label class="wahl"><input type="radio" name="${q.id}" id="${q.id}-${v}" value="${v}" ${w === v ? 'checked' : ''}>${t(s)}</label>`).join('')}</div>`
    + (gp ? `<div class="meldung ${w === q.r ? 'gut' : 'fehler'}">${t(w === q.r ? X.meldung.richtig : w ? q.t : X.meldung.waehle)}</div>` : '') + '</fieldset>';
};
const fragen = g => X.fragen[g].map(q => frage(q, g)).join('') + `<button type="button" class="haupt" data-a="pruefeFragen" data-w="${g}" id="pf-${g}">Antworten prüfen</button>`;
function bauteil() { // Aufgabe, Vorlage, Kabelliste, Prüfen, Hilfen
  const a = S.aktiv, b = B(), h = X.hilfen[a], vorlage = b.hilfen >= 3 || S.niveau === 1 || S.niveau === 2 && S.schritt < 5;
  return `<h3>${X.aufgabe[a][0]}</h3><p>${t(X.aufgabe[a][1])}</p>` + (vorlage ? `<div class="muster">${plan(a, C.AUFGABEN[a].muster, false)}</div>` : '')
    + (b.kabel.length ? `<ul class="kabel">${b.kabel.map(([x, y], i) => `<li><i style="background:${KABELFARBEN[i % 6]}"></i><span>${BUCHSE[x]} mit ${BUCHSE[y]}</span><button type="button" data-a="kabelweg" data-w="${i}" id="kw${i}" aria-label="Kabel ${BUCHSE[x]} mit ${BUCHSE[y]} entfernen">Entfernen</button></li>`).join('')}</ul>` : '<p>Noch kein Kabel gesteckt. Tippe auf zwei Buchsen.</p>')
    + m('bau') + (b.ok && !meldung.bau ? `<div class="meldung gut">${t(X.pruefung.ok)}</div>` : '') + `<div class="knoepfe"><button type="button" class="haupt" data-a="pruefe" id="pruefe">Schaltung prüfen</button></div>`
    + h.slice(0, b.hilfen).map((x, i) => `<div class="meldung">Hilfe ${i + 1}: ${t(x)}</div>`).join('') + (b.hilfen >= 3 ? `<div class="meldung">Hilfe 3: ${t(X.hilfen.plan)}</div>` : '')
    + (b.hilfen < (vorlage && b.hilfen < 3 ? 2 : 3) ? `<button type="button" data-a="hilfe" id="hilfe">Hilfe ${b.hilfen + 1} zeigen</button>` : '');
}
const reiter = () => `<div class="umschalter reiter" role="group" aria-label="Aufgabe">${SCHRITTAUFGABEN[S.schritt].map(a => `<button type="button" data-a="aktiv" data-w="${a}" id="a-${a}" aria-pressed="${S.aktiv === a}">${X.aufgabe[a][0]}${S.bau[a].ok ? ' ✓' : ''}</button>`).join('')}</div>`;
const jn = (id, w, ja, nein, aus) => `<select id="${id}" ${aus ? 'disabled' : ''}><option value="">Bitte wählen</option><option value="ja" ${w === 'ja' ? 'selected' : ''}>${ja}</option><option value="nein" ${w === 'nein' ? 'selected' : ''}>${nein}</option></select>`;
// Kleines Abbild der Lampe direkt beim Stoff, damit man sie auch auf dem Handy sieht
const lampenbild = () => { const h = C.loese(zustand()).hell.lampe1 || 0; return `<svg class="lampenbild" viewBox="0 0 120 64" role="img" aria-label="Lampe ${h > 0.05 ? 'leuchtet' : 'leuchtet nicht'}">${symbol('lampe', '', [[10, 32], [110, 32]], { hell: h })}</svg>`; };
const BEREICH = {
  1: () => `<h2>Sicher experimentieren</h2><p>${t(X.s1)}</p>${fragen('sicher')}<h3>Startcode</h3><p>Der Code bestimmt, was in den Geheimproben steckt.</p><div class="zeile"><label for="code">Code<input type="text" id="code" maxlength="8" autocomplete="off" value="${esc(S.code)}" ${Object.keys(S.stoffe).length ? 'disabled' : ''}></label><button type="button" data-a="neufrage" id="neufrage">Versuch neu beginnen</button></div><label for="laden">Gespeicherten Stand laden</label><input type="file" id="laden" accept=".html,text/html">${m('laden')}${sicher()}${weiter()}`,
  2: () => `<h2>Der einfache Stromkreis</h2><p>${t(X.s2)}</p>${bauteil()}<h3>Schaltzeichen</h3>${fragen('zeichen')}${weiter()}${zwischen()}`,
  3: () => `<h2>Leiter und Isolatoren</h2><p>${t(X.s3)}</p>${bauteil()}<h3>Stoffe testen</h3>${m('stoff')}${stoffliste().map(k => {
    const s = S.stoffe[k] || {};
    return `<div class="stoff ${stoff === k ? 'aktiv' : ''}"><b>${X.stoffe[k]}</b><label for="v-${k}">Vermutung${jn('v-' + k, s.v, 'leitet', 'leitet nicht', s.getestet)}</label><label for="b-${k}">Lampe${jn('b-' + k, s.b, 'leuchtet', 'bleibt aus', !s.getestet)}</label><button type="button" data-a="einlegen" data-w="${k}" id="e-${k}" ${s.v ? '' : 'disabled'}>${s.v ? 'Einlegen' : 'Erst vermuten, dann einlegen'}</button>${stoff === k ? lampenbild() : ''}${s.b ? `<div class="meldung ${stoffOk(k) ? 'gut' : 'fehler'}">${stoffOk(k) ? (s.b === 'ja' ? 'Leiter' : 'Isolator') + (s.v === s.b ? '. Richtig vermutet!' : '. Anders als vermutet.') : t(X.meldung.nochmal)}</div>` : ''}</div>`;
  }).join('')}<h3>Ergebnis</h3>${fragen('leiter')}${pause()}${weiter()}${zwischen()}`,
  4: () => `<h2>Zwei Lampen</h2><p>${t(X.s4)}</p>${reiter()}${bauteil()}<h3>Beobachtungen</h3>${fragen('lampen')}${pause()}${weiter()}${zwischen()}`,
  5: () => `<h2>Zwei Schalter</h2><p>${t(X.s5)}</p>${reiter()}${bauteil()}${S.tab[S.aktiv] ? `<h3>Tabelle ${X.aufgabe[S.aktiv][0]}</h3><table class="wahrheit"><thead><tr><th>Schalter 1</th><th>Schalter 2</th><th>Lampe</th></tr></thead><tbody>${STELLUNG.map(([a, b], i) => `<tr><td>${a ? 'zu' : 'offen'}</td><td>${b ? 'zu' : 'offen'}</td><td><select id="w-${i}" aria-label="Lampe bei Schalter 1 ${a ? 'zu' : 'offen'}, Schalter 2 ${b ? 'zu' : 'offen'}"><option value="">?</option>${['an', 'aus'].map(v => `<option ${S.tab[S.aktiv][i] === v ? 'selected' : ''}>${v}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>${m('tab')}<button type="button" class="haupt" data-a="pruefeTab" id="pruefeTab">Tabelle prüfen</button>` : ''}<h3>Im Alltag</h3>${fragen('schalter')}${pause()}${weiter()}${zwischen()}`,
  6: () => `<h2>Was steckt dahinter?</h2><p>${t(X.s6)}</p>${fragen('deuten')}<h3>Dein Ergebnis in eigenen Worten</h3><label for="text">${t(X.offen[S.niveau][0])}</label>${X.offen[S.niveau][1].length ? `<div class="knoepfe">${X.offen[S.niveau][1].map((s, i) => `<button type="button" data-a="satz" data-w="${i}" id="satz${i}">${s}</button>`).join('')}</div>` : ''}<textarea id="text">${esc(S.text)}</textarea><p>Diesen Text prüft nicht die App, sondern deine Lehrkraft.</p>${weiter()}${zwischen()}`,
  7: () => `<h2>Dein Versuchsnachweis</h2><p>${t(X.s7)}</p><div class="zeile"><label for="kuerzel">Dein Kürzel (kein voller Name nötig)<input type="text" id="kuerzel" maxlength="20" autocomplete="off" value="${esc(S.kuerzel)}"></label><button type="button" class="haupt" data-a="speichern" id="speichern">Nachweis speichern</button><button type="button" data-a="kopieren" id="kopieren">Als Text kopieren</button><button type="button" data-a="neufrage" id="neufrage">Für die Nächsten leeren</button></div>${sicher()}${m('nachweis')}<div class="nachweis" id="nachweis">${nachweis()}</div>`,
};
const bauinfo = a => { const b = S.bau[a], f = [...new Set(b.fehler)]; return `${X.aufgabe[a][0]} ${b.ok ? 'gelöst' : 'offen'} (${b.versuche} Mal geprüft, ${b.hilfen} Hilfen${f.length ? ', unterwegs: ' + f.map(k => X.fehlerkurz[k]).join(', ') : ''})`; };
const fz = g => `Fragen ${S.gruppe[g]?.versuche || 0} Mal geprüft`;
const pruefliste = () => [
  ['Sicherheit', fertig[1](), fz('sicher')], ['Stromkreis', fertig[2](), `${bauinfo('einfach')}; Schaltzeichen ${S.gruppe.zeichen?.versuche || 0} Mal geprüft`],
  ['Leiter', fertig[3](), `${bauinfo('probe')}; ${stoffliste().filter(stoffOk).length} von ${stoffliste().length} Stoffen richtig beobachtet, ${S.stoffFehler} falsche Beobachtungen; ${fz('leiter')}`],
  ['Zwei Lampen', fertig[4](), `${bauinfo('reihe')}; ${bauinfo('parallel')}; ${fz('lampen')}`], ['Schalter', fertig[5](), `${bauinfo('und')}; ${bauinfo('oder')}; Tabellen ${(S.tabGeprueft.und?.versuche || 0) + (S.tabGeprueft.oder?.versuche || 0)} Mal geprüft; ${fz('schalter')}`],
  ['Deuten', richtig('deuten'), fz('deuten')],
];
const gebaut = () => ALLE.filter(a => S.bau[a].kabel.length);
const nachweis = () => `<h3>Stromkreise – <span id="nk">${esc(S.kuerzel) || 'ohne Kürzel'}</span></h3><p>Startcode ${esc(S.code)}, Niveau ${NIVEAU[S.niveau]}, ${new Date().toLocaleDateString('de-DE')}</p>
<ul class="krit">${pruefliste().map(([n, ok, d]) => `<li class="${ok ? 'ja' : 'nein'}"><b>${ok ? 'Erfüllt' : 'Offen'}</b> ${n}: ${d}</li>`).join('')}${S.bau.wechsel.versuche ? `<li class="${S.bau.wechsel.ok ? 'ja' : 'nein'}"><b>Zusatz</b> ${bauinfo('wechsel')}</li>` : ''}</ul>
<h3>Gebaute Schaltungen</h3><div class="paar">${gebaut().map(a => `<div><p><b>${X.aufgabe[a][0]}</b>${S.bau[a].ok ? '' : ' (nicht gelöst)'}</p>${plan(a, S.bau[a].kabel, false)}</div>`).join('') || '<p>Keine</p>'}</div>
<h3>Leiter und Isolatoren</h3><table><thead><tr><th>Stoff</th><th>Vermutung</th><th>Lampe</th><th>Beobachtung</th></tr></thead><tbody>${stoffliste().map(k => { const s = S.stoffe[k] || {}; return `<tr><td>${X.stoffe[k]}</td><td>${{ ja: 'leitet', nein: 'leitet nicht' }[s.v] || '–'}</td><td>${{ ja: 'leuchtet', nein: 'aus' }[s.b] || '–'}</td><td>${s.b ? stoffOk(k) ? 'passt' : 'falsch' : '–'}</td></tr>`; }).join('')}</tbody></table>
<h3>Antworten</h3>${['leiter', 'lampen', 'schalter', 'deuten'].flatMap(g => X.fragen[g]).map(q => `<p>${q.f[0]} <b>${antworten(q).find(a => a[0] === S.antwort[q.id])?.[1][0] || '–'}</b>${S.antwort[q.id] && S.antwort[q.id] !== q.r ? ' (falsch)' : ''}</p>`).join('')}
<h3>Eigener Text (von der Lehrkraft zu lesen)</h3><p class="text">${esc(S.text) || '–'}</p>`;
const alsText = () => [`Stromkreise, ${S.kuerzel || 'ohne Kürzel'}, Startcode ${S.code}, Niveau ${NIVEAU[S.niveau]}`, ...pruefliste().map(([n, ok, d]) => `${ok ? 'Erfüllt' : 'Offen'} – ${n}: ${d}`), 'Eigener Text: ' + (S.text || '–')].join('\n');

// ---------- Darstellen ----------
function zeigeTisch() {
  const z = zustand(), e = C.loese(z);
  szene?.zeige(z, { ...e, materialfarbe: stoff ? C.STOFFE[stoff].farbe : null }, wahl);
  if (!szene || ansicht === '2d') $('plan').innerHTML = plan(S.aktiv, z.kabel, true, e);
  $('status').textContent = e.kurz ? 'Kurzschluss! Kabel und Batterie werden heiß. Entferne ein Kabel.' : wahl ? `${BUCHSE[wahl]} gewählt. Tippe auf die zweite Buchse.` : !steckbar() ? 'Kabel steckst du in den Schritten „Stromkreis“ bis „Schalter“.' : !szene ? '3D ist auf diesem Gerät nicht verfügbar. Nutze den Schaltplan.' : ansicht === '3d' ? 'Ziehen dreht den Tisch. Tippen wählt eine Buchse.' : 'Wähle zwei Buchsen, um sie zu verbinden.';
}
function kasten() {
  if (!steckbar()) return '';
  const k = [];
  for (const n of teile(S.aktiv)) {
    if (n.startsWith('schalter')) k.push(`<button type="button" data-a="schalten" data-w="${n}" id="k-${n}" aria-pressed="${!!schalter[n]}">${C.TEILE[n].name}: ${schalter[n] ? 'zu' : 'offen'}</button>`);
    if (n.startsWith('wechsel')) k.push(`<button type="button" data-a="schalten" data-w="${n}" id="k-${n}">${C.TEILE[n].name}: Weg ${schalter[n] ? 'B' : 'A'}</button>`);
    if (n.startsWith('lampe') && S.schritt === 4) k.push(`<button type="button" data-a="drehen" data-w="${n}" id="k-${n}" aria-pressed="${!!entfernt[n]}">${C.TEILE[n].name} ${entfernt[n] ? 'hineindrehen' : 'herausdrehen'}</button>`);
  }
  if (S.schritt === 3 && stoff) k.push(`<button type="button" data-a="raus" id="raus">${X.stoffe[stoff]} herausnehmen</button>`);
  if (B().kabel.length) k.push('<button type="button" data-a="zurueck" id="zurueck">Letztes Kabel entfernen</button>');
  return k.join('');
}
function zeige() {
  const fokus = document.activeElement?.id;
  $('frage').textContent = t(X.frage); $('niveau').value = S.niveau; $('einfach').checked = S.einfach;
  $('schritte').innerHTML = NAMEN.map((n, i) => `<li><button type="button" data-a="schritt" data-w="${i + 1}" id="s${i + 1}" ${S.schritt === i + 1 ? 'aria-current="step"' : ''}>${n}${fertig[i + 1]() ? ' ✓' : ''}</button></li>`).join('');
  const leiste = $('schritte'), ak = $('s' + S.schritt).parentElement;
  leiste.scrollLeft = ak.offsetLeft - leiste.offsetLeft - (leiste.clientWidth - ak.offsetWidth) / 2;
  $('bild').hidden = S.schritt === 7; $('main').className = S.schritt === 7 ? 'breit' : '';
  $('c3d').hidden = $('blick').hidden = ansicht === '2d' || !szene; $('plan').hidden = ansicht === '3d' && !!szene;
  $('ansicht3d').disabled = !szene; $('ansicht3d').setAttribute('aria-pressed', ansicht === '3d' && !!szene); $('ansicht2d').setAttribute('aria-pressed', ansicht === '2d' || !szene);
  $('kasten').innerHTML = kasten(); $('panel').innerHTML = BEREICH[S.schritt]();
  zeigeTisch(); sichern();
  if (fokus && document.activeElement?.id !== fokus) $(fokus)?.focus({ preventScroll: true });
}
function buchse(id) {
  if (!steckbar()) return;
  if (!wahl) wahl = id; else if (wahl === id) wahl = null;
  else { if (!B().kabel.some(k => k.includes(id) && k.includes(wahl))) B().kabel.push([wahl, id]); wahl = null; geaendert(); }
  zeige();
}
function geaendert() { B().ok = false; meldung = {}; wahl = null; }
function waehleAufgabe(a) { S.aktiv = a; schalter = {}; entfernt = {}; stoff = null; wahl = null; meldung = {}; }
async function speichern() {
  const css = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules].map(r => r.cssText).filter(r => !r.startsWith('@font-face')); } catch { return []; } }).join('\n');
  const html = `<!DOCTYPE html><html lang="de" data-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Versuchsnachweis ${esc(S.kuerzel || S.code)}</title><style>${css}</style><body style="padding:16px"><div class="nachweis">${nachweis()}</div><script type="application/json" id="daten">${JSON.stringify(S).replace(/</g, '\\u003c')}<\/script></body></html>`;
  const name = `stromkreise-${(S.kuerzel || S.code).replace(/[^\wäöüÄÖÜß-]+/g, '_')}.html`, blob = new Blob([html], { type: 'text/html' });
  try {
    if (downloads) await downloads.save({ filename: name, data: blob });
    else if (window.claude?.use) throw 0;
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    sage('nachweis', 'gut', t(X.meldung.gespeichert));
  } catch { sage('nachweis', 'fehler', 'Speichern hat hier nicht geklappt. Im Schritt „Nachweis“ kannst du alles als Text kopieren.'); }
  zeige();
}
async function ladeStand(datei) {
  let d = null;
  try { if (datei.size < 5e6) d = lies(JSON.parse(new DOMParser().parseFromString(await datei.text(), 'text/html').getElementById('daten').textContent)); } catch {}
  if (!d) sage('laden', 'fehler', t(X.meldung.ladefehler)); else { S = d; const a = S.aktiv; waehleAufgabe(a); }
  zeige(); if (d) $('status').textContent = t(X.meldung.geladen);
}
const TAT = {
  schritt(w) { S.schritt = +w; waehleAufgabe(SCHRITTAUFGABEN[S.schritt][0]); }, weiter() { TAT.schritt(Math.min(7, S.schritt + 1)); scrollTo({ top: 0 }); },
  aktiv(w) { waehleAufgabe(w); }, hilfe() { const v = S.niveau === 1 || S.niveau === 2 && S.schritt < 5; B().hilfen = Math.min(v ? 2 : 3, B().hilfen + 1); },
  schalten(w) { schalter[w] = !schalter[w]; }, drehen(w) { entfernt[w] = !entfernt[w]; }, raus() { stoff = null; },
  kabelweg(w) { B().kabel.splice(+w, 1); geaendert(); }, zurueck() { B().kabel.pop(); geaendert(); },
  pruefe() { const r = C.pruefe(S.aktiv, B().kabel); B().versuche++; B().ok = r.ok; if (!r.ok) B().fehler.push(r.fehler); sage('bau', r.ok ? 'gut' : 'fehler', t(X.pruefung[r.ok ? 'ok' : r.fehler])); },
  einlegen(w) { if (!S.bau.probe.ok) return sage('stoff', 'fehler', t(X.meldung.erstbauen)); stoff = w; S.stoffe[w].getestet = true; meldung = {}; },
  pruefeFragen(g) { S.gruppe[g] = { geprueft: true, versuche: (S.gruppe[g]?.versuche || 0) + 1 }; },
  pruefeTab() {
    const k = S.aktiv; if (!B().ok) return sage('tab', 'fehler', t(X.meldung.tabelleErst));
    S.tabGeprueft[k] = { geprueft: true, versuche: (S.tabGeprueft[k]?.versuche || 0) + 1 }; sage('tab', tabOk(k) ? 'gut' : 'fehler', t(X.meldung[tabOk(k) ? 'tabelleOk' : 'tabelleNein']));
  },
  satz(w) { S.text += (S.text && !/\s$/.test(S.text) ? '\n' : '') + X.offen[1][1][w]; zeige(); const f = $('text'); f.focus(); f.setSelectionRange(f.value.length, f.value.length); return false; },
  neufrage() { loeschfrage = true; }, neunein() { loeschfrage = false; }, neuja() { S = { ...neu(S.niveau), einfach: S.einfach }; loeschfrage = false; waehleAufgabe('einfach'); },
  speichern() { speichern(); return false; },
  kopieren() { navigator.clipboard.writeText(alsText()).then(() => sage('nachweis', 'gut', 'Kopiert.'), () => sage('nachweis', 'fehler', 'Kopieren wurde blockiert. Markiere den Text von Hand.')).then(zeige); return false; },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (b) { if (TAT[b.dataset.a](b.dataset.w) !== false) zeige(); return; }
  const s = e.target.closest('[data-buchse]'); if (s) buchse(s.dataset.buchse);
});
document.addEventListener('keydown', e => { const b = e.target.dataset?.buchse; if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); buchse(b); } });
document.addEventListener('input', e => {
  const { id, value } = e.target;
  if (id === 'text') S.text = value; else if (id === 'kuerzel') { S.kuerzel = value; $('nk').textContent = value || 'ohne Kürzel'; } else if (id === 'code') S.code = value.trim().toUpperCase() || S.code; else return;
  sichern();
});
document.addEventListener('change', e => {
  const { id, name, value, checked, type, files } = e.target;
  if (id === 'laden') { if (files[0]) ladeStand(files[0]); return; }
  if (id === 'niveau') S.niveau = +value; else if (id === 'einfach') S.einfach = checked;
  else if (type === 'radio') { S.antwort[name] = value; const g = Object.keys(X.fragen).find(g => X.fragen[g].some(q => q.id === name)); if (S.gruppe[g]) S.gruppe[g].geprueft = false; }
  else if (id.startsWith('v-')) S.stoffe[id.slice(2)] = { ...S.stoffe[id.slice(2)], v: value };
  else if (id.startsWith('b-')) { const k = id.slice(2); S.stoffe[k].b = value; if (value && !stoffOk(k)) S.stoffFehler++; }
  else if (id.startsWith('w-')) { S.tab[S.aktiv][+id.slice(2)] = value; if (S.tabGeprueft[S.aktiv]) S.tabGeprueft[S.aktiv].geprueft = false; meldung = {}; }
  else return;
  zeige();
});
$('ansicht3d').onclick = () => { ansicht = '3d'; zeige(); }; $('ansicht2d').onclick = () => { ansicht = '2d'; zeige(); };
for (const [id, b] of [['bSchraeg', 'schraeg'], ['bOben', 'oben'], ['bVorn', 'vorn']]) $(id).onclick = () => szene.blick(b);
$('bPlus').onclick = () => szene.zoom(0.85); $('bMinus').onclick = () => szene.zoom(1.18);
const WORTBILD = {
  kreis: '<rect x="16" y="12" width="68" height="36"/><circle cx="50" cy="48" r="8" fill="#ffc400"/>', leiter: '<path d="M4 30h92" stroke="#c06a35" stroke-width="10"/><path d="M30 12h36m-9-7 9 7-9 7"/>', isolator: '<path d="M4 30h92" stroke="#35a07a" stroke-width="10"/><path d="M42 5l16 14m0-14L42 19" stroke="#c01530"/>',
  reihe: '<path d="M2 30h16M38 30h24M82 30h16"/><circle cx="28" cy="30" r="10"/><circle cx="72" cy="30" r="10"/>', parallel: '<path d="M2 30h16M82 30h16M18 14v32M82 14v32M18 14h22M60 14h22M18 46h22M60 46h22"/><circle cx="50" cy="14" r="10"/><circle cx="50" cy="46" r="10"/>',
  knoten: '<path d="M6 30h40M46 30l34-20M46 30l34 20"/><circle cx="46" cy="30" r="6" fill="#141a2e"/>', kurz: '<path d="M20 50V20h60v30" stroke="#c01530" stroke-width="5"/>' + tx(20, 14, '+', 18) + tx(80, 14, '–', 18),
};
$('glossar').innerHTML = X.glossar.map(([w, s, b]) => `<div class="wort"><svg viewBox="0 0 100 60" aria-hidden="true" fill="none" stroke="#141a2e" stroke-width="3">${WORTBILD[b]}</svg><p><b>${w}</b><br>${s}</p></div>`).join('');
$('glossarKnopf').onclick = () => { const g = $('glossar'); g.hidden = !g.hidden; $('glossarKnopf').setAttribute('aria-expanded', !g.hidden); };
if (!window.speechSynthesis) $('vorlesen').hidden = true;
$('vorlesen').onclick = () => {
  if (speechSynthesis.speaking) return speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance([$('panel').querySelector('h2').textContent, t(X['s' + S.schritt]), ...[...$('panel').querySelectorAll('.meldung,legend')].map(e => e.textContent)].join('. '));
  u.lang = 'de-DE'; u.rate = 0.9; speechSynthesis.speak(u);
};
szene = window.baueSzene($('c3d'), { teile: C.TEILE, weg: { ORT: C.ORT, wege3d: WEG.einfach.wege3d }, beiBuchse: buchse });
window.labor = { get S() { return S; }, get szene() { return szene; }, get hell() { return C.loese(zustand()).hell; } }; // für Tests
const start = d => { S = lies(d) || S; zeige(); };
window.claude?.hot?.snapshot?.(() => S);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start();
document.fonts?.ready.then(zeigeTisch);
window.claude?.use?.('downloads').then(d => { downloads = d; }, () => {});
}
