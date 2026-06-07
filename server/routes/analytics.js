const express = require('express');
const {
  getStudentAnalytics,
  getFacultyDashboard
} = require('../controllers/analytics');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/student', protect, getStudentAnalytics);
router.get('/faculty', protect, authorize('instructor', 'admin', 'superadmin'), getFacultyDashboard);

module.exports = router;
