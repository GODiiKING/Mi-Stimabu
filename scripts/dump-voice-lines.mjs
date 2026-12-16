// Prints every voiced story line as JSON: [{ id, speaker, text }]
import { STORY } from '../src/story/index.js';
const lines = Object.values(STORY).filter((n) => n.voice).map((n) => ({ id: n.voice, speaker: n.speaker, text: n.text }));
console.log(JSON.stringify(lines));
