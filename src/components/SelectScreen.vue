<script setup>
import { onBeforeUnmount, onMounted } from 'vue';
import { continueGame, game, newGame, toTitle } from '../stores/game.js';
import { UI } from '../config/assets.js';
import { SELECT_ITEMS } from '../config/menus.js';
import { TOTAL_ENDINGS } from '../story/index.js';
import ImageMenu from './ImageMenu.vue';

function pick(id) {
  if (id === 'episode1') newGame();
  else if (id === 'settings') game.showSettings = true;
}
const onKey = (e) => {
  if (game.showSettings) return;
  if (e.key === 'Escape') toTitle();
  else if (e.key === '1') newGame();
};
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <div class="title">
    <ImageMenu :image="UI.select" :items="SELECT_ITEMS" @pick="pick" />
    <div class="select-extras">
      <button v-if="game.hasSave" class="link-btn" @click="continueGame">Continue saved game</button>
      <span class="endings-count">Endings found: {{ game.endingsSeen.length }} / {{ TOTAL_ENDINGS }}</span>
    </div>
  </div>
</template>
