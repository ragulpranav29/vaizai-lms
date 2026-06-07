const LiveClass = require('../models/LiveClass');
const Attendance = require('../models/Attendance');
const { ErrorResponse } = require('../middleware/errorHandler');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');

// @desc    Create / schedule a new live class
// @route   POST /api/liveclasses
// @access  Private (Instructor / Admin)
exports.createLiveClass = async (req, res, next) => {
  try {
    const { title, description, course, scheduledAt, duration } = req.body;

    // Generate a unique room ID for peer-to-peer WebRTC signaling
    const roomId = uuidv4();

    const liveClass = await LiveClass.create({
      title,
      description,
      course,
      instructor: req.user.id,
      scheduledAt: scheduledAt || new Date(),
      duration: duration || 60,
      roomId,
      status: 'scheduled'
    });

    logger.info(`Live Class scheduled: ${liveClass.title} with room ID ${roomId}`);

    res.status(201).json({
      success: true,
      data: liveClass
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get active scheduled/live classes for a course
// @route   GET /api/liveclasses/active/:courseId
// @access  Private (Enrolled students / Instructor)
exports.getActiveLiveClasses = async (req, res, next) => {
  try {
    const liveClasses = await LiveClass.find({
      course: req.params.courseId,
      status: { $in: ['scheduled', 'live'] }
    }).populate('instructor', 'name avatar');

    res.status(200).json({
      success: true,
      count: liveClasses.length,
      data: liveClasses
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Start/Launch live class stream
// @route   PUT /api/liveclasses/:id/start
// @access  Private (Instructor)
exports.startLiveClass = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.findById(req.params.id);

    if (!liveClass) {
      return next(new ErrorResponse(`Live Class not found with id ${req.params.id}`, 404));
    }

    if (liveClass.instructor.toString() !== req.user.id && req.user.role !== 'superadmin') {
      return next(new ErrorResponse('Not authorized to start this class stream.', 403));
    }

    liveClass.status = 'live';
    await liveClass.save();

    logger.info(`Live Class stream started live: ${liveClass.title}`);

    res.status(200).json({
      success: true,
      data: liveClass
    });
  } catch (error) {
    next(error);
  }
};

// @desc    End active live class
// @route   PUT /api/liveclasses/:id/end
// @access  Private (Instructor)
exports.endLiveClass = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.findById(req.params.id);

    if (!liveClass) {
      return next(new ErrorResponse(`Live Class not found with id ${req.params.id}`, 404));
    }

    if (liveClass.instructor.toString() !== req.user.id && req.user.role !== 'superadmin') {
      return next(new ErrorResponse('Not authorized to end this class.', 403));
    }

    liveClass.status = 'ended';
    await liveClass.save();

    // Log left times for active student attendances in this class
    await Attendance.updateMany(
      { liveClass: liveClass._id, leftAt: { $exists: false } },
      { $set: { leftAt: new Date() } }
    );

    logger.info(`Live Class stream ended: ${liveClass.title}`);

    res.status(200).json({
      success: true,
      data: liveClass
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Record class attendance join log
// @route   POST /api/liveclasses/:id/join
// @access  Private (Student)
exports.recordJoinAttendance = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.findById(req.params.id);
    if (!liveClass) {
      return next(new ErrorResponse('Live Class not found', 404));
    }

    // Check if attendance join log already exists
    let attendance = await Attendance.findOne({
      student: req.user.id,
      liveClass: liveClass._id,
      leftAt: { $exists: false }
    });

    if (!attendance) {
      attendance = await Attendance.create({
        student: req.user.id,
        liveClass: liveClass._id,
        joinedAt: new Date()
      });
    }

    res.status(200).json({
      success: true,
      data: attendance
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Record class attendance leave log
// @route   POST /api/liveclasses/:id/leave
// @access  Private (Student)
exports.recordLeaveAttendance = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.findById(req.params.id);
    if (!liveClass) {
      return next(new ErrorResponse('Live Class not found', 404));
    }

    const attendance = await Attendance.findOne({
      student: req.user.id,
      liveClass: liveClass._id,
      leftAt: { $exists: false }
    });

    if (attendance) {
      attendance.leftAt = new Date();
      // Calculate active minutes
      const diffMs = attendance.leftAt - attendance.joinedAt;
      attendance.duration = Math.round(diffMs / 60000); // converting to minutes
      await attendance.save();
    }

    res.status(200).json({
      success: true,
      message: 'Leave recorded.'
    });
  } catch (error) {
    next(error);
  }
};
