const mongoose = require('mongoose');

const QuizAttemptSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    answers: [
      {
        questionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Question',
        },
        selectedOptions: [Number], // Indicated by option index
        isCorrect: Boolean,
        pointsEarned: Number,
      }
    ],
    score: {
      type: Number, // final score percentage (0 - 100)
      default: 0,
    },
    passed: {
      type: Boolean,
      default: false,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    submittedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

QuizAttemptSchema.index({ quiz: 1, student: 1 });
QuizAttemptSchema.index({ student: 1 });

module.exports = mongoose.model('QuizAttempt', QuizAttemptSchema);
