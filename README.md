# Mi Stimabu — Visual Novel (Vue 3 + Vite)

## Run it on Windows

1. Install Node.js LTS from https://nodejs.org (once).
2. Unzip this folder, open it in VS Code or PowerShell:
   ```
   cd mi-stimabu
   npm install
   npm run dev
   ```
3. Open the address it prints (normally http://localhost:5173).

Other commands: `npm run build` (output in `dist/`, play it by `npm run preview`), `npm run check` (validates the story graph and its audio references), `node scripts/simulate.mjs` (plays all six routes through the engine; add `--audio` to list the music, ambience and effects of each route).

## Where things live

```
src/story/        Story data (edit dialogue here). helpers.js explains the node format.
  common.js       prologue, phone/nap choices, Tula lesson, bully choice
  mercedes.js     collision, help-Mercedes chain, Pietersz class, lunch, science, cafe
  ending1.js      the whole Ending 1 route
  endings.js      closing narration + the six ending markers
src/engine/       StoryEngine.js (logic, no UI) and audio.js (music, ambience, sound effects, voice)
src/stores/       game.js (progress + saves), settings.js (saved settings)
src/config/       scenes.js (scene -> background, music, ambience), audio.js (sound catalogue + tuning), characters.js, assets.js, menus.js (hotspots over your menu art)
src/components/   Title, Game, DialogueBox, ChoiceList, SpriteLayer, BackgroundLayer, Pause, Settings, Ending
src/assets/       backgrounds/ characters/ voice/ music/ ambience/ sfx/ ui/
scripts/audio-gen/ generator that made the ambience and sound effects (see docs/AUDIO.md)
```

Every line has a stable id such as `help_002` (segment name + number). Do not renumber lines
without renaming any voice files that use them. Inserting a line in the middle of a segment shifts
later ids, so add new lines at a segment end or give them their own `seq` segment.

## Adding your assets (no code changes needed)

| Asset | Put it at | Notes |
|---|---|---|
| Menu artwork | `src/assets/ui/title.png`, `select.png`, `pause.png` | Already installed. Real buttons sit over the buttons painted in the art; positions are in `src/config/menus.js` (set `DEBUG_HOTSPOTS = true` to outline them). |
| Sprites | `src/assets/characters/<id>/<expression>.png` | Already installed as `neutral.png` for all 8 characters. Add more expressions (`happy.png`...) and use `{ expr: 'happy' }` on a line. Transparent PNG, trimmed to the outline. |
| Voice | `src/assets/voice/<line id>.mp3` | 146 of 147 spoken lines are already installed. To add more recordings, run `node scripts/import-voice.mjs "C:\\path\\to\\voice"` (see below). Narration never plays voice. |
| Music | `src/assets/music/<track>.mp3` | Already installed (7 tracks, converted to MP3 for browser compatibility). Assigned per scene in `src/config/scenes.js`; the episode screen music is `MENU_MUSIC` in `menus.js`. |
| Ambience | `src/assets/ambience/<id>.mp3` | 12 loops installed, one per location. Assigned per scene in `src/config/scenes.js`. |
| Sound effects | `src/assets/sfx/<folder>/<id>.mp3` | 22 installed. Triggered by `{ sfx: '<id>' }` on a story line. One optional file is still missing: `students_snicker` (see docs/AUDIO.md, section F). |

`npm run check` prints the number of voiced lines (154). Voice ids are the `voice` field of each dialogue node.

## Editing the story

Use the builders in `src/story/helpers.js`: `N('narration')`, `M('Mercedes line')`, `Q(...)`, `D(...)`, etc. Add `{ scene: 'gym' }`, `{ shake: true }`, `{ expr: 'angry' }`, `{ sfx: 'school_bell' }`, `{ ambience: 'library_ambience' }` as a second argument. Choices use `choice(...)`, one-button replies use `prompt(...)`, and route logic uses `branch(...)` with flags set by choices.

## Controls

Title: Enter starts · Episode screen: 1 or click Episode 1, Esc back · In game: Space / Enter / → or click: advance · 1–4: choose · Backspace / ←: rewind a line · A: auto · S: skip · F: fullscreen · Esc: pause

## Stage layout (src/styles/main.css, src/config/characters.js)

Sprites are drawn 76% of the stage height with their lower part hidden behind the black dialogue bar, so characters appear to stand on the scene floor. Adjust `.sprite { bottom; height }` in main.css to raise/lower them, and `GROUP_SPACING` in characters.js to move characters closer together or further apart. When more than five characters have spoken in one scene, the one who spoke longest ago leaves the stage.

## Sound

Four categories with their own volume and mute: music, ambience, sound effects, voices. Ambience follows the scene and never restarts while you stay there; effects play once when you move forward onto a line (not on rewind, skip or loading a save); music and ambience dip slightly while a character speaks (Settings > Sound). Full mapping, asset list and test results: `docs/AUDIO.md`.

## Voice recordings

Each spoken line has a stable id (for example `intro_009`). The game plays `src/assets/voice/<id>.mp3` when that line appears, stops it when you advance, waits for it in Auto mode, and preloads the next line's file. Missing files are simply silent.

Your recordings are named after the line text inside one folder per speaker. `scripts/import-voice.mjs` matches them to line ids (same speaker + same words, ignoring punctuation), converts them to real MP3 if ffmpeg is installed, and writes `docs/VOICE_STATUS.txt` listing what is still missing. Re-run it any time you add recordings. If a recording's spoken words differ from the on-screen text, add it to `OVERRIDES` at the top of the script. Two are already listed there.

The Tula history lesson appears in Ending 1 and in the other routes, so both use the same recordings (`tula_001` to `tula_010`).

## If you hear nothing

1. Open the game in **Chrome or Edge**, click Start Game, then Episode 1. Browsers only allow sound after a click or key press; if one blocks it, the game shows "Click anywhere to enable sound" and starts it on your next click.
2. Open **Settings > Sound > Audio check**. It shows how many voice files, music tracks, ambience loops and sound effects the game found, which referenced files are not installed, and whether your browser supports MP3. **Test music / ambience / effects / voice** play a sample and report any error.
3. If it says 0 voice files, make sure the files are directly inside `src/assets/voice/` (named like `intro_009.mp3`, not inside a sub-folder), then stop the server (Ctrl+C) and run `npm run dev` again.
4. Check that the browser tab is not muted (right-click the tab), the Windows volume mixer is up, and "Mute all" (and the mute for the category you miss) is off.
