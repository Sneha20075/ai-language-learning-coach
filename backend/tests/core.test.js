const test = require('node:test');
const assert = require('node:assert/strict');

const { calculateNextReview } = require('../utils/sm2');
const { getISTDateKey, diffDateKeys, computeNextStreak } = require('../utils/streak');
const {
  isValidEmail,
  isValidPassword,
  isValidImageMimeType,
  validateLanguage,
} = require('../utils/validation');

// ── Auth & Input Validation Tests ────────────────────────────────────────────
test('auth validation checks email format correctly', () => {
  assert.equal(isValidEmail('student@college.edu'), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isValidEmail(''), false);
  assert.equal(isValidEmail(null), false);
});

test('auth validation enforces minimum 8-character password', () => {
  assert.equal(isValidPassword('1234567'), false);
  assert.equal(isValidPassword('12345678'), true);
  assert.equal(isValidPassword('strongPass!99'), true);
  assert.equal(isValidPassword(''), false);
});

test('image MIME validation allows only safe image types', () => {
  assert.equal(isValidImageMimeType('image/jpeg'), true);
  assert.equal(isValidImageMimeType('image/png'), true);
  assert.equal(isValidImageMimeType('image/webp'), true);
  assert.equal(isValidImageMimeType('application/pdf'), false);
  assert.equal(isValidImageMimeType('text/html'), false);
});

test('language validation normalizes supported languages and rejects unknown ones', () => {
  assert.equal(validateLanguage('spanish'), 'Spanish');
  assert.equal(validateLanguage('Japanese'), 'Japanese');
  assert.equal(validateLanguage('Klingon', null), null);
});

// ── SM-2 Spaced Repetition Tests ─────────────────────────────────────────────
test('SM-2 progresses intervals correctly for recalled cards', () => {
  const baseDate = new Date('2026-01-01T10:00:00Z');

  const first = calculateNextReview(4, 0, 2.5, 0, baseDate);
  assert.equal(first.repetitions, 1);
  assert.equal(first.interval, 1);
  assert.equal(first.status, 'learning');

  const second = calculateNextReview(4, first.repetitions, first.easeFactor, first.interval, baseDate);
  assert.equal(second.repetitions, 2);
  assert.equal(second.interval, 6);

  const third = calculateNextReview(5, second.repetitions, second.easeFactor, second.interval, baseDate);
  assert.equal(third.repetitions, 3);
  assert.ok(third.interval > 6);
  assert.equal(third.status, 'known');
});

test('SM-2 resets repetitions and interval on failed recall', () => {
  const res = calculateNextReview(1, 4, 2.5, 18, new Date('2026-01-01T10:00:00Z'));
  assert.equal(res.repetitions, 0);
  assert.equal(res.interval, 1);
  assert.equal(res.status, 'learning');
  assert.ok(res.easeFactor >= 1.3);
});

test('SM-2 rejects out-of-range quality values', () => {
  assert.throws(() => calculateNextReview(-1, 0, 2.5, 0));
  assert.throws(() => calculateNextReview(6, 0, 2.5, 0));
  assert.throws(() => calculateNextReview(3.5, 0, 2.5, 0));
});

// ── IST Streak Tests (Asia/Kolkata) ──────────────────────────────────────────
test('getISTDateKey respects Asia/Kolkata midnight boundary (+05:30)', () => {
  // 2026-01-01 18:29 UTC is 2026-01-01 23:59 IST
  assert.equal(getISTDateKey(new Date('2026-01-01T18:29:00Z')), '2026-01-01');
  // 2026-01-01 18:31 UTC is 2026-01-02 00:01 IST
  assert.equal(getISTDateKey(new Date('2026-01-01T18:31:00Z')), '2026-01-02');
});

test('diffDateKeys computes whole day gap accurately', () => {
  assert.equal(diffDateKeys('2026-01-01', '2026-01-01'), 0);
  assert.equal(diffDateKeys('2026-01-01', '2026-01-02'), 1);
  assert.equal(diffDateKeys('2026-01-01', '2026-01-05'), 4);
});

test('computeNextStreak starts, preserves, increments, and resets streaks properly', () => {
  const day1 = new Date('2026-01-01T10:00:00Z');
  const day1Later = new Date('2026-01-01T16:00:00Z');
  const day2 = new Date('2026-01-02T05:00:00Z');
  const day5 = new Date('2026-01-05T05:00:00Z');

  // First activity ever
  const s1 = computeNextStreak({ currentStreak: 0, longestStreak: 0, lastStudyDate: null, now: day1 });
  assert.equal(s1.currentStreak, 1);
  assert.equal(s1.longestStreak, 1);

  // Same IST day keeps streak at 1
  const sSame = computeNextStreak({
    currentStreak: s1.currentStreak,
    longestStreak: s1.longestStreak,
    lastStudyDate: s1.lastStudyDate,
    now: day1Later,
  });
  assert.equal(sSame.currentStreak, 1);

  // Next IST day increments streak to 2
  const s2 = computeNextStreak({
    currentStreak: sSame.currentStreak,
    longestStreak: sSame.longestStreak,
    lastStudyDate: sSame.lastStudyDate,
    now: day2,
  });
  assert.equal(s2.currentStreak, 2);
  assert.equal(s2.longestStreak, 2);

  // Missed days reset currentStreak to 1 but preserve longestStreak = 2
  const sReset = computeNextStreak({
    currentStreak: s2.currentStreak,
    longestStreak: s2.longestStreak,
    lastStudyDate: s2.lastStudyDate,
    now: day5,
  });
  assert.equal(sReset.currentStreak, 1);
  assert.equal(sReset.longestStreak, 2);
});
