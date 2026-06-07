const mongoose = require('mongoose');

const KnowledgeBaseSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String, // Dynamic raw text parsed from PDFs or references
      required: true,
    },
    fileUrl: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

KnowledgeBaseSchema.index({ course: 1 });

module.exports = mongoose.model('KnowledgeBase', KnowledgeBaseSchema);
