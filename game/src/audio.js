// Sound: tiny WebAudio synth, no audio files. One job: engine hum, boost
// whoosh and checkpoint chime — all generated, nothing fetched.

let ctx = null;
let engineOsc = null;
let engineGain = null;
let noiseNode = null;

export function ensureAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    // Silence is fine; the game never depends on audio.
  }
}

export function setEngine(speedRatio, boosting) {
  if (!ctx || !engineOsc || !engineGain) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165 + (boosting ? 40 : 0), t, 0.08);
  engineGain.gain.setTargetAtTime(0.015 + speedRatio * 0.035, t, 0.1);
}

export function beep(freq = 880, dur = 0.12, type = 'sine', vol = 0.08) {
  try {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Ignore.
  }
}

export function stopEngine() {
  if (engineGain && ctx) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
}
