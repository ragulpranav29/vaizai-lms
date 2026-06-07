const User = require('../models/User');
const Course = require('../models/Course');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const Enrollment = require('../models/Enrollment');
const { ErrorResponse } = require('../middleware/errorHandler');
const logger = require('../config/logger');

// @desc    Get platform-wide stats for Super Admin overview
// @route   GET /api/admin/stats
// @access  Private (Admin / Superadmin)
exports.getPlatformStats = async (req, res, next) => {
  try {
    const [userCount, courseCount, orderCount, completedPayments] = await Promise.all([
      User.countDocuments(),
      Course.countDocuments(),
      Order.countDocuments({ status: 'completed' }),
      Payment.find({ status: 'completed' })
    ]);

    const totalRevenue = completedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

    // Fetch 10 most recently registered users
    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select('name email role verified createdAt');

    res.status(200).json({
      success: true,
      data: {
        stats: {
          users: userCount,
          courses: courseCount,
          payments: orderCount,
          revenue: totalRevenue
        },
        recentUsers
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users with role filter & pagination
// @route   GET /api/admin/users
// @access  Private (Admin / Superadmin)
exports.getAllUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const role = req.query.role || null;

    const filter = role ? { role } : {};

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .select('-password -refreshTokens -verificationToken -passwordResetToken')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: users.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a user's role or verification status
// @route   PUT /api/admin/users/:id
// @access  Private (Superadmin only)
exports.updateUser = async (req, res, next) => {
  try {
    const { role, verified } = req.body;

    // Prevent superadmin from demoting themselves
    if (req.params.id === req.user.id && role && role !== 'superadmin') {
      return next(new ErrorResponse('Superadmin cannot demote their own account.', 400));
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { ...(role && { role }), ...(verified !== undefined && { verified }) },
      { new: true, runValidators: true }
    ).select('-password -refreshTokens');

    if (!user) return next(new ErrorResponse('User not found', 404));

    logger.info(`Admin ${req.user.email} updated user ${user.email}: role=${role}, verified=${verified}`);

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a user account (soft-delete via disabling)
// @route   DELETE /api/admin/users/:id
// @access  Private (Superadmin only)
exports.deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return next(new ErrorResponse('You cannot delete your own account.', 400));
    }

    const user = await User.findById(req.params.id);
    if (!user) return next(new ErrorResponse('User not found', 404));

    await User.findByIdAndDelete(req.params.id);

    logger.info(`Admin ${req.user.email} deleted user account: ${user.email}`);

    res.status(200).json({ success: true, message: 'User deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all courses (published + draft) for admin overview
// @route   GET /api/admin/courses
// @access  Private (Admin / Superadmin)
exports.getAllCourses = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const status = req.query.status || null;

    const filter = status ? { status } : {};

    const total = await Course.countDocuments(filter);
    const courses = await Course.find(filter)
      .populate('instructor', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: courses.length,
      total,
      data: courses
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Force-publish or unpublish a course
// @route   PUT /api/admin/courses/:id/status
// @access  Private (Admin / Superadmin)
exports.setCourseStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['draft', 'published'].includes(status)) {
      return next(new ErrorResponse('Invalid status value. Must be draft or published.', 400));
    }

    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!course) return next(new ErrorResponse('Course not found', 404));

    logger.info(`Admin ${req.user.email} set course "${course.title}" status to: ${status}`);

    res.status(200).json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all payment transactions
// @route   GET /api/admin/payments
// @access  Private (Admin / Superadmin)
exports.getAllPayments = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;

    const total = await Payment.countDocuments();
    const payments = await Payment.find()
      .populate('student', 'name email')
      .populate({ path: 'order', populate: { path: 'courses', select: 'title' } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: payments.length,
      total,
      data: payments
    });
  } catch (error) {
    next(error);
  }
};
