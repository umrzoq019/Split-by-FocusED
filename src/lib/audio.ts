let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationMs: number,
  type: OscillatorType,
  gainPeak: number,
  delayMs = 0,
  endFrequency?: number
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delayMs / 1000;
  const end = now + durationMs / 1000;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (endFrequency !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), end);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(end + 0.01);
}

/** Crisp, subtle click for UI transitions and run start. */
export function playTick(enabled: boolean): void {
  if (!enabled) return;
  playTone(620, 28, "triangle", 0.045, 0, 340);
}

/** Clean upward harmonic ping for a correct split. */
export function playCorrect(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 90, "sine", 0.055, 0, 659.25);
  playTone(880, 120, "sine", 0.03, 35);
}

/** Muted low double-thud signaling a time penalty. */
export function playWrong(enabled: boolean): void {
  if (!enabled) return;
  playTone(170, 120, "sawtooth", 0.045, 0, 115);
  playTone(130, 160, "triangle", 0.06, 75, 85);
}

/** Subtle completion chime; extra harmonic note when setting a new PB. */
export function playFinish(enabled: boolean, isNewPb: boolean): void {
  if (!enabled) return;
  playTone(523.25, 130, "sine", 0.05, 0);
  playTone(659.25, 150, "sine", 0.05, 70);
  if (isNewPb) {
    playTone(783.99, 170, "sine", 0.055, 140);
    playTone(1046.5, 240, "sine", 0.05, 210);
  }
}
