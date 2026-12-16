<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { INSTANT_TEXT_SPEED, LANGUAGES, resetSettings, settings } from '../stores/settings.js';
import { isFullscreen, toggleFullscreen } from '../utils/fullscreen.js';
import { audioReport, audioState, testSound } from '../engine/audio.js';
import { audioReferences } from '../config/audio.js';
import { STORY } from '../story/index.js';
import { SCENES } from '../config/scenes.js';
import { MENU_MUSIC } from '../config/menus.js';

defineEmits(['close']);

const tab = ref('gameplay');
const tabs = [
  { id: 'gameplay', label: 'Gameplay' },
  { id: 'sound', label: 'Sound' },
  { id: 'controls', label: 'Controls' },
  { id: 'video', label: 'Video' },
];

// Fullscreen is controlled by the browser, so the toggle mirrors its real state.
const full = ref(isFullscreen());
const syncFull = () => (full.value = isFullscreen());
onMounted(() => document.addEventListener('fullscreenchange', syncFull));
onBeforeUnmount(() => document.removeEventListener('fullscreenchange', syncFull));

const refs = audioReferences(STORY, SCENES);
if (MENU_MUSIC) refs.music.add(MENU_MUSIC);
const report = audioReport(refs);
const missingAll = [
  ...report.missingMusic.map((id) => `music/${id}`),
  ...report.missingAmbience.map((id) => `ambience/${id}`),
  ...report.missingSfx.map((id) => `sfx/${id}`),
];
const testResult = ref('');
async function test(kind) { testResult.value = 'Trying...'; testResult.value = await testSound(kind); }

const pct = (v) => Math.round(v * 100) + '%';
const speedLabel = (v) => (v >= INSTANT_TEXT_SPEED ? 'Instant' : v + ' chars/sec');
</script>

<template>
  <div class="overlay settings-overlay" @click.stop>
    <div class="panel settings-panel">
      <h2>Settings</h2>
      <div class="tabs">
        <button v-for="t in tabs" :key="t.id" :class="{ active: tab === t.id }" @click="tab = t.id">{{ t.label }}</button>
      </div>

      <div v-if="tab === 'gameplay'" class="tab-body">
        <label class="row-field">
          <span>Language</span>
          <select v-model="settings.gameplay.language">
            <option v-for="l in LANGUAGES" :key="l.id" :value="l.id">{{ l.label }}</option>
          </select>
        </label>
        <p class="hint">Only English is available. More languages will appear here once translations are supplied.</p>
        <label class="row-field check">
          <span>Skip cutscene (enables the Skip button)</span>
          <input type="checkbox" v-model="settings.gameplay.skipCutscene" />
        </label>
        <label class="row-field">
          <span>Text speed <em>{{ speedLabel(settings.gameplay.textSpeed) }}</em></span>
          <input type="range" min="10" :max="INSTANT_TEXT_SPEED" step="5" v-model.number="settings.gameplay.textSpeed" />
        </label>
        <label class="row-field">
          <span>Auto-forward time <em>{{ settings.gameplay.autoDelay.toFixed(1) }} s</em></span>
          <input type="range" min="0.5" max="6" step="0.5" v-model.number="settings.gameplay.autoDelay" />
        </label>
      </div>

      <div v-if="tab === 'sound'" class="tab-body">
        <label class="row-field">
          <span>Overall volume <em>{{ pct(settings.sound.master) }}</em></span>
          <input type="range" min="0" max="1" step="0.05" v-model.number="settings.sound.master" />
        </label>
        <label class="row-field">
          <span>Background music <em>{{ pct(settings.sound.music) }}</em></span>
          <input type="range" min="0" max="1" step="0.05" v-model.number="settings.sound.music" />
        </label>
        <label class="row-field">
          <span>Environmental ambience <em>{{ pct(settings.sound.ambience) }}</em></span>
          <input type="range" min="0" max="1" step="0.05" v-model.number="settings.sound.ambience" />
        </label>
        <label class="row-field">
          <span>Sound effects <em>{{ pct(settings.sound.sfx) }}</em></span>
          <input type="range" min="0" max="1" step="0.05" v-model.number="settings.sound.sfx" />
        </label>
        <label class="row-field">
          <span>Character voices <em>{{ pct(settings.sound.voice) }}</em></span>
          <input type="range" min="0" max="1" step="0.05" v-model.number="settings.sound.voice" />
        </label>
        <div class="mute-grid">
          <label class="row-field check"><span>Mute all</span><input type="checkbox" v-model="settings.sound.muteAll" /></label>
          <label class="row-field check"><span>Mute music</span><input type="checkbox" v-model="settings.sound.muteMusic" /></label>
          <label class="row-field check"><span>Mute ambience</span><input type="checkbox" v-model="settings.sound.muteAmbience" /></label>
          <label class="row-field check"><span>Mute sound effects</span><input type="checkbox" v-model="settings.sound.muteSfx" /></label>
          <label class="row-field check"><span>Mute voices</span><input type="checkbox" v-model="settings.sound.muteVoice" /></label>
        </div>
        <label class="row-field check">
          <span>Lower music &amp; ambience while characters speak</span>
          <input type="checkbox" v-model="settings.sound.ducking" />
        </label>
        <div class="audio-check">
          <strong>Audio check</strong>
          <span>
            Voice files: {{ report.voiceFiles }} · Music tracks: {{ report.musicTracks }} ·
            Ambience loops: {{ report.ambienceTracks }} · Sound effects: {{ report.sfxFiles }} · MP3 support: {{ report.mp3 }}
          </span>
          <span v-if="missingAll.length" class="hint">Not installed yet (silent until added): {{ missingAll.join(', ') }}</span>
          <span v-if="audioState.lastError" class="err">Last problem: {{ audioState.lastError }}</span>
          <div class="row">
            <button class="menu-btn small" @click="test('music')">Test music</button>
            <button class="menu-btn small" @click="test('ambience')">Test ambience</button>
            <button class="menu-btn small" @click="test('sfx')">Test effects</button>
            <button class="menu-btn small" @click="test('voice')">Test voice</button>
          </div>
          <span v-if="testResult">{{ testResult }}</span>
        </div>
      </div>

      <div v-if="tab === 'controls'" class="tab-body">
        <label class="row-field check">
          <span>Screen shake</span>
          <input type="checkbox" v-model="settings.controls.screenShake" />
        </label>
        <p class="hint">
          Keys: Space / Enter / → advance · 1–4 choose · A auto · S skip · F fullscreen · Esc menu
        </p>
      </div>

      <div v-if="tab === 'video'" class="tab-body">
        <label class="row-field check">
          <span>Fullscreen</span>
          <input type="checkbox" :checked="full" @change="toggleFullscreen($event.target.checked)" />
        </label>
        <p class="hint">Browsers only allow fullscreen after a click, so this is not remembered between visits.</p>
      </div>

      <div class="row">
        <button class="menu-btn small" @click="resetSettings">Reset to defaults</button>
        <button class="menu-btn small" @click="$emit('close')">Close</button>
      </div>
    </div>
  </div>
</template>
