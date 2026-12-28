/**
 * Server-side SuperMemo SM-2 spaced repetition calculation.
 *
 * @param {number} quality - Recall quality integer from 0 to 5
 * @param {number} repetitions - Consecutive successful recalls
 * @param {number} easeFactor - Ease factor (minimum 1.3, default 2.5)
 * @param {number} interval - Previous interval in days
 * @param {Date} now - Optional reference date for testability
 */
function calculateNextReview(quality, repetitions = 0, easeFactor = 2.5, interval = 0, now = new Date()) {
  const q = Number(quality);
  if (!Number.isInteger(q) || q < 0 || q > 5) {
    throw new Error('Quality must be an integer between 0 and 5.');
  }

  const prevReps = Math.max(0, Math.floor(Number(repetitions) || 0));
  const prevEase = Math.max(1.3, Number(easeFactor) || 2.5);
  const prevInterval = Math.max(0, Math.floor(Number(interval) || 0));

  let nextRepetitions = prevReps;
  let nextInterval = prevInterval;

  if (q >= 3) {
    if (nextRepetitions === 0) {
      nextInterval = 1;
    } else if (nextRepetitions === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.max(1, Math.round(prevInterval * prevEase));
    }
    nextRepetitions += 1;
  } else {
    nextRepetitions = 0;
    nextInterval = 1;
  }

  let nextEaseFactor = prevEase + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (nextEaseFactor < 1.3) nextEaseFactor = 1.3;
  nextEaseFactor = Math.round(nextEaseFactor * 100) / 100;

  const nextReviewDate = new Date(now.getTime());
  nextReviewDate.setUTCDate(nextReviewDate.getUTCDate() + nextInterval);

  return {
    repetitions: nextRepetitions,
    easeFactor: nextEaseFactor,
    interval: nextInterval,
    nextReviewDate,
    status: nextRepetitions > 2 ? 'known' : 'learning',
  };
}

module.exports = { calculateNextReview };
