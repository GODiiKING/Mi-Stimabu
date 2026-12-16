export const isFullscreen = () => !!document.fullscreenElement;
export async function toggleFullscreen(force) {
  try {
    const want = force === undefined ? !isFullscreen() : force;
    if (want && !isFullscreen()) await document.documentElement.requestFullscreen();
    else if (!want && isFullscreen()) await document.exitFullscreen();
  } catch { /* fullscreen can be blocked by the browser */ }
}
