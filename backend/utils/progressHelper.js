const Progress = require('../models/Progress');
const User = require('../models/User');
const { computeNextStreak, getISTDateKey } = require('./streak');

function levelFromXP(totalXP) {
  return Math.floor(Math.max(0, Number(totalXP) || 0) / 100) + 1;
}

/**
 * Returns the canonical Progress document for a user, creating a clean zeroed one if absent.
 * Never awards free XP on first visit.
 */
async function getOrCreateProgress(userId, targetLanguage) {
  let progress = await Progress.findOne({ user: userId });
  if (!progress) {
    const user = await User.findById(userId).select('targetLanguage');
    progress = await Progress.create({
      user: userId,
      targetLanguage: targetLanguage || user?.targetLanguage || 'Spanish',
      totalXP: 0,
      level: 1,
      currentStreak: 0,
      longestStreak: 0,
      stats: {
        lessonsCompleted: 0,
        flashcardsReviewed: 0,
        quizzesAttempted: 0,
        quizzesPassed: 0,
        roleplaySessions: 0,
        objectsDetected: 0,
        totalStudyTimeMinutes: 0,
      },
      averageScores: {
        quiz: 0,
        roleplay: 0,
      },
      skills: {
        grammar: 0,
        vocabulary: 0,
        listening: 0,
        speaking: 0,
        reading: 0,
      },
      badges: [],
      pastMistakes: [],
      activityLog: [],
    });
  } else if (targetLanguage && progress.targetLanguage !== targetLanguage) {
    progress.targetLanguage = targetLanguage;
    await progress.save();
  }
  return progress;
}

/**
 * Single source of truth for XP, streaks (Asia/Kolkata), stats, skills, and mistake tracking.
 * Updates Progress first, then mirrors totalXP/streak/lastActiveDate onto User for leaderboard reads.
 */
async function recordLearningActivity({
  userId,
  targetLanguage,
  xpEarned = 0,
  statIncrements = {},
  skillUpdates = {},
  mistake = null,
  quizScore = null,
  roleplayScore = null,
  minutesStudied = 0,
  now = new Date(),
}) {
  if (!userId) return null;

  const progress = await getOrCreateProgress(userId, targetLanguage);

  // XP & Level (single source of truth)
  const xpDelta = Math.max(0, Number(xpEarned) || 0);
  progress.totalXP = (progress.totalXP || 0) + xpDelta;
  progress.level = levelFromXP(progress.totalXP);

  // Streak update based on IST calendar day
  const streakInfo = computeNextStreak({
    currentStreak: progress.currentStreak || 0,
    longestStreak: progress.longestStreak || 0,
    lastStudyDate: progress.lastStudyDate,
    now,
  });
  progress.currentStreak = streakInfo.currentStreak;
  progress.longestStreak = streakInfo.longestStreak;
  progress.lastStudyDate = streakInfo.lastStudyDate;

  // Activity stats
  for (const [key, inc] of Object.entries(statIncrements)) {
    if (key in progress.stats) {
      progress.stats[key] = (progress.stats[key] || 0) + Number(inc || 0);
    }
  }
  if (minutesStudied > 0) {
    progress.stats.totalStudyTimeMinutes =
      (progress.stats.totalStudyTimeMinutes || 0) + Number(minutesStudied);
  }

  // Rolling average scores
  if (typeof quizScore === 'number' && Number.isFinite(quizScore)) {
    const attempts = Math.max(1, progress.stats.quizzesAttempted || 1);
    const prevAvg = progress.averageScores?.quiz || 0;
    progress.averageScores.quiz = Math.round(((prevAvg * (attempts - 1)) + quizScore) / attempts);
  }
  if (typeof roleplayScore === 'number' && Number.isFinite(roleplayScore)) {
    const sessions = Math.max(1, progress.stats.roleplaySessions || 1);
    const prevAvg = progress.averageScores?.roleplay || 0;
    progress.averageScores.roleplay = Math.round(((prevAvg * (sessions - 1)) + roleplayScore) / sessions);
  }

  // Smooth skill updates (clamped 0-100)
  for (const [skill, val] of Object.entries(skillUpdates)) {
    if (skill in progress.skills && typeof val === 'number' && Number.isFinite(val)) {
      const clamped = Math.max(0, Math.min(100, Math.round(val)));
      const prev = progress.skills[skill] || 0;
      progress.skills[skill] = prev === 0 ? clamped : Math.round((prev * 0.7) + (clamped * 0.3));
    }
  }

  // Structured mistake logging with dedupe
  if (mistake && mistake.error && mistake.correction) {
    const normErr = String(mistake.error).trim().toLowerCase();
    const existing = progress.pastMistakes.find(
      (m) => String(m.error || '').trim().toLowerCase() === normErr
    );
    if (existing) {
      existing.correction = String(mistake.correction).trim();
      existing.explanation = String(mistake.explanation || existing.explanation || '').trim();
      existing.occurrenceCount = (existing.occurrenceCount || 1) + 1;
      existing.lastSeen = now;
    } else {
      progress.pastMistakes.push({
        error: String(mistake.error).trim(),
        correction: String(mistake.correction).trim(),
        explanation: String(mistake.explanation || '').trim(),
        occurrenceCount: 1,
        lastSeen: now,
      });
    }
  }

  // Daily activity log (IST day bucket)
  const todayKey = streakInfo.istDateKey;
  const existingDay = progress.activityLog.find((entry) => getISTDateKey(entry.date) === todayKey);
  if (existingDay) {
    existingDay.xpEarned = (existingDay.xpEarned || 0) + xpDelta;
    existingDay.minutesStudied = (existingDay.minutesStudied || 0) + Math.max(0, Number(minutesStudied) || 0);
  } else {
    progress.activityLog.push({
      date: now,
      xpEarned: xpDelta,
      minutesStudied: Math.max(0, Number(minutesStudied) || 0),
    });
  }

  await progress.save();

  // Mirror canonical XP/streak onto User (never increment independently)
  await User.findByIdAndUpdate(userId, {
    $set: {
      totalXP: progress.totalXP,
      streak: progress.currentStreak,
      lastActiveDate: progress.lastStudyDate,
    },
  });

  return progress;
}

module.exports = {
  levelFromXP,
  getOrCreateProgress,
  recordLearningActivity,
};
