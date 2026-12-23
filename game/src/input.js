// input.js — keyboard (arrows/WASD/space) and on-screen touch pedals.
export const keys = { left: false, right: false, up: false, down: false };
export let onUseItem = () => {};
export let onStart = () => {};
export function bindInput(handlers) {
  onUseItem = handlers.useItem;
  onStart = handlers.start;
  const map = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  };
  addEventListener('keydown', (e) => {
    if (map[e.code]) { keys[map[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space') { e.preventDefault(); onUseItem(); }
    if (e.code === 'Enter') onStart();
  });
  addEventListener('keyup', (e) => { if (map[e.code]) keys[map[e.code]] = false; });
}
// touch zones are reported by main.js from pointer events on the canvas
export const touch = { left: false, right: false, gas: false };
export function bindTouch(canvas, onTap) {
  const update = (e) => {
    touch.left = touch.right = touch.gas = false;
    for (const t of e.touches || []) {
      const x = t.clientX / innerWidth;
      const y = t.clientY / innerHeight;
      if (y > 0.62 && x < 0.24) touch.left = true;
      else if (y > 0.62 && x < 0.48) touch.right = true;
      else if (y > 0.55 && x > 0.76) touch.gas = true;
    }
  };
  canvas.addEventListener('touchstart', (e) => { update(e); onTap(e); }, { passive: true });
  canvas.addEventListener('touchmove', update, { passive: true });
  canvas.addEventListener('touchend', update, { passive: true });
  canvas.addEventListener('mousedown', onTap);
}
