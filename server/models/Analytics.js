const mongoose = require('mongoose');

const AnalyticsSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    timeSpent: {
      type: Number, // total time spent in seconds
      default: 0,
    },
    activeDays: [
      {
        type: String, // format YYYY-MM-DD
      }
    ],
    lastActive: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

AnalyticsSchema.index({ student: 1, course: 1 }, { unique: true });

module.exports = mongoose.model('Analytics', AnalyticsSchema);
