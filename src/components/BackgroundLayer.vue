<script setup>
import { computed } from 'vue';
import { BACKGROUNDS } from '../config/assets.js';

const props = defineProps({ name: String });
const url = computed(() => (props.name ? BACKGROUNDS[props.name] : null));
</script>

<template>
  <div class="bg-layer">
    <Transition name="bg">
      <img v-if="url" :key="name" class="bg-img" :src="url" alt="" draggable="false" />
      <!-- Fallback when an image file is missing -->
      <div v-else :key="'missing-' + name" class="bg-missing">
        <span v-if="name">Missing background: {{ name }}</span>
      </div>
    </Transition>
  </div>
</template>
