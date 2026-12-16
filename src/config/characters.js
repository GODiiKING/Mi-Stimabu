// Character registry. Add sprites later by dropping files into
//   src/assets/characters/<id>/<expression>.png   (e.g. mercedes/neutral.png)
// 'neutral' is the default expression and the fallback for missing ones.
export const CHARACTERS = {
  dennis:   { name: 'Dennis',           color: '#5aa9ff', position: null },          // protagonist, no sprite on stage
  mercedes: { name: 'Mercedes',         color: '#ff7eb0', position: 'right' },
  quianna:  { name: 'Quianna',          color: '#ff3b3b', position: 'left' },
  zoraida:  { name: 'Zoraida',          color: '#ff6a5c', position: 'centerLeft' },
  janika:   { name: 'Janika',           color: '#ffc14d', position: 'centerRight' },
  angelique:{ name: 'Angelique',        color: '#4fd1a5', position: 'centerLeft' },
  judeska:  { name: 'Judeska Maduro',   color: '#d9a066', position: 'center' },
  dangelo:  { name: 'Dangelo Pietersz', color: '#6fb3a0', position: 'center' },
  radio:    { name: 'Radio',            color: '#c0c7d1', position: null },          // voice only
  unknown:  { name: '???',              color: '#b0b0b0', position: null },
};

// Script speaker label -> character id
export const SPEAKER_IDS = {
  'Dennis': 'dennis',
  'Mercedes': 'mercedes',
  'Quianna': 'quianna',
  'Zoraida': 'zoraida',
  'Janika': 'janika',
  'Angelique': 'angelique',
  'Judeska Maduro': 'judeska',
  'Dangelo Pietersz': 'dangelo',
  'Radio': 'radio',
  '???': 'unknown',
};

// Horizontal centre of each stage position, in % of stage width.
export const POSITIONS = { left: 18, centerLeft: 34, center: 50, centerRight: 66, right: 82 };
// Slot order used to find the nearest free slot when a character's own slot is taken.
export const SLOT_ORDER = ['left', 'centerLeft', 'center', 'centerRight', 'right'];

// When a character with a position speaks, put them on stage automatically.
export const AUTO_STAGE_SPEAKERS = true;
// Show a labelled silhouette when no sprite file exists for that character.
export const SHOW_SPRITE_PLACEHOLDERS = true;

// Distance between neighbouring characters on stage, in % of stage width (smaller = tighter group).
export const GROUP_SPACING = 13;
