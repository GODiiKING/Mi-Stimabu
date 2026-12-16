<script setup>
import { onBeforeUnmount, onMounted } from 'vue';
import { game } from '../stores/game.js';
import { UI } from '../config/assets.js';
import { TITLE_ITEMS } from '../config/menus.js';
import ImageMenu from './ImageMenu.vue';

const start = () => (game.screen = 'select');
const onKey = (e) => { if (!game.showSettings && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start(); } };
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <div class="title">
    <ImageMenu :image="UI.title" :items="TITLE_ITEMS" @pick="start" />
    <!-- Only shown if title.png is missing -->
    <button v-if="!UI.title" class="menu-btn big fallback-start" @click="start">Start Game</button>
  </div>
</template>
