// Ember Ridge track: a closed mountain-ridge loop, sampled from control points
// with Catmull-Rom smoothing. One job: know where the road is, at any progress.

export const TRACK_HALF_WIDTH = 56;

// A ridge loop with a hairpin, an S-bend and a long back straight. World is ~2300 x 1750.
const CONTROL_POINTS = [
  [340, 330], [660, 235], [1000, 255], [1340, 215], [1640, 305],
  [1900, 490], [1990, 770], [1870, 1030], [2000, 1250], [1790, 1470],
  [1430, 1530], [1130, 1410], [870, 1550], [570, 1450], [340, 1250],
  [250, 950], [370, 710], [270, 530],
];

const SAMPLES_PER_SEGMENT = 80;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack() {
  const n = CONTROL_POINTS.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      raw.push(catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT));
    }
  }
  const count = raw.length;
  const samples = raw.map(([x, y], i) => {
    const next = raw[(i + 1) % count];
    const dx = next[0] - x;
    const dy = next[1] - y;
    return { x, y, angle: Math.atan2(dy, dx) };
  });
  // Cumulative length so progress maps to distance, not sample index.
  const cum = [0];
  for (let i = 1; i <= count; i++) {
    const a = samples[i - 1];
    const b = samples[i % count];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const totalLength = cum[count];
  return {
    samples,
    count,
    totalLength,
    halfWidth: TRACK_HALF_WIDTH,
    // progress 0..1 around the loop -> road centre, heading and arc position.
    pointAt(progress) {
      const d = ((progress % 1) + 1) % 1 * totalLength;
      let lo = 0;
      let hi = count;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] <= d) lo = mid; else hi = mid;
      }
      const seg = cum[lo + 1] - cum[lo] || 1;
      const t = (d - cum[lo]) / seg;
      const a = samples[lo];
      const b = samples[(lo + 1) % count];
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        angle: a.angle,
        index: lo,
      };
    },
    // Nearest road sample to a point; hint keeps the search window small.
    nearest(x, y, hint = 0) {
      let best = hint;
      let bestDist = Infinity;
      const span = 160;
      for (let k = -span; k <= span; k++) {
        const i = (((hint + k) % count) + count) % count;
        const s = samples[i];
        const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
        if (d < bestDist) { bestDist = d; best = i; }
      }
      // If the window found nothing close, fall back to a full scan.
      if (bestDist > (TRACK_HALF_WIDTH * 3) ** 2) {
        for (let i = 0; i < count; i++) {
          const s = samples[i];
          const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
          if (d < bestDist) { bestDist = d; best = i; }
        }
      }
      return { index: best, dist: Math.sqrt(bestDist), sample: samples[best] };
    },
  };
}

// Boost pads sit at fixed progress marks; driving over one fires the boost.
export const BOOST_PADS = [
  { progress: 0.16, label: 'BOOST' },
  { progress: 0.48, label: 'BOOST' },
  { progress: 0.79, label: 'BOOST' },
];

// Deterministic scenery: pine trees and boulders scattered off the road.
export function scatterScenery(track, seed) {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const items = [];
  for (let i = 0; i < 260; i++) {
    const x = 60 + rand() * 2120;
    const y = 60 + rand() * 1630;
    const near = track.nearest(x, y, 0);
    if (near.dist < TRACK_HALF_WIDTH + 42) continue;
    items.push({
      x, y,
      kind: rand() < 0.72 ? 'pine' : 'rock',
      size: 7 + rand() * 11,
      shade: rand(),
    });
  }
  return items;
}
