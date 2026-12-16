<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { advance, choose, engine, game, rewind } from '../stores/game.js';
import { STORY } from '../story/index.js';
import { SCENES } from '../config/scenes.js';
import { settings } from '../stores/settings.js';
import {
  audioState, pauseAudio, playSfx, playVoice, preloadSfx, preloadVoice, resumeAudio,
  setAmbience, setMusic, stopSfx, stopVoice,
} from '../engine/audio.js';
import { toggleFullscreen } from '../utils/fullscreen.js';
import BackgroundLayer from './BackgroundLayer.vue';
import SpriteLayer from './SpriteLayer.vue';
import DialogueBox from './DialogueBox.vue';
import ChoiceList from './ChoiceList.vue';
import PauseMenu from './PauseMenu.vue';
import ControlBar from './ControlBar.vue';

const dialogue = ref(null);
const typingDone = ref(false);
const auto = ref(false);
const skipping = ref(false);
const shaking = ref(false);

const node = computed(() => game.node);
const isText = computed(() => !!node.value && ['say', 'narration'].includes(node.value.type));
const options = computed(() => engine.options(node.value));
// While a choice is showing, the last line stays on the bar (as in the design mock-ups).
const textNode = computed(() => (isText.value ? node.value : STORY[game.state.lastTextId] || null));

// Saves made before ambience existed have no `ambience` in their scene: fall back to the scene preset.
function sceneAmbience() {
  const s = game.state.scene;
  return 'ambience' in s ? s.ambience : SCENES[s.id]?.ambience ?? null;
}

// ---- react to every new node: music, ambience, sound effects, voice, shake ----
let lastSceneId = null;
watch(
  () => game.node?.id,
  () => {
    const n = game.node;
    if (!n) return;
    typingDone.value = false;
    // music + ambience follow the scene; the same track never restarts
    setMusic(game.state.scene.music, SCENES[game.state.scene.id]?.musicGain ?? 1);
    setAmbience(sceneAmbience());
    // one-shot effects belong to moving forward through the story: not when rewinding,
    // loading a save or fast-skipping, and never twice because of a re-render (this watch
    // only fires when the node id changes)
    const sceneChanged = lastSceneId !== null && game.state.scene.id !== lastSceneId;
    lastSceneId = game.state.scene.id;
    if (game.lastMove === 'rewind') stopSfx();
    else if (sceneChanged) stopSfx(null, 400); // a new location: effects still ringing from the last one fade out
    if (n.sfxStop) stopSfx(n.sfxStop);
    if (n.sfx && !skipping.value && (game.lastMove === 'forward' || game.lastMove === 'start')) playSfx(n.sfx);
    if (n.type === 'say' && !skipping.value) playVoice(n.voice); // narration is never voiced
    else stopVoice();
    preloadVoice(STORY[n.next]?.voice); // warm up the next recording
    preloadSfx(STORY[n.next]?.sfx);
    if (n.shake && settings.controls.screenShake) {
      shaking.value = false;
      nextTick(() => {
        shaking.value = true;
        setTimeout(() => (shaking.value = false), 600);
      });
    }
  },
  { immediate: true },
);

// ---- click / keyboard progression ----
function next() {
  if (game.paused || !isText.value) return;
  if (dialogue.value && !dialogue.value.isDone()) { dialogue.value.finish(); return; }
  advance();
}

function togglePause() {
  game.paused = !game.paused;
}
watch(() => game.paused, (p) => (p ? pauseAudio() : resumeAudio()));

function onKey(e) {
  if (game.showSettings) return;
  if (e.key === 'Escape') { togglePause(); return; }
  if (game.paused) return;
  const onControl = e.target.closest && e.target.closest('button,input,select');
  if (['Enter', ' ', 'ArrowRight'].includes(e.key)) {
    if (onControl) return;
    e.preventDefault();
    next();
  } else if (e.key === 'Backspace' || e.key === 'ArrowLeft') {
    e.preventDefault();
    rewind();
  } else if (e.key >= '1' && e.key <= '9') {
    const i = Number(e.key) - 1;
    if (i < options.value.length) choose(i);
  } else if (e.key === 'a' || e.key === 'A') auto.value = !auto.value;
  else if (e.key === 's' || e.key === 'S') toggleSkip();
  else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
}
onMounted(() => window.addEventListener('keydown', onKey));

// ---- auto-forward: waits for text, then the voice line, then the delay ----
let autoTimer = null;
watch(
  [typingDone, () => audioState.voicePlaying, auto, () => game.node?.id, () => game.paused],
  () => {
    clearTimeout(autoTimer);
    if (!auto.value || game.paused || !isText.value || !typingDone.value || audioState.voicePlaying) return;
    autoTimer = setTimeout(advance, settings.gameplay.autoDelay * 1000);
  },
);

// ---- skip: fast-forwards until the next choice or ending ----
let skipTimer = null;
function toggleSkip() {
  if (!settings.gameplay.skipCutscene) return;
  skipping.value = !skipping.value;
}
watch(skipping, (on) => {
  clearInterval(skipTimer);
  if (!on) return;
  auto.value = false;
  stopVoice();
  stopSfx();
  skipTimer = setInterval(() => {
    if (game.paused) return;
    if (!isText.value) { skipping.value = false; return; }
    advance();
  }, 70);
});
watch(() => settings.gameplay.skipCutscene, (v) => { if (!v) skipping.value = false; });

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey);
  clearTimeout(autoTimer);
  clearInterval(skipTimer);
  setAmbience(null); // leaving the story (ending screen, menu): the environment fades out
});
</script>

<template>
  <div class="game" :class="{ shake: shaking }" @click="next">
    <BackgroundLayer :name="game.state.scene.bg" />
    <SpriteLayer :stage="game.state.stage" :speaking="game.state.speaking" />

    <ChoiceList v-if="options.length" :options="options" @choose="choose" />

    <div class="dialogue-bar">
      <DialogueBox
        v-if="textNode"
        :key="textNode.id"
        ref="dialogue"
        :node="textNode"
        :speed="settings.gameplay.textSpeed"
        :instant="skipping || !isText"
        @done="typingDone = true"
      />
      <div v-else class="dialogue"></div>
      <ControlBar
        :auto="auto"
        :skipping="skipping"
        :skip-enabled="settings.gameplay.skipCutscene"
        :can-rewind="game.canRewind"
        @rewind="rewind"
        @auto="auto = !auto"
        @pause="togglePause"
        @skip="toggleSkip"
        @forward="next"
      />
    </div>

    <PauseMenu v-if="game.paused" />
  </div>
</template>
