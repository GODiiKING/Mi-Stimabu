<script setup>
import { game, toTitle } from '../stores/game.js';
import { UI } from '../config/assets.js';
import { PAUSE_ITEMS } from '../config/menus.js';
import ImageMenu from './ImageMenu.vue';

function pick(id) {
  if (id === 'resume') game.paused = false;
  else if (id === 'settings') game.showSettings = true;
  else if (id === 'exit') toTitle(); // progress is autosaved, Continue is on the episode screen
}
</script>

<template>
  <div class="overlay pause-overlay" @click.stop>
    <ImageMenu :image="UI.pause" :items="PAUSE_ITEMS" @pick="pick" />
  </div>
</template>
