# Physiklabor – Prototyp U-I-Kennlinie (Klasse 9)

Vue 3/Vite-Web-App ohne Accounts und ohne fremde Dienste. Die App läuft vollständig im Browser.

```bash
npm install
npm run dev
npm run build
```

| Ordner | Inhalt |
|---|---|
| `src/core/` | Schaltungsberechnung, Kabelwege, Texte und 3D-Szene |
| `src/legacy/` | Bestehende Ablauflogik, bis sie schrittweise in Vue-Komponenten verschoben wird |
| `src/assets/` | Styles und lokale Schriftdateien werden über Vite gebündelt |
| `public/lib/` | three.js r128 (MIT) und Atkinson Hyperlegible |
| `test/` | Physik-, Kabelweg- und Browsertests |

Tests: `npm test`, `npm run test:e2e` und `node test/niveaus.js` (brauchen Playwright).
