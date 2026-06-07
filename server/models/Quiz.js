const mongoose = require('mongoose');

const QuizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a quiz title'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    timeLimit: {
      type: Number, // In minutes
      default: 30,
    },
    passScore: {
      type: Number, // Percentage required to pass (e.g., 60)
      default: 60,
    },
    randomize: {
      type: Boolean,
      default: false,
    },
    negativeMarking: {
      type: Boolean,
      default: false,
    },
    negativeMarkMultiplier: {
      type: Number, // Deduct 0.25 of points for a wrong answer
      default: 0.25,
    },
  },
  {
    timestamps: true,
  }
);

QuizSchema.index({ course: 1 });

module.exports = mongoose.model('Quiz', QuizSchema);
