const express = require('express');
const {
  enrollCourse,
  getMyEnrolledCourses,
  updateProgress
} = require('../controllers/enrollments');

const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/enroll/:courseId', protect, enrollCourse);
router.get('/my-courses', protect, getMyEnrolledCourses);
router.post('/progress/:courseId/:lessonId', protect, updateProgress);

module.exports = router;
