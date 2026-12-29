// Klasse 7 komplett: Niveau 1 (3D, Maus), 2 (Handy, Touch, einfache Sprache, Zwischenstand), 3 (Schaltplan, Tastatur, Zusatzaufgabe)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const wurzel = path.join(__dirname, '..'), bilder = process.argv[2], C = require('../stromkreis-physik.js');
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const ok = (b, s) => { console.log((b ? 'ok   ' : 'FEHLER ') + s); if (!b) process.exitCode = 1; };
const LOESUNG = { sicher: ['g1-nein', 'g2-ja', 'g3-nein'], zeichen: ['z1-batterie', 'z2-lampe', 'z3-schalter'], leiter: ['l1-metall', 'l2-iso'], lampen: ['p1-dunkler', 'p2-aus', 'p3-an', 'p4-parallel'], schalter: ['c1-oder', 'c2-und'], deuten: ['d1-gleich', 'd2-energie', 'd3-teilt'] };
async function lauf(br, url, niveau) {
  const N = `Niveau ${niveau}: `, touch = niveau === 2, code = 'EICHE' + niveau, opt = { viewport: touch ? { width: 390, height: 800 } : { width: 1200, height: 850 }, hasTouch: touch, isMobile: touch, acceptDownloads: true };
  let k = await br.newContext(opt), s = await k.newPage(); const fehler = [];
  const horch = () => { s.setDefaultTimeout(5000); s.on('pageerror', e => fehler.push(e.message)); }; horch();
  const S = () => s.evaluate(() => labor.S), text = () => s.textContent('#panel'), klick = q => touch ? s.tap(q) : s.click(q), hell = () => s.evaluate(() => labor.hell);
  const bild = n => bilder && s.screenshot({ path: path.join(bilder, `s${niveau}-${n}.png`), fullPage: true });
  const fragen = async g => { for (const x of LOESUNG[g]) await klick('#' + x); await klick('#pf-' + g); };
  const kabel = async liste => { for (const paar of liste) for (const id of paar) {
    if (niveau === 3) { await s.focus(`[data-buchse="${id}"]`); await s.keyboard.press('Enter'); continue; }
    await s.locator('#c3d').scrollIntoViewIfNeeded(); const [x, y] = await s.evaluate(i => labor.szene.punkt(i), id); touch ? await s.touchscreen.tap(x, y) : await s.mouse.click(x, y);
  } };
  const baue = async a => { await kabel(C.AUFGABEN[a].muster); await klick('#pruefe'); if (!(await S()).bau[a].ok) ok(false, N + a + ' nicht gelöst: ' + JSON.stringify((await S()).bau[a])); };
  await s.goto(url); await s.selectOption('#niveau', String(niveau)); await s.fill('#code', code); if (touch) await klick('#einfach');
  await klick('#g1-ja'); await klick('#pf-sicher'); ok(/230 V/.test(await text()), N + 'falsche Sicherheitsantwort wird erklärt'); await fragen('sicher'); await klick('#weiter');
  if (niveau === 3) await klick('#ansicht2d');
  ok(await s.locator('.muster').count() === (niveau === 3 ? 0 : 1), N + 'Vorlage passend zum Niveau');
  if (niveau === 1) { await kabel([['bat+', 'bat-']]); ok(/Kurzschluss/.test(await s.textContent('#status')), N + 'Kurzschluss sofort gemeldet'); await klick('#zurueck'); }
  await baue('einfach'); ok((await hell()).lampe1 < 0.01, N + 'Lampe aus bei offenem Schalter'); await klick('#k-schalter1'); ok((await hell()).lampe1 > 0.9, N + 'Lampe an bei geschlossenem Schalter'); await fragen('zeichen'); await bild('2'); await klick('#weiter');
  await s.selectOption('#v-kupfer', 'ja'); await klick('#e-kupfer'); ok(/zuerst/.test(await text()), N + 'Testen erst nach dem Aufbau'); await baue('probe');
  const stoffe = Object.keys(C.STOFFE).filter(x => C.STOFFE[x].ab <= niveau);
  for (const x of stoffe) { await s.selectOption('#v-' + x, 'ja'); await klick('#e-' + x); const an = (await hell()).lampe1 > 0.05; if (an !== C.leitet(x, code) || await s.locator('.lampenbild[aria-label="Lampe leuchtet"]').count() !== +an) ok(false, N + x); await s.selectOption('#b-' + x, an ? 'ja' : 'nein'); }
  await s.selectOption('#b-holz', 'ja'); ok((await S()).stoffFehler === 1, N + 'falsche Beobachtung erkannt'); await s.selectOption('#b-holz', 'nein'); await fragen('leiter'); await klick('#e-eisen'); await bild('3');
  if (touch) {
    const [dl] = await Promise.all([s.waitForEvent('download'), klick('#speichern')]), datei = fs.readFileSync(await dl.path()), vorher = await S();
    await k.close(); k = await br.newContext(opt); s = await k.newPage(); horch(); await s.goto(url);
    const lade = b => s.setInputFiles('#laden', { name: 'x.html', mimeType: 'text/html', buffer: b });
    await lade(Buffer.from('<script id="daten" type="application/json">{"code":"A","werte":{},"aufbau":{}}</script>')); await s.waitForSelector('.meldung.fehler'); ok(true, N + 'Datei aus anderem Versuch abgelehnt');
    const boese = { ...vorher, schritt: 7, niveau: '<b>', stoffFehler: '<img src=x onerror=boese=1>', bau: { einfach: { kabel: [['x', '<i>']], ok: true, versuche: '<u>', fehler: ['toString'] } }, gruppe: { sicher: { versuche: '<u>' } }, tab: 5 };
    await lade(Buffer.from(`<script id="daten" type="application/json">${JSON.stringify(boese).replace(/</g, '\\u003c')}</script>`)); await s.waitForSelector('#nachweis'); ok(!(await S()).bau.einfach.ok && await s.locator('#nachweis u, #nachweis img').count() === 0, N + 'manipulierte Datei bleibt harmlos');
    await klick('#s1'); await lade(datei); await s.waitForSelector('#e-kupfer'); ok(require('util').isDeepStrictEqual((await S()).stoffe, vorher.stoffe) && (await S()).bau.probe.ok, N + 'Zwischenstand fortgesetzt');
  }
  await klick('#s4'); await baue('reihe'); const r = await hell(); await klick('#k-lampe1'); ok((await hell()).lampe2 < 0.01, N + 'Reihe: andere Lampe geht aus'); await klick('#k-lampe1');
  await klick('#a-parallel'); await baue('parallel'); const p = await hell(); ok(r.lampe1 < p.lampe1 / 2, N + 'Reihe dunkler als parallel'); await klick('#k-lampe1'); ok((await hell()).lampe2 > 0.8, N + 'Parallel: andere Lampe bleibt an'); await bild('4'); await fragen('lampen'); await klick('#weiter');
  if (niveau > 1) { ok(await s.locator('.muster').count() === 0, N + 'Schalteraufgaben ohne Vorlage'); if (touch) { for (let i = 0; i < 3; i++) await klick('#hilfe'); ok(await s.locator('.muster').count() === 1, N + 'dritte Hilfe zeigt den Schaltplan'); } }
  for (const a of ['und', 'oder']) {
    await klick('#a-' + a); await baue(a);
    for (const [i, [x, y]] of [[0, 0], [1, 0], [0, 1], [1, 1]].entries()) { for (const [n, z] of [['schalter1', x], ['schalter2', y]]) if ((await s.getAttribute('#k-' + n, 'aria-pressed') === 'true') !== !!z) await klick('#k-' + n); await s.selectOption('#w-' + i, (await hell()).lampe1 > 0.05 ? 'an' : 'aus'); }
    await klick('#pruefeTab'); ok(/Tabelle stimmt|Richtig!/.test(await text()), N + a + '-Tabelle aus Beobachtung richtig');
  }
  await bild('5'); await fragen('schalter');
  if (niveau === 3) { await klick('#a-wechsel'); await baue('wechsel'); await bild('wechsel'); await klick('#ansicht3d'); await bild('wechsel3d'); let an = (await hell()).lampe1 > 0.5, gut = true; for (const n of ['1', '2', '1', '1', '2']) { await klick('#k-wechsel' + n); const j = (await hell()).lampe1 > 0.5; gut &&= j !== an; an = j; } ok(gut, N + 'Wechselschaltung schaltet immer um'); }
  await klick('#s6'); await fragen('deuten'); await s.fill('#text', 'Die Lampe leuchtet nur im geschlossenen Kreis. <b>x</b>'); await bild('6'); await klick('#weiter');
  ok(await s.locator('.nachweis .krit .ja').count() === (niveau === 3 ? 7 : 6), N + 'Nachweis vollständig'); ok(await s.locator('.nachweis .text b').count() === 0, N + 'Text bleibt Text'); await bild('7');
  await s.reload(); await s.waitForSelector('#nachweis'); ok((await S()).bau.parallel.ok, N + 'Stand nach Neuladen erhalten');
  for (const w of touch ? [360] : [720]) { await s.setViewportSize({ width: w, height: 800 }); for (let i = 1; i <= 7; i++) { await klick('#s' + i); if (await s.evaluate(() => document.documentElement.scrollWidth > innerWidth)) ok(false, `${N}Schritt ${i} bei ${w}px zu breit`); } }
  await klick('#neufrage'); await klick('#neuja'); ok((await S()).schritt === 1 && !(await S()).bau.einfach.kabel.length, N + 'Gerät geleert');
  ok(!fehler.length, N + 'keine Browserfehler ' + fehler.join(' | ')); await k.close();
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(wurzel, q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': typ[path.extname(f)] || 'text/plain' }); r.end(d); }); }).listen(0);
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), basis = 'http://localhost:' + srv.address().port;
  const start = async () => { const s = await br.newPage(); await s.goto(basis + '/index.html'); await s.click('a[href="stromkreis.html"]'); await s.waitForSelector('#pf-sicher'); await s.goBack(); await s.click('a[href="kennlinie.html"]'); await s.waitForSelector('#vR-prop'); ok(true, 'Startseite führt zu beiden Versuchen'); };
  for (const x of await Promise.allSettled([start(), lauf(br, basis + '/stromkreis.html', 1), lauf(br, basis + '/stromkreis.html', 2), lauf(br, basis + '/stromkreis.html', 3)])) if (x.status === 'rejected') ok(false, String(x.reason.stack).slice(0, 900));
  await br.close(); srv.close();
})();
