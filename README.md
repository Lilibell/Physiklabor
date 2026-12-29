# Physiklabor – Prototyp U-I-Kennlinie (Klasse 9)

Web-App ohne Accounts, ohne Server und ohne fremde Dienste. Zum Starten den Ordner auf einen Webserver legen, `index.html` öffnen.

| Datei | Inhalt |
|---|---|
| `physik.js` | Schaltungsberechnung und alle Prüfregeln, ohne Darstellung |
| `kabelweg.js` | Kabelwege um die Geräte herum (3D und Schaltplan) |
| `szene.js` | 3D-Tisch |
| `texte.js` | Texte in Standard- und einfacher Sprache, Hilfen, Rückmeldungen, Fragen |
| `app.js` | Ablauf der sechs Schritte, Schaltplan, Diagramm, Nachweis |
| `lib/` | three.js r128 (MIT) und Atkinson Hyperlegible, lokal abgelegt |

Tests: `node --test test/*.test.js` und `node test/ablauf.js` und `node test/niveaus.js` (brauchen Playwright).
