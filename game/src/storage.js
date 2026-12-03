// storage.js — the best score, kept in the browser's own local storage.
// Nothing leaves the device and nothing is fetched: the game stays offline.
const KEY = 'soundalike-best';

export function loadBest() {
  try {
    const raw = window.localStorage.getItem(KEY);
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    window.localStorage.setItem(KEY, String(Math.floor(score)));
  } catch {
    // Storage unavailable (private mode, blocked): the game still plays,
    // the best score just does not survive a reload.
  }
}
