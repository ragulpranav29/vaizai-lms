const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema(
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
    rating: {
      type: Number,
      required: [true, 'Please add a rating between 1 and 5'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: [true, 'Please add a comment'],
      trim: true,
      maxlength: [500, 'Comment cannot be more than 500 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// Prevent user from submitting more than one review per course
ReviewSchema.index({ course: 1, student: 1 }, { unique: true });

// Static method to get avg rating and update course
ReviewSchema.statics.getAverageRating = async function (courseId) {
  const obj = await this.aggregate([
    {
      $match: { course: courseId }
    },
    {
      $group: {
        _id: '$course',
        averageRating: { $avg: '$rating' },
        ratingsCount: { $sum: 1 }
      }
    }
  ]);

  try {
    if (obj.length > 0) {
      await this.model('Course').findByIdAndUpdate(courseId, {
        rating: Math.round(obj[0].averageRating * 10) / 10,
        ratingsCount: obj[0].ratingsCount
      });
    } else {
      await this.model('Course').findByIdAndUpdate(courseId, {
        rating: 0,
        ratingsCount: 0
      });
    }
  } catch (err) {
    console.error(err);
  }
};

// Call getAverageRating after save
ReviewSchema.post('save', function () {
  this.constructor.getAverageRating(this.course);
});

// Call getAverageRating pre remove/delete
ReviewSchema.post('deleteOne', { document: true, query: false }, function () {
  this.constructor.getAverageRating(this.course);
});

module.exports = mongoose.model('Review', ReviewSchema);
