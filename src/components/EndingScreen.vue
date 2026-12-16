<script setup>
import { game, newGame, toSelect } from '../stores/game.js';
import { ENDING_TITLES, TOTAL_ENDINGS } from '../story/index.js';
</script>

<template>
  <div class="ending">
    <div class="panel ending-panel">
      <p class="kicker">Ending {{ game.endingNumber }} of {{ TOTAL_ENDINGS }}</p>
      <h1>{{ ENDING_TITLES[game.endingNumber] }}</h1>
      <ul class="ending-list">
        <li v-for="n in TOTAL_ENDINGS" :key="n" :class="{ got: game.endingsSeen.includes(n) }">
          Ending {{ n }} — {{ game.endingsSeen.includes(n) ? ENDING_TITLES[n] : '???' }}
        </li>
      </ul>
      <div class="row">
        <button class="menu-btn" @click="newGame">Play Again</button>
        <button class="menu-btn" @click="toSelect">Episode Menu</button>
      </div>
    </div>
  </div>
</template>
