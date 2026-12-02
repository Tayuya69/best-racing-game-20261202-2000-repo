// Rival cars: they race the same road, not a script. One job: keep the field
// close for a whole race — quick early, faster each lap, rubber-banded to you.

const RIVAL_DEFS = [
  { name: 'VEX',   color: '#e5484d', accent: '#ffb3b5', base: 0.94, lateral: -26 },
  { name: 'ORIN',  color: '#3e9bff', accent: '#bfe0ff', base: 0.90, lateral: 24 },
  { name: 'MIRA',  color: '#f5b83d', accent: '#ffe9b0', base: 0.86, lateral: -8 },
];

// Player's lap pace in progress-per-second at full tilt, for rubber-banding.
const PLAYER_PACE = 0.0115;

export function createRivals(track) {
  return RIVAL_DEFS.map((def, i) => ({
    ...def,
    progress: -0.012 - i * 0.006,
    x: 0, y: 0, angle: 0,
    speed: 0,
    wobble: i * 2.1,
    lap: 1,
  }));
}

// Place rivals on the road without driving them (title screen, screenshots).
export function placeRivals(rivals, track) {
  for (const r of rivals) {
    const spot = track.pointAt(r.progress);
    const nx = Math.cos(spot.angle + Math.PI / 2);
    const ny = Math.sin(spot.angle + Math.PI / 2);
    r.x = spot.x + nx * r.lateral;
    r.y = spot.y + ny * r.lateral;
    r.angle = spot.angle;
  }
}

export function updateRivals(rivals, track, dt, playerProgress, playerLap, elapsed) {
  for (const r of rivals) {
    // Each lap they find a little more pace; if you pull away they chase,
    // if you fall behind they ease off — the field stays close.
    const gap = playerProgress - r.progress;
    const band = Math.max(-0.0016, Math.min(0.0016, gap * 0.09));
    const lapGain = (playerLap - 1) * 0.00045;
    const pace = PLAYER_PACE * (r.base + lapGain) + band;
    r.progress += pace * dt;
    r.wobble += dt * 0.9;
    const lateral = r.lateral + Math.sin(r.wobble) * 9;
    const spot = track.pointAt(r.progress);
    const nx = Math.cos(spot.angle + Math.PI / 2);
    const ny = Math.sin(spot.angle + Math.PI / 2);
    r.x = spot.x + nx * lateral;
    r.y = spot.y + ny * lateral;
    r.angle = spot.angle;
    r.speed = pace * track.totalLength;
    r.lap = Math.floor(r.progress) + 1;
  }
}

// Race order by real progress: player + rivals, best first.
export function racePositions(player, rivals) {
  const all = [{ name: 'YOU', progress: player.unwrapped, isPlayer: true },
    ...rivals.map((r) => ({ name: r.name, progress: r.progress, isPlayer: false }))];
  all.sort((a, b) => b.progress - a.progress);
  return all;
}
