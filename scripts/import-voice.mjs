// Usage:  node scripts/import-voice.mjs "C:\path\to\voice"
//
// The folder must contain one sub-folder per speaker (Mercedes, Quianna, Dangelo_Pietersz,
// Judeska_Maduro, Radio, Unknown, ...) with recordings named after the line's text,
// e.g.  Mercedes\Oh! Thanks..mp3
//
// Each recording is matched to its story line (same speaker + same words, ignoring
// punctuation) and written to src/assets/voice/<line id>.mp3 so the game finds it.
// If ffmpeg is installed, files are converted to real MP3 (your files were WAV audio
// with an .mp3 name, which not every browser accepts). Without ffmpeg, WAV data is
// copied as .wav, which browsers also play.
import { readdirSync, readFileSync, copyFileSync, mkdirSync, existsSync, openSync, readSync, closeSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { STORY } from '../src/story/index.js';

const input = process.argv[2];
if (!input || !existsSync(input)) { console.error('Give the path of the voice folder.'); process.exit(1); }
const outDir = 'src/assets/voice';
mkdirSync(outDir, { recursive: true });

const FOLDERS = {
  Angelique: 'Angelique', Dangelo_Pietersz: 'Dangelo Pietersz', Dennis: 'Dennis', Janika: 'Janika',
  Judeska_Maduro: 'Judeska Maduro', Mercedes: 'Mercedes', Quianna: 'Quianna', Radio: 'Radio',
  Unknown: '???', Zoraida: 'Zoraida',
};
// Recordings whose spoken words differ from the on-screen script text. file text -> line id
const OVERRIDES = {
  'Dangelo Pietersz|Greetings class...': 'pietersz_002',
  'Dennis|So, what are we gonna do with this movie twist': 'lib3_003',
};

const decode = (s) => s.replace(/#U([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const loose = (s) => decode(s).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');

// voice id -> one representative node (ids shared by repeated lines have identical text)
const lines = {};
for (const n of Object.values(STORY)) if (n.voice) lines[n.voice] = n;

const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
const isWav = (f) => { const b = Buffer.alloc(4); const fd = openSync(f, 'r'); readSync(fd, b, 0, 4, 0); closeSync(fd); return b.toString() === 'RIFF'; };

const report = { imported: [], unmatched: [], ambiguous: [] };
const used = new Set();
for (const [folder, speaker] of Object.entries(FOLDERS)) {
  const dir = join(input, folder);
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir).filter((f) => /\.(mp3|wav|ogg|m4a)$/i.test(f))) {
    const text = decode(file.slice(0, -extname(file).length));
    // 1) manual override, 2) exact text, 3) same words ignoring punctuation
    let id = OVERRIDES[`${speaker}|${text}`];
    if (!id) {
      const candidates = Object.values(lines).filter((n) => n.speaker === speaker);
      let hit = candidates.filter((n) => n.text === text);
      if (!hit.length) hit = candidates.filter((n) => loose(n.text) === loose(text));
      if (hit.length > 1) { const free = hit.filter((n) => !used.has(n.voice)); hit = free.length ? [free[0]] : hit; }
      if (hit.length === 1) id = hit[0].voice;
      else if (hit.length > 1) { report.ambiguous.push(`${folder}/${file}`); continue; }
    }
    if (!id) { report.unmatched.push(`${folder}/${file}`); continue; }
    used.add(id);
    const src = join(dir, file);
    if (hasFfmpeg) {
      const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-codec:a', 'libmp3lame', '-q:a', '2', join(outDir, `${id}.mp3`)]);
      if (r.status !== 0) { report.unmatched.push(`${folder}/${file} (ffmpeg failed)`); continue; }
    } else if (isWav(src)) copyFileSync(src, join(outDir, `${id}.wav`));
    else copyFileSync(src, join(outDir, `${id}${extname(file).toLowerCase()}`));
    report.imported.push(`${id}  <-  ${folder}/${file}`);
  }
}

const missing = Object.keys(lines).filter((id) => !existsSync(join(outDir, `${id}.mp3`)) && !existsSync(join(outDir, `${id}.wav`)) && !existsSync(join(outDir, `${id}.ogg`)) && !existsSync(join(outDir, `${id}.m4a`)));
console.log(`Imported ${report.imported.length} recordings${hasFfmpeg ? ' (converted to MP3)' : ' (ffmpeg not found: copied as-is)'}.`);
if (report.unmatched.length) console.log('\nNo matching story line for:\n  ' + report.unmatched.join('\n  '));
if (report.ambiguous.length) console.log('\nAmbiguous (matches several lines):\n  ' + report.ambiguous.join('\n  '));
console.log(`\nStory lines still without a recording (${missing.length}):`);
for (const id of missing) console.log(`  ${id}  ${lines[id].speaker}: ${lines[id].text}`);
writeFileSync('docs/VOICE_STATUS.txt', `Imported: ${report.imported.length}\n\nImported files:\n${report.imported.join('\n')}\n\nStill missing (${missing.length}):\n${missing.map((id) => `${id}  ${lines[id].speaker}: ${lines[id].text}`).join('\n')}\n`);
