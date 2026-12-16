// Story-authoring helpers. Pure JavaScript (no Vue / no browser APIs) so the
// story can also be validated from Node with `npm run check`.
//
// A story is a flat object of nodes keyed by stable id:
//   narration : { type:'narration', text, next, style? }
//   say       : { type:'say', speaker, text, voice, next }
//   choice    : { type:'choice', options:[{ label, next, set? }] }
//   prompt    : { type:'prompt', label, alts?, next } (reply menu; all options continue to `next`)
//   branch    : { type:'branch', flag, then, else } (route logic, never shown)
//   ending    : { type:'ending', ending, title }
//
// A say node may carry stageAs:'<character id>' so an unnamed '???' speaker still appears on stage.
// Any node may also carry: scene, music, ambience, sfx, sfxStop, stage, expr, shake, set.
//   music / ambience : override the scene's track from this node on (null = silence)
//   sfx      : one-shot effect(s) played when the player reaches the node: 'school_bell',
//              { id: 'school_bell', volume: 1, delay: 500 }, or an array of those
//   sfxStop  : effect id(s) to fade out at this node (e.g. the alarm when the radio takes over)
// Audio ids are file names in src/assets/ambience and src/assets/sfx (see src/config/audio.js).

// ---- entry builders (used inside seq()) ----
export const N = (text, extra = {}) => ({ type: 'narration', text, ...extra });
// A stage direction written in the script under a speaker/choice label.
// Shown as italic narration, never as a clickable button.
export const DIR = (text, extra = {}) => ({ type: 'narration', style: 'direction', text, ...extra });
const say = (speaker) => (text, extra = {}) => ({ type: 'say', speaker, text, ...extra });
export const D = say('Dennis');
export const M = say('Mercedes');
export const Q = say('Quianna');
export const Z = say('Zoraida');
export const J = say('Janika');
export const A = say('Angelique');
export const JM = say('Judeska Maduro');
export const DP = say('Dangelo Pietersz');
export const R = say('Radio');
export const U = say('???');

const pad = (i) => String(i).padStart(3, '0');

/** First node id of a sequence. */
export const first = (id) => `${id}_001`;

/**
 * Build a linear run of lines. Node ids are `${id}_001`, `${id}_002`, ...
 * Character dialogue gets voice = node id (so voice files are named after it),
 * unless the entry sets its own `voice` id (used when the same line is spoken in two routes).
 */
export function seq(id, entries, next) {
  const nodes = {};
  entries.forEach((entry, i) => {
    const nodeId = `${id}_${pad(i + 1)}`;
    const node = { id: nodeId, ...entry, next: i < entries.length - 1 ? `${id}_${pad(i + 2)}` : next };
    // An entry may carry an explicit `voice` so repeated lines share one recording.
    if (node.type === 'say' && !node.voice) node.voice = nodeId;
    nodes[nodeId] = node;
  });
  return nodes;
}

export const choice = (id, options) => ({ [id]: { id, type: 'choice', options } });
// A reply menu: `label` plus optional `alts`. Every option continues to the same `next` node.
export const prompt = (id, label, next, alts = []) => ({ [id]: { id, type: 'prompt', label, alts, next } });
export const branch = (id, flag, thenId, elseId) => ({ [id]: { id, type: 'branch', flag, then: thenId, else: elseId } });
export const ending = (id, number, title) => ({ [id]: { id, type: 'ending', ending: number, title } });
