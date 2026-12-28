const express = require('express');
const router = express.Router();
const {
  getFlashcards,
  getQuiz,
  submitQuiz,
  getLesson,
  getProgress,
  refreshContent,
  getLeaderboard,
  reviewFlashcard,
  completeLesson,
} = require('../controllers/featureController');
const { verifyToken, requireAdmin } = require('./verifyToken');

router.get('/flashcards', verifyToken, getFlashcards);
router.post('/flashcards/review', verifyToken, reviewFlashcard);
router.get('/quiz', verifyToken, getQuiz);
router.post('/quiz/submit', verifyToken, submitQuiz);
router.get('/lesson', verifyToken, getLesson);
router.post('/lessons/complete', verifyToken, completeLesson);
router.get('/progress', verifyToken, getProgress);
router.get('/leaderboard', getLeaderboard);
router.delete('/refresh', verifyToken, requireAdmin, refreshContent);

module.exports = router;
