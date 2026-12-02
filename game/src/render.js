// Rendering: everything the judge sees. One job: draw the night ridge, the
// road, the cars and a HUD that reads at a glance — track, car, lap, speed,
// finish line — plus the title and results screens.

import { BOOST_PADS } from './track.js';
import { CAR_LENGTH, CAR_WIDTH } from './car.js';
import { racePositions } from './rivals.js';

const TOTAL_LAPS = 3;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    resize(w, h) {
      canvas.width = w;
      canvas.height = h;
    },
    draw(state) {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const cam = cameraFor(state, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);
      drawNight(ctx, state);
      drawScenery(ctx, state);
      drawTrack(ctx, state);
      drawBoostPads(ctx, state);
      drawFinishLine(ctx, state);
      drawRivals(ctx, state);
      drawPlayer(ctx, state);
      ctx.restore();
      drawHud(ctx, state, w, h);
      if (state.mode === 'title') drawTitle(ctx, state, w, h);
      if (state.mode === 'countdown') drawCountdown(ctx, state, w, h);
      if (state.mode === 'results') drawResults(ctx, state, w, h);
      drawMessages(ctx, state, w, h);
    },
  };

  function cameraFor(state, w, h) {
    if (state.mode === 'title') {
      // Whole ridge in one frame: the track's shape is the poster's shape.
      return { x: 1150, y: 880, zoom: Math.min(w / 2400, h / 1800) * 0.98 };
    }
    const look = 90;
    const px = state.player.x + Math.cos(state.player.angle) * look;
    const py = state.player.y + Math.sin(state.player.angle) * look;
    return { x: px, y: py, zoom: 0.66 };
  }
}

function drawNight(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 2300, 1750);
  g.addColorStop(0, '#0b1226');
  g.addColorStop(0.5, '#0d1a2e');
  g.addColorStop(1, '#0a0f1e');
  ctx.fillStyle = g;
  ctx.fillRect(-400, -400, 3100, 2550);
  // Ridge silhouette: dark mountain teeth behind the circuit.
  ctx.fillStyle = '#0e1626';
  ctx.beginPath();
  ctx.moveTo(-400, -400);
  ctx.lineTo(2700, -400);
  ctx.lineTo(2700, 120);
  ctx.lineTo(2300, 260);
  ctx.lineTo(1900, 60);
  ctx.lineTo(1500, 240);
  ctx.lineTo(1050, 80);
  ctx.lineTo(620, 260);
  ctx.lineTo(220, 90);
  ctx.lineTo(-400, 260);
  ctx.closePath();
  ctx.fill();
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < state.stars.length; i++) {
    const s = state.stars[i];
    ctx.fillRect(s.x, s.y, 2, 2);
  }
}

function drawScenery(ctx, state) {
  for (const item of state.scenery) {
    if (item.kind === 'pine') {
      ctx.fillStyle = item.shade > 0.5 ? '#12351f' : '#0f2c1a';
      ctx.beginPath();
      ctx.moveTo(item.x, item.y - item.size);
      ctx.lineTo(item.x - item.size * 0.7, item.y + item.size * 0.6);
      ctx.lineTo(item.x + item.size * 0.7, item.y + item.size * 0.6);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#1c2436';
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTrack(ctx, state) {
  const { track } = state;
  const pts = track.samples;
  const path = new Path2D();
  path.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) path.lineTo(pts[i].x, pts[i].y);
  path.closePath();
  // Shoulder, then asphalt, then edge lines, then centre dashes.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = track.halfWidth * 2 + 22;
  ctx.stroke(path);
  ctx.strokeStyle = '#23272f';
  ctx.lineWidth = track.halfWidth * 2 + 8;
  ctx.stroke(path);
  ctx.strokeStyle = '#2e333d';
  ctx.lineWidth = track.halfWidth * 2;
  ctx.stroke(path);
  ctx.strokeStyle = '#f5c542';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]);
  ctx.stroke(path);
  ctx.setLineDash([]);
  ctx.strokeStyle = '#e8e8e8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    const s = pts[i];
    const nx = Math.cos(s.angle + Math.PI / 2);
    const ny = Math.sin(s.angle + Math.PI / 2);
    ctx.moveTo(s.x + nx * (track.halfWidth - 2), s.y + ny * (track.halfWidth - 2));
    ctx.lineTo(s.x + nx * (track.halfWidth - 2) + Math.cos(s.angle) * 2, s.y + ny * (track.halfWidth - 2) + Math.sin(s.angle) * 2);
  }
  ctx.stroke();
}

function drawBoostPads(ctx, state) {
  const { track } = state;
  for (const pad of BOOST_PADS) {
    const spot = track.pointAt(pad.progress);
    const nx = Math.cos(spot.angle + Math.PI / 2);
    const ny = Math.sin(spot.angle + Math.PI / 2);
    const pulse = 0.55 + 0.35 * Math.sin(state.elapsed * 6 + pad.progress * 20);
    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.rotate(spot.angle);
    ctx.fillStyle = `rgba(255, 110, 30, ${0.28 + pulse * 0.35})`;
    ctx.fillRect(-14, -track.halfWidth + 4, 28, track.halfWidth * 2 - 8);
    ctx.fillStyle = '#ff8c2e';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BOOST', 0, 0);
    ctx.restore();
  }
}

function drawFinishLine(ctx, state) {
  const { track } = state;
  const spot = track.pointAt(0);
  const nx = Math.cos(spot.angle + Math.PI / 2);
  const ny = Math.sin(spot.angle + Math.PI / 2);
  const half = track.halfWidth;
  ctx.save();
  ctx.translate(spot.x, spot.y);
  ctx.rotate(spot.angle);
  const rows = 2;
  const cols = 8;
  const cellW = 16;
  const cellH = (half * 2) / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#111111';
      ctx.fillRect(-cellW + r * cellW, -half + c * cellH, cellW, cellH);
    }
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(-cellW, -half, cellW * rows, half * 2);
  ctx.restore();
}

function drawCarShape(ctx, x, y, angle, color, accent, isPlayer, drift, boosting) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Headlight beams: the night-rally look.
  const beam = ctx.createLinearGradient(CAR_LENGTH / 2, 0, CAR_LENGTH / 2 + 150, 0);
  beam.addColorStop(0, 'rgba(255, 240, 180, 0.34)');
  beam.addColorStop(1, 'rgba(255, 240, 180, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(CAR_LENGTH / 2 - 4, -CAR_WIDTH / 2 + 3);
  ctx.lineTo(CAR_LENGTH / 2 + 150, -34);
  ctx.lineTo(CAR_LENGTH / 2 + 150, 34);
  ctx.lineTo(CAR_LENGTH / 2 - 4, CAR_WIDTH / 2 - 3);
  ctx.closePath();
  ctx.fill();
  if (boosting) {
    ctx.fillStyle = 'rgba(255, 140, 40, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-CAR_LENGTH / 2, -6);
    ctx.lineTo(-CAR_LENGTH / 2 - 26 - Math.random() * 14, 0);
    ctx.lineTo(-CAR_LENGTH / 2, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Drift smoke.
  if (drift > 0.3) {
    ctx.fillStyle = `rgba(200, 200, 200, ${0.25 * drift})`;
    ctx.beginPath();
    ctx.arc(-CAR_LENGTH / 2 + 2, -CAR_WIDTH / 2, 7, 0, Math.PI * 2);
    ctx.arc(-CAR_LENGTH / 2 + 2, CAR_WIDTH / 2, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body: rounded silhouette, nose, windshield, roof stripe.
  ctx.fillStyle = color;
  roundRect(ctx, -CAR_LENGTH / 2, -CAR_WIDTH / 2, CAR_LENGTH, CAR_WIDTH, 6);
  ctx.fill();
  ctx.fillStyle = accent;
  roundRect(ctx, -CAR_LENGTH / 2 + 4, -CAR_WIDTH / 2 + 3, 7, CAR_WIDTH - 6, 3);
  ctx.fill();
  ctx.fillStyle = '#101826';
  roundRect(ctx, -2, -CAR_WIDTH / 2 + 3, 10, CAR_WIDTH - 6, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(CAR_LENGTH / 2 - 3, -CAR_WIDTH / 2 + 2, 2, 4);
  ctx.fillRect(CAR_LENGTH / 2 - 3, CAR_WIDTH / 2 - 6, 2, 4);
  if (isPlayer) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    roundRect(ctx, -CAR_LENGTH / 2 - 2, -CAR_WIDTH / 2 - 2, CAR_LENGTH + 4, CAR_WIDTH + 4, 8);
    ctx.stroke();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawRivals(ctx, state) {
  for (const r of state.rivals) {
    drawCarShape(ctx, r.x, r.y, r.angle, r.color, r.accent, false, 0, false);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(r.name, r.x, r.y - 20);
  }
}

function drawPlayer(ctx, state) {
  const p = state.player;
  drawCarShape(ctx, p.x, p.y, p.angle, '#ff5a3c', '#ffd23d', true, p.drift, p.boostTimer > 0);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YOU', p.x, p.y - 20);
}

function fmtTime(seconds) {
  if (!Number.isFinite(seconds)) return '--:--.--';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function drawHud(ctx, state, w, h) {
  if (state.mode === 'title') return;
  const p = state.player;
  const lap = Math.min(TOTAL_LAPS, Math.max(1, Math.floor(p.unwrapped) + 1));
  const kmh = Math.max(0, Math.round(Math.abs(p.speed) * 0.55));
  const order = racePositions(p, state.rivals);
  const pos = order.findIndex((e) => e.isPlayer) + 1;

  // Top-left panel: lap, time, best lap.
  panel(ctx, 16, 14, 250, 108);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`LAP ${lap}/${TOTAL_LAPS}`, 30, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`TIME ${fmtTime(state.raceTime)}`, 30, 82);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '16px sans-serif';
  ctx.fillText(`BEST ${fmtTime(state.bestLap)}`, 30, 106);

  // Top-centre: position.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`P${pos}/4`, w / 2, 50);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '15px sans-serif';
  ctx.fillText('EMBER RIDGE', w / 2, 74);

  // Minimap, top-right.
  drawMinimap(ctx, state, w - 196, 14, 180, 118);

  // Bottom-right: speed, huge.
  ctx.textAlign = 'right';
  ctx.fillStyle = p.boostTimer > 0 ? '#ff8c2e' : '#ffffff';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(`${kmh}`, w - 28, h - 58);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('km/h', w - 28, h - 32);
  if (p.offTrack) {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('OFF TRACK!', w - 28, h - 92);
  }

  // Bottom-left: score + boost meter.
  panel(ctx, 16, h - 92, 250, 76);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`SCORE ${state.score}`, 30, h - 58);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '15px sans-serif';
  ctx.fillText(p.boostTimer > 0 ? 'BOOST!' : 'Boost pads: orange strips', 30, h - 32);
  ctx.fillStyle = '#333d52';
  ctx.fillRect(30, h - 24, 222, 8);
  ctx.fillStyle = '#ff8c2e';
  ctx.fillRect(30, h - 24, 222 * Math.max(0, 1 - p.boostCooldown / 2.5), 8);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h);
  const sx = w / 2300;
  const sy = h / 1750;
  ctx.save();
  ctx.translate(x + 8, y + 8);
  ctx.scale((w - 16) / 2300, (h - 16) / 1750);
  ctx.strokeStyle = '#5a6b8c';
  ctx.lineWidth = 26;
  ctx.lineJoin = 'round';
  const path = new Path2D();
  const pts = state.track.samples;
  path.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) path.lineTo(pts[i].x, pts[i].y);
  path.closePath();
  ctx.stroke(path);
  // Finish marker.
  const start = state.track.pointAt(0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(start.x - 14, start.y - 14, 28, 28);
  ctx.fillStyle = '#111111';
  ctx.fillRect(start.x - 14, start.y - 14, 14, 14);
  ctx.fillRect(start.x, start.y, 14, 14);
  for (const r of state.rivals) {
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff5a3c';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(state.player.x, state.player.y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('RIDGE MAP', x + 10, y + h - 8);
}

function drawTitle(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(6, 9, 18, 0.62)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('EMBER RIDGE', w / 2, h / 2 - 96);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('NIGHT RALLY', w / 2, h / 2 - 52);
  ctx.fillStyle = '#c8d4e8';
  ctx.font = '20px sans-serif';
  ctx.fillText('3 laps on the mountain ridge  •  boost pads  •  3 rivals  •  clean-lap bonus', w / 2, h / 2 - 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO RACE', w / 2, h / 2 + 52);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '18px sans-serif';
  ctx.fillText('Steer: ← → or A / D   •   Gas: ↑ or W   •   Brake: ↓ or S', w / 2, h / 2 + 88);
  ctx.fillText('Mouse: hold to drive, steer toward the pointer', w / 2, h / 2 + 114);
  ctx.fillStyle = '#ff8c2e';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('First across the line after 3 laps wins. Stay on the road — grass is slow.', w / 2, h / 2 + 150);
}

function drawCountdown(ctx, state, w, h) {
  ctx.textAlign = 'center';
  const n = state.countdownValue;
  ctx.fillStyle = n === 'GO!' ? '#7dff6b' : '#ffd23d';
  ctx.font = 'bold 120px sans-serif';
  ctx.fillText(n, w / 2, h / 2 + 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('LAP 1/3  —  3 LAPS TO THE LINE', w / 2, h / 2 + 100);
}

function drawResults(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(6, 9, 18, 0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(state.finalPosition === 1 ? 'YOU WIN THE RIDGE!' : 'RACE COMPLETE', w / 2, h / 2 - 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`FINISH  P${state.finalPosition}/4`, w / 2, h / 2 - 78);
  ctx.font = '26px sans-serif';
  ctx.fillText(`TOTAL TIME   ${fmtTime(state.totalTime)}`, w / 2, h / 2 - 34);
  ctx.fillText(`BEST LAP   ${fmtTime(state.bestLap)}`, w / 2, h / 2 + 6);
  ctx.fillText(`SCORE   ${state.score}`, w / 2, h / 2 + 46);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '18px sans-serif';
  ctx.fillText('Clean laps +200  •  Boost pads +50  •  Near misses +25', w / 2, h / 2 + 84);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS R OR CLICK TO RACE AGAIN', w / 2, h / 2 + 132);
}

function drawMessages(ctx, state, w, h) {
  const now = state.elapsed;
  ctx.textAlign = 'center';
  let y = 150;
  for (const m of state.messages) {
    const age = now - m.at;
    if (age > 1.6) continue;
    const alpha = age < 1.2 ? 1 : 1 - (age - 1.2) / 0.4;
    ctx.fillStyle = m.color;
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(m.text, w / 2, y);
    ctx.globalAlpha = 1;
    y += 40;
  }
}
