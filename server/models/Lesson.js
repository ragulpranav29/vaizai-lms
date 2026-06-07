const mongoose = require('mongoose');

const LessonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a lesson title'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    videoUrl: {
      type: String,
      default: '',
    },
    duration: {
      type: Number, // duration in seconds
      default: 0,
    },
    chapter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    attachments: [
      {
        name: String,
        fileUrl: String,
      }
    ],
    order: {
      type: Number,
      default: 0,
    },
    freePreview: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

LessonSchema.index({ course: 1, chapter: 1 });
LessonSchema.index({ order: 1 });

module.exports = mongoose.model('Lesson', LessonSchema);
