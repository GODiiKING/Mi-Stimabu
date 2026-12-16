<script setup>
import { DEBUG_HOTSPOTS } from '../config/menus.js';

defineProps({ image: String, items: Array });
const emit = defineEmits(['pick']);

// rect is in 1920x1080 pixels -> percentages of the stage
const style = (r) => ({
  left: (r[0] / 19.2) + '%', top: (r[1] / 10.8) + '%',
  width: (r[2] / 19.2) + '%', height: (r[3] / 10.8) + '%',
});
const pick = (item) => { if (!item.disabled) emit('pick', item.id); };
</script>

<template>
  <div class="image-menu">
    <img v-if="image" class="menu-art" :src="image" alt="" draggable="false" />
    <!-- Real buttons placed over the buttons painted in the artwork -->
    <button
      v-for="item in items"
      :key="item.id"
      class="hotspot"
      :class="{ disabled: item.disabled, debug: DEBUG_HOTSPOTS }"
      :style="style(item.rect)"
      :aria-label="item.label"
      :aria-disabled="item.disabled ? 'true' : undefined"
      :title="item.title"
      @click.stop="pick(item)"
    ></button>
  </div>
</template>
