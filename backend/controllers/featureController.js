const mongoose = require('mongoose');
const { Flashcard, UserFlashcardProgress } = require('../models/Flashcard');
const { Quiz, UserQuizResult } = require('../models/Quiz');
const { Lesson, UserLessonProgress } = require('../models/Lesson');
const User = require('../models/User');
const { generateJSON, formatGeminiError } = require('../services/geminiService');
const { getOrCreateProgress, recordLearningActivity } = require('../utils/progressHelper');
const { calculateNextReview } = require('../utils/sm2');
const { sanitizeString, validateLanguage } = require('../utils/validation');

// ── Fetch or Generate Flashcards (never saves fallback content to DB) ─────────
const getFlashcards = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('targetLanguage proficiencyLevel');
    const language = validateLanguage(req.query.lang || user?.targetLanguage || 'Spanish', null);
    if (!language) {
      return res.status(400).json({ success: false, message: 'Unsupported language.' });
    }
    const level = user?.proficiencyLevel || 'Beginner';

    let cards = await Flashcard.find({ language });

    if (cards.length === 0) {
      const prompt = `
Create exactly 8 ${level}-level flashcards for learning "${language}".
Focus on useful everyday words (greetings, numbers, travel, food, daily phrases).
Respond ONLY with a valid JSON array matching:
[
  {
    "word": "Word in ${language}",
    "translation": "Clear English meaning",
    "pronunciation": "Simple phonetic pronunciation guide",
    "category": "Category name"
  }
]`.trim();

      const data = await generateJSON({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      });

      if (!Array.isArray(data) || data.length === 0) {
        return res.status(502).json({
          success: false,
          message: 'Could not generate flashcards right now. Please retry.',
        });
      }

      const validCards = data
        .map((item) => ({
          language,
          level,
          word: sanitizeString(item?.word, 100),
          translation: sanitizeString(item?.translation, 120),
          pronunciation: sanitizeString(item?.pronunciation, 120),
          category: sanitizeString(item?.category, 60) || 'General',
        }))
        .filter((c) => c.word && c.translation);

      if (validCards.length === 0) {
        return res.status(502).json({
          success: false,
          message: 'AI returned empty flashcard data. Please retry.',
        });
      }

      await Flashcard.insertMany(validCards);
      cards = await Flashcard.find({ language });
    }

    const progressList = await UserFlashcardProgress.find({ user: req.user.id });
    const progressMap = new Map(progressList.map((p) => [p.flashcard.toString(), p]));

    const cardsWithProgress = cards.map((c) => {
      const prog = progressMap.get(c._id.toString());
      return {
        ...c.toObject(),
        repetitions: prog ? prog.repetitions : 0,
        easeFactor: prog ? prog.easeFactor : 2.5,
        interval: prog ? prog.interval : 0,
        reviewCount: prog ? prog.reviewCount : 0,
        status: prog ? prog.status : 'new',
        nextReviewDate: prog ? prog.nextReviewDate : null,
      };
    });

    return res.json({ success: true, data: cardsWithProgress });
  } catch (error) {
    const formatted = formatGeminiError(error);
    return res.status(formatted.status).json({ success: false, message: formatted.message });
  }
};

// ── Server-side SM-2 Flashcard Review ─────────────────────────────────────────
const reviewFlashcard = async (req, res) => {
  try {
    const userId = req.user.id;
    const { cardId, quality } = req.body || {};

    if (!cardId || !mongoose.Types.ObjectId.isValid(cardId)) {
      return res.status(400).json({ success: false, message: 'A valid cardId is required.' });
    }

    const numericQuality = Number(quality);
    if (!Number.isInteger(numericQuality) || numericQuality < 0 || numericQuality > 5) {
      return res.status(400).json({
        success: false,
        message: 'Recall quality must be an integer between 0 and 5.',
      });
    }

    const flashcard = await Flashcard.findById(cardId);
    if (!flashcard) {
      return res.status(404).json({ success: false, message: 'Flashcard not found.' });
    }

    const existing = await UserFlashcardProgress.findOne({ user: userId, flashcard: cardId });
    const srsResult = calculateNextReview(
      numericQuality,
      existing?.repetitions || 0,
      existing?.easeFactor || 2.5,
      existing?.interval || 0
    );

    const updatedCardProgress = await UserFlashcardProgress.findOneAndUpdate(
      { user: userId, flashcard: cardId },
      {
        $set: {
          repetitions: srsResult.repetitions,
          easeFactor: srsResult.easeFactor,
          interval: srsResult.interval,
          nextReviewDate: srsResult.nextReviewDate,
          status: srsResult.status,
          lastReviewed: new Date(),
        },
        $inc: { reviewCount: 1 },
      },
      { upsert: true, returnDocument: 'after' }
    );

    const vocabScore = Math.round((numericQuality / 5) * 100);
    const progress = await recordLearningActivity({
      userId,
      targetLanguage: flashcard.language,
      xpEarned: 5,
      statIncrements: { flashcardsReviewed: 1 },
      skillUpdates: { vocabulary: vocabScore },
      minutesStudied: 1,
    });

    return res.json({
      success: true,
      message: 'Review saved.',
      data: {
        repetitions: updatedCardProgress.repetitions,
        easeFactor: updatedCardProgress.easeFactor,
        interval: updatedCardProgress.interval,
        nextReviewDate: updatedCardProgress.nextReviewDate,
        status: updatedCardProgress.status,
        totalXP: progress.totalXP,
        currentStreak: progress.currentStreak,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Could not save review.' });
  }
};

// ── Fetch or Generate Quiz (protected, never saves fallback content) ──────────
const getQuiz = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('targetLanguage proficiencyLevel');
    const language = validateLanguage(req.query.lang || user?.targetLanguage || 'Spanish', null);
    if (!language) {
      return res.status(400).json({ success: false, message: 'Unsupported language.' });
    }
    const level = user?.proficiencyLevel || 'Beginner';

    let quiz = await Quiz.findOne({ language });

    if (!quiz) {
      const prompt = `
Create a ${level}-level quiz for learning "${language}".
Include exactly 5 multiple-choice questions testing practical vocabulary and grammar.
Respond ONLY with a valid JSON array matching:
[
  {
    "questionText": "Question prompt...",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": "Exact matching option string",
    "explanation": "Short explanation of why it is correct"
  }
]`.trim();

      const rawQuestions = await generateJSON({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      });

      if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
        return res.status(502).json({
          success: false,
          message: 'Could not generate quiz questions right now. Please retry.',
        });
      }

      const validQuestions = rawQuestions
        .map((q) => {
          const options = Array.isArray(q?.options)
            ? q.options.map((o) => sanitizeString(String(o), 150)).filter(Boolean).slice(0, 4)
            : [];
          const correctAnswer = sanitizeString(q?.correctAnswer, 150);
          return {
            questionText: sanitizeString(q?.questionText, 300),
            options,
            correctAnswer,
            explanation: sanitizeString(q?.explanation, 300),
            points: 1,
          };
        })
        .filter((q) => q.questionText && q.options.length >= 2 && q.options.includes(q.correctAnswer));

      if (validQuestions.length === 0) {
        return res.status(502).json({
          success: false,
          message: 'AI returned invalid quiz questions. Please retry.',
        });
      }

      quiz = await Quiz.create({
        title: `${language} ${level} Quiz`,
        language,
        level,
        category: 'Mixed',
        questions: validQuestions,
        totalPoints: validQuestions.length,
        xpReward: validQuestions.length * 5,
      });
    }

    return res.json({ success: true, data: quiz });
  } catch (error) {
    const formatted = formatGeminiError(error);
    return res.status(formatted.status).json({ success: false, message: formatted.message });
  }
};

// ── Submit Quiz Result (updates XP, streak, average quiz score) ───────────────
const submitQuiz = async (req, res) => {
  try {
    const { quizId, answers } = req.body || {};
    if (!quizId || !mongoose.Types.ObjectId.isValid(quizId)) {
      return res.status(400).json({ success: false, message: 'A valid quizId is required.' });
    }
    if (!Array.isArray(answers)) {
      return res.status(400).json({ success: false, message: 'Quiz answers must be an array.' });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }

    let score = 0;
    const gradedAnswers = quiz.questions.map((q, idx) => {
      const submitted = answers[idx] ? String(answers[idx]).trim() : '';
      const isCorrect = submitted === q.correctAnswer;
      if (isCorrect) score += 1;
      return {
        questionId: q._id,
        selectedAnswer: submitted,
        isCorrect,
      };
    });

    const total = quiz.questions.length || 1;
    const percentage = Math.round((score / total) * 100);
    const passed = percentage >= 60;
    const xpEarned = Math.max(5, score * 5);

    await UserQuizResult.create({
      user: req.user.id,
      quiz: quiz._id,
      score,
      totalPoints: total,
      percentage,
      passed,
      answers: gradedAnswers,
      xpEarned,
    });

    const progress = await recordLearningActivity({
      userId: req.user.id,
      targetLanguage: quiz.language,
      xpEarned,
      statIncrements: {
        quizzesAttempted: 1,
        quizzesPassed: passed ? 1 : 0,
      },
      skillUpdates: {
        grammar: percentage,
        reading: percentage,
      },
      quizScore: percentage,
      minutesStudied: 5,
    });

    return res.json({
      success: true,
      data: {
        score,
        total,
        percentage,
        passed,
        xpEarned,
        totalXP: progress.totalXP,
        currentStreak: progress.currentStreak,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not submit quiz result.' });
  }
};

// ── Fetch or Generate Lesson (protected, never saves fallback content) ────────
const getLesson = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('targetLanguage proficiencyLevel');
    const language = validateLanguage(req.query.lang || user?.targetLanguage || 'Spanish', null);
    if (!language) {
      return res.status(400).json({ success: false, message: 'Unsupported language.' });
    }
    const level = user?.proficiencyLevel || 'Beginner';

    let lesson = await Lesson.findOne({ language });

    if (!lesson) {
      const prompt = `
Create a structured daily ${level} lesson for learning "${language}".
Respond ONLY with a valid JSON object matching:
{
  "title": "Short lesson topic title",
  "content": "Concise welcoming introduction sentence",
  "wordOfTheDay": {
    "word": "Word in ${language}",
    "translation": "English meaning",
    "pronunciation": "Phonetic pronunciation"
  },
  "grammarTip": {
    "title": "Short grammar rule title",
    "explanation": "Clear explanation with 1 example"
  },
  "practiceDialogue": [
    { "speaker": "A", "text": "Line in ${language}", "translation": "English translation" },
    { "speaker": "B", "text": "Reply in ${language}", "translation": "English translation" }
  ],
  "miniQuiz": [
    {
      "question": "Short check question",
      "options": ["Option A", "Option B", "Option C"],
      "correctAnswer": "Exact matching option string"
    }
  ],
  "vocabulary": [
    { "word": "Word", "translation": "English meaning", "category": "Category" }
  ]
}`.trim();

      const data = await generateJSON({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      });

      if (!data || typeof data !== 'object' || !data.title || !data.content) {
        return res.status(502).json({
          success: false,
          message: 'Could not generate a valid lesson right now. Please retry.',
        });
      }

      lesson = await Lesson.create({
        title: sanitizeString(data.title, 120),
        language,
        level,
        category: 'Daily Lesson',
        wordOfTheDay: data.wordOfTheDay
          ? {
              word: sanitizeString(data.wordOfTheDay.word, 100),
              translation: sanitizeString(data.wordOfTheDay.translation, 120),
              pronunciation: sanitizeString(data.wordOfTheDay.pronunciation, 120),
            }
          : undefined,
        grammarTip: data.grammarTip
          ? {
              title: sanitizeString(data.grammarTip.title, 120),
              explanation: sanitizeString(data.grammarTip.explanation, 600),
            }
          : undefined,
        practiceDialogue: Array.isArray(data.practiceDialogue)
          ? data.practiceDialogue.slice(0, 6).map((d) => ({
              speaker: sanitizeString(d?.speaker, 20) || 'A',
              text: sanitizeString(d?.text, 300),
              translation: sanitizeString(d?.translation, 300),
            })).filter((d) => d.text)
          : [],
        miniQuiz: Array.isArray(data.miniQuiz)
          ? data.miniQuiz.slice(0, 5).map((q) => {
              const options = Array.isArray(q?.options)
                ? q.options.map((o) => sanitizeString(String(o), 150)).filter(Boolean).slice(0, 4)
                : [];
              return {
                question: sanitizeString(q?.question, 250),
                options,
                correctAnswer: sanitizeString(q?.correctAnswer, 150),
              };
            }).filter((q) => q.question && q.options.includes(q.correctAnswer))
          : [],
        vocabulary: Array.isArray(data.vocabulary)
          ? data.vocabulary.slice(0, 10).map((v) => ({
              word: sanitizeString(v?.word, 100),
              translation: sanitizeString(v?.translation, 120),
              category: sanitizeString(v?.category, 60) || 'General',
            })).filter((v) => v.word && v.translation)
          : [],
        content: sanitizeString(data.content, 600),
      });
    }

    return res.json({ success: true, data: lesson });
  } catch (error) {
    const formatted = formatGeminiError(error);
    return res.status(formatted.status).json({ success: false, message: formatted.message });
  }
};

// ── Fetch Progress (zeroed defaults, NO free 100 XP) ──────────────────────────
const getProgress = async (req, res) => {
  try {
    const langParam = req.query.lang ? validateLanguage(req.query.lang, null) : undefined;
    if (req.query.lang && !langParam) {
      return res.status(400).json({ success: false, message: 'Unsupported language.' });
    }
    const progress = await getOrCreateProgress(req.user.id, langParam);
    const user = await User.findById(req.user.id).select('proficiencyLevel nativeLanguage targetLanguage name');

    return res.json({
      success: true,
      data: {
        ...progress.toObject(),
        proficiencyLevel: user?.proficiencyLevel || 'Beginner',
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Could not load progress.' });
  }
};

// ── Admin-only Content Refresh ────────────────────────────────────────────────
const refreshContent = async (req, res) => {
  try {
    const language = validateLanguage(req.query.lang || 'Spanish', null);
    if (!language) {
      return res.status(400).json({ success: false, message: 'Unsupported language.' });
    }
    await Flashcard.deleteMany({ language });
    await Quiz.deleteMany({ language });
    await Lesson.deleteMany({ language });
    return res.json({
      success: true,
      message: `Cached content for ${language} cleared.`,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Could not clear cached content.' });
  }
};

// ── Leaderboard (reads canonical XP & streak) ─────────────────────────────────
const getLeaderboard = async (req, res) => {
  try {
    const users = await User.find({}, 'name totalXP streak proficiencyLevel targetLanguage')
      .sort({ totalXP: -1 })
      .limit(20);

    const data = users.map((u) => ({
      _id: u._id,
      name: u.name,
      totalXP: u.totalXP || 0,
      streak: u.streak || 0,
      level: Math.floor((u.totalXP || 0) / 100) + 1,
      proficiencyLevel: u.proficiencyLevel || 'Beginner',
      targetLanguage: u.targetLanguage || 'Spanish',
    }));

    return res.json({ success: true, data });
  } catch {
    return res.status(500).json({ success: false, message: 'Could not load leaderboard.' });
  }
};

// ── Complete Lesson ───────────────────────────────────────────────────────────
const completeLesson = async (req, res) => {
  try {
    const { lessonId, score } = req.body || {};
    const userId = req.user.id;

    if (!lessonId || !mongoose.Types.ObjectId.isValid(lessonId)) {
      return res.status(400).json({ success: false, message: 'A valid lessonId is required.' });
    }

    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({ success: false, message: 'Lesson not found.' });
    }

    const boundedScore =
      score === undefined ? 100 : Math.max(0, Math.min(100, Number(score) || 0));

    const existing = await UserLessonProgress.findOne({ user: userId, lesson: lessonId });
    await UserLessonProgress.findOneAndUpdate(
      { user: userId, lesson: lessonId },
      { completed: true, completedAt: new Date(), score: boundedScore },
      { upsert: true, returnDocument: 'after' }
    );

    const xpEarned = existing?.completed ? 0 : 20;
    const progress = await recordLearningActivity({
      userId,
      targetLanguage: lesson.language,
      xpEarned,
      statIncrements: existing?.completed ? {} : { lessonsCompleted: 1 },
      skillUpdates: { reading: boundedScore },
      minutesStudied: 5,
    });

    return res.json({
      success: true,
      message: xpEarned > 0 ? 'Lesson completed! +20 XP' : 'Lesson already completed.',
      xpEarned,
      totalXP: progress.totalXP,
      currentStreak: progress.currentStreak,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Could not save lesson progress.' });
  }
};

module.exports = {
  getFlashcards,
  getQuiz,
  submitQuiz,
  getLesson,
  getProgress,
  refreshContent,
  getLeaderboard,
  reviewFlashcard,
  completeLesson,
};
