const express = require('express');
const {
  getCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  addChapter,
  addLesson
} = require('../controllers/courses');

const { protect, authorize, optionalProtect } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/', optionalProtect, getCourses);
router.get('/:id', getCourse);

// Protected routes (Instructors & Admins)
router.post('/', protect, authorize('instructor', 'admin', 'superadmin'), createCourse);
router.put('/:id', protect, authorize('instructor', 'admin', 'superadmin'), updateCourse);
router.delete('/:id', protect, authorize('instructor', 'admin', 'superadmin'), deleteCourse);

// Chapters & Lessons management
router.post('/:id/chapters', protect, authorize('instructor', 'admin', 'superadmin'), addChapter);
router.post('/:id/chapters/:chapterId/lessons', protect, authorize('instructor', 'admin', 'superadmin'), addLesson);

module.exports = router;
