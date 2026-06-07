const express = require('express');
const router = express.Router();
const {
  getPlatformStats,
  getAllUsers,
  updateUser,
  deleteUser,
  getAllCourses,
  setCourseStatus,
  getAllPayments
} = require('../controllers/admin');
const { protect, authorize } = require('../middleware/auth');

// All admin routes require authentication + admin or superadmin role
router.use(protect);
router.use(authorize('admin', 'superadmin'));

// ─── Platform Overview ───────────────────────────────────────────────────────
router.get('/stats', getPlatformStats);

// ─── User Management ──────────────────────────────────────────────────────────
router.get('/users', getAllUsers);
router.put('/users/:id', authorize('superadmin'), updateUser);
router.delete('/users/:id', authorize('superadmin'), deleteUser);

// ─── Course Management ────────────────────────────────────────────────────────
router.get('/courses', getAllCourses);
router.put('/courses/:id/status', setCourseStatus);

// ─── Payment Management ───────────────────────────────────────────────────────
router.get('/payments', getAllPayments);

module.exports = router;
