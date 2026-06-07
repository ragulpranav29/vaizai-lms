const express = require('express');
const {
  askQuestion,
  getChatHistory,
  addKnowledgeBaseContent
} = require('../controllers/ai');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/chat', protect, askQuestion);
router.get('/history/:courseId', protect, getChatHistory);
router.post('/knowledge', protect, authorize('instructor', 'admin', 'superadmin'), addKnowledgeBaseContent);

module.exports = router;
