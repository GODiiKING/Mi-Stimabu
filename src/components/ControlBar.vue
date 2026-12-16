<script setup>
defineProps({ auto: Boolean, skipping: Boolean, skipEnabled: Boolean, canRewind: Boolean });
defineEmits(['rewind', 'auto', 'pause', 'skip', 'forward']);
</script>

<template>
  <!-- mousedown.prevent keeps keyboard focus off the buttons so Space keeps advancing the story -->
  <div class="controlbar" @click.stop>
    <button class="cbtn" :disabled="!canRewind" title="Back one line (Backspace / ←)" @mousedown.prevent @click="$emit('rewind')">Rewind</button>
    <button class="cbtn" :class="{ on: auto }" title="Auto-forward (A)" @mousedown.prevent @click="$emit('auto')">Auto</button>
    <button class="cbtn" title="Pause menu (Esc)" @mousedown.prevent @click="$emit('pause')">Pause</button>
    <button class="cbtn" :class="{ on: skipping }" :disabled="!skipEnabled" title="Skip (S)" @mousedown.prevent @click="$emit('skip')">Skip</button>
    <button class="cbtn" title="Next line (Space)" @mousedown.prevent @click="$emit('forward')">Forward</button>
  </div>
</template>
