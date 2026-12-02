// Ember Ridge — Night Rally. Entry point: owns the game state, the loop and
// the rules (laps, timing, scoring, countdown, restart). Rendering, physics,
// rivals, input, sound and screenshot states live in their own files.

import { buildTrack, scatterScenery } from './track.js';
import { createCar, updateCar, checkBoostPad } from './car.js';
import { createRivals, placeRivals, updateRivals, racePositions } from './rivals.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { ensureAudio, setEngine, beep, stopEngine } from './audio.js';
import { applyShot } from './shots.js';

const TOTAL_LAPS = 3;
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const input = createInput(canvas);

function makeStars(seed) {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < 90; i++) stars.push({ x: -300 + rand() * 2900, y: -350 + rand() * 500 });
  return stars;
}

function freshState() {
  const track = buildTrack();
  const state = {
    track,
    scenery: scatterScenery(track, 20261202),
    stars: makeStars(7),
    player: createCar(track, 0, 0),
    rivals: createRivals(track),
    mode: 'title',
    elapsed: 0,
    raceTime: 0,
    lapStart: 0,
    bestLap: Infinity,
    score: 0,
    messages: [],
    countdownValue: '3',
    countdownLeft: 3,
    finalPosition: 4,
    totalTime: 0,
    shotMode: null,
    seed: 1,
  };
  placeRivals(state.rivals, track);
  return state;
}

const state = freshState();

function resize() {
  renderer.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) applyShot(state, params);
let lastLap = Math.floor(state.player.unwrapped);

window.addEventListener('error', (e) => {
  document.title = `GAME ERROR: ${e.message}`;
});

function pushMessage(text, color = '#ffffff') {
  state.messages.push({ text, at: state.elapsed, color });
  if (state.messages.length > 4) state.messages.shift();
}

function startCountdown() {
  lastLap = 0;
  state.mode = 'countdown';
  state.countdownLeft = 3;
  state.countdownValue = '3';
  state.player = createCar(state.track, 0, 0);
  state.rivals = createRivals(state.track);
  placeRivals(state.rivals, state.track);
  state.raceTime = 0;
  state.lapStart = 0;
  state.bestLap = Infinity;
  state.score = 0;
  state.messages = [];
  ensureAudio();
  beep(660, 0.1, 'square', 0.05);
}

function startRace() {
  state.mode = 'racing';
  state.raceTime = 0;
  state.lapStart = 0;
  beep(990, 0.25, 'square', 0.08);
  pushMessage('GO!', '#7dff6b');
}

function finishRace() {
  const order = racePositions(state.player, state.rivals);
  state.finalPosition = order.findIndex((e) => e.isPlayer) + 1;
  state.totalTime = state.raceTime;
  state.mode = 'results';
  stopEngine();
  beep(523, 0.15, 'sine', 0.08);
  setTimeout(() => beep(784, 0.2, 'sine', 0.08), 160);
}

function lapCompleted() {
  const lapTime = state.raceTime - state.lapStart;
  state.lapStart = state.raceTime;
  if (lapTime < state.bestLap) state.bestLap = lapTime;
  if (state.player.cleanLap) {
    state.score += 200;
    pushMessage(`CLEAN LAP +200  (${lapTime.toFixed(2)}s)`, '#7dff6b');
  } else {
    pushMessage(`LAP ${Math.floor(state.player.unwrapped)} DONE — ${lapTime.toFixed(2)}s`, '#ffffff');
  }
  state.player.cleanLap = true;
  state.player.nearMissDone = new Set();
  beep(880, 0.12, 'sine', 0.07);
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.elapsed += dt;

  const click = input.takeClick();
  if (state.mode === 'title') {
    if (click || input.wasPressed('enter') || input.wasPressed(' ')) {
      ensureAudio();
      startCountdown();
    }
  } else if (state.mode === 'countdown') {
    state.countdownLeft -= dt;
    const shown = state.countdownLeft > 2 ? '3' : state.countdownLeft > 1 ? '2' : state.countdownLeft > 0 ? '1' : 'GO!';
    if (shown !== state.countdownValue) {
      state.countdownValue = shown;
      beep(shown === 'GO!' ? 990 : 660, 0.1, 'square', 0.06);
    }
    if (state.countdownLeft <= -0.45) startRace();
  } else if (state.mode === 'racing' && state.shotMode !== 'finish') {
    // The 'finish' screenshot state is staged and frozen: the car holds its
    // line at the checkered flag instead of racing past it mid-capture.
    state.raceTime += dt;
    const events = [];
    const drive = input.drive(state.player.angle, canvas.width);
    updateCar(state.player, drive, state.track, dt, events);
    checkBoostPad(state.player, state.track, events);
    updateRivals(state.rivals, state.track, dt, state.player.unwrapped, Math.floor(state.player.unwrapped) + 1, state.elapsed);
    for (const e of events) {
      if (e.type === 'boost') {
        state.score += 50;
        pushMessage('BOOST +50', '#ff8c2e');
        beep(1200, 0.18, 'sawtooth', 0.05);
      }
    }
    // Near-miss bonus: slip past a rival fast and close, once per rival per lap.
    for (const r of state.rivals) {
      const d = Math.hypot(r.x - state.player.x, r.y - state.player.y);
      const key = `${r.name}-${Math.floor(state.player.unwrapped)}`;
      if (d < 78 && Math.abs(state.player.speed) > 300 && !state.player.nearMissDone.has(key)) {
        state.player.nearMissDone.add(key);
        state.score += 25;
        pushMessage(`NEAR MISS +25 (${r.name})`, '#bfe0ff');
      }
    }
    // Lap counting: unwrapped progress crosses whole numbers.
    const lapNow = Math.floor(state.player.unwrapped);
    if (lapNow > lastLap) {
      lastLap = lapNow;
      if (lapNow < TOTAL_LAPS) lapCompleted();
    }
    if (state.player.unwrapped >= TOTAL_LAPS) {
      lapCompleted();
      finishRace();
    }
    setEngine(Math.min(1, Math.abs(state.player.speed) / 430), state.player.boostTimer > 0);
  } else if (state.mode === 'results') {
    if (click || input.wasPressed('r') || input.wasPressed('enter')) {
      lastLap = 0;
      startCountdown();
    }
  }

  renderer.draw(state);
  requestAnimationFrame(frame);
}

// In screenshot states the race is staged, not driven: freeze the clock so
// the HUD numbers stay exactly as staged.
if (state.shotMode === 'race' || state.shotMode === 'finish') {
  state.elapsed = 0.5;
}
requestAnimationFrame(frame);
