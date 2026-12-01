// A small seeded random generator (mulberry32) plus the picking helpers the
// world and the art use. One job: deterministic randomness — the same seed
// always grows the same garden, which is what makes the screenshots
// reproducible.

/** Create a generator from a 32-bit seed. */
export function createRandom(seed) {
  let a = seed >>> 0;
  function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    /** Next float in [0, 1). */
    next,
    /** Next float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** Next integer in [min, max] inclusive. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** Pick one element of an array. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** True with probability p. */
    chance(p) {
      return next() < p;
    },
  };
}
