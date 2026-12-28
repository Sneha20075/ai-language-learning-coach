const IST_TIMEZONE = 'Asia/Kolkata';

const istFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Returns YYYY-MM-DD in Asia/Kolkata (IST) for any Date-compatible value.
 */
function getISTDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return istFormatter.format(d);
}

/**
 * Returns whole calendar day difference (b - a) between two YYYY-MM-DD strings.
 */
function diffDateKeys(olderKey, newerKey) {
  const [ay, am, ad] = olderKey.split('-').map(Number);
  const [by, bm, bd] = newerKey.split('-').map(Number);
  const aUtc = Date.UTC(ay, am - 1, ad);
  const bUtc = Date.UTC(by, bm - 1, bd);
  return Math.round((bUtc - aUtc) / 86400000);
}

/**
 * Computes the next streak state given a real learning activity timestamp.
 */
function computeNextStreak({ currentStreak = 0, longestStreak = 0, lastStudyDate = null, now = new Date() }) {
  const todayKey = getISTDateKey(now);
  const lastKey = lastStudyDate ? getISTDateKey(lastStudyDate) : null;

  let nextStreak = currentStreak;
  if (!lastKey) {
    nextStreak = 1;
  } else {
    const gap = diffDateKeys(lastKey, todayKey);
    if (gap === 0) {
      nextStreak = Math.max(1, currentStreak);
    } else if (gap === 1) {
      nextStreak = Math.max(0, currentStreak) + 1;
    } else if (gap > 1) {
      nextStreak = 1;
    }
  }

  const nextLongest = Math.max(longestStreak || 0, nextStreak);
  return {
    currentStreak: nextStreak,
    longestStreak: nextLongest,
    lastStudyDate: now instanceof Date ? now : new Date(now),
    istDateKey: todayKey,
  };
}

module.exports = {
  IST_TIMEZONE,
  getISTDateKey,
  diffDateKeys,
  computeNextStreak,
};
