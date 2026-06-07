const express = require('express');
const {
  createQuiz,
  addQuestion,
  getQuizForStudent,
  submitQuizAttempt,
  getQuizzes
} = require('../controllers/quizzes');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, getQuizzes);
router.post('/', protect, authorize('instructor', 'admin', 'superadmin'), createQuiz);
router.post('/:quizId/questions', protect, authorize('instructor', 'admin', 'superadmin'), addQuestion);
router.get('/:id', protect, getQuizForStudent);
router.post('/:id/attempts', protect, submitQuizAttempt);

module.exports = router;
