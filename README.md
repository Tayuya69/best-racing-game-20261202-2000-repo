# Ember Ridge — Night Rally

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Tayuya69/best-racing-game-20261202-2000-repo/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Tayuya69/best-racing-game-20261202-2000-repo/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A top-down night rally on a mountain ridge circuit, built for the
[make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000).

## The game

Three laps around the Ember Ridge loop — a hairpin, an S-bend and a long back
straight under the stars. You race three rivals (VEX, ORIN, MIRA) who get
faster every lap and rubber-band to keep the field close. Orange boost pads
fire you down the straights, near misses pay +25, and a clean lap pays +200.
Grass is slow, so brake early for the corners.

- **Steer:** ← → or A / D — **Gas:** ↑ or W — **Brake:** ↓ or S
- **Mouse:** hold to drive, steer toward the pointer; click the menus.
- **HUD:** lap counter, race time, best lap, position, speed, score, boost
  meter, and a live ridge minimap.
- **Finish:** cross the checkered line after lap 3 for your total time, best
  lap and score — press R to race again.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries — plain static files under
`game/` (canvas + ES modules) and a WebAudio synth for the engine hum.

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game's own code, captured with headless
Chromium from the `?shot=` states in `shots.json`.

## License

MIT — see [LICENSE](LICENSE). SPDX-License-Identifier: MIT
