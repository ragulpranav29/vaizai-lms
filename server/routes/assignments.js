const express = require('express');
const {
  createAssignment,
  getCourseAssignments,
  submitAssignment,
  gradeSubmission,
  uploadSubmissionMiddleware,
  triggerPlagiarismCheck,
  getMySubmissions,
  getAssignmentSubmissions
} = require('../controllers/assignments');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, authorize('instructor', 'admin', 'superadmin'), createAssignment);
router.get('/course/:courseId', protect, getCourseAssignments);
router.get('/my-submissions/:courseId', protect, getMySubmissions);
router.get('/:assignmentId/submissions', protect, authorize('instructor', 'admin', 'superadmin'), getAssignmentSubmissions);
router.post('/:id/submit', protect, uploadSubmissionMiddleware, submitAssignment);
router.post('/submissions/:submissionId/grade', protect, authorize('instructor', 'admin', 'superadmin'), gradeSubmission);
router.post('/submissions/:submissionId/check-plagiarism', protect, authorize('instructor', 'admin', 'superadmin'), triggerPlagiarismCheck);

module.exports = router;
