// Framework-independent dialogue engine. It never touches the UI.
// All progress lives in a plain `state` object, so it can be saved, restored,
// and (inside the app) made reactive by Vue.
import { SPEAKER_IDS, CHARACTERS, AUTO_STAGE_SPEAKERS, SLOT_ORDER } from '../config/characters.js';

export class StoryEngine {
  constructor(nodes, scenes, startId) {
    this.nodes = nodes;
    this.scenes = scenes;
    this.startId = startId;
  }

  newState() {
    return {
      nodeId: null,
      flags: {},                       // route decisions, e.g. { toldOffBully: true }
      scene: { id: null, bg: null, music: null, ambience: null },
      stage: [],                       // [{ char, expr, pos }]
      speaking: null,                  // character id currently speaking
      lastTextId: null,                // last narration/dialogue node (kept on screen during choices)
      turn: 0,                         // counts speaking turns (used to evict idle sprites)
    };
  }

  /** Begin a fresh run. Returns the first displayable node. */
  start(state) {
    Object.assign(state, this.newState());
    return this.go(state, this.startId);
  }

  /** Move to `id`, silently resolving branch nodes. Returns the displayable node. */
  go(state, id) {
    for (let guard = 0; guard < 200; guard++) {
      const node = this.nodes[id];
      if (!node) throw new Error(`Story node not found: ${id}`);
      if (node.set) Object.assign(state.flags, node.set);
      if (node.type === 'branch') {
        id = state.flags[node.flag] ? node.then : node.else;
        continue;
      }
      this.applyScene(state, node);
      this.applyStage(state, node);
      if (node.type === 'say' || node.type === 'narration') state.lastTextId = node.id;
      state.nodeId = node.id;
      return node;
    }
    throw new Error('Story loop detected while resolving branches.');
  }

  current(state) {
    return this.nodes[state.nodeId] || null;
  }

  /** Go to the next node of a narration / say node. */
  advance(state) {
    const node = this.current(state);
    if (!node || !node.next) return node;
    return this.go(state, node.next);
  }

  /** Options for a choice or prompt node (prompts: every option continues to the same node). */
  options(node) {
    if (!node) return [];
    if (node.type === 'choice') return node.options;
    if (node.type === 'prompt') return [node.label, ...(node.alts || [])].map((label) => ({ label, next: node.next }));
    return [];
  }

  choose(state, index) {
    const node = this.current(state);
    const option = this.options(node)[index];
    if (!option) return node;
    if (option.set) Object.assign(state.flags, option.set);
    return this.go(state, option.next);
  }

  applyScene(state, node) {
    if (node.scene && node.scene !== state.scene.id) {
      const preset = this.scenes[node.scene];
      if (!preset) throw new Error(`Unknown scene "${node.scene}" on node ${node.id}`);
      // music never stops on a scene change: a scene without its own track keeps the current one
      state.scene = { id: node.scene, bg: preset.bg, music: preset.music ?? state.scene.music ?? null, ambience: preset.ambience ?? null };
      state.stage = [];                // new location: clear the stage
    }
    // A node may override the scene's music / ambience from that point on (null = silence).
    if (node.music !== undefined) state.scene.music = node.music;
    if (node.ambience !== undefined) state.scene.ambience = node.ambience;
    if (node.exit) state.stage = state.stage.filter((s) => !node.exit.includes(s.char)); // characters walk off
    if (node.stage) state.stage = node.stage.map((s) => ({ expr: 'neutral', ...s }));
  }

  applyStage(state, node) {
    state.speaking = null;
    if (node.type !== 'say' || node.noStage) return; // noStage: voice only, speaker not shown
    // `stageAs` lets an unnamed '???' line bring the right character on stage while the name stays '???'.
    const id = node.stageAs || SPEAKER_IDS[node.speaker];
    state.speaking = id || null;
    const def = CHARACTERS[id];
    if (!def || !def.position) return;
    let entry = state.stage.find((s) => s.char === id);
    if (!entry && AUTO_STAGE_SPEAKERS) {
      entry = { char: id, expr: 'neutral', pos: this.freeSlot(state, def.position), spoke: 0 };
      state.stage.push(entry);
    }
    if (entry) {
      state.turn = (state.turn || 0) + 1;
      entry.spoke = state.turn;
      if (node.expr) entry.expr = node.expr;
    }
  }

  /** The character's own slot if free, else the nearest free slot, else evict whoever spoke longest ago. */
  freeSlot(state, wanted) {
    const taken = new Set(state.stage.map((s) => s.pos));
    if (!taken.has(wanted)) return wanted;
    const from = SLOT_ORDER.indexOf(wanted);
    const free = SLOT_ORDER.filter((p) => !taken.has(p))
      .sort((a, b) => Math.abs(SLOT_ORDER.indexOf(a) - from) - Math.abs(SLOT_ORDER.indexOf(b) - from));
    if (free.length) return free[0];
    const oldest = [...state.stage].sort((a, b) => a.spoke - b.spoke)[0];
    state.stage.splice(state.stage.indexOf(oldest), 1);
    return oldest.pos;
  }

  /** Node ids that should keep the player's input (never auto-skipped). */
  isInteractive(node) {
    return !!node && ['choice', 'prompt', 'ending'].includes(node.type);
  }
}
