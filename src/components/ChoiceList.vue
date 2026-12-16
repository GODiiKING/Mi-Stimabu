<script setup>
defineProps({ options: Array });
defineEmits(['choose']);
</script>

<template>
  <div class="choices" @click.stop>
    <button v-for="(o, i) in options" :key="o.label" class="choice-btn" @click="$emit('choose', i)">
      <span class="choice-num">{{ i + 1 }}</span>{{ o.label }}
    </button>
  </div>
</template>
