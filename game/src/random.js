// random.js — tiny seeded random: the same seed always deals the same game,
// so a screenshot link (?seed=) reproduces its exact rounds.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher-Yates shuffle driven by `rand`; returns a new array.
export function shuffle(list, rand) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Pick `count` distinct items from `list` that are not `exclude`.
export function pickOthers(list, exclude, count, rand) {
  const pool = shuffle(list.filter((x) => x !== exclude), rand);
  return pool.slice(0, count);
}
