# Mi Stimabu

![Mi Stimabu characters](src/assets/ui/mistimabu-group.png)

Mi Stimabu is a complete browser-based visual novel built with **Vue 3**, **Vite**, and framework-free JavaScript story logic. It follows Dennis through a single school day, with real choices that lead to six different endings.

The project currently includes Episode 1.

Before developing the playable Vue prototype, I designed Mi Stimabu in Canva as an illustrated prototype of approximately 400 slides. The slide prototype helped plan character presentation, dialogue flow, scenes, menus and branching story sequences before the browser implementation.

![Canva prototype slide overview](docs/images/canva-prototype-slides.png)

## Contents

- [Features](#features)
- [Game design overview](#game-design-overview)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Available commands](#available-commands)
- [How to play](#how-to-play)
- [Story structure](#story-structure)
- [Characters and environments](#characters-and-environments)
- [Project structure](#project-structure)
- [Editing and extending the game](#editing-and-extending-the-game)
- [Assets](#assets)
- [Audio](#audio)
- [Voice recordings](#voice-recordings)
- [Saves and settings](#saves-and-settings)
- [Production build and deployment](#production-build-and-deployment)
- [Validation and testing](#validation-and-testing)
- [Project documentation](#project-documentation)
- [Known limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)

## Features

- Six reachable endings with shared story scenes and route flags
- Four real decision points plus eleven one-screen reply menus
- Character dialogue, narration, choices, backgrounds, and character sprites
- Automatic character stage placement and sprite expression support
- Text typewriter animation with configurable text speed
- Auto-forward, skip, rewind, pause, and fullscreen controls
- Mouse and keyboard controls
- Separate music, ambience, sound-effect, and voice channels
- Per-track audio levels, voice ducking, fade handling, and missing-file safety
- Browser-only autosave and ending tracking with `localStorage`
- Settings for gameplay, audio, controls, and fullscreen
- Story graph validation and automated route simulation
- Relative asset URLs for static hosting or opening from a built folder

## Game design overview

Mi Stimabu is a dating simulation and interactive slice-of-life visual novel for desktop web browsers. The player controls Dennis, a university transfer student from Curaçao who wants to earn a scholarship by becoming prom king. The prom requires a date, giving Dennis a school year to build friendships and relationships.

The game uses:

- A single-player story mode
- Static character sprites and illustrated backgrounds
- Dialogue boxes and narration
- Character choices and route flags
- Scene, music, ambience and sound-effect transitions
- A pause menu, settings menu, autosave, rewind and replay
- Six branching endings

This is a dialogue-driven visual novel, not a combat or physics-based game. There is no player-controlled character movement, numerical score or collectible system. Player decisions determine social interactions, scene progression and the final ending.

The high-level flow is:

```text
Launch
  -> Title screen
  -> Episode selection
  -> Introduction and character introductions
  -> School scenes
  -> Four decision points
  -> Branching scenes
  -> One of six endings
  -> Replay or return to the menu
```

## Requirements

- [Node.js](https://nodejs.org/) 18 or newer is recommended
- npm, which is included with Node.js
- A modern browser such as Chrome or Edge
- Optional: Python 3 and ffmpeg for regenerating or importing audio

No database, backend, API keys, or server-side application is required.

## Quick start

### Windows

```powershell
cd C:\path\to\mi-stimabu
npm install
npm run dev
```

Open the local URL printed by Vite, normally <http://localhost:5173/>.

To stop the development server, press `Ctrl+C`.

### macOS or Linux

```bash
cd /path/to/mi-stimabu
npm install
npm run dev
```

Open the URL printed by Vite.

## Available commands

| Command | Description |
|---|---|
| `npm install` | Install project dependencies |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the game into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run check` | Validate story links, nodes, route reachability, and audio metadata |
| `node scripts/simulate.mjs` | Play all six routes through the real story engine |
| `node scripts/simulate.mjs --audio` | Include the sequence of music, ambience, and effects for every route |

For example:

```bash
npm run check
npm run build
npm run preview
```

To import voice recordings:

```bash
node scripts/import-voice.mjs "C:\path\to\voice recordings"
```

To dump or inspect the project voice line list:

```bash
node scripts/dump-voice-lines.mjs
```

## How to play

### Starting

1. Open the title screen.
2. Select **Start Game**.
3. Select Episode 1 from the episode screen.

Your browser may require a click or key press before audio can start. If it blocks sound, the game temporarily displays:

> Click anywhere to enable sound

### Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Advance dialogue | Click the dialogue area or **Forward** | `Space`, `Enter`, or `Right Arrow` |
| Choose an option | Click an option | `1`–`4` |
| Rewind | **Rewind** | `Backspace` or `Left Arrow` |
| Toggle auto-forward | **Auto** | `A` |
| Toggle skip | **Skip** | `S` |
| Pause | **Pause** | `Esc` |
| Fullscreen | Video settings checkbox | `F` |
| Complete typing immediately | Click while text is typing | Enter or click |

The Pause menu provides Resume, Settings, and Exit to menu actions.

The Skip button is disabled unless **Skip cutscene** is enabled in Settings > Gameplay.

## Story structure

The story begins at `intro_001` and has 315 nodes:

- 154 character dialogue nodes
- 136 narration nodes
- 4 choice nodes
- 11 prompt nodes
- 4 branch nodes
- 6 ending nodes

There are four actual choices:

1. Get up immediately or go on the phone
2. Get up or take a nap
3. Tell the bully off or stay out of it
4. Help Mercedes or keep going

The route combinations produce:

| Ending | Title | Choices |
|---|---|---|
| 1 | Bad Ending | Get up |
| 2 | Education Ending | Phone → get up → stay out → keep going |
| 3 | Best Friends Ending | Phone → get up → tell the bully off → help Mercedes |
| 4 | Loser Ending | Phone → nap |
| 5 | Mercedes Ending | Phone → get up → stay out → help Mercedes |
| 6 | Quianna Ending | Phone → get up → tell the bully off → keep going |

Scenes are reused across routes so that the story and most dialogue are not duplicated unnecessarily. Route decisions are stored as flags such as `toldOffBully` and `helpedMercedes`.

See [docs/BRANCH_MAP.md](docs/BRANCH_MAP.md) for the complete branch map and implementation decisions.

## Characters and environments

### Main characters

| Character | Role |
|---|---|
| Dennis | Player-controlled protagonist and transfer student |
| Mercedes | Student with a damaged diorama and a school investigation |
| Quianna / Anna | Confident student interested in academic subjects |
| Zoraida | Student with a rebellious and sarcastic personality |
| Janika Zimmerman | Student connected to the university radio station |
| Judeska Maduro | History teacher |
| Dangelo Pietersz | Physical education teacher |
| Angelique | Student who bullies Quianna |

The supplied visual assets contain neutral sprites for all eight characters. Expressive variants can be added by following the [Character sprites](#character-sprites) convention below.

### Narrative environments

| Environment | Story purpose |
|---|---|
| Dennis's dorm room | Introduction, morning routine and Ending 3 return scene |
| Main campus | Character encounters, daytime travel and the Mercedes collision |
| History classroom | Opening school day and history lesson |
| Gymnasium | Physical education and the scene that sets route outcomes |
| Library | Research and Mercedes's diorama investigation |
| Science laboratory | Chemistry and science-class scenes |
| Cafeteria | Lunch and character conversations |
| School café | Social scenes and evening conversations |
| Hallways | Transitions, bullying and school-day atmosphere |

## Project structure

```text
mi-stimabu/
├── index.html
├── package.json
├── vite.config.js
├── docs/
│   ├── AUDIO.md
│   ├── BRANCH_MAP.md
│   ├── CHECKLISTS.md
│   └── VOICE_STATUS.txt
├── scripts/
│   ├── validate-story.mjs
│   ├── simulate.mjs
│   ├── dump-voice-lines.mjs
│   ├── import-voice.mjs
│   └── audio-gen/
├── src/
│   ├── App.vue
│   ├── main.js
│   ├── assets/
│   ├── components/
│   ├── config/
│   ├── engine/
│   ├── stores/
│   ├── story/
│   ├── styles/
│   └── utils/
└── dist/                  # Created by npm run build
```

### Main source areas

| Area | Responsibility |
|---|---|
| `src/story/` | Story nodes, dialogue, choices, branches, and ending data |
| `src/engine/StoryEngine.js` | Framework-independent story progression and route state |
| `src/engine/audio.js` | Music, ambience, SFX, voice, volume, fade, and ducking behavior |
| `src/stores/game.js` | Current screen, save state, rewind history, and ending tracking |
| `src/stores/settings.js` | Reactive settings and browser persistence |
| `src/config/scenes.js` | Scene backgrounds and default music/ambience |
| `src/config/characters.js` | Character names, colors, stage slots, and sprite behavior |
| `src/config/audio.js` | Audio catalogue and tuning metadata |
| `src/config/assets.js` | Automatic asset discovery for Vite |
| `src/config/menus.js` | Menu artwork and click hotspots |
| `src/components/` | Vue UI and gameplay components |
| `src/styles/main.css` | Visual layout and stage styling |

## Editing and extending the game

### Story node format

The story is a flat object of linked nodes. `src/story/helpers.js` provides builders for narration, dialogue, choices, prompts, branches, and endings.

```js
import { M, N, choice, seq } from './helpers.js';

export const example = seq('example', [
  N('A narration line.', { scene: 'library' }),
  M('Mercedes has something to say.', { expr: 'happy', shake: false }),
], 'choice_example');

export const { choice_example } = choice('choice_example', [
  { label: 'Ask Mercedes', next: 'example_003', set: { askedMercedes: true } },
  { label: 'Stay quiet', next: 'example_003' },
]);
```

Available node types:

```text
narration  Plain on-screen narration
say        Character dialogue
choice     A real branch with two or more options
prompt     A reply menu whose options continue to the same node
branch     A hidden route split based on a route flag
ending     An ending screen
```

Common properties include:

| Property | Purpose |
|---|---|
| `scene` | Switch to a named scene |
| `music` | Override or stop the current music |
| `ambience` | Override or stop the current ambience |
| `sfx` | Play one or more sound effects |
| `sfxStop` | Fade out one or more active effects |
| `expr` | Set the speaking character's expression |
| `shake` | Enable a screen shake on the node |
| `stage` | Explicitly set characters on stage |
| `exit` | Remove named characters from stage |
| `set` | Set one or more route flags |
| `noStage` | Display a voice line without its character sprite |

### Stable node IDs

Sequences create IDs using a segment name and a padded number:

```text
intro_001
intro_002
help_012
```

Character dialogue automatically uses the node ID as its voice ID. Keep IDs stable when renaming or inserting content. A node ID is the filename of its MP3 recording, so renaming a node may require renaming or reimporting the associated recording.

To reuse an existing spoken recording for the same text and speaker, use an explicit `voice` value:

```js
M('The same text.', { voice: 'tula_003' })
```

### Adding a scene

Add the background and optional audio first, then register the scene in `src/config/scenes.js`:

```js
export const SCENES = {
  // existing scenes...
  rooftop: {
    bg: 'rooftop',
    music: 'holding_your_hand',
    ambience: 'campus_night_ambience',
  },
};
```

Place a matching file in `src/assets/backgrounds/` and use:

```js
N('The story has reached the rooftop.', { scene: 'rooftop' })
```

## Assets

Vite discovers assets by file name. Adding a correctly named file to the matching folder requires no registry entry for backgrounds, music, ambience, SFX, voice, UI, or sprites.

| Asset | Location | Naming convention |
|---|---|---|
| Background | `src/assets/backgrounds/` | `<scene>.png` |
| Music | `src/assets/music/` | `<track-id>.mp3` |
| Ambience | `src/assets/ambience/` | `<ambience-id>.mp3` |
| Sound effects | `src/assets/sfx/<group>/` | `<effect-id>.mp3` |
| Character voice | `src/assets/voice/` | `<node-id>.mp3` |
| Sprite | `src/assets/characters/<id>/` | `<expression>.png` |
| Menu art | `src/assets/ui/` | `title.png`, `select.png`, `pause.png` |

Supported asset formats include MP3, OGG, WAV, and M4A for audio; PNG and WebP for sprites; and PNG, JPG, JPEG, and WebP for backgrounds and UI.

MP3 is the safest default for the supplied project and browser audio checks.

### Character sprites

Characters use folders named by character ID:

```text
src/assets/characters/
├── dennis/
├── mercedes/
├── quianna/
├── zoraida/
├── janika/
├── angelique/
├── judeska/
└── dangelo/
```

The current neutral sprites are:

| Dennis | Mercedes | Quianna | Zoraida |
|---|---|---|---|
| ![Dennis](src/assets/characters/dennis/neutral.png) | ![Mercedes](src/assets/characters/mercedes/neutral.png) | ![Quianna](src/assets/characters/quianna/neutral.png) | ![Zoraida](src/assets/characters/zoraida/neutral.png) |

| Janika | Angelique | Judeska | Dangelo |
|---|---|---|---|
| ![Janika](src/assets/characters/janika/neutral.png) | ![Angelique](src/assets/characters/angelique/neutral.png) | ![Judeska](src/assets/characters/judeska/neutral.png) | ![Dangelo](src/assets/characters/dangelo/neutral.png) |

Each folder currently contains `neutral.png`. Add expressions as files such as `happy.png`, `angry.png`, or `sad.png`, then use:

```js
M('I am glad to see you.', { expr: 'happy' })
```

The engine falls back to `neutral.png`. If no sprite exists, it uses the project placeholder behavior.

Character positions and stage spacing are configured in `src/config/characters.js` and `src/styles/main.css`.

### Menu hotspots

Menu artwork and clickable areas are separate:

- `src/assets/ui/title.png`
- `src/assets/ui/select.png`
- `src/assets/ui/pause.png`
- `src/config/menus.js`

Set `DEBUG_HOTSPOTS` in `src/config/menus.js` to draw hotspot outlines while adjusting menu artwork.

## Audio

The audio manager provides four independent categories:

- Music
- Environmental ambience
- Sound effects
- Character voices

Each category has its own volume and mute setting. Overall volume and **Mute all** apply to every category.

Additional behavior:

- Scene music and ambience start or change without restarting tracks that remain the same
- Ambience loops crossfade rather than leaving a gap
- Sound effects play once only when advancing forward
- Rewind, loading a save, and skipping do not replay effects
- Character voice playback lowers music and ambience when voice ducking is enabled
- Pause pauses and resumes all live audio
- Missing or unreadable files remain silent and are reported by the Audio check

All ambience and story-effect IDs must be present in `src/config/audio.js` or `npm run check` will report an unknown ID.

Audio mappings, inventory, missing assets, and implementation details are documented in [docs/AUDIO.md](docs/AUDIO.md).

### Adding a sound effect

1. Place the file at `src/assets/sfx/<group>/<id>.mp3`.
2. Add the ID to `SFX_INFO` in `src/config/audio.js`.
3. Trigger it from a story node:

```js
N('The bell rings.', { sfx: 'school_bell' })
```

Delayed or multiple effects can use:

```js
N('Two effects happen.', {
  sfx: [
    'debris_pickup',
    { id: 'diorama_pieces', delay: 900, volume: 0.8 },
  ],
})
```

## Voice recordings

Character dialogue nodes use stable MP3 filenames:

```text
src/assets/voice/intro_009.mp3
src/assets/voice/help_002.mp3
```

The game:

- Starts the voice for the current character dialogue node
- Stops the voice when the player advances
- Waits for voice playback in Auto mode
- Preloads the next line's voice file
- Treats missing files as silent

The project currently contains 146 directly installed voice MP3s. Some dialogue therefore remains silent until its recording is supplied.

To import a folder of named recordings:

```bash
node scripts/import-voice.mjs "C:\recordings"
```

The importer matches recordings to dialogue by speaker and text. It ignores punctuation when matching. Run it again whenever new recordings are added.

If a recording differs from the displayed text, add a matching override in `scripts/import-voice.mjs`.

Voice status is maintained in [docs/VOICE_STATUS.txt](docs/VOICE_STATUS.txt).

## Saves and settings

Browser storage keys:

```text
save.v1       Current story node and route state
endings.v1    List of endings the player has seen
```

Settings are saved separately in browser `localStorage`.

- Autosave advances at every entered story node
- Rewind history exists for the current play session and is not written to disk
- Continue restores the saved story node
- Ending the story removes the active autosave
- Seen endings remain stored for the ending tracker
- Clearing browser site data resets the save, ending list, and settings

Saved state is route-specific but contains no server or account data.

## Production build and deployment

Build the game:

```bash
npm run build
```

The deployable files are written to `dist/`.

Preview the build locally:

```bash
npm run preview
```

The Vite configuration uses a relative base path:

```js
base: './'
```

This allows the build to be uploaded to a subfolder on a static host. It can also be served as ordinary static files.

Deploy the contents of `dist/` to any static hosting service or web server. Do not deploy the repository root as though it were the built application.

## Validation and testing

Run the story validator:

```bash
npm run check
```

It checks:

- Missing story nodes and dangling links
- Dead-end nodes
- Unreachable nodes
- Route reachability for all six endings
- Unknown or malformed SFX entries
- Unknown ambience entries
- Voice IDs and shared voice consistency

Simulate every supported route:

```bash
node scripts/simulate.mjs
```

Add `--audio` to see each route's music, ambience, and effect sequence:

```bash
node scripts/simulate.mjs --audio
```

Before shipping a change:

```bash
npm run check
node scripts/simulate.mjs
npm run build
npm run preview
```

Then manually test one route in Chrome or Edge, including dialogue, choices, rewind, settings, pause, audio, and autosave/continue.

## Project documentation

- Game design document and senior project documentation are supplied alongside the source package
- [Branch map](docs/BRANCH_MAP.md) - Story decisions, shared scenes and ending routes
- [Audio design](docs/AUDIO.md) - Music, ambience, SFX, voice ducking and asset inventory
- [Voice status](docs/VOICE_STATUS.txt) - Recording inventory and missing voice lines
- [Implementation checklists](docs/CHECKLISTS.md) - Remaining work and manual test items

## Known limitations

- Only Episode 1 is implemented
- English is the only available language
- The one optional `students_snicker` effect is currently missing
- One character voice recording is still missing: `e1_class1_013`
- Character folders contain neutral sprites only
- Missing voice, music, ambience, and SFX files are silent rather than blocking gameplay
- Fullscreen is controlled by the browser and is not remembered
- Firefox may require MP3 support configuration; Chrome or Edge is the safest test target
- Mobile and Safari behavior should receive additional manual testing

See [docs/CHECKLISTS.md](docs/CHECKLISTS.md) for remaining implementation and manual test items.

## Troubleshooting

### No audio plays

1. Use Chrome or Edge.
2. Click or press a key after loading the game.
3. Open Settings > Sound.
4. Verify **Mute all** and the category-specific mute are off.
5. Raise Overall volume and the relevant category volume.
6. Use an Audio check test button.

Browsers block audio until a user interaction occurs. The game shows a banner and retries playback after the next pointer or keyboard event.

### A specific voice recording is missing

Check that the file is named after the node ID and is directly inside `src/assets/voice/`:

```text
src/assets/voice/intro_009.mp3
```

After adding files, restart `npm run dev` so Vite discovers the new assets.

### `npm run check` reports an unknown sound

Add the ambience or effect ID to `src/config/audio.js`, or correct the typo in the story node.

### The dev server does not see a newly added asset

Stop the server with `Ctrl+C`, then run:

```bash
npm run dev
```

### The production build does not load assets

Serve the built `dist/` directory through HTTP or a static host. Some browser restrictions make direct `file://` loading unreliable. The relative Vite base should place assets correctly below the deployed subfolder.

### Local save or settings look wrong

Open browser developer tools and remove the Mi Stimabu site storage for this origin, or use your browser's site-data reset. This clears `save.v1`, `endings.v1`, and saved settings.
