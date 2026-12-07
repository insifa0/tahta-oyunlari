let audioCtx = null;
let muted = false;

function getCtx() {
  if (muted || typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(f0, f1, dur, type = 'sine', peak = 0.11, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(peak, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playClick() {
  tone(420, 560, 0.06, 'triangle', 0.09);
}

export function playRotate() {
  tone(360, 620, 0.11, 'sine', 0.1);
}

export function playFold() {
  tone(260, 410, 0.12, 'triangle', 0.1);
}

export function playCut() {
  tone(780, 320, 0.08, 'square', 0.06);
}

export function playSuccess() {
  tone(523, 523, 0.1, 'triangle', 0.12, 0);
  tone(659, 659, 0.1, 'triangle', 0.12, 0.09);
  tone(784, 784, 0.16, 'triangle', 0.13, 0.18);
}

export function playError() {
  tone(260, 170, 0.18, 'sawtooth', 0.07);
}

export function setMuted(val) {
  muted = Boolean(val);
}

export function isMuted() {
  return muted;
}
