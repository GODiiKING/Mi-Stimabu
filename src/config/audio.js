// Audio catalogue and tuning. Pure data and functions (no browser APIs), so
// `npm run check` can validate the audio references in the story from Node.
//
// Files are discovered automatically (see assets.js):
//   src/assets/ambience/<id>.mp3          looped environment sound, chosen per scene
//   src/assets/sfx/<group>/<id>.mp3       one-shot effects, triggered by story nodes
// The ids below document what each file is for. A referenced file that is
// missing is simply silent and is listed in Settings > Sound > Audio check.

export const AUDIO_TUNING = {
  switchDelayMs: 120,        // a new music/ambience track starts after this; rapid scene changes (skip) never start the tracks in between
  musicFadeInMs: 1200,
  musicFadeOutMs: 900,
  ambienceFadeInMs: 1500,
  ambienceFadeOutMs: 1200,
  loopCrossfadeSec: 1.5,     // ambience loops are crossfaded into themselves, so there is no gap at the loop point
  duck: { music: 0.6, ambience: 0.75 }, // volume factor while a character speaks (Settings > Sound > lower during voices)
  duckAttackMs: 250,
  duckReleaseMs: 800,
  duckHoldMs: 300,           // a gap shorter than this between two voice lines keeps the duck (no pumping)
  maxSfx: 6,                 // simultaneous one-shots; the oldest fades out if exceeded
  sfxStopFadeMs: 150,
};

// The seven music files differ by up to 7 dB in loudness (measured, EBU R128).
// These factors level them to about -18 LUFS so a track change never jumps in volume.
// A factor can only turn a track down, so the quietest tracks stay at 1.
export const MUSIC_TRACK_GAIN = {
  glimmer_love_loop: 1,          // -22.3 LUFS (quietest)
  glimmer_positive_loop: 0.78,   // -15.8
  glimmer_twinkle_sparkle: 1,    // -18.2
  holding_your_hand: 0.91,       // -17.2
  love_spell: 0.82,              // -16.3
  sora: 0.82,                    // -16.3
  sugary_love: 0.7,              // -14.9 (loudest)
};

export const AMBIENCE_INFO = {
  dorm_morning_ambience: 'Quiet bedroom room tone, birds and a dove outside the window, faint distant traffic',
  dorm_radio_ambience: 'Bedroom room tone with the clock radio on: soft hiss, crackle and mains hum',
  dorm_night_ambience: 'Quiet bedroom at night, crickets outside the window',
  campus_day_ambience: 'Outdoor campus: breeze, birds, distant students, passing footsteps',
  campus_night_ambience: 'Campus at night: crickets, soft wind, very distant traffic',
  classroom_ambience: 'Occupied classroom: low unintelligible murmur, chairs, pencils, pages, room tone',
  hallway_ambience: 'School corridor: reverberant crowd murmur, passing footsteps, lockers',
  gym_ambience: 'Indoor sports hall: basketballs, sneaker squeaks, running, big reverb, distant voices',
  library_ambience: 'Very quiet library: room tone, page turns, a creak, soft steps, rare whispers',
  cafeteria_ambience: 'Busy lunchtime: dense crowd murmur, trays, plates, cutlery, chairs',
  lab_ambience: 'Science lab: fume-hood fan, low murmur, glass clinks, stools',
  cafe_ambience: 'School café: relaxed murmur, cups and saucers, spoon stirring, grinder and steam wand',
};

// volume: default level of that effect (0..1), multiplied by the Sound-effects slider.
export const SFX_INFO = {
  alarm_clock: { description: 'Digital clock-radio alarm beeping', volume: 0.9 },
  radio_on: { description: 'Radio switching on, tuning static settling into hiss', volume: 0.9 },
  school_bell: { description: 'Electric school bell ringing in the corridor', volume: 0.8 },
  collision_thud: { description: 'Two people colliding (body impact)', volume: 1 },
  diorama_crash: { description: 'Cardboard and plaster diorama crushing, plastic pieces scattering', volume: 1 },
  chair_sit: { description: 'Chair pulled out, someone sits down', volume: 1 },
  chalk_write: { description: 'Chalk writing on the board', volume: 0.9 },
  book_slam: { description: 'A book slammed down on a library table', volume: 0.9 },
  page_turn: { description: 'Several book pages turned', volume: 1 },
  book_tap: { description: 'Two finger taps on a book cover', volume: 1 },
  notebook_flip: { description: 'Flipping quickly through a notebook', volume: 1 },
  debris_pickup: { description: 'Picking up sticky cardboard and plastic pieces', volume: 1 },
  diorama_pieces: { description: 'Handling and laying out diorama pieces on a table', volume: 1 },
  glassware: { description: 'Lab glassware handled: bottle set down, beakers, test tubes', volume: 1 },
  door_close: { description: 'Dorm room door closing with latch', volume: 0.9 },
  pullup_bar: { description: 'Gripping a pull-up bar, struggling, dropping to the floor', volume: 1 },
  ball_hit: { description: 'Rubber balls thrown and bouncing in the gym', volume: 0.9 },
  students_enter: { description: 'Students coming in: footsteps, bags, chairs, rising murmur', volume: 1 },
  students_leave: { description: 'Students leaving: chairs, footsteps, murmur fading', volume: 1 },
  students_whisper: { description: 'Unintelligible whispers rippling through the class', volume: 1 },
  students_snicker: { description: 'A few students snickering (quiet, short)', volume: 0.8 },
  footsteps_walk: { description: 'Walking on campus pavement', volume: 1 },
  footsteps_run: { description: 'Someone sprinting off down the corridor', volume: 1 },
};

/** Normalises a node's `sfx` / `sfxStop` value: 'id' | {id, volume, delay} | an array of those. */
export function sfxList(spec) {
  if (!spec) return [];
  return (Array.isArray(spec) ? spec : [spec])
    .map((s) => (typeof s === 'string' ? { id: s } : s))
    .filter((s) => s && typeof s.id === 'string');
}

/** Every music / ambience / sfx id the scenes and story refer to. */
export function audioReferences(story, scenes) {
  const refs = { music: new Set(), ambience: new Set(), sfx: new Set() };
  for (const s of Object.values(scenes)) {
    if (s.music) refs.music.add(s.music);
    if (s.ambience) refs.ambience.add(s.ambience);
  }
  for (const n of Object.values(story)) {
    if (n.music) refs.music.add(n.music);
    if (n.ambience) refs.ambience.add(n.ambience);
    for (const s of sfxList(n.sfx)) refs.sfx.add(s.id);
  }
  return refs;
}
