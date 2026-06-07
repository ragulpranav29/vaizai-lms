const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const QuizAttempt = require('../models/QuizAttempt');
const { ErrorResponse } = require('../middleware/errorHandler');
const logger = require('../config/logger');
const { analyticsQueue, addJob } = require('../queues/queue');



// @desc    Create a new Quiz
// @route   POST /api/quizzes
// @access  Private (Instructor / Admin)
exports.createQuiz = async (req, res, next) => {
  try {
    const { title, description, course, timeLimit, passScore, randomize, negativeMarking, negativeMarkMultiplier } = req.body;

    const quiz = await Quiz.create({
      title,
      description,
      course,
      timeLimit,
      passScore,
      randomize,
      negativeMarking,
      negativeMarkMultiplier
    });

    logger.info(`Quiz created: ${quiz.title}`);

    res.status(201).json({
      success: true,
      data: quiz
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add Question to Quiz
// @route   POST /api/quizzes/:quizId/questions
// @access  Private (Instructor / Admin)
exports.addQuestion = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return next(new ErrorResponse('Quiz not found', 404));
    }

    const { text, type, options, correctAnswers, points } = req.body;

    const question = await Question.create({
      quiz: quiz._id,
      text,
      type,
      options,
      correctAnswers,
      points: points || 10
    });

    res.status(201).json({
      success: true,
      data: question
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Quiz details for student (strips correct answer data to prevent cheating)
// @route   GET /api/quizzes/:id
// @access  Private (Student)
exports.getQuizForStudent = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return next(new ErrorResponse('Quiz not found', 404));
    }

    let query = Question.find({ quiz: quiz._id });
    if (req.user.role === 'student') {
      query = query.select('-correctAnswers');
    }
    let questions = await query;

    // Randomize order of questions if quiz setting is enabled and user is student
    if (quiz.randomize && req.user.role === 'student') {
      questions = questions.sort(() => Math.random() - 0.5);
    }

    res.status(200).json({
      success: true,
      quiz,
      questions
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit Quiz Attempt and score answers instantly
// @route   POST /api/quizzes/:id/attempts
// @access  Private (Student)
exports.submitQuizAttempt = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return next(new ErrorResponse('Quiz not found', 404));
    }

    const { answers } = req.body; // Array of { questionId, selectedOptions }
    const questions = await Question.find({ quiz: quiz._id });

    let totalPointsAvailable = 0;
    let totalPointsEarned = 0;
    const scoredAnswers = [];

    questions.forEach(question => {
      totalPointsAvailable += question.points;

      // Find student answer matching this question
      const studentAnswer = answers.find(ans => ans.questionId === question._id.toString());
      
      let isCorrect = false;
      let pointsEarned = 0;

      if (studentAnswer && studentAnswer.selectedOptions) {
        const studentSelections = studentAnswer.selectedOptions.sort();
        const correctAnswersList = question.correctAnswers.sort();

        // Validate choice matches
        isCorrect = JSON.stringify(studentSelections) === JSON.stringify(correctAnswersList);

        if (isCorrect) {
          pointsEarned = question.points;
        } else if (quiz.negativeMarking) {
          // Negative marking deduction
          const multiplier = quiz.negativeMarkMultiplier || 0.25;
          pointsEarned = -Math.round(question.points * multiplier * 100) / 100;
        }
      } else if (quiz.negativeMarking) {
        // Unanswered question with negative marking penalty
        const multiplier = quiz.negativeMarkMultiplier || 0.25;
        pointsEarned = -Math.round(question.points * multiplier * 100) / 100;
      }

      totalPointsEarned += pointsEarned;

      scoredAnswers.push({
        questionId: question._id,
        selectedOptions: studentAnswer ? studentAnswer.selectedOptions : [],
        isCorrect,
        pointsEarned
      });
    });

    // Handle negative score floor at 0
    if (totalPointsEarned < 0) {
      totalPointsEarned = 0;
    }

    // Calculate percentage score
    const finalScore = totalPointsAvailable > 0 ? Math.round((totalPointsEarned / totalPointsAvailable) * 100) : 0;
    const passed = finalScore >= quiz.passScore;

    const attempt = await QuizAttempt.create({
      quiz: quiz._id,
      student: req.user.id,
      answers: scoredAnswers,
      score: finalScore,
      passed,
      submittedAt: new Date()
    });

    logger.info(`Student ${req.user.email} completed quiz '${quiz.title}' with score ${finalScore}% (Passed: ${passed})`);

    // Queue background task to synchronize/compute student learning analytics
    await addJob(analyticsQueue, 'SyncStudentAnalytics', { studentId: req.user.id });

    res.status(201).json({
      success: true,
      data: {
        attemptId: attempt._id,
        score: finalScore,
        pointsEarned: totalPointsEarned,
        pointsTotal: totalPointsAvailable,
        passed,
        answersDetails: scoredAnswers
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all quizzes or filter by course
// @route   GET /api/quizzes
// @access  Private
exports.getQuizzes = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.course) {
      filter.course = req.query.course;
    }
    const quizzes = await Quiz.find(filter).populate('course', 'title');
    res.status(200).json({
      success: true,
      count: quizzes.length,
      data: quizzes
    });
  } catch (error) {
    next(error);
  }
};

