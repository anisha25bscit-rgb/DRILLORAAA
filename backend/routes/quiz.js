const express = require('express');
const QuizScore = require('../models/QuizScore');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/quiz/scores
router.get('/scores', protect, async (req, res) => {
  try {
    const scores = await QuizScore.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10);
    res.json({ scores });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load quiz scores.' });
  }
});

// POST /api/quiz/scores
router.post('/scores', protect, async (req, res) => {
  try {
    const score = Math.max(0, Number(req.body.score) || 0);
    const total = Math.max(1, Number(req.body.total) || 1);
    const percentage = Math.min(100, Math.round((score / total) * 100));

    const saved = await QuizScore.create({
      user: req.user._id,
      userName: req.user.name,
      score,
      total,
      percentage,
    });
    res.status(201).json({ score: saved, message: 'Quiz score saved.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to save quiz score.' });
  }
});

module.exports = router;
