import { reactive } from 'vue';
import { StoryEngine } from '../engine/StoryEngine.js';
import { STORY, START_NODE } from '../story/index.js';
import { SCENES } from '../config/scenes.js';
import { storage } from '../utils/storage.js';
import { stopAll } from '../engine/audio.js';

export const engine = new StoryEngine(STORY, SCENES, START_NODE);

const SAVE_KEY = 'save.v1';
const ENDINGS_KEY = 'endings.v1';

export const game = reactive({
  screen: 'title',            // 'title' | 'select' | 'play' | 'ending'
  paused: false,
  showSettings: false,
  state: engine.newState(),   // structured progress: node id, route flags, scene, stage
  node: null,                 // the node currently being displayed
  hasSave: !!storage.get(SAVE_KEY),
  endingsSeen: storage.get(ENDINGS_KEY, []),
  endingNumber: null,
  canRewind: false,
  lastMove: null,             // 'start' | 'forward' | 'rewind' | 'load': one-shot sound effects play only on 'forward'
});

// Snapshots of earlier states so the player can rewind (not saved to disk).
const history = [];
const MAX_HISTORY = 400;
const snapshot = () => JSON.parse(JSON.stringify(game.state));
function pushHistory() {
  history.push(snapshot());
  if (history.length > MAX_HISTORY) history.shift();
  game.canRewind = true;
}
function clearHistory() { history.length = 0; game.canRewind = false; }

function enter(node) {
  game.node = node;
  if (node.type === 'ending') {
    if (!game.endingsSeen.includes(node.ending)) {
      game.endingsSeen = [...game.endingsSeen, node.ending].sort();
      storage.set(ENDINGS_KEY, game.endingsSeen);
    }
    game.endingNumber = node.ending;
    storage.remove(SAVE_KEY);
    game.hasSave = false;
    game.screen = 'ending';
    return;
  }
  storage.set(SAVE_KEY, JSON.parse(JSON.stringify(game.state)));
  game.hasSave = true;
}

export function newGame() {
  stopAll();
  clearHistory();
  game.paused = false;
  game.screen = 'play';
  game.lastMove = 'start';
  enter(engine.start(game.state));
}

export function continueGame() {
  const saved = storage.get(SAVE_KEY);
  if (!saved || !STORY[saved.nodeId]) return newGame();
  stopAll();
  clearHistory();
  Object.assign(game.state, engine.newState(), saved);
  game.paused = false;
  game.screen = 'play';
  game.lastMove = 'load';
  game.node = STORY[saved.nodeId];
}

export function advance() {
  if (game.screen !== 'play' || !game.node || engine.isInteractive(game.node)) return;
  pushHistory();
  game.lastMove = 'forward';
  enter(engine.advance(game.state));
}

export function choose(index) {
  if (game.screen !== 'play' || !engine.isInteractive(game.node)) return;
  pushHistory();
  game.lastMove = 'forward';
  enter(engine.choose(game.state, index));
}

/** Step back one line (or back to the previous choice). */
export function rewind() {
  if (game.screen !== 'play' || !history.length) return;
  const snap = history.pop();
  Object.assign(game.state, engine.newState(), snap);
  game.lastMove = 'rewind';
  game.node = STORY[snap.nodeId];
  game.canRewind = history.length > 0;
  storage.set(SAVE_KEY, snapshot());
}

export function toTitle() {
  stopAll();
  game.paused = false;
  game.screen = 'title';
}

export function toSelect() {
  stopAll();
  game.paused = false;
  game.screen = 'select';
}
