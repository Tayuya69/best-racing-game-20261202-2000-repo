// Screenshot states: deterministic setups the maker captures with headless
// Chromium. One job: place every car and set every HUD number so each shot
// shows the game at its best, the same way every time.

import { createCar } from './car.js';
import { placeRivals } from './rivals.js';

export function applyShot(state, params) {
  const shot = params.get('shot') || 'start';
  const seed = Number(params.get('seed') || '1');
  state.shotMode = shot;
  state.seed = seed;
  if (shot === 'start') {
    state.mode = 'title';
    state.player = createCar(state.track, 0, 0);
    state.rivals = state.rivals.map((r, i) => ({ ...r, progress: -0.012 - i * 0.006 }));
    placeRivals(state.rivals, state.track);
    return;
  }
  if (shot === 'race') {
    state.mode = 'racing';
    state.player = createCar(state.track, 0.42, -12);
    state.player.unwrapped = 1.42;
    state.player.speed = 330;
    state.player._prevIndex = state.track.pointAt(0.42).index;
    state.rivals[0].progress = 1.445;
    state.rivals[1].progress = 1.39;
    state.rivals[2].progress = 1.36;
    placeRivals(state.rivals, state.track);
    state.raceTime = 84.32;
    state.bestLap = 82.14;
    state.score = 350;
    state.lapStart = 82.14;
    return;
  }
  if (shot === 'finish') {
    state.mode = 'racing';
    state.player = createCar(state.track, 0.995, 6);
    state.player.unwrapped = 2.995;
    state.player.speed = 410;
    state.player.boostTimer = 0.8;
    state.player._prevIndex = state.track.pointAt(0.995).index;
    state.rivals[0].progress = 2.982;
    state.rivals[1].progress = 2.951;
    state.rivals[2].progress = 2.93;
    placeRivals(state.rivals, state.track);
    state.raceTime = 252.41;
    state.bestLap = 81.86;
    state.score = 980;
    state.lapStart = 170.55;
    state.messages = [{ text: 'FINAL LAP — TO THE LINE!', at: state.elapsed, color: '#ffd23d' }];
    return;
  }
  if (shot === 'end') {
    state.mode = 'results';
    state.player = createCar(state.track, 0.01, 0);
    state.player.unwrapped = 3.01;
    state.rivals[0].progress = 2.99;
    state.rivals[1].progress = 2.96;
    state.rivals[2].progress = 2.94;
    placeRivals(state.rivals, state.track);
    state.finalPosition = 1;
    state.totalTime = 254.18;
    state.bestLap = 81.86;
    state.score = 1250;
    state.raceTime = 254.18;
  }
}
