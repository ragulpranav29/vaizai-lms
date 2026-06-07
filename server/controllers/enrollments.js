const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Analytics = require('../models/Analytics');
const { ErrorResponse } = require('../middleware/errorHandler');
const logger = require('../config/logger');

// @desc    Enroll in a Course (Normally triggered via Payment Gateway webhook, exposed for quick simulation)
// @route   POST /api/enrollments/enroll/:courseId
// @access  Private (Student)
exports.enrollCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) {
      return next(new ErrorResponse(`Course not found with id ${req.params.courseId}`, 404));
    }

    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({
      student: req.user.id,
      course: course._id
    });

    if (existingEnrollment) {
      return res.status(200).json({
        success: true,
        message: 'Already enrolled in this course.',
        data: existingEnrollment
      });
    }

    const enrollment = await Enrollment.create({
      student: req.user.id,
      course: course._id
    });

    // Increment studentsCount on course
    course.studentsCount += 1;
    await course.save();

    // Create Initial Student Analytics record
    await Analytics.create({
      student: req.user.id,
      course: course._id,
      timeSpent: 0
    });

    logger.info(`Student ${req.user.email} enrolled in course: ${course.title}`);

    res.status(201).json({
      success: true,
      message: 'Enrolled successfully!',
      data: enrollment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current student's enrolled courses
// @route   GET /api/enrollments/my-courses
// @access  Private (Student)
exports.getMyEnrolledCourses = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({ student: req.user.id })
      .populate({
        path: 'course',
        populate: { path: 'instructor', select: 'name avatar email' }
      });

    res.status(200).json({
      success: true,
      count: enrollments.length,
      data: enrollments
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update video learning progress
// @route   POST /api/enrollments/progress/:courseId/:lessonId
// @access  Private (Student)
exports.updateProgress = async (req, res, next) => {
  try {
    const { courseId, lessonId } = req.params;
    const { watchTime, isCompleted } = req.body; // watchTime in seconds

    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: courseId
    });

    if (!enrollment) {
      return next(new ErrorResponse('You are not enrolled in this course.', 403));
    }

    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return next(new ErrorResponse('Lesson not found', 404));
    }

    // 1. If completed, add to completedLessons set
    if (isCompleted) {
      if (!enrollment.completedLessons.includes(lessonId)) {
        enrollment.completedLessons.push(lessonId);
      }
    }

    // Calculate total lessons in course to get progress percentage
    const totalLessonsCount = await Lesson.countDocuments({ course: courseId });
    if (totalLessonsCount > 0) {
      enrollment.progress = Math.round(
        (enrollment.completedLessons.length / totalLessonsCount) * 100
      );
      
      if (enrollment.progress === 100 && !enrollment.completedAt) {
        enrollment.completedAt = new Date();
      }
    }

    await enrollment.save();

    // 2. Track time spent in Student Analytics
    const today = new Date().toISOString().split('T')[0]; // format YYYY-MM-DD
    await Analytics.findOneAndUpdate(
      { student: req.user.id, course: courseId },
      {
        $inc: { timeSpent: watchTime || 0 },
        $addToSet: { activeDays: today },
        $set: { lastActive: new Date() }
      },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      progress: enrollment.progress,
      completedLessons: enrollment.completedLessons,
      completedAt: enrollment.completedAt
    });
  } catch (error) {
    next(error);
  }
};
