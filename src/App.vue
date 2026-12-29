<script setup>
import { onMounted } from 'vue';
import './core/physik.js';
import './core/kabelweg.js';
import './core/texte.js';
import './core/szene.js';

onMounted(async () => {
  await import('./legacy/app.js');
});
</script>

<template>
  <header>
    <div class="kopf">
      <h1>U-I-Kennlinie</h1>
      <p id="frage"></p>
      <div class="optionen">
        <label for="niveau">Niveau
          <select id="niveau">
            <option value="1">Kreis – geführt</option>
            <option value="2">Dreieck – teilweise geführt</option>
            <option value="3">Quadrat – offen</option>
          </select>
        </label>
        <label class="schalter"><input type="checkbox" id="einfach">Einfache Sprache</label>
        <label class="schalter"><input type="checkbox" id="digital">Digitalanzeige</label>
        <button id="vorlesen" type="button">Vorlesen</button>
        <button id="glossarKnopf" type="button" aria-expanded="false" aria-controls="glossar">Wörter</button>
      </div>
    </div>
  </header>
  <nav aria-label="Versuchsschritte"><ol id="schritte"></ol></nav>
  <section id="glossar" hidden aria-label="Wörterliste"></section>
  <main id="main">
    <section id="bild" aria-label="Versuchstisch">
      <div id="tisch">
        <div class="leiste">
          <div class="umschalter" role="group" aria-label="Ansicht">
            <button id="ansicht3d" type="button">3D-Ansicht</button>
            <button id="ansicht2d" type="button">Schaltplan</button>
          </div>
          <div id="blick" class="umschalter" role="group" aria-label="Blickrichtung">
            <button id="bSchraeg" type="button">Schräg</button>
            <button id="bOben" type="button">Oben</button>
            <button id="bVorn" type="button">Vorn</button>
            <button id="bPlus" type="button" aria-label="Näher heran">+</button>
            <button id="bMinus" type="button" aria-label="Weiter weg">−</button>
          </div>
        </div>
        <canvas id="c3d" aria-label="3D-Ansicht des Aufbaus"></canvas>
        <div id="plan" hidden></div>
        <p id="status" role="status"></p>
        <div id="kasten"></div>
      </div>
      <div id="diagramm" hidden></div>
    </section>
    <section id="panel" aria-live="off"></section>
  </main>
  <footer>
    <p>Prototyp. Alles bleibt in diesem Browser gespeichert. Es werden keine Daten an eine Schule oder Lehrkraft übertragen.</p>
  </footer>
</template>
