<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { CHARACTERS, SPEAKER_IDS } from '../config/characters.js';
import { INSTANT_TEXT_SPEED } from '../stores/settings.js';

const props = defineProps({ node: Object, speed: Number, instant: Boolean });
const emit = defineEmits(['done']);

const total = props.node.text.length;
const shown = ref(0);
const done = ref(false);
let raf = 0;
let startTime = 0;

const isSay = computed(() => props.node.type === 'say');
const color = computed(() => CHARACTERS[SPEAKER_IDS[props.node.speaker]]?.color || '#ddd');
const visible = computed(() => props.node.text.slice(0, shown.value));
const hidden = computed(() => props.node.text.slice(shown.value));

function finish() {
  cancelAnimationFrame(raf);
  shown.value = total;
  if (!done.value) { done.value = true; emit('done'); }
}
function tick(t) {
  if (!startTime) startTime = t;
  const n = Math.floor(((t - startTime) / 1000) * props.speed);
  if (n >= total) return finish();
  shown.value = n;
  raf = requestAnimationFrame(tick);
}
onMounted(() => {
  if (props.instant || props.speed >= INSTANT_TEXT_SPEED) finish();
  else raf = requestAnimationFrame(tick);
});
onBeforeUnmount(() => cancelAnimationFrame(raf));
defineExpose({ finish, isDone: () => done.value });
</script>

<template>
  <div class="dialogue" :class="{ narration: !isSay, direction: node.style === 'direction' }">
    <div v-if="isSay" class="nameplate" :style="{ '--c': color }">{{ node.speaker }}</div>
    <p class="dialogue-text">
      <span>{{ visible }}</span><span class="ghost">{{ hidden }}</span>
    </p>
    <span v-if="done" class="next-arrow">▼</span>
  </div>
</template>
