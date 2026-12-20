/** Mutable pausable stopwatch; lives outside React state so ticking never re-renders the app. */
export class Stopwatch {
  private acc = 0;
  private t0: number | null = null;
  start() {
    if (this.t0 === null) this.t0 = performance.now();
  }
  pause() {
    if (this.t0 !== null) {
      this.acc += performance.now() - this.t0;
      this.t0 = null;
    }
  }
  reset() {
    this.acc = 0;
    this.t0 = null;
  }
  now(): number {
    return this.acc + (this.t0 === null ? 0 : performance.now() - this.t0);
  }
}

export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
