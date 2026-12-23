# Sunset Harbor Kart — 3 Lap Grand Prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Sisyphus-19/sunset-harbor-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Sisyphus-19/sunset-harbor-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A pseudo-3D kart racer at golden hour. You start at the back of an 8-kart
grid on a harbor circuit — palms, cranes, a huge low sun — and race
**3 laps** against 7 named rivals. Grab glowing **item boxes** for a
turbo rocket, star power, a shield or a banana to drop, hit cyan
**boost pads**, dodge bananas, and cross the checkered finish first.

## How to play

- **← → / A D** steer, **↑ / W** gas, **↓ / S** brake, **SPACE** use item,
  **Enter** start. Touch: on-screen pedals + tap the item slot.
- Position, lap counter, race time, standings and your held item are
  always on the HUD. Trailing racers draw stronger items.
- Grass slows you down, rivals bump back, star power smashes through.
  Finish for a podium screen with full standings and best lap.

## Run it

Any static server works, fully offline, no network requests:

```sh
node serve.ts   # then open http://localhost:8080
```

## Tech

Plain HTML canvas + ES modules under `game/src/` (`track.js` circuit and
projection, `karts.js` kart/item drawing, `render.js` road + HUD,
`main.js` race logic and rival AI, `input.js`, `audio.js`, `shots.js`).
No dependencies, no build step.

Built for the make.fun "Make the best kart racer game" bounty.
MIT licensed — see `LICENSE`.
