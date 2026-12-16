# Mi Stimabu — Audio design and implementation

Four independent audio categories: **Music**, **Ambience**, **Sound effects (SFX)** and **Character voices**.
Each has its own volume and mute; Overall volume and Mute all control all four.

---

## A. Implementation summary

| File | Change |
|---|---|
| `src/engine/audio.js` | Extended (same exports as before). Adds the ambience channel (gapless crossfade looping), one-shot SFX (several at once, max 6, double-trigger guard), voice ducking, fades on every start/stop, pause/resume of every channel, autoplay retry, missing-file tracking, and a debug snapshot used by the browser tests. Voice and music logic kept; music now fades in and is loudness-matched per track. |
| `src/config/audio.js` (new) | Catalogue of every ambience/SFX id with a description, timing/ducking values, per-track music levels, and helpers used by the game and by `npm run check`. |
| `src/config/assets.js` | Auto-discovers `src/assets/ambience/*` and `src/assets/sfx/**/*` (same pattern as music/voice). |
| `src/config/scenes.js` | Every scene now has an `ambience`. Hallway music set to none, library music slightly quieter (see C). |
| `src/engine/StoryEngine.js` | Scene state carries `ambience`; a node can override `ambience` the same way it could already override `music`. |
| `src/stores/settings.js` | New: `ambience`, `sfx`, `muteAmbience`, `muteSfx`, `ducking`. Old saved settings load fine (new keys get defaults). |
| `src/stores/game.js` | Records how the player reached a line (`forward`, `rewind`, `load`, `start`) so effects only play when moving forward. |
| `src/components/GameScreen.vue` | Sets music + ambience per scene, plays/stops node effects, preloads the next line's effects, stops effects on skip/rewind/scene change, fades ambience out when leaving the story. |
| `src/components/SettingsPanel.vue`, `src/styles/main.css` | 5 sliders, 5 mutes, ducking option, extended Audio check (4 test buttons, file counts, missing files). |
| `src/story/*.js` | Only added `sfx` / `sfxStop` / `music` / `ambience` properties to 32 source lines (33 nodes: the Tula lesson is shared by two routes). No text, id, order, choice or branch changed (verified by comparing the story graph before and after). |
| `scripts/validate-story.mjs` | Also validates every audio id in the story against the catalogue. |
| `scripts/simulate.mjs` | Also checks the audio files exist; `--audio` prints the music / ambience / SFX sequence of every ending. |
| `scripts/audio-gen/` (new) | The generator that made all new sounds (Python). |
| `src/assets/ambience/`, `src/assets/sfx/` (new) | 12 ambience loops (5.6 MB), 22 effects (1.1 MB). |

**How a sound is triggered** (in `src/story/*.js`):

```js
N('The bell rings and all the students file out.', { sfx: ['school_bell', { id: 'students_leave', delay: 900 }] }),
N('...the alarm always triggers the radio...', { sfxStop: 'alarm_clock', sfx: 'radio_on', ambience: 'dorm_radio_ambience' }),
```

**Rules the engine follows**
- Music and ambience change only when the id changes; the same track never restarts. New track fades in, old fades out. Tracks requested for less than 0.12 s (fast skipping) are never started.
- Ambience loops: two copies crossfade 1.5 s before the end, so there is no gap at the loop point (browsers leave a small gap when they loop an MP3 themselves).
- Effects play once, when the player moves **forward** onto the line. Not on rewind, not when loading a save, not while skipping, not on re-render. On rewind or a new location, effects still ringing fade out.
- Ducking: while a voice line plays, music goes to 60 % and ambience to 75 % of their level, back up 0.3 s after the line ends (no pumping between lines). Can be turned off.
- Pause pauses every channel; resume continues them. Effects that were due during the pause are dropped.
- Missing or broken files: silent, the game continues, the file is listed in the Audio check.

---

## B. Audio asset inventory

**Source and licence for all 34 files:** made for this project by `scripts/audio-gen/generate_audio.py`. Everything is synthesised from scratch (noise, filters, resonators, synthetic reverb). The crowd murmur and whispers are built from the game's own voice recordings: short fragments are reversed, re-pitched, overlapped (6–22 at once) and low-passed, so no word can be understood and no character is recognisable. No third-party audio and no AI audio service was used. You own these files as part of the game; no attribution required.

Levels are loudness-normalised (EBU R128, LUFS). Voice lines measure about −22 LUFS, so the ambiences sit 8–20 dB under dialogue.

### Ambience loops — `src/assets/ambience/` (40 s, seamless, MP3 96 kbps)

| File | Purpose / content | Used in | LUFS |
|---|---|---|---|
| `dorm_morning_ambience.mp3` | Bedroom room tone, birds and a dove outside, faint traffic | dorm (morning) | −41 |
| `dorm_radio_ambience.mp3` | Same room with the clock radio on: soft hiss, crackle, hum | intro, while the radio talks | −38 |
| `dorm_night_ambience.mp3` | Bedroom at night, crickets outside | end of Ending 3 | −42 |
| `campus_day_ambience.mp3` | Breeze, birds, distant students, passing footsteps | campus_day | −35 |
| `campus_night_ambience.mp3` | Crickets, soft wind, very distant traffic | campus_night | −38 |
| `classroom_ambience.mp3` | Low unintelligible murmur, chairs, pencils, pages | classroom | −35 |
| `hallway_ambience.mp3` | Reverberant murmur, passing footsteps, lockers | hallway | −32 |
| `gym_ambience.mp3` | Basketballs, sneaker squeaks, running, big hall reverb | gym | −31 |
| `library_ambience.mp3` | Near silence: page turns, a creak, soft steps, rare whispers | library | −40 |
| `cafeteria_ambience.mp3` | Dense murmur, trays, plates, cutlery, chairs | cafeteria | −30 |
| `lab_ambience.mp3` | Fume-hood fan, low murmur, glass clinks, stools | lab | −36 |
| `cafe_ambience.mp3` | Relaxed murmur, cups and saucers, spoon, grinder, steam wand | cafe | −33 |

### Sound effects — `src/assets/sfx/<group>/` (MP3 128 kbps)

| File | Purpose | Story event |
|---|---|---|
| `events/alarm_clock.mp3` | Clock-radio beeping, 3.8 s | "The alarm goes off!", "your clock BLARES now" |
| `events/radio_on.mp3` | Switch click, tuning static settling | "The alarm always triggers the radio" |
| `events/school_bell.mp3` | Electric school bell, 4.8 s | 4 bells in the script |
| `events/collision_thud.mp3` | Body impact | "You turn just in time to SLAM into another student" |
| `events/diorama_crash.mp3` | Cardboard/plaster crushing, plastic bits scattering | same moment, 0.12 s later |
| `interaction/chair_sit.mp3` | Chair pulled out, sitting | "So, you sit." |
| `interaction/chalk_write.mp3` | Chalk on board | "She writes out Day of the Freedom Struggle on the board." |
| `interaction/book_slam.mp3` | Book slammed on a table | "Mercedes slams a book down" |
| `interaction/page_turn.mp3` | Three pages | "You look through the books" |
| `interaction/book_tap.mp3` | Two taps on a cover | "Mercedes taps the book" |
| `interaction/notebook_flip.mp3` | Quick notebook flip | "then checks his notebook" |
| `interaction/debris_pickup.mp3` | Sticky cardboard + plastic pieces | "You bend down to help her pick up the pieces." |
| `interaction/diorama_pieces.mp3` | Pieces handled on a table | "She is examining each piece" |
| `interaction/glassware.mp3` | Bottle, beakers, test tubes | "starts to gather and mess with chemicals" |
| `interaction/door_close.mp3` | Dorm door with latch | "You make it home... to your dorm room" |
| `interaction/pullup_bar.mp3` | Grip, struggle, drop | "you quickly fail to do pull-ups" |
| `interaction/ball_hit.mp3` | Balls thrown, bouncing | "Mostly throwing them at each other." |
| `environment/students_enter.mp3` | Steps, bags, chairs, rising murmur | "As the students start to trickle in" |
| `environment/students_leave.mp3` | Chairs, steps, murmur fading | "all the students file out" |
| `environment/students_whisper.mp3` | Unintelligible whispers | "the whispers start" |
| `environment/footsteps_walk.mp3` | Walking on pavement | "Passing through the main campus after PE" |
| `environment/footsteps_run.mp3` | Sprinting down the corridor, receding | "she sprints off to her next class" |

---

## C. Scene audio mapping

| Scene | Music | Ambience | Notes |
|---|---|---|---|
| dorm | glimmer_positive_loop | dorm_morning | Opening lines are silent (room + birds) until the radio switches on; the music starts with the radio. |
| campus_day | glimmer_positive_loop | campus_day | Music cuts out at the collision (see D). |
| classroom | glimmer_twinkle_sparkle | classroom | |
| hallway | **none** (was twinkle_sparkle) | hallway | Bullying scene: the playful track worked against it. |
| gym | glimmer_positive_loop | gym | |
| library | love_spell at 75 % | library | Quieter so the library stays calm. |
| cafeteria | sugary_love | cafeteria | |
| lab | glimmer_twinkle_sparkle | lab | |
| cafe | holding_your_hand | cafe | |
| campus_night | holding_your_hand | campus_night | Same track continues from the café, no restart. |
| episode screen | sora | — | Unchanged. |

**Moment overrides** (one node changes the track from there on):

| Line | Music | Ambience |
|---|---|---|
| `intro_001` "It is March 23, 2030." | silence | |
| `intro_007` radio switches on | glimmer_positive_loop | dorm_radio |
| `intro_016` "You check the clock: 7:50" | | dorm_morning (radio show over) |
| `collision_002` SLAM | silence | |
| `help2_007` "your hands bump" | glimmer_love_loop (was unused) | |
| `cafe2_011` home to the dorm (night) | holding_your_hand (instead of the upbeat dorm track) | dorm_night |
| `e1_class2_018` "This wasn't a good first day." | silence | |
| `e4_end_001` "You decided to nap" | silence | |

**Music review method.** I could not listen to the tracks, so I measured them (tempo, key, brightness, percussion, loudness): positive_loop D major 89 BPM bright; twinkle_sparkle A major 118 BPM playful; love_loop D major 89 BPM soft and short; love_spell G major 118 BPM; sugary_love 123 BPM, the busiest and loudest; holding_your_hand D major 74 BPM, dark and calm; sora E major, soft. The original assignments fit these measurements, so I kept them except for the hallway and the moments above. Loudness between tracks differed by 7 dB, so each track now has a level factor (`MUSIC_TRACK_GAIN`). Each change is one value in `scenes.js` or one property on a story line, easy to revert.

**Known music issue (not changed):** several tracks fade out in their last seconds (for example `glimmer_love_loop` drops ~15 dB in its last 4 s), so their native loop has a dip. The files were preserved as asked; re-exporting them as clean loops would fix it.

### Script vs implemented story (differences that affect audio)
- Ending 1: "roaming around the school" happens while the background stays the classroom, so the classroom ambience continues there.
- Ending 5 lists "Oh... Oh no..." twice; the game has it once (one effect, no change).
- Everything else that the script describes physically (alarm, radio, bells, collision, diorama, books, glassware) exists on the same lines in the game.

---

## D. Story event SFX mapping

| Line id | Event | Effect | Routes |
|---|---|---|---|
| `intro_006` | The alarm goes off | alarm_clock | all |
| `intro_007` | Alarm triggers the radio | stop alarm, radio_on | all |
| `phone_001` | Clock BLARES at 8:30 | alarm_clock (louder) | 2–6 |
| `wake_up_001`, `e4_end_001` | Getting up / napping | stop alarm | |
| `e1_class1_005` | So, you sit | chair_sit | 1 |
| `e1_class1_006` | Students trickle in | students_enter | 1 |
| `e1_class1_032` | Writes on the board | chalk_write | 1 |
| `tula_007` / `e1_class1_039` | A snicker from the students | students_snicker (**missing file**, silent) | all except 4 |
| `whispers_001` | The whispers start | students_whisper | 2, 3, 5, 6 |
| `whispers_002` | Bell, students file out | school_bell + students_leave (0.9 s) | 2, 3, 5, 6 |
| `bully_tell2_012` | Late bell rings loudly | school_bell (louder) | 3, 6 |
| `bully_tell2_014` | Quianna sprints off | footsteps_run | 3, 6 |
| `bully_tell2_015`, `stay_out_002` | Fails the pull-ups | pullup_bar (0.6 s) | 2, 3, 5, 6 |
| `collision_001` | Walking across campus | footsteps_walk | 2, 3, 5, 6 |
| `collision_002` | SLAM | collision_thud + diorama_crash | 2, 3, 5, 6 |
| `help_001` | Picking up the pieces | debris_pickup | 3, 5 |
| `help2_012` | Throwing balls | ball_hit | 3, 5 |
| `help2_014` | Checks his notebook | notebook_flip | 3, 5 |
| `help3_007` | Examining each piece | diorama_pieces | 3, 5 |
| `lib1_005` | Slams a book down | book_slam | 3, 5 |
| `lib2_002` | Looking through books | page_turn | 3, 5 |
| `lib2_004` | Taps the book | book_tap | 3, 5 |
| `lunch_001` | As the bell rings | school_bell | 3, 5 |
| `science_012` | Gather and mess with chemicals | glassware | 3, 6 |
| `science_014` | The BELL RINGS | school_bell | 3, 6 |
| `cafe2_011` | Home to the dorm room | door_close | 3 |

Every cue is on a narration line, so no effect ever starts on top of a voice line. No violence, accidents or reactions were added that the script does not describe. Laughing, giggling and the radio presenter are left to the existing recordings / silence (no artificial voices).

`node scripts/simulate.mjs --audio` prints the full music, ambience and effect sequence of each ending.

---

## E. Settings changes

Settings › Sound:
- Sliders: Overall volume, Background music (60 %), **Environmental ambience (80 %)**, **Sound effects (80 %)**, Character voices (100 %).
- Mutes: Mute all, Mute music, **Mute ambience**, **Mute sound effects**, Mute voices. Each mutes only its category; Mute all mutes everything.
- **Lower music & ambience while characters speak** (on by default).
- Audio check: file counts for all four categories, MP3 support, files the story refers to but that are not installed, last error, and Test music / ambience / effects / voice (work while the game is paused).

Changes apply immediately, are saved with the existing storage, restored on reload, and reset by "Reset to defaults".

---

## F. Missing assets

| Expected file | What it should be | Where to get it | Licence notes |
|---|---|---|---|
| `src/assets/sfx/environment/students_snicker.mp3` | 1.5–2.5 s: a few students (3–5) snickering quietly, classroom room sound, no words, starts at once, fades out. | [Pixabay: classroom laugh](https://pixabay.com/sound-effects/search/classroom%20laugh/) or [Freesound: snicker](https://freesound.org/search/?q=snicker+laugh+group) | Pixabay: free in a game, no credit needed, don't redistribute the file on its own. Freesound: licence per sound; prefer CC0, CC-BY needs a credit line, avoid NonCommercial if the game may be sold. |

It is not generated because convincing laughter cannot be synthesised, and laughter made from the cast's voices would sound like the characters laughing. Until the file exists the moment is silent and the Audio check lists it.

**Optional upgrades.** The procedural sounds are clean and consistent, but recorded ones are more realistic for crowds and the bell. If you want to replace any file, keep the exact file name and roughly the LUFS level listed in B; the most worthwhile are `cafeteria_ambience`, `classroom_ambience`, `gym_ambience` and `school_bell`.

---

## G. Testing results (all run on this code)

| Test | Result |
|---|---|
| `npm run check` | Pass. Story graph OK, all 6 endings reachable, 27 nodes with effects, all audio ids valid. |
| `node scripts/simulate.mjs --audio` | Pass, 6/6 endings. Only missing file: `sfx/students_snicker` (optional). |
| `npm run build` | Pass. 187 MP3s bundled (146 voice + 7 music + 12 ambience + 22 SFX). |
| Browser: scene audio, SFX, ducking, rewind, pause, skip, auto, loop crossfade (headless Chromium, real key presses) | 42/42 checks pass |
| Browser: settings UI, persistence, reset, mutes, test buttons, all endings, muted play, Ending 3 line by line | 35/35 checks pass |
| Production build in the browser (`npm run preview`) | 9/9 checks pass: hashed audio files load, alarm/radio play, Endings 3 and 6 reached (Play Again works), ambience gone on the ending screen, no debug hook shipped, no console errors. While skipping, the one-line `campus_night` scene was passed in under 0.12 s, so its loop was correctly never started. |

Selected checks: alarm then radio; ambience changes per scene with only one loop left after each fade; same ambience never restarts across lines; rewind does not replay effects and restores the earlier scene's audio; pause stops all four channels and resume continues them; skip plays no effects and never stacks loops; auto-forward never cuts a voice line; loop point crossfades with one element afterwards; sliders and mutes affect only their category; all 6 endings reached, ambience gone on the ending screen; game completes with everything muted; Ending 3 played line by line fires all 23 effects once, in story order; no console errors.

Not tested: real speakers / listening (automated tests only check what plays and at what volume), Safari and Firefox (Chromium only), mobile.

---

## H. Manual instructions

**Add the missing snicker:** save it as `src/assets/sfx/environment/students_snicker.mp3`, restart `npm run dev`. No code change.

**Replace a sound:** overwrite the file with the same name (any of mp3, ogg, wav, m4a; keep one format per name).

**Add a new effect:** put the file in `src/assets/sfx/<any folder>/<id>.mp3`, add `<id>` to `SFX_INFO` in `src/config/audio.js`, then add `{ sfx: '<id>' }` to a line. `npm run check` reports typos.

**Change a scene's sound:** edit `music`, `ambience` or `musicGain` in `src/config/scenes.js`.

**Undo a design choice:** remove the property from the line listed in C (for example `music: null` on `intro_001` brings music back to the opening).

**Regenerate the procedural sounds** (needs Python 3 and ffmpeg):
```
pip install numpy scipy librosa soundfile pyloudnorm
python scripts/audio-gen/generate_audio.py                      # everything
python scripts/audio-gen/generate_audio.py --only gym_ambience  # one file
```
The output is reproducible (each sound has a fixed random seed).
