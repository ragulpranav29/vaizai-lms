const mongoose = require('mongoose');

const ChapterSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a chapter title'],
      trim: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    lessons: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Lesson',
      }
    ],
    order: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

ChapterSchema.index({ course: 1 });
ChapterSchema.index({ order: 1 });

module.exports = mongoose.model('Chapter', ChapterSchema);
