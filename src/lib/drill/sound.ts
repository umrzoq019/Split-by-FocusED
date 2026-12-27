const KEY = "split_sound_v1";
const EVT = "split:sound";

/** Sound effects are opt-in (off by default), like the legacy Split lobby toggle. */
export function loadSound(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function saveSound(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
    window.dispatchEvent(new CustomEvent(EVT, { detail: on }));
  } catch {
    // ignore storage errors
  }
}

export function onSoundChange(cb: (on: boolean) => void): () => void {
  const h = (e: Event) => cb(Boolean((e as CustomEvent).detail));
  window.addEventListener(EVT, h);
  return () => window.removeEventListener(EVT, h);
}
