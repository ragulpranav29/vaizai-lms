const mongoose = require('mongoose');

const LiveClassSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a live class title'],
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
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Please schedule a date and time'],
    },
    duration: {
      type: Number, // In minutes
      default: 60,
    },
    status: {
      type: String,
      enum: ['scheduled', 'live', 'ended'],
      default: 'scheduled',
    },
    roomId: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    timestamps: true,
  }
);

LiveClassSchema.index({ course: 1 });

module.exports = mongoose.model('LiveClass', LiveClassSchema);
