// Deterministic daily puzzle selection — no server or database needed.
// Every visitor on the same UTC calendar date gets the same word.

// Small seeded PRNG (mulberry32) so the shuffle below is reproducible for everyone.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(array, seed) {
  const rand = mulberry32(seed);
  const result = array.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Fixed seed and epoch: changing either would reshuffle every future puzzle date,
// so they're locked in once and never adjusted after launch.
const SHUFFLE_SEED = 20240101;
const EPOCH_UTC = Date.UTC(2024, 0, 1);

const SHUFFLED_WORD_BANK = seededShuffle(WORD_BANK, SHUFFLE_SEED);

function getDaysSinceEpoch(date) {
  const utcMidnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor((utcMidnight - EPOCH_UTC) / 86400000);
}

// Returns { word, definition } for the given date (defaults to now).
// Supports a ?word=APR debug override for testing specific puzzles.
function getDailyPuzzle(date) {
  const params = new URLSearchParams(window.location.search);
  const override = params.get("word");
  if (override) {
    const found = WORD_BANK.find((w) => w.word === override.toUpperCase());
    if (found) return found;
  }

  const days = getDaysSinceEpoch(date || new Date());
  const length = SHUFFLED_WORD_BANK.length;
  const index = ((days % length) + length) % length;
  return SHUFFLED_WORD_BANK[index];
}
