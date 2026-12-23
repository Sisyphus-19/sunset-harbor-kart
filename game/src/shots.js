// shots.js — deterministic screenshot states (?shot=play|title|boost|win).
// Each state puts the real game into that moment; nothing is composited.
import { SEG_LEN } from './track.js';

export function applyShot(state, name) {
  if (name === 'title') {
    state.mode = 'title';
    state.placeKartsOnGrid();
    state.position = 11 * SEG_LEN;
    state.speed = 0;
    state.refreshStandings();
  } else if (name === 'play') {
    state.mode = 'race';
    state.lap = 2;
    state.raceTime = 24.6;
    // park the camera just before an item-box row so the boxes are in frame
    const rowSeg = state.track.itemRows[3].seg;
    state.position = (rowSeg - 26) * SEG_LEN;
    state.speed = state.maxSpeed * 0.86;
    state.playerX = -0.18;
    state.item = { id: 'turbo', icon: '🚀', label: 'TURBO' };
    // two rivals ahead (one close, left), the rest behind: YOU are 3rd
    state.placeRivalsNearPlayer([
      [-0.52, 11], [0.48, 20], [-0.4, -22], [0.42, -38],
      [-0.6, -55], [0.6, -72], [0.05, -95],
    ]);
    state.message = 'LAP 2/3';
    state.messageUntil = state.time + 999;
    state.refreshStandings();
  } else if (name === 'boost') {
    state.mode = 'race';
    state.lap = 3;
    state.raceTime = 46.8;
    const padSeg = state.track.boostPads[2].seg;
    state.position = (padSeg - 18) * SEG_LEN;
    state.speed = state.maxSpeed * 1.18;
    state.playerX = 0.22;
    state.boostT = 2.4;
    state.item = { id: 'star', icon: '⭐', label: 'STAR' };
    // one rival just ahead to chase down: YOU are 2nd
    state.placeRivalsNearPlayer([
      [0.55, 12], [-0.45, -20], [0.4, -36], [-0.6, -54],
      [0.62, -70], [-0.1, -90], [0.15, -112],
    ]);
    state.message = 'FINAL LAP!';
    state.messageUntil = state.time + 999;
    state.refreshStandings();
  } else if (name === 'win') {
    state.mode = 'finish';
    state.lap = 3;
    state.raceTime = 65.2;
    state.bestLap = 19.4;
    state.finalPlace = 1;
    state.position = state.track.trackLength - 30 * SEG_LEN;
    state.speed = state.maxSpeed * 0.7;
    state.placeRivalsNearPlayer([
      [-0.55, -16], [0.5, -30], [-0.2, -46], [0.65, -62],
      [-0.65, -80], [0.1, -98], [-0.35, -118],
    ]);
    state.refreshStandings();
    state.standings = [
      { name: 'YOU', you: true }, { name: 'MIA' }, { name: 'LEO' }, { name: 'ZOE' },
      { name: 'KAI' }, { name: 'IVY' }, { name: 'MAX' }, { name: 'NIA' },
    ];
    state.place = 1;
  }
  return state;
}
