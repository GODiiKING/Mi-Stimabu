// Run with: npm run check
// Verifies the story graph: no dangling links, no unreachable nodes, no dead ends,
// and walks every possible route to confirm all six endings can be reached.
import { STORY, START_NODE, ENDING_TITLES } from '../src/story/index.js';
import { SCENES } from '../src/config/scenes.js';
import { AMBIENCE_INFO, SFX_INFO, sfxList } from '../src/config/audio.js';

const nodes = STORY;
const errors = [];
const targets = (n) => {
  if (n.type === 'choice') return n.options.map((o) => o.next);
  if (n.type === 'branch') return [n.then, n.else];
  if (n.type === 'ending') return [];
  return [n.next];
};

for (const n of Object.values(nodes)) {
  for (const t of targets(n)) if (!nodes[t]) errors.push(`Dangling link: ${n.id} -> ${t}`);
  if (n.type !== 'ending' && n.type !== 'choice' && n.type !== 'branch' && !n.next) errors.push(`Dead end: ${n.id}`);
}

// Audio metadata: every sfx / ambience id must be a known catalogue entry (src/config/audio.js),
// so a typo cannot silently drop a sound. Whether the file exists is reported by simulate.mjs.
const okSfx = (spec, where) => {
  const list = Array.isArray(spec) ? spec : [spec];
  for (const s of list) {
    const ok = typeof s === 'string' || (s && typeof s === 'object' && typeof s.id === 'string'
      && (s.volume === undefined || (typeof s.volume === 'number' && s.volume >= 0))
      && (s.delay === undefined || (typeof s.delay === 'number' && s.delay >= 0)));
    if (!ok) errors.push(`Bad sfx entry on ${where}: ${JSON.stringify(s)}`);
  }
  for (const s of sfxList(spec)) if (!SFX_INFO[s.id]) errors.push(`Unknown sound effect "${s.id}" on ${where}`);
};
for (const n of Object.values(nodes)) {
  if (n.sfx !== undefined) okSfx(n.sfx, n.id);
  if (n.sfxStop !== undefined) okSfx(n.sfxStop, n.id);
  if (n.ambience !== undefined && n.ambience !== null && !AMBIENCE_INFO[n.ambience]) errors.push(`Unknown ambience "${n.ambience}" on ${n.id}`);
  if ((n.sfx || n.sfxStop) && n.type !== 'say' && n.type !== 'narration') errors.push(`Sound effect on a non-text node: ${n.id}`);
}
for (const [id, s] of Object.entries(SCENES)) {
  if (s.ambience && !AMBIENCE_INFO[s.ambience]) errors.push(`Unknown ambience "${s.ambience}" in scene ${id}`);
}

// Reachability (graph level)
const seen = new Set();
const stack = [START_NODE];
while (stack.length) {
  const id = stack.pop();
  if (seen.has(id) || !nodes[id]) continue;
  seen.add(id);
  targets(nodes[id]).forEach((t) => stack.push(t));
}
for (const id of Object.keys(nodes)) if (!seen.has(id)) errors.push(`Unreachable node: ${id}`);

// Route enumeration with flag tracking (handles branch nodes correctly)
const results = {};
function walk(id, flags, path) {
  for (let guard = 0; guard < 2000; guard++) {
    const n = nodes[id];
    if (!n) { errors.push(`Walk hit missing node ${id}`); return; }
    if (n.set) flags = { ...flags, ...n.set };
    if (n.type === 'ending') { (results[n.ending] ||= []).push(path.join(' > ')); return; }
    if (n.type === 'choice') {
      n.options.forEach((o, i) => walk(o.next, { ...flags, ...(o.set || {}) }, [...path, `[${o.label}]`]));
      return;
    }
    if (n.type === 'branch') { id = flags[n.flag] ? n.then : n.else; continue; }
    id = n.next;
  }
  errors.push('Walk exceeded guard (loop?)');
}
walk(START_NODE, {}, []);

const counts = Object.values(nodes).reduce((a, n) => ((a[n.type] = (a[n.type] || 0) + 1), a), {});
console.log('Nodes:', Object.keys(nodes).length, counts);
console.log('Voiced lines (character dialogue):', Object.values(nodes).filter((n) => n.voice).length);
console.log('Nodes with sound effects:', Object.values(nodes).filter((n) => n.sfx).length,
  '· with music/ambience overrides:', Object.values(nodes).filter((n) => n.music !== undefined || n.ambience !== undefined).length);
console.log('\nRoutes to each ending:');
for (let e = 1; e <= 6; e++) {
  const r = results[e] || [];
  console.log(`  Ending ${e} (${ENDING_TITLES[e]}): ${r.length} route(s)`);
  r.forEach((p) => console.log(`     ${p}`));
  if (!r.length) errors.push(`Ending ${e} is not reachable`);
}
if (errors.length) { console.error('\nERRORS:\n' + errors.join('\n')); process.exit(1); }
console.log('\nStory graph OK.');
