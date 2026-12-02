// Player car: arcade top-down physics. One job: turn keys and mouse into motion
// on the road, with drift, grass slowdown and boost pads.
import { BOOST_PADS } from './track.js';

export const CAR_LENGTH = 34;
export const CAR_WIDTH = 18;

export function createCar(track, progress = 0, lateral = 0) {
  const spot = track.pointAt(progress);
  const nx = Math.cos(spot.angle + Math.PI / 2);
  const ny = Math.sin(spot.angle + Math.PI / 2);
  return {
    x: spot.x + nx * lateral,
    y: spot.y + ny * lateral,
    angle: spot.angle,
    speed: 0,
    progress,
    lastIndex: spot.index,
    unwrapped: progress,
    offTrack: false,
    offTrackTime: 0,
    boostTimer: 0,
    boostCooldown: 0,
    drift: 0,
    cleanLap: true,
    nearMissDone: new Set(),
  };
}

const MAX_SPEED = 430;      // px/s on tarmac (~235 km/h on the HUD)
const GRASS_MAX = 150;
const ACCEL = 300;
const BRAKE = 620;
const REVERSE_MAX = 120;
const DRAG = 0.55;          // per-second speed bleed at full throttle

export function updateCar(car, input, track, dt, events) {
  const onRoad = car.offTrack === false;
  const top = car.boostTimer > 0 ? MAX_SPEED + 190 : (onRoad ? MAX_SPEED : GRASS_MAX);

  if (input.throttle) car.speed += ACCEL * dt * (car.boostTimer > 0 ? 1.5 : 1);
  if (input.brake) {
    car.speed -= (car.speed > 20 ? BRAKE : ACCEL * 0.7) * dt;
  }
  if (!input.throttle && !input.brake) car.speed -= Math.sign(car.speed) * 90 * dt;
  // Drag grows with speed; grass drags much harder.
  car.speed -= car.speed * (onRoad ? DRAG : 1.9) * dt * Math.min(1, Math.abs(car.speed) / MAX_SPEED + 0.25);
  if (car.speed > top) car.speed = Math.max(top, car.speed - 500 * dt);
  if (car.speed < -REVERSE_MAX) car.speed = -REVERSE_MAX;
  if (Math.abs(car.speed) < 4 && !input.throttle && !input.brake) car.speed = 0;

  // Steering bites only while moving, and less at top speed; fast corners drift.
  const speedRatio = Math.min(1, Math.abs(car.speed) / MAX_SPEED);
  const steerPower = 2.35 * (1 - 0.45 * speedRatio);
  const steer = input.steer + input.mouseSteer;
  car.angle += steer * steerPower * dt * Math.sign(car.speed || 1) * (0.35 + 0.65 * speedRatio);
  car.drift = Math.abs(steer) > 0.7 && speedRatio > 0.55 ? Math.min(1, car.drift + dt * 3) : Math.max(0, car.drift - dt * 4);

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  // Where are we on the road?
  const near = track.nearest(car.x, car.y, car.lastIndex);
  car.lastIndex = near.index;
  const wasOff = car.offTrack;
  car.offTrack = near.dist > track.halfWidth;
  if (car.offTrack) {
    car.offTrackTime += dt;
    car.cleanLap = false;
    if (!wasOff && events) events.push({ type: 'offtrack' });
  }
  // Unwrapped progress: signed sample steps, so laps count even mid-corner.
  car.unwrapped = advanceProgress(car, near.index, track.count);
  car.progress = ((car.unwrapped % 1) + 1) % 1;

  if (car.boostTimer > 0) car.boostTimer -= dt;
  if (car.boostCooldown > 0) car.boostCooldown -= dt;
  return near;
}

// Signed index delta wrapped to (-count/2, count/2]; accumulates real progress.
export function advanceProgress(car, index, count) {
  if (car._prevIndex === undefined) car._prevIndex = index;
  let delta = index - car._prevIndex;
  if (delta > count / 2) delta -= count;
  if (delta < -count / 2) delta += count;
  car._prevIndex = index;
  // A jump bigger than a quarter lap in one frame is a teleport, not driving.
  if (Math.abs(delta) > count / 4) delta = 0;
  return car.unwrapped + delta / count;
}

export function checkBoostPad(car, track, events) {
  if (car.boostCooldown > 0) return;
  for (const pad of BOOST_PADS) {
    const d = Math.abs(car.progress - pad.progress);
    const wrapped = Math.min(d, 1 - d);
    if (wrapped < 0.012 && !car.offTrack) {
      car.speed = Math.min(car.speed + 190, MAX_SPEED + 190);
      car.boostTimer = 1.1;
      car.boostCooldown = 2.5;
      if (events) events.push({ type: 'boost' });
      return;
    }
  }
}
