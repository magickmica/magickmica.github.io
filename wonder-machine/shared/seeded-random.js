/* ============================================================
   THE WONDER MACHINE · SEEDED RANDOM       shared/seeded-random.js
   ------------------------------------------------------------
   Repeatable randomness: the same seed always gives the same
   sequence, so the same person always gets the same artwork.

     const rand = createRandom('mica-galaxy');   // string or number seed
     rand()             -> 0 ≤ x < 1
     rand.range(a, b)   -> a ≤ x < b
     rand.int(a, b)     -> whole number, a ≤ n ≤ b
     rand.pick(list)    -> one item
     rand.shuffle(list) -> a shuffled COPY (original untouched)

   hashString uses FNV-1a (32-bit); the generator is mulberry32.
   Both are small public-domain algorithms. Not for security.
   ============================================================ */

export function hashString(str) {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function createRandom(seed) {
  let t = (typeof seed === 'number' && isFinite(seed) ? seed : hashString(seed)) >>> 0;
  function next() {
    t = (t + 0x6D2B79F5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  }
  next.range = (a, b) => a + next() * (b - a);
  next.int = (a, b) => Math.floor(a + next() * (b - a + 1));
  next.pick = list => list.length ? list[Math.floor(next() * list.length)] : undefined;
  next.shuffle = list => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  return next;
}
