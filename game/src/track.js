// track.js — the Sunset Harbor circuit: segments, curves, items, projection.
export const SEG_LEN = 200;
export const RUMBLE = 3;
export const ROAD_W = 2100;
export const CAM_H = 1150;
export const CAM_DEPTH = 0.84;
export const DRAW_DIST = 110;
export const PLAYER_Z = CAM_H * CAM_DEPTH;
export const MAX_SPEED = SEG_LEN * 62;
export const TOTAL_LAPS = 3;

const lastY = (segs) => (segs.length === 0 ? 0 : segs[segs.length - 1].p2.world.y);

function addSegment(segs, curve, y) {
  const n = segs.length;
  segs.push({
    index: n,
    curve,
    p1: { world: { x: 0, y: lastY(segs), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],
    cars: [],
    color: Math.floor(n / RUMBLE) % 2,
  });
}

function addRoad(segs, enter, hold, leave, curve, dy) {
  const startY = lastY(segs);
  const endY = startY + dy * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(segs, curve * (n / enter), startY + (endY - startY) * (n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(segs, curve, startY + (endY - startY) * ((enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(segs, curve * (1 - n / leave), startY + (endY - startY) * ((enter + hold + n) / total));
  }
}

export function buildTrack() {
  const segs = [];
  addRoad(segs, 45, 45, 45, 0, 0);          // start straight past the grid
  addRoad(segs, 60, 60, 60, 2.2, 12);       // harbor sweep right, climbing
  addRoad(segs, 55, 55, 55, -3.4, -8);      // lighthouse hairpin left
  addRoad(segs, 45, 60, 45, 0, 18);         // sunset climb
  addRoad(segs, 60, 55, 60, 4.2, -14);      // cliff S-curve
  addRoad(segs, 55, 55, 55, -2.0, 6);       // market bend
  addRoad(segs, 45, 65, 45, 1.4, -12);      // final dash to the line
  // close the loop smoothly back to height 0
  const dy = -lastY(segs) / SEG_LEN;
  addRoad(segs, 40, 40, 40, -1.2, dy);
  const trackLength = segs.length * SEG_LEN;

  // roadside dressing: palms, lamps, billboards, grandstand flags
  for (let n = 10; n < segs.length; n += 6) {
    const side = (n / 6) % 2 === 0 ? -1 : 1;
    segs[n].sprites.push({ kind: n % 18 === 10 ? 'lamp' : 'palm', offset: side * (2.1 + (n % 5) * 0.22) });
  }
  for (let n = 60; n < segs.length; n += 110) {
    segs[n].sprites.push({ kind: 'board', offset: -2.6, label: ['HARBOR', 'TURBO!', 'LAP →', 'GO!'][(n / 110 | 0) % 4] });
    segs[n + 3].sprites.push({ kind: 'board', offset: 2.6, label: ['SUNSET', 'KART', '★ ★ ★', 'FINISH'][(n / 110 | 0) % 4] });
  }
  // item boxes in rows across the road, boost pads on the racing line
  const itemRows = [];
  for (let n = 90; n < segs.length - 20; n += 135) {
    for (const off of [-0.55, 0, 0.55]) itemRows.push({ seg: n, offset: off, taken: 0 });
  }
  const boostPads = [];
  for (let n = 150; n < segs.length - 20; n += 190) boostPads.push({ seg: n, offset: (n % 3 - 1) * 0.4 });
  const bananaRows = [];
  for (let n = 220; n < segs.length - 20; n += 260) bananaRows.push({ seg: n, offset: (n % 2 ? 0.35 : -0.35), taken: 0 });
  return { segments: segs, trackLength, itemRows, boostPads, bananaRows };
}

export function findSegment(track, z) {
  const n = track.segments.length;
  return track.segments[Math.floor(z / SEG_LEN) % n];
}

export function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + (p.screen.scale * p.camera.x * width) / 2);
  p.screen.y = Math.round(height / 2 - (p.screen.scale * p.camera.y * height) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * width) / 2);
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const overlap = (x1, w1, x2, w2, pct = 1) => {
  const half1 = (w1 * pct) / 2;
  const half2 = (w2 * pct) / 2;
  return !(x1 + half1 < x2 - half2 || x1 - half1 > x2 + half2);
};
export const increase = (start, inc, max) => {
  let r = start + inc;
  while (r >= max) r -= max;
  while (r < 0) r += max;
  return r;
};
export const fmtTime = (t) => {
  if (!isFinite(t)) return '--:--.-';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
};
