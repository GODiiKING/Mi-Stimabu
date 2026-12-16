<script setup>
import { computed } from 'vue';
import { CHARACTERS, SHOW_SPRITE_PLACEHOLDERS, SLOT_ORDER, GROUP_SPACING } from '../config/characters.js';
import { spriteUrl } from '../config/assets.js';

const props = defineProps({ stage: Array, speaking: String });

// Characters on stage stand together, centred, in their preferred left-to-right order.
const leftFor = computed(() => {
  const ordered = [...props.stage].sort((a, b) => SLOT_ORDER.indexOf(a.pos) - SLOT_ORDER.indexOf(b.pos));
  const map = {};
  ordered.forEach((s, i) => { map[s.char] = 50 + (i - (ordered.length - 1) / 2) * GROUP_SPACING; });
  return map;
});

const def = (id) => CHARACTERS[id] || { name: id, color: '#aaa' };
</script>

<template>
  <div class="sprite-layer">
    <TransitionGroup name="sprite">
      <template v-for="s in stage" :key="s.char">
        <div
          v-if="spriteUrl(s.char, s.expr) || SHOW_SPRITE_PLACEHOLDERS"
          class="sprite"
          :class="{ dim: speaking && speaking !== s.char }"
          :style="{ left: leftFor[s.char] + '%' }"
        >
          <img v-if="spriteUrl(s.char, s.expr)" :src="spriteUrl(s.char, s.expr)" :alt="def(s.char).name" draggable="false" />
          <!-- Placeholder shown until real transparent PNG sprites are added -->
          <div v-else class="sprite-placeholder" :style="{ '--c': def(s.char).color }">
            <div class="ph-head"></div>
            <div class="ph-body"></div>
            <div class="ph-label">{{ def(s.char).name }}<small>sprite placeholder</small></div>
          </div>
        </div>
      </template>
    </TransitionGroup>
  </div>
</template>
