# Implementation checklist

- [x] Vue 3 + Vite + JavaScript project, no backend
- [x] Dialogue engine separated from UI (`src/engine/StoryEngine.js`)
- [x] Story in data files with stable ids (`src/story/*.js`), 154 voiced + 136 narration nodes
- [x] All six endings reachable, shared scenes stored once
- [x] Title screen (fallback until artwork supplied) with real Start button + hotspot support
- [x] Gameplay UI: backgrounds, sprite layer + placeholders, dialogue box, choices, transitions, shake
- [x] Pause menu, settings (Gameplay / Sound / Controls / Video), saved to localStorage
- [x] Audio manager: voice per line, music per scene, 3 volumes, mutes, missing files ignored
- [x] Audio upgrade: ambience per scene (12 loops), 22 story-event sound effects, 5 volumes + 5 mutes, ducking, pause/skip/rewind safe (docs/AUDIO.md)
- [ ] Optional sound `src/assets/sfx/environment/students_snicker.mp3` (docs/AUDIO.md, section F)
- [x] Autosave / Continue / Restart, endings tracker
- [x] Title, episode-select and pause artwork installed with real hotspots
- [x] Sprites for all 8 characters installed; music for scenes installed
- [x] Voice recordings installed: 146 of 147 spoken lines (see docs/VOICE_STATUS.txt)
- [ ] Recording for `e1_class1_013` (Quianna: "No one likes a show-off, Quianna...")
- [x] All 11 reply prompts offer their optional extra answers; every answer continues the same scene
- [ ] Episode 2 / Episode 3 (no story supplied; buttons are inactive)
- [ ] Your answers to the items in docs/BRANCH_MAP.md

# Test checklist (tick these on your machine)

Automated (already passing here): `npm run check`, `node scripts/simulate.mjs`, `npm run build`, and a Chromium playthrough of Ending 1 and Ending 3 with zero console errors.

Manual:
- [ ] `npm run dev` opens the game; title screen shows; Start Game opens the episode screen; Episode 1 starts the story
- [ ] Music: Sora on the episode screen; scene tracks change between scenes (Chrome/Edge/Firefox play .m4a)
- [ ] Start Game begins at "It is March 23, 2030."
- [ ] Click and Space/Enter advance; clicking mid-typing completes the line first
- [ ] Choices work by mouse and keys 1/2; single-button prompts continue the scene
- [ ] Play all six routes (see docs/BRANCH_MAP.md table); each shows its Ending screen
- [ ] Backgrounds change per scene and are not darkened by the game
- [ ] Esc opens the pause artwork; Resume / Settings / Exit to menu work; Continue saved game appears on the episode screen
- [ ] Settings: text speed, auto time, skip toggle, volumes, mutes, screen shake, fullscreen
- [ ] Refresh the page: settings stay; Continue returns to the same line
- [ ] Add a voice file (e.g. `src/assets/voice/intro_009.mp3`): it plays on that line only, and stops on advance
- [ ] Add `src/assets/music/classroom_theme.mp3` and set `music: 'classroom_theme'` for `classroom` in `src/config/scenes.js`: it loops across the scene
- [ ] Missing audio never crashes the game
- [ ] Ambience changes with each location and does not restart between lines; effects (alarm, radio, bells, collision, books) play once
- [ ] Settings > Sound: the 5 sliders and 5 mutes each affect only their own category; Test ambience / Test effects work
