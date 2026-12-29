# Physiklabor

Virtuelle Physikversuche für die Gemeinschaftsschule. Web-App ohne Accounts, ohne Server und ohne fremde Dienste. Zum Starten den Ordner auf einen Webserver legen, `index.html` öffnen.

| Klasse | Versuch | Dateien |
|---|---|---|
| 7 | Stromkreise: Leiter und Isolatoren, Reihe, Parallel | `stromkreis.html` |
| 7 | Zwei Schalter: UND, ODER, Wechselschaltung | `schalter.html` |
| 9 | U-I-Kennlinie | `kennlinie.html`, `kennlinie.js` (Ablauf), `physik.js` (Berechnung, Prüfregeln), `kennlinie-texte.js` |

Gemeinsam genutzt:

- `stromkreis.js` (Ablauf), `stromkreis-physik.js` (Berechnung, Prüfregeln), `stromkreis-texte.js` (Texte, Schritte): beide Versuche für Klasse 7
- `szene.js`: 3D-Tisch mit Gerätetypen als Baukasten
- `kabelweg.js`: Kabelwege um die Geräte herum, für 3D und Schaltplan
- `style.css`, `lib/`: Gestaltung, three.js r128 (MIT), Schrift Atkinson Hyperlegible

Alle Texte liegen als Paar vor: Standardsprache und einfache Sprache.

## Tests

`node --test test/*.test.js` prüft Physik, Prüfregeln und Kabelwege. `node test/ablauf.js`, `node test/niveaus.js` und `node test/stromkreis-ablauf.js` spielen die Versuche im Browser durch (brauchen Playwright).
