// Run with: node scripts/simulate.mjs
// Plays every route through the real StoryEngine exactly as the UI would
// (advance / choose) and reports line counts, backgrounds used, and flags.
import { StoryEngine } from '../src/engine/StoryEngine.js';
import { STORY, START_NODE } from '../src/story/index.js';
import { SCENES } from '../src/config/scenes.js';
import { sfxList } from '../src/config/audio.js';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const engine = new StoryEngine(STORY, SCENES, START_NODE);
const bgFiles = new Set(readdirSync('src/assets/backgrounds').map((f) => f.replace(/\.[^.]+$/, '')));
// Audio files present on disk (sfx may sit in sub-folders). Missing audio is optional: reported, not a failure.
const names = (dir, deep = false) => {
  const out = new Set();
  let entries = [];
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.isDirectory() && deep) names(join(dir, e.name), true).forEach((x) => out.add(x));
    else if (/\.(mp3|ogg|wav|m4a)$/i.test(e.name)) out.add(e.name.replace(/\.[^.]+$/, ''));
  }
  return out;
};
const audioFiles = { music: names('src/assets/music'), ambience: names('src/assets/ambience'), sfx: names('src/assets/sfx', true) };
const missingAudio = new Set();
let failures = 0;

function play(picks) {
  const state = engine.newState();
  let node = engine.start(state);
  const log = { lines: 0, voiced: 0, narration: 0, scenes: new Set(), endings: null, stageChars: new Set(), music: [], ambience: [], sfx: [] };
  const track = (list, v) => { if (list[list.length - 1] !== v) list.push(v); };
  let pickIdx = 0;
  for (let i = 0; i < 5000; i++) {
    if (state.scene.bg) log.scenes.add(state.scene.bg);
    // the same sequence of music / ambience changes the player hears, and every effect fired
    track(log.music, state.scene.music || '(silence)');
    track(log.ambience, state.scene.ambience || '(none)');
    for (const fx of sfxList(node.sfx)) log.sfx.push(fx.id);
    if (state.scene.music && !audioFiles.music.has(state.scene.music)) missingAudio.add(`music/${state.scene.music}`);
    if (state.scene.ambience && !audioFiles.ambience.has(state.scene.ambience)) missingAudio.add(`ambience/${state.scene.ambience}`);
    for (const fx of sfxList(node.sfx)) if (!audioFiles.sfx.has(fx.id)) missingAudio.add(`sfx/${fx.id}`);
    state.stage.forEach((s) => log.stageChars.add(s.char));
    if (node.type === 'ending') { log.endings = node.ending; break; }
    if (node.type === 'say') { log.lines++; log.voiced++; }
    else if (node.type === 'narration') { log.lines++; log.narration++; }
    if (engine.isInteractive(node)) {
      const opts = engine.options(node);
      const want = node.type === 'choice' ? picks[pickIdx++] : 0;
      node = engine.choose(state, opts.findIndex((o) => o.label === want) >= 0 ? opts.findIndex((o) => o.label === want) : 0);
    } else node = engine.advance(state);
  }
  return { log, state };
}

const routes = {
  1: ['Get up...'],
  2: ['Go on phone!', 'Get up...', 'Stay out of it and get to your next class.', 'Just keep going!'],
  3: ['Go on phone!', 'Get up...', 'Tell the bully off.', 'Stop to help her...'],
  4: ['Go on phone!', 'Nap!'],
  5: ['Go on phone!', 'Get up...', 'Stay out of it and get to your next class.', 'Stop to help her...'],
  6: ['Go on phone!', 'Get up...', 'Tell the bully off.', 'Just keep going!'],
};
for (const [n, picks] of Object.entries(routes)) {
  const { log, state } = play(picks);
  const missing = [...log.scenes].filter((b) => !bgFiles.has(b));
  const ok = log.endings === Number(n) && !missing.length;
  if (!ok) failures++;
  console.log(`Ending ${n}: reached=${log.endings} lines=${log.lines} (voiced ${log.voiced}, narration ${log.narration}) bgs=[${[...log.scenes].join(', ')}] flags=${JSON.stringify(state.flags)} ${ok ? 'OK' : 'FAIL ' + missing}`);
  if (process.argv.includes('--audio')) {
    console.log(`   music:    ${log.music.join(' > ')}`);
    console.log(`   ambience: ${log.ambience.map((a) => a.replace('_ambience', '')).join(' > ')}`);
    console.log(`   sfx:      ${log.sfx.join(', ') || '-'}`);
  }
}

// A voice id may be shared by several nodes only if speaker and text are identical.
const byVoice = {};
for (const n of Object.values(STORY).filter((x) => x.voice)) {
  const prev = byVoice[n.voice];
  if (prev && (prev.speaker !== n.speaker || prev.text !== n.text)) { console.log('FAIL shared voice id with different text:', n.voice); failures++; }
  byVoice[n.voice] = n;
}
if (Object.values(STORY).some((n) => n.type === 'narration' && n.voice)) { console.log('FAIL narration has voice'); failures++; }
const voices = Object.keys(byVoice);
console.log(`Unique voice ids: ${voices.length}`);
console.log(missingAudio.size
  ? `Optional audio not installed yet (silent in game): ${[...missingAudio].sort().join(', ')}`
  : 'All referenced music, ambience and sound-effect files are installed.');
process.exit(failures ? 1 : 0);
