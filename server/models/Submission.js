const mongoose = require('mongoose');

const SubmissionSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assignment',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    fileUrl: {
      type: String,
      default: '',
    },
    content: {
      type: String, // String text content parsed or input for plagiarism checking
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'graded'],
      default: 'pending',
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    plagiarismReport: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlagiarismReport',
    },
  },
  {
    timestamps: true,
  }
);

SubmissionSchema.index({ assignment: 1, student: 1 }, { unique: true });
SubmissionSchema.index({ student: 1 });

module.exports = mongoose.model('Submission', SubmissionSchema);
