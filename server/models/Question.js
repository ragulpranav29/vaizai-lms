const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Please add question text'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['mcq', 'multiselect', 'boolean'],
      required: true,
    },
    options: [
      {
        type: String,
        required: true,
      }
    ],
    correctAnswers: [
      {
        type: Number, // Array of correct index numbers (e.g. [0] or [1,3])
        required: true,
      }
    ],
    points: {
      type: Number,
      default: 10,
    },
  },
  {
    timestamps: true,
  }
);

QuestionSchema.index({ quiz: 1 });

module.exports = mongoose.model('Question', QuestionSchema);
