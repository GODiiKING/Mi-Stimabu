<script setup>
import { watch } from 'vue';
import { game } from './stores/game.js';
import { audioState, setMusic } from './engine/audio.js';
import { MENU_MUSIC } from './config/menus.js';
import TitleScreen from './components/TitleScreen.vue';
import SelectScreen from './components/SelectScreen.vue';
import GameScreen from './components/GameScreen.vue';
import EndingScreen from './components/EndingScreen.vue';
import SettingsPanel from './components/SettingsPanel.vue';

// Menu music plays only on the episode-select screen (first click has happened by then).
watch(() => game.screen, (s) => { if (s === 'select') setMusic(MENU_MUSIC); }, { immediate: true });
</script>

<template>
  <div class="viewport">
    <div class="stage">
      <TitleScreen v-if="game.screen === 'title'" />
      <SelectScreen v-else-if="game.screen === 'select'" />
      <GameScreen v-else-if="game.screen === 'play'" />
      <EndingScreen v-else-if="game.screen === 'ending'" />
      <div v-if="audioState.blocked" class="audio-banner">Click anywhere to enable sound</div>
      <SettingsPanel v-if="game.showSettings" @close="game.showSettings = false" />
    </div>
  </div>
</template>
