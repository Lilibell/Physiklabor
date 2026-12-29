<script setup>
import { onMounted } from 'vue';

onMounted(async () => {
  await import('./core/physik.js');
  await import('./core/kabelweg.js');
  await import('./core/szene.js');
  await import('./core/stromkreis-physik.js');
  await import('./core/kennlinie-texte.js');
  await import('./core/stromkreis-texte.js');
  await import('./core/kennlinie.js');
  await import('./core/stromkreis.js');
  await import('./core/menue.js');
});
</script>

<template>
  <div aria-live="polite"></div>
</template>
