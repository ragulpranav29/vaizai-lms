const mongoose = require('mongoose');

const PlagiarismReportSchema = new mongoose.Schema(
  {
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
      unique: true,
    },
    similarityScore: {
      type: Number, // Percentage of matching content (0 - 100)
      required: true,
      default: 0,
    },
    matches: [
      {
        matchedText: String,
        comparedSubmissionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Submission',
        },
        sourceStudentName: String,
        score: Number, // individual similarity score (0 - 100)
      }
    ],
    checkedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// No custom index needed on submission since it has unique: true

module.exports = mongoose.model('PlagiarismReport', PlagiarismReportSchema);
