// Assembles the whole story graph from its parts.
import * as common from './common.js';
import * as mercedes from './mercedes.js';
import * as e1 from './ending1.js';
import { endingNodes, ENDING_TITLES } from './endings.js';

const parts = [
  ...Object.values(common),
  ...Object.values(mercedes),
  ...Object.values(e1),
  endingNodes,
];

// tulaEntries (array) is exported from common.js for reuse; skip non-node objects.
export const STORY = {};
for (const part of parts) {
  if (Array.isArray(part)) continue;
  for (const [id, node] of Object.entries(part)) {
    if (node && typeof node === 'object' && node.id === id) {
      if (STORY[id]) throw new Error(`Duplicate story node id: ${id}`);
      STORY[id] = node;
    }
  }
}

export const START_NODE = 'intro_001';
export { ENDING_TITLES };
export const TOTAL_ENDINGS = 6;
