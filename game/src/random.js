// Seeded RNG (mulberry32) so every run, map and shuffle is reproducible from its seed.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    weighted(pairs) {
      const total = pairs.reduce((s, p) => s + p[2], 0);
      let roll = next() * total;
      for (const p of pairs) { roll -= p[2]; if (roll <= 0) return p; }
      return pairs[pairs.length - 1];
    },
  };
}
export function seedFromQuery() {
  const q = new URLSearchParams(location.search);
  const s = parseInt(q.get("seed") || "", 10);
  return Number.isFinite(s) ? s : Math.floor(Math.random() * 1e9);
}
