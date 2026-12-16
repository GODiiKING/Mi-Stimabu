// Clickable areas laid over your menu artwork. Rectangles are [x, y, width, height]
// in pixels of the 1920x1080 images. Set DEBUG_HOTSPOTS = true to outline them.
export const DEBUG_HOTSPOTS = false;

export const TITLE_ITEMS = [
  { id: 'start', label: 'Start Game', rect: [859, 902, 201, 69] },
];

export const SELECT_ITEMS = [
  { id: 'episode1', label: 'Episode 1', rect: [559, 901, 383, 71] },
  { id: 'settings', label: 'Settings', rect: [977, 901, 383, 71] },
];

export const PAUSE_ITEMS = [
  { id: 'resume', label: 'Resume', rect: [768, 413, 384, 69] },
  { id: 'settings', label: 'Settings', rect: [768, 511, 384, 70] },
  { id: 'exit', label: 'Exit to menu', rect: [768, 610, 384, 70] },
];

// Music on the episode-select screen (file name in src/assets/music, no extension). null = silent.
// Browsers block sound until the first click, so the title screen itself stays silent.
export const MENU_MUSIC = 'sora';
