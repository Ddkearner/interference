// Ultra-lightweight procedural Web Audio API tactile micro-sound engine.
// Zero audio files or external dependencies; silently skips if blocked.

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** Crisp machined rotary detent click */
export function playDetentTick(enabled: boolean, pitch = 1) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1450 * pitch, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.018);
  gain.gain.setValueAtTime(0.055, now);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.022);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.026);
}

/** Weighted glazed ceramic switch snap */
export function playSwitchSnap(enabled: boolean, on: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  const startF = on ? 620 : 480;
  osc.frequency.setValueAtTime(startF, now);
  osc.frequency.exponentialRampToValueAtTime(on ? 190 : 140, now + 0.042);
  gain.gain.setValueAtTime(0.085, now);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.048);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.055);
}

/** Spring-loaded mechanical key thock (press / release) */
export function playKeyThock(enabled: boolean, down: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = down ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(down ? 340 : 540, now);
  osc.frequency.exponentialRampToValueAtTime(down ? 88 : 165, now + (down ? 0.05 : 0.03));
  gain.gain.setValueAtTime(down ? 0.095 : 0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + (down ? 0.056 : 0.034));
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}
