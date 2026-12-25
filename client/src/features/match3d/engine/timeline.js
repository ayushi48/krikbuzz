// Reading a timeline from planPlay at time t: where is the ball, where is a person, what are they doing.

// Position of a person from keys [t, x, z] (straight lines between keys, so running speed stays even).
export function keyPos(keys, t, out = [0, 0]) {
  let prev = keys[0];
  for (let i = 1; i < keys.length; i += 1) {
    const cur = keys[i];
    if (cur[0] >= t) {
      const span = cur[0] - prev[0]; const u = span <= 0 ? 1 : Math.min(1, Math.max(0, (t - prev[0]) / span));
      out[0] = prev[1] + (cur[1] - prev[1]) * u; out[1] = prev[2] + (cur[2] - prev[2]) * u; return out;
    }
    prev = cur;
  }
  out[0] = prev[1]; out[1] = prev[2]; return out;
}

// The action running at time t (the last one that started wins), with progress u in 0..1.
export function activeAct(acts, t) {
  let found = null;
  for (const a of acts) if (t >= a[0] && t < a[1]) found = a;
  return found ? { name: found[2], u: (t - found[0]) / (found[1] - found[0]), x: found[3], t0: found[0] } : null;
}

// Ball position at time t. `hand(id)` gives a person's hand position for segments where the ball is carried.
export function ballAt(seg, t, hand, out = [0, 0, 0]) {
  let s = null;
  for (const x of seg) { if (t >= x.t0) s = x; else break; }
  if (!s) return null;
  if (s.carry) { const h = hand(s.carry); out[0] = h[0]; out[1] = h[1]; out[2] = h[2]; return out; }
  const raw = Math.min(1, (t - s.t0) / Math.max(1e-6, s.t1 - s.t0));
  const u = s.ease === 'out' ? 1 - (1 - raw) * (1 - raw) : raw;
  out[0] = s.a[0] + (s.b[0] - s.a[0]) * u;
  out[1] = s.a[1] + (s.b[1] - s.a[1]) * u + 4 * (s.h || 0) * raw * (1 - raw);
  out[2] = s.a[2] + (s.b[2] - s.a[2]) * u;
  return out;
}
