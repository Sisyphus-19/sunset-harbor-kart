// main.js — Sunset Harbor Kart: race state, physics, AI rivals, items, laps.
import { buildTrack, findSegment, SEG_LEN, PLAYER_Z, MAX_SPEED, TOTAL_LAPS, clamp, overlap, increase } from './track.js';
import { RIVALS, ITEMS } from './karts.js';
import { renderRace, renderHud, renderTitle, renderCountdown, renderFinish, W, H } from './render.js';
import { keys, touch, bindInput, bindTouch } from './input.js';
import { sfx, ensureAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = {
  track: buildTrack(),
  mode: 'title', // title | countdown | race | finish
  time: 0,
  position: 0,
  playerX: 0,
  speed: 0,
  maxSpeed: MAX_SPEED,
  steer: 0,
  lap: 1,
  raceTime: 0,
  lapStart: 0,
  bestLap: Infinity,
  place: 8,
  finalPlace: 8,
  item: null,
  boostT: 0, starT: 0, shieldT: 0, spinT: 0,
  countT: 3,
  message: '', messageUntil: 0,
  skyOffset: 0, hillOffset: 0,
  rivals: [],
  standings: [],
  showTouch: false,
  finishedAt: 0,
};

function makeRivals() {
  state.rivals = RIVALS.map((look, i) => ({
    look,
    offset: (i % 2 === 0 ? -0.45 : 0.45),
    z: 0,
    speed: 0,
    skill: 0.92 + i * 0.012, // later grid slots are a touch faster
    progress: 0, // total distance incl. laps
    lap: 1,
    place: i + 1,
    lean: 0,
    boosting: false,
    wobble: i * 1.7,
    finished: false,
  }));
}

state.placeKartsOnGrid = () => {
  // two columns of rival karts ahead of the player on the start straight
  state.rivals.forEach((r, i) => {
    const row = Math.floor(i / 2);
    r.z = (24 + (3 - row) * 8) * SEG_LEN;
    r.offset = i % 2 === 0 ? -0.45 : 0.45;
    r.progress = r.z;
    r.speed = 0;
    r.lap = 1;
    r.finished = false;
  });
  syncCarsToSegments();
};

state.placeRivalsNearPlayer = (spots) => {
  state.rivals.forEach((r, i) => {
    const spot = spots[i] || [i % 2 ? 0.5 : -0.5, -30 - i * 18];
    const [offset, ahead] = spot;
    r.z = increase(state.position + PLAYER_Z + ahead * SEG_LEN, 0, state.track.trackLength);
    r.offset = offset;
    r.progress = (state.lap - 1) * state.track.trackLength + state.position + PLAYER_Z + ahead * SEG_LEN;
    r.speed = MAX_SPEED * 0.82;
    r.boosting = ahead > 0 && i === 0;
    r.lap = state.lap;
  });
  syncCarsToSegments();
};

function syncCarsToSegments() {
  for (const seg of state.track.segments) seg.cars.length = 0;
  for (const r of state.rivals) findSegment(state.track, r.z).cars.push(r);
}

state.refreshStandings = () => {
  const playerProgress = (state.lap - 1) * state.track.trackLength + state.position + PLAYER_Z;
  const all = [
    { name: 'YOU', you: true, progress: playerProgress },
    ...state.rivals.map((r) => ({ name: r.look.name, you: false, progress: r.progress, rival: r })),
  ].sort((a, b) => b.progress - a.progress);
  all.forEach((e, i) => {
    if (e.you) state.place = i + 1;
    else e.rival.place = i + 1;
  });
  state.standings = all.map((e) => ({ name: e.name, you: e.you }));
  return all;
};

function say(msg, secs = 1.6) {
  state.message = msg;
  state.messageUntil = state.time + secs;
}

export function startRace() {
  ensureAudio();
  state.mode = 'countdown';
  state.countT = 3.2;
  state.position = 0;
  state.playerX = 0;
  state.speed = 0;
  state.lap = 1;
  state.raceTime = 0;
  state.lapStart = 0;
  state.bestLap = Infinity;
  state.item = null;
  state.boostT = state.starT = state.shieldT = state.spinT = 0;
  for (const b of state.track.itemRows) b.taken = 0;
  for (const b of state.track.bananaRows) b.taken = 0;
  makeRivals();
  state.placeKartsOnGrid();
  state.refreshStandings();
  state.lastCount = 4;
  statusEl.textContent = 'Race starting. 3 laps against 7 rivals.';
}

export function useItem() {
  if (state.mode !== 'race' || !state.item) return;
  const id = state.item.id;
  state.item = null;
  if (id === 'turbo') { state.boostT = 2.2; sfx.boost(); say('🚀 TURBO!', 1); }
  if (id === 'star') { state.starT = 4; state.boostT = Math.max(state.boostT, 1.2); sfx.boost(); say('⭐ STAR POWER!', 1.2); }
  if (id === 'shield') { state.shieldT = 6; sfx.pickup(); say('🛡 SHIELD UP!', 1); }
  if (id === 'banana') {
    const seg = findSegment(state.track, state.position);
    state.track.bananaRows.push({ seg: seg.index, offset: state.playerX, taken: 0, dropped: true });
    sfx.pickup(); say('🍌 BANANA DROPPED!', 1);
  }
}

function updateRivals(dt) {
  const playerProgress = (state.lap - 1) * state.track.trackLength + state.position + PLAYER_Z;
  for (const r of state.rivals) {
    if (r.finished) { r.speed = Math.max(0, r.speed - MAX_SPEED * dt * 0.4); }
    const seg = findSegment(state.track, r.z);
    // rubber-banding keeps the pack honest but beatable
    const gap = (r.progress - playerProgress) / SEG_LEN;
    let target = MAX_SPEED * r.skill * (gap > 90 ? 0.9 : gap < -90 ? 1.03 : 1);
    target *= 1 - Math.min(0.22, Math.abs(seg.curve) * 0.045);
    r.speed += clamp(target - r.speed, -MAX_SPEED * dt * 0.7, MAX_SPEED * dt * 0.32);
    r.z = increase(r.z, dt * r.speed, state.track.trackLength);
    r.progress += dt * r.speed;
    r.lap = Math.floor(r.progress / state.track.trackLength) + 1;
    if (r.lap > TOTAL_LAPS && !r.finished) { r.finished = true; r.finishTime = state.raceTime; }
    // steer toward a wobbling racing line, avoid the player a little
    const line = Math.sin(state.time * 0.5 + r.wobble) * 0.5 - seg.curve * 0.08;
    r.lean = clamp((line - r.offset) * 1.4, -1, 1);
    r.offset += clamp(line - r.offset, -dt * 0.55, dt * 0.55);
    r.boosting = state.starT <= 0 && gap < -40 && Math.sin(state.time + r.wobble) > 0.92;
  }
  syncCarsToSegments();
}

function updatePlayer(dt) {
  const playerSeg = findSegment(state.track, state.position + PLAYER_Z);
  const speedPct = state.speed / MAX_SPEED;
  const dx = dt * 2.1 * speedPct;
  const startPosition = state.position;

  state.steer = 0;
  if (state.spinT > 0) {
    state.spinT -= dt;
    state.speed = Math.max(0, state.speed - MAX_SPEED * dt * 0.9);
  } else {
    if (keys.left || touch.left) { state.playerX -= dx; state.steer = -1; }
    if (keys.right || touch.right) { state.playerX += dx; state.steer = 1; }
  }
  state.playerX -= dx * speedPct * playerSeg.curve * 0.31; // centrifugal push

  const boosting = state.boostT > 0 || state.starT > 0;
  if (state.boostT > 0) state.boostT -= dt;
  if (state.starT > 0) state.starT -= dt;
  if (state.shieldT > 0) state.shieldT -= dt;
  const topSpeed = MAX_SPEED * (boosting ? 1.22 : 1);
  if (keys.up || touch.gas) state.speed += MAX_SPEED * dt * (boosting ? 0.75 : 0.42);
  else state.speed -= MAX_SPEED * dt * 0.22;
  if (keys.down) state.speed -= MAX_SPEED * dt * 0.85;
  if (Math.abs(state.playerX) > 1 && state.speed > MAX_SPEED * 0.32) {
    state.speed -= MAX_SPEED * dt * 0.75; // grass drag
    if (Math.random() < dt * 8) say('OFF TRACK!', 0.5);
  }
  state.speed = clamp(state.speed, 0, topSpeed);
  state.playerX = clamp(state.playerX, -2.1, 2.1);

  state.position = increase(state.position, dt * state.speed, state.track.trackLength);
  state.skyOffset += playerSeg.curve * speedPct * dt * 26;
  state.hillOffset += playerSeg.curve * speedPct * dt * 60;

  // lap crossing
  if (state.position < startPosition && state.speed > 0) {
    const lapTime = state.raceTime - state.lapStart;
    if (state.lap >= 1 && lapTime > 5) state.bestLap = Math.min(state.bestLap, lapTime);
    state.lapStart = state.raceTime;
    state.lap += 1;
    if (state.lap > TOTAL_LAPS) return finishRace();
    sfx.lap();
    say(state.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${state.lap}/${TOTAL_LAPS}`, 1.8);
  }

  // collisions with rivals in the player's segment
  for (const car of playerSeg.cars) {
    if (state.speed > car.speed && overlap(state.playerX, 0.62, car.offset, 0.62, 0.85)) {
      if (state.starT > 0) {
        car.speed *= 0.35; car.offset += state.playerX < car.offset ? 0.7 : -0.7;
        sfx.bump(); say('💥 SMASH!', 0.8);
      } else {
        state.speed = car.speed * 0.92;
        state.playerX += state.playerX < car.offset ? -0.14 : 0.14;
        sfx.bump(); say('BUMP!', 0.6);
      }
    }
  }
  // item boxes
  for (const box of state.track.itemRows) {
    if (box.taken > 0) { box.taken -= dt; continue; }
    if (box.seg === playerSeg.index && !state.item && overlap(state.playerX, 0.6, box.offset, 0.5)) {
      box.taken = 9;
      // trailing racers get stronger items
      const pool = state.place >= 6 ? [ITEMS[1], ITEMS[0], ITEMS[0]] : state.place >= 3 ? ITEMS : [ITEMS[3], ITEMS[2], ITEMS[0]];
      state.item = pool[Math.floor(Math.random() * pool.length)];
      sfx.pickup();
      say(`${state.item.icon} ${state.item.label}! SPACE`, 1.2);
    }
  }
  // boost pads
  for (const pad of state.track.boostPads) {
    if (pad.seg === playerSeg.index && overlap(state.playerX, 0.6, pad.offset, 0.42)) {
      if (state.boostT <= 0.2) { sfx.boost(); say('⚡ BOOST PAD!', 0.8); }
      state.boostT = Math.max(state.boostT, 1.1);
    }
  }
  // bananas
  for (const b of state.track.bananaRows) {
    if (b.taken > 0) { b.taken -= dt; continue; }
    if (b.seg === playerSeg.index && overlap(state.playerX, 0.55, b.offset, 0.4)) {
      b.taken = 12;
      if (state.shieldT > 0 || state.starT > 0) { sfx.pickup(); say('🛡 BLOCKED!', 0.9); }
      else { state.spinT = 1.1; sfx.slip(); say('🍌 SLIP!', 1); }
    }
  }
}

function finishRace() {
  state.mode = 'finish';
  state.finishedAt = state.time;
  const all = state.refreshStandings();
  state.finalPlace = state.place;
  // anyone already finished ahead keeps their place
  const ahead = state.rivals.filter((r) => r.finished).length;
  state.finalPlace = Math.max(state.finalPlace, Math.min(8, ahead + 1));
  if (state.finalPlace === 1) sfx.fanfare(); else sfx.lap();
  statusEl.textContent = `Finished ${state.finalPlace} of 8 in ${state.raceTime.toFixed(1)} seconds.`;
  return all;
}

function update(dt) {
  state.time += dt;
  if (state.mode === 'countdown') {
    state.countT -= dt;
    const n = Math.ceil(state.countT);
    if (n !== state.lastCount && n >= 0) { state.lastCount = n; sfx.count(n === 0); }
    if (state.countT <= -0.55) { state.mode = 'race'; say('GO!', 0.8); }
    // revving on the grid
    state.speed = (keys.up || touch.gas) ? MAX_SPEED * 0.04 : 0;
  } else if (state.mode === 'race') {
    state.raceTime += dt;
    updatePlayer(dt);
    if (state.mode === 'race') updateRivals(dt);
    state.refreshStandings();
  } else if (state.mode === 'finish') {
    state.speed = Math.max(0, state.speed - MAX_SPEED * dt * 0.35);
    state.position = increase(state.position, dt * state.speed, state.track.trackLength);
    updateRivals(dt);
  } else {
    // title: slow parade lap behind the grid
    state.hillOffset += dt * 6;
  }
}

function draw() {
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  renderRace(ctx, state);
  if (state.mode === 'title') {
    renderTitle(ctx, state);
  } else if (state.mode === 'countdown') {
    renderHud(ctx, state);
    renderCountdown(ctx, state);
  } else if (state.mode === 'finish') {
    renderFinish(ctx, state);
  } else {
    renderHud(ctx, state);
  }
}

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  state.showTouch = innerWidth < 760;
}
addEventListener('resize', resize);
resize();

makeRivals();
state.placeKartsOnGrid();
state.refreshStandings();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(state, shot);

bindInput({
  useItem,
  start: () => { if (state.mode === 'title' || state.mode === 'finish') startRace(); },
});
bindTouch(canvas, (e) => {
  ensureAudio();
  if (state.mode === 'title' || state.mode === 'finish') startRace();
  else if (e.clientX > innerWidth * 0.76 && e.clientY < innerHeight * 0.55) useItem();
});
canvas.addEventListener('click', () => {
  ensureAudio();
  if (state.mode === 'race') useItem();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else state.time += dt * 0.25; // gentle idle motion in shot states
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// hooks for the headless playthrough test
window.__kart = { state, startRace, useItem, update };
