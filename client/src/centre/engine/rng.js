// Seeded random numbers. The same seed always gives the same numbers, so a match rebuilt from its saved
// outcomes (or a squad built from a team id) comes out exactly the same every time.
export function hash(...parts) {
  let h = 2166136261;
  for (const ch of parts.join('|')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (rnd, list) => list[Math.floor(rnd() * list.length) % list.length];
export const between = (rnd, a, b) => a + rnd() * (b - a);
export const intBetween = (rnd, a, b) => Math.floor(between(rnd, a, b + 1));

// Picks a key from { key: weight }.
export function weighted(rnd, weights) {
  let total = 0; for (const k in weights) total += Math.max(0, weights[k]);
  let r = rnd() * total;
  for (const k in weights) { r -= Math.max(0, weights[k]); if (r <= 0) return k; }
  return Object.keys(weights).at(-1);
}
