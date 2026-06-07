const AIChat = require('../models/AIChat');
const KnowledgeBase = require('../models/KnowledgeBase');
const { getAIChatResponse } = require('../services/ai.service');
const { ErrorResponse } = require('../middleware/errorHandler');
const { aiQueue, addJob } = require('../queues/queue');



// @desc    Send query to AI Doubt Assistant
// @route   POST /api/ai/chat
// @access  Private (Student / Instructor)
exports.askQuestion = async (req, res, next) => {
  try {
    const { courseId, message } = req.body;

    if (!courseId || !message) {
      return next(new ErrorResponse('Please provide courseId and message text.', 400));
    }

    const result = await getAIChatResponse(req.user.id, courseId, message);

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Chat history for a course
// @route   GET /api/ai/history/:courseId
// @access  Private (Student / Instructor)
exports.getChatHistory = async (req, res, next) => {
  try {
    const chat = await AIChat.findOne({
      student: req.user.id,
      course: req.params.courseId
    });

    res.status(200).json({
      success: true,
      data: chat ? chat.messages : []
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add reference document text to Course Knowledge Base
// @route   POST /api/ai/knowledge
// @access  Private (Instructor / Admin)
exports.addKnowledgeBaseContent = async (req, res, next) => {
  try {
    const { courseId, title, content } = req.body;

    if (!courseId || !title || !content) {
      return next(new ErrorResponse('Please provide courseId, title, and content corpus.', 400));
    }

    const kb = await KnowledgeBase.create({
      course: courseId,
      title,
      content
    });

    // Queue background indexing of Knowledge Base contents
    await addJob(aiQueue, 'IndexKnowledgeBase', { courseId, title, content });

    res.status(201).json({
      success: true,
      message: 'Knowledge base updated successfully.',
      data: kb
    });
  } catch (error) {
    next(error);
  }
};
