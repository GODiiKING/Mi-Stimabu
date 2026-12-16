import { reactive, watch } from 'vue';
import { storage } from '../utils/storage.js';

const defaults = () => ({
  gameplay: {
    language: 'en',
    skipCutscene: true,     // allow the Skip button / S key
    textSpeed: 60,          // characters per second; >= 150 means instant
    autoDelay: 2,           // seconds to wait before auto-forward continues
  },
  sound: {
    master: 1, music: 0.6, ambience: 0.8, sfx: 0.8, voice: 1,
    muteAll: false, muteMusic: false, muteAmbience: false, muteSfx: false, muteVoice: false,
    ducking: true,          // lower music + ambience a little while a character speaks
  },
  controls: {
    screenShake: true,
  },
});

// Languages with supplied translations. Only English exists right now.
export const LANGUAGES = [{ id: 'en', label: 'English' }];
export const INSTANT_TEXT_SPEED = 150;

function merge(base, saved) {
  if (!saved || typeof saved !== 'object') return base;
  for (const group of Object.keys(base)) {
    if (saved[group] && typeof saved[group] === 'object') {
      for (const key of Object.keys(base[group])) {
        if (typeof saved[group][key] === typeof base[group][key]) base[group][key] = saved[group][key];
      }
    }
  }
  return base;
}

export const settings = reactive(merge(defaults(), storage.get('settings')));

watch(settings, () => storage.set('settings', JSON.parse(JSON.stringify(settings))), { deep: true });

export function resetSettings() {
  const d = defaults();
  for (const g of Object.keys(d)) Object.assign(settings[g], d[g]);
}
