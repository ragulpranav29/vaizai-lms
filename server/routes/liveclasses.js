const express = require('express');
const {
  createLiveClass,
  getActiveLiveClasses,
  startLiveClass,
  endLiveClass,
  recordJoinAttendance,
  recordLeaveAttendance
} = require('../controllers/liveclasses');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, authorize('instructor', 'admin', 'superadmin'), createLiveClass);
router.get('/active/:courseId', protect, getActiveLiveClasses);
router.put('/:id/start', protect, authorize('instructor', 'admin', 'superadmin'), startLiveClass);
router.put('/:id/end', protect, authorize('instructor', 'admin', 'superadmin'), endLiveClass);
router.post('/:id/join', protect, recordJoinAttendance);
router.post('/:id/leave', protect, recordLeaveAttendance);

module.exports = router;
