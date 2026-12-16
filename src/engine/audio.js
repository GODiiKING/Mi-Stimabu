// Audio manager with four independent categories:
//   music    : background soundtrack, one looped track at a time (per scene)
//   ambience : environment loop, one at a time (per scene), crossfaded into itself so the loop has no gap
//   sfx      : one-shot effects triggered by story events; several may overlap
//   voice    : character dialogue recordings, one line at a time
// Each category has its own volume and mute; the overall volume and "Mute all" apply to all four.
// Missing files are ignored silently, so the game runs fine with no recordings.
import { reactive, watch } from 'vue';
import { AMBIENCE, MUSIC, SFX, VOICE } from '../config/assets.js';
import { AUDIO_TUNING as T, MUSIC_TRACK_GAIN, SFX_INFO, sfxList } from '../config/audio.js';
import { settings } from '../stores/settings.js';

// blocked   : the browser refused to start sound until the player clicks/presses a key
// lastError : most recent audio problem, shown in Settings > Sound > Audio check
// music / ambience : ids currently playing
export const audioState = reactive({ voicePlaying: false, blocked: false, lastError: '', music: null, ambience: null });

const live = new Set();     // every element in use, so a volume change reaches all of them at once
const pending = new Set();  // playback the browser blocked; retried on the next click / key press
const failed = new Set();   // files that could not be loaded or decoded
const missing = new Set();  // ids the story asked for that have no file
let gamePaused = false;

// ------------------------------------------------------------------ volume
function levels() {
  const s = settings.sound;
  const master = s.muteAll ? 0 : s.master;
  return {
    music: s.muteMusic ? 0 : master * s.music,
    ambience: s.muteAmbience ? 0 : master * s.ambience,
    sfx: s.muteSfx ? 0 : master * s.sfx,
    voice: s.muteVoice ? 0 : master * s.voice,
  };
}

// Ducking: while a character speaks, music and ambience dip a little (Settings > Sound).
let duckAmount = 0; // 0 = normal, 1 = fully ducked
let duckGoal = 0;
const duckAnim = { v: 0 };
let unduckTimer = null;

function duckFactor(kind) {
  if (!settings.sound.ducking || (kind !== 'music' && kind !== 'ambience')) return 1;
  return 1 - duckAmount * (1 - T.duck[kind]);
}

function setVol(el, lv = levels()) {
  if (!el || el._released) return;
  const owner = el._owner ? el._owner.fade : 1;
  const v = lv[el._kind] * duckFactor(el._kind) * el._fade * el._xf * el._gain * owner;
  el.volume = Math.min(1, Math.max(0, v));
}

export function applyVolumes() {
  const lv = levels();
  for (const el of live) setVol(el, lv);
}

watch(() => settings.sound, applyVolumes, { deep: true });

function setDuck(on) {
  clearTimeout(unduckTimer);
  if (on) { duckTo(1, T.duckAttackMs); return; }
  // short gaps between two voice lines keep the duck, so the music does not pump
  unduckTimer = setTimeout(() => duckTo(0, T.duckReleaseMs), T.duckHoldMs);
}

function duckTo(goal, ms) {
  if (goal === duckGoal) return; // already there or heading there: never re-trigger
  duckGoal = goal;
  duckAnim.v = duckAmount;
  animate(duckAnim, 'v', goal, ms, () => { duckAmount = duckAnim.v; applyVolumes(); });
}

// ------------------------------------------------------------------ small helpers
// Time-based animation of obj[key]; robust to throttled timers. Cancels any earlier animation of the same key.
function animate(obj, key, target, ms, onStep, done) {
  obj._anim = obj._anim || {};
  clearInterval(obj._anim[key]);
  const start = obj[key];
  if (!(ms > 0) || start === target) {
    obj[key] = target;
    onStep && onStep();
    done && done();
    return;
  }
  const t0 = performance.now();
  obj._anim[key] = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    obj[key] = start + (target - start) * k;
    onStep && onStep();
    if (k >= 1) {
      clearInterval(obj._anim[key]);
      obj._anim[key] = null;
      done && done();
    }
  }, 30);
}

function stopAnims(obj) {
  if (!obj || !obj._anim) return;
  for (const id of Object.values(obj._anim)) clearInterval(id);
  obj._anim = {};
}

const fileOf = (url) => decodeURIComponent(String(url || '').split('/').pop().split('?')[0]);

/** Prepare an Audio element for one category and start tracking it. */
function adopt(el, kind, gain = 1) {
  el._kind = kind;
  el._gain = gain;
  el._fade = 1;
  el._xf = 1;
  el._released = false;
  el.addEventListener('error', () => {
    if (el._released) return;
    const code = el.error ? el.error.code : '?';
    failed.add(fileOf(el.src));
    audioState.lastError = `${kind} file could not be loaded/decoded (media error ${code}): ${fileOf(el.src)}`;
    console.warn('[audio]', audioState.lastError);
    if (el === voice) { audioState.voicePlaying = false; setDuck(false); }
    if (kind === 'sfx') release(el);
  });
  live.add(el);
  setVol(el);
  return el;
}

const makeEl = (url, kind, gain) => adopt(new Audio(url), kind, gain);

/** Stop an element for good and free it. Safe to call twice. */
function release(el) {
  if (!el || el._released) return;
  el._released = true;
  stopAnims(el);
  el.onended = null;
  try {
    el.pause();
    el.removeAttribute('src');
    el.load();
  } catch { /* ignore */ }
  live.delete(el);
  pending.delete(el);
  sfxLive.delete(el);
}

function play(el) {
  if (!el || el._released) return;
  if (gamePaused && !el._test) { el._pausedByGame = true; return; } // starts when the game resumes
  const p = el.play();
  if (!p || !p.catch) return;
  p.catch((err) => {
    if (el._released) return;
    const name = err && err.name;
    if (name === 'AbortError') return; // play() interrupted by pause(): harmless, resume replays it
    if (name === 'NotAllowedError') {
      audioState.blocked = true;
      if (el._kind === 'sfx') release(el); // an effect belongs to its moment: never play it late
      else pending.add(el);
    } else {
      audioState.lastError = `${el._kind}: ${name ? name + ' - ' + err.message : err}`;
      console.warn('[audio]', audioState.lastError);
    }
    if (el === voice) { audioState.voicePlaying = false; setDuck(false); }
  });
}

function unlock() {
  audioState.blocked = false;
  for (const el of [...pending]) {
    pending.delete(el);
    if (el._released) continue;
    if (el === voice) { audioState.voicePlaying = true; setDuck(true); }
    play(el);
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

// ------------------------------------------------------------------ music
let music = null;
let musicId = null;
let musicTimer = null;

/** Start (or keep) the background track. Pass null to stop music. sceneGain: optional per-scene level (0..1). */
export function setMusic(trackId, sceneGain = 1) {
  trackId = trackId || null;
  const gain = trackId ? (MUSIC_TRACK_GAIN[trackId] ?? 1) * sceneGain : 1;
  if (trackId === musicId) {
    // same track continues without restarting; only its level may glide to the new scene's level
    if (music && Math.abs(music._gain - gain) > 0.001) animate(music, '_gain', gain, T.musicFadeInMs, () => setVol(music));
    return;
  }
  musicId = trackId;
  clearTimeout(musicTimer);
  if (music) {
    const old = music;
    music = null;
    animate(old, '_fade', 0, old._fade < 0.25 ? 60 : T.musicFadeOutMs, () => setVol(old), () => release(old));
  }
  audioState.music = null;
  if (!trackId) return;
  const url = MUSIC[trackId];
  if (!url) { missing.add(`music/${trackId}`); return; } // no file yet: silence, no error
  musicTimer = setTimeout(() => {
    musicTimer = null;
    const el = makeEl(url, 'music', gain);
    el.loop = true;
    el._fade = 0;
    setVol(el);
    music = el;
    audioState.music = trackId;
    play(el);
    animate(el, '_fade', 1, T.musicFadeInMs, () => setVol(el));
  }, T.switchDelayMs);
}

// ------------------------------------------------------------------ ambience
// Two elements take turns: shortly before one reaches its end, the other starts from the
// beginning and they crossfade. This avoids the small gap browsers leave when looping an MP3.
class LoopPlayer {
  constructor(id, url) {
    this.id = id;
    this.url = url;
    this.fade = 0;
    this.cur = null;
    this.next = null;
    this.mix = null;
    this.done = false;
  }

  start() {
    this.cur = this.spawn();
    play(this.cur);
  }

  spawn() {
    const el = makeEl(this.url, 'ambience');
    el._owner = this;
    el.addEventListener('timeupdate', () => this.tick(el));
    el.addEventListener('ended', () => this.ended(el));
    return el;
  }

  tick(el) {
    if (this.done || el !== this.cur || this.next) return;
    const d = el.duration;
    const xf = T.loopCrossfadeSec;
    if (!isFinite(d) || d < xf * 3 || d - el.currentTime > xf + 0.3) return;
    const nx = this.spawn();
    nx._xf = 0;
    setVol(nx);
    this.next = nx;
    play(nx);
    const out = el;
    this.mix = { p: 0 };
    animate(this.mix, 'p', 1, xf * 1000, () => {
      nx._xf = Math.sin((this.mix.p * Math.PI) / 2); // equal-power crossfade
      out._xf = Math.cos((this.mix.p * Math.PI) / 2);
      setVol(nx);
      setVol(out);
    }, () => {
      release(out);
      this.cur = nx;
      this.next = null;
      this.mix = null;
    });
  }

  // Safety net (e.g. a throttled background tab missed the crossfade): restart from the top.
  ended(el) {
    if (this.done || el !== this.cur) { if (el !== this.next) release(el); return; }
    if (!this.next) { el.currentTime = 0; play(el); }
  }

  refresh() {
    setVol(this.cur);
    setVol(this.next);
  }

  stop(ms) {
    animate(this, 'fade', 0, ms, () => this.refresh(), () => this.dispose());
  }

  dispose() {
    this.done = true;
    stopAnims(this.mix);
    stopAnims(this);
    release(this.cur);
    release(this.next);
    this.cur = this.next = null;
  }
}

let ambId = null;
let amb = null;
let ambTimer = null;

/** Start (or keep) the environment loop. Pass null for none. The same id never restarts. */
export function setAmbience(id) {
  id = id || null;
  if (id === ambId) return;
  ambId = id;
  clearTimeout(ambTimer);
  if (amb) {
    const old = amb;
    amb = null;
    old.stop(old.fade < 0.25 ? 60 : T.ambienceFadeOutMs);
  }
  audioState.ambience = null;
  if (!id) return;
  const url = AMBIENCE[id];
  if (!url) { missing.add(`ambience/${id}`); return; }
  ambTimer = setTimeout(() => {
    ambTimer = null;
    const p = new LoopPlayer(id, url);
    amb = p;
    audioState.ambience = id;
    p.start();
    animate(p, 'fade', 1, T.ambienceFadeInMs, () => p.refresh());
  }, T.switchDelayMs);
}

// ------------------------------------------------------------------ sound effects
const sfxLive = new Set();
const sfxTimers = new Map(); // timer -> sfx id (delayed effects)
const sfxWarm = new Map();   // url -> preloading element

function startSfx({ id, volume = 1 }) {
  if (gamePaused) return;
  const url = SFX[id];
  if (!url) { missing.add(`sfx/${id}`); return; }
  const now = performance.now();
  for (const el of sfxLive) if (el._sfxId === id && now - el._t0 < 150) return; // double trigger: play once
  if (sfxLive.size >= T.maxSfx) {
    const oldest = sfxLive.values().next().value;
    sfxLive.delete(oldest);
    animate(oldest, '_fade', 0, 80, () => setVol(oldest), () => release(oldest));
  }
  const el = makeEl(url, 'sfx', Math.max(0, volume) * (SFX_INFO[id]?.volume ?? 1));
  el._sfxId = id;
  el._t0 = now;
  el.onended = () => release(el);
  sfxLive.add(el);
  play(el);
}

/** Play one-shot effect(s): 'id', { id, volume, delay }, or an array of those. Missing files are skipped. */
export function playSfx(spec) {
  for (const s of sfxList(spec)) {
    if (s.delay > 0) {
      const t = setTimeout(() => { sfxTimers.delete(t); startSfx(s); }, s.delay);
      sfxTimers.set(t, s.id);
    } else startSfx(s);
  }
}

/** Fade out effects that are playing: all of them, or only the given id(s). */
export function stopSfx(ids = null, ms = T.sfxStopFadeMs) {
  const only = ids ? new Set(sfxList(ids).map((s) => s.id)) : null;
  for (const [t, id] of [...sfxTimers]) {
    if (!only || only.has(id)) { clearTimeout(t); sfxTimers.delete(t); }
  }
  for (const el of [...sfxLive]) {
    if (only && !only.has(el._sfxId)) continue;
    sfxLive.delete(el);
    animate(el, '_fade', 0, ms, () => setVol(el), () => release(el));
  }
}

/** Warm the browser cache for upcoming effects (e.g. the next line's). */
export function preloadSfx(spec) {
  for (const { id } of sfxList(spec)) {
    const url = SFX[id];
    if (!url || sfxWarm.has(url)) continue;
    const el = new Audio();
    el.preload = 'auto';
    el.src = url;
    sfxWarm.set(url, el);
    if (sfxWarm.size > 12) sfxWarm.delete(sfxWarm.keys().next().value);
  }
}

// ------------------------------------------------------------------ voice
let voice = null;
const preloaded = new Map(); // url -> Audio element, so the next line starts instantly

export function stopVoice() {
  if (voice) {
    const v = voice;
    voice = null;
    release(v);
  }
  audioState.voicePlaying = false;
  setDuck(false);
}

/** Play the recording for a character line. Returns true if a file exists. */
export function playVoice(voiceId) {
  stopVoice();
  const url = voiceId ? VOICE[voiceId] : null;
  if (!url) return false;
  const el = adopt(preloaded.get(url) || new Audio(url), 'voice');
  preloaded.delete(url);
  el.currentTime = 0;
  el.onended = () => {
    if (voice !== el) return;
    audioState.voicePlaying = false;
    setDuck(false);
  };
  voice = el;
  audioState.voicePlaying = true;
  setDuck(true);
  play(el);
  return true;
}

/** Start loading a voice file ahead of time (e.g. the next line). Safe if the file is missing. */
export function preloadVoice(voiceId) {
  const url = voiceId ? VOICE[voiceId] : null;
  if (!url || preloaded.has(url)) return;
  const el = new Audio(url);
  el.preload = 'auto';
  preloaded.set(url, el);
  if (preloaded.size > 8) preloaded.delete(preloaded.keys().next().value);
}

// ------------------------------------------------------------------ whole game
export function pauseAudio() {
  gamePaused = true;
  for (const el of live) {
    if (el._test || el.paused || el.ended) continue;
    el._pausedByGame = true;
    el.pause();
  }
}

export function resumeAudio() {
  gamePaused = false;
  for (const el of [...live]) {
    if (!el._pausedByGame) continue;
    el._pausedByGame = false;
    play(el);
  }
}

export function stopAll() {
  gamePaused = false; // leaving the game (menu / new game) always clears the pause
  stopVoice();
  stopSfx(null, 80);
  setAmbience(null);
  setMusic(null);
}

// ---- diagnostics for Settings > Sound > Audio check ----
/** refs: { music, ambience, sfx } sets of ids the game refers to (see audioReferences in config/audio.js). */
export function audioReport(refs = {}) {
  const probe = new Audio();
  const can = (t) => probe.canPlayType(t) || 'no';
  const absent = (ids, table) => [...(ids || [])].filter((id) => !table[id]).sort();
  return {
    voiceFiles: Object.keys(VOICE).length,
    musicTracks: Object.keys(MUSIC).length,
    ambienceTracks: Object.keys(AMBIENCE).length,
    sfxFiles: Object.keys(SFX).length,
    mp3: can('audio/mpeg'),
    aac: can('audio/mp4; codecs="mp4a.40.2"'),
    missingMusic: absent(refs.music, MUSIC),
    missingAmbience: absent(refs.ambience, AMBIENCE),
    missingSfx: absent(refs.sfx, SFX),
    failed: [...failed],
  };
}

const TEST_PICK = {
  voice: () => (VOICE.intro_009 ? 'intro_009' : Object.keys(VOICE)[0]),
  music: () => audioState.music || Object.keys(MUSIC)[0],
  ambience: () => audioState.ambience || (AMBIENCE.classroom_ambience ? 'classroom_ambience' : Object.keys(AMBIENCE)[0]),
  sfx: () => (SFX.school_bell ? 'school_bell' : Object.keys(SFX)[0]),
};
const TABLE = { voice: VOICE, music: MUSIC, ambience: AMBIENCE, sfx: SFX };

/** Plays a short sample so the player can check their speakers. Resolves with a status message. */
export async function testSound(kind) {
  const id = TEST_PICK[kind]();
  const url = id ? TABLE[kind][id] : null;
  if (!url) return `No ${kind} files were found in the game.`;
  const el = makeEl(url, kind, kind === 'music' ? MUSIC_TRACK_GAIN[id] ?? 1 : kind === 'sfx' ? SFX_INFO[id]?.volume ?? 1 : 1);
  el._test = true;
  setVol(el);
  try {
    await el.play();
    setTimeout(() => release(el), 4000);
    return levels()[kind] === 0 ? `Playing "${id}", but the ${kind} volume is 0 or muted.` : `Playing "${id}" for 4 seconds. Can you hear it?`;
  } catch (err) {
    release(el);
    return `The browser blocked or could not play "${id}": ${err.name} - ${err.message}`;
  }
}

/** Snapshot of what is playing (used by the automated browser tests; exposed as window.__audioDebug in dev). */
export function audioDebug() {
  return {
    music: audioState.music,
    ambience: audioState.ambience,
    voicePlaying: audioState.voicePlaying,
    duck: Math.round(duckAmount * 100) / 100,
    paused: gamePaused,
    live: [...live].map((el) => ({
      kind: el._kind,
      file: fileOf(el.src),
      sfx: el._sfxId || null,
      paused: el.paused,
      volume: Math.round(el.volume * 1000) / 1000,
    })),
    pendingSfx: sfxTimers.size,
    missing: [...missing],
  };
}
if (import.meta.env && import.meta.env.DEV && typeof window !== 'undefined') window.__audioDebug = audioDebug;
