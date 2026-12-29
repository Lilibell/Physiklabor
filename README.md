# Physiklabor

Virtuelle Physikversuche für die Gemeinschaftsschule. Web-App ohne Accounts, ohne Server und ohne fremde Dienste. Zum Starten den Ordner auf einen Webserver legen, `index.html` öffnen.

| Klasse | Versuch | Direkter Link | Dateien |
|---|---|---|---|
| 7 | Stromkreise: Leiter und Isolatoren, Reihe, Parallel | `index.html#stromkreis` | `stromkreis*.js` |
| 7 | Zwei Schalter: UND, ODER, Wechselschaltung | `index.html#schalter` | `stromkreis*.js` |
| 9 | U-I-Kennlinie | `index.html#kennlinie` | `kennlinie*.js`, `physik.js` |

- `menue.js`: Startmenü nach Klassenstufen, Seitengerüst, Wechsel zwischen den Versuchen. Neue Versuche kommen dort in die Liste `VERSUCHE`.
- `…-physik.js` / `physik.js`: Berechnung und Prüfregeln, `…-texte.js`: Texte, übrige: Ablauf
- `szene.js`: 3D-Tisch mit Gerätetypen als Baukasten
- `kabelweg.js`: Kabelwege um die Geräte herum, für 3D und Schaltplan
- `style.css`, `lib/`: Gestaltung, three.js r128 (MIT), Schrift Atkinson Hyperlegible

Alle Texte liegen als Paar vor: Standardsprache und einfache Sprache.

## Tests

`node --test test/*.test.js` prüft Physik, Prüfregeln und Kabelwege. `node test/menue.js`, `node test/ablauf.js`, `node test/niveaus.js` und `node test/stromkreis-ablauf.js` spielen die Versuche im Browser durch (brauchen Playwright).
