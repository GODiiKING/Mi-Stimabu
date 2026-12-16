// Auto-discovers asset files at build time. Nothing to register by hand:
// just put correctly named files in the folders below.
const nameOf = (path) => path.split('/').pop().replace(/\.[^.]+$/, '');
const index = (files) => Object.fromEntries(Object.entries(files).map(([p, url]) => [nameOf(p), url]));

export const BACKGROUNDS = index(import.meta.glob('../assets/backgrounds/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' }));
export const MUSIC = index(import.meta.glob('../assets/music/*.{mp3,ogg,wav,m4a}', { eager: true, query: '?url', import: 'default' }));
// Ambience loops (src/assets/ambience/<id>.mp3) and sound effects (src/assets/sfx/<group>/<id>.mp3).
// Effects may sit in any sub-folder; they are looked up by file name only.
export const AMBIENCE = index(import.meta.glob('../assets/ambience/*.{mp3,ogg,wav,m4a}', { eager: true, query: '?url', import: 'default' }));
export const SFX = index(import.meta.glob('../assets/sfx/**/*.{mp3,ogg,wav,m4a}', { eager: true, query: '?url', import: 'default' }));
// Voice files are named after the story node id, e.g. help_002.mp3
export const VOICE = index(import.meta.glob('../assets/voice/*.{mp3,ogg,wav,m4a}', { eager: true, query: '?url', import: 'default' }));

// Menu artwork: ui/title.png, ui/select.png, ui/pause.png -> UI.title / UI.select / UI.pause
export const UI = index(import.meta.glob('../assets/ui/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' }));

// characters/<id>/<expression>.png  ->  SPRITES['mercedes/neutral']
const spriteFiles = import.meta.glob('../assets/characters/*/*.{png,webp}', { eager: true, query: '?url', import: 'default' });
export const SPRITES = Object.fromEntries(
  Object.entries(spriteFiles).map(([p, url]) => {
    const parts = p.split('/');
    return [`${parts[parts.length - 2]}/${nameOf(p)}`, url];
  }),
);

export function spriteUrl(character, expression = 'neutral') {
  return SPRITES[`${character}/${expression}`] || SPRITES[`${character}/neutral`] || null;
}
