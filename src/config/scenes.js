// Scene presets. A story node with `scene: 'classroom'` switches to that scene.
// bg        : file name (without extension) in src/assets/backgrounds/
// music     : file name (without extension) in src/assets/music/, or null for none.
// musicGain : optional extra level for this scene's music (0..1), e.g. a quieter library.
// ambience  : file name (without extension) in src/assets/ambience/, or null for none.
// The same music / ambience keeps playing (no restart) when the next scene uses it too.
// Story nodes can override music / ambience for a moment (see src/story/helpers.js).
//
// Music review (tracks measured for tempo, key, brightness and loudness):
// - hallway: no music. The corridor scene is the bullying of Quianna; the earlier playful
//   classroom track worked against it, so the corridor ambience carries the scene.
// - library: same track, a little quieter, so the library stays calm.
// Everything else keeps its original assignment. See docs/AUDIO.md for the full mapping.
export const SCENES = {
  dorm:         { bg: 'dorm',         music: 'glimmer_positive_loop',   ambience: 'dorm_morning_ambience' },
  campus_day:   { bg: 'campus_day',   music: 'glimmer_positive_loop',   ambience: 'campus_day_ambience' },
  classroom:    { bg: 'classroom',    music: 'glimmer_twinkle_sparkle', ambience: 'classroom_ambience' },
  hallway:      { bg: 'hallway',      music: null,                      ambience: 'hallway_ambience' },
  gym:          { bg: 'gym',          music: 'glimmer_positive_loop',   ambience: 'gym_ambience' },
  lab:          { bg: 'lab',          music: 'glimmer_twinkle_sparkle', ambience: 'lab_ambience' },
  library:      { bg: 'library',      music: 'love_spell', musicGain: 0.75, ambience: 'library_ambience' },
  cafeteria:    { bg: 'cafeteria',    music: 'sugary_love',             ambience: 'cafeteria_ambience' },
  cafe:         { bg: 'cafe',         music: 'holding_your_hand',       ambience: 'cafe_ambience' },
  campus_night: { bg: 'campus_night', music: 'holding_your_hand',       ambience: 'campus_night_ambience' },
};
