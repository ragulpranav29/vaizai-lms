const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Grade = require('../models/Grade');
const { ErrorResponse } = require('../middleware/errorHandler');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const logger = require('../config/logger');
const { plagiarismQueue, addJob } = require('../queues/queue');



// Setup storage folder
const uploadDir = path.join(__dirname, '..', 'uploads', 'submissions');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `submission-${req.user.id}-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.pdf', '.doc', '.docx', '.zip', '.txt'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only document files (PDF, DOC, ZIP, TXT) are allowed.'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter
});

exports.uploadSubmissionMiddleware = upload.single('submissionFile');

// @desc    Create new Assignment
// @route   POST /api/assignments
// @access  Private (Instructor / Admin)
exports.createAssignment = async (req, res, next) => {
  try {
    const { title, description, course, dueDate, maxPoints, fileUrl } = req.body;

    const assignment = await Assignment.create({
      title,
      description,
      course,
      instructor: req.user.id,
      dueDate,
      maxPoints: maxPoints || 100,
      fileUrl
    });

    logger.info(`Assignment created successfully: ${assignment.title}`);

    res.status(201).json({
      success: true,
      data: assignment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get assignments for a course
// @route   GET /api/assignments/course/:courseId
// @access  Private (Enrolled students / Instructors)
exports.getCourseAssignments = async (req, res, next) => {
  try {
    const assignments = await Assignment.find({ course: req.params.courseId });

    res.status(200).json({
      success: true,
      count: assignments.length,
      data: assignments
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit assignment files (PDF/ZIP/TXT)
// @route   POST /api/assignments/:id/submit
// @access  Private (Student)
exports.submitAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return next(new ErrorResponse('Assignment not found', 404));
    }

    // Verify due date has not passed
    if (new Date() > new Date(assignment.dueDate)) {
      logger.warn(`Late submission attempt by student ${req.user.email} for assignment ${assignment.title}`);
    }

    if (!req.file) {
      return next(new ErrorResponse('Please upload a file submission.', 400));
    }

    const fileUrl = `/uploads/submissions/${req.file.filename}`;

    // Read content text for plagiarism checking if it is a txt file
    let content = '';
    if (path.extname(req.file.originalname).toLowerCase() === '.txt') {
      try {
        content = fs.readFileSync(req.file.path, 'utf8');
      } catch (err) {
        logger.error('Failed to parse text content from submission upload: %O', err);
      }
    } else {
      // In production, we'd extract text from PDF/Docs. For simulation, use a default string.
      content = `Mock extracted text content for submission file: ${req.file.originalname}. Unique hash: ${Date.now()}`;
    }

    // Upsert submission record
    const submission = await Submission.findOneAndUpdate(
      { assignment: assignment._id, student: req.user.id },
      {
        fileUrl,
        content,
        submittedAt: new Date(),
        status: 'pending'
      },
      { upsert: true, new: true }
    );

    logger.info(`Student ${req.user.email} submitted file for assignment: ${assignment.title}`);

    res.status(201).json({
      success: true,
      message: 'Assignment submitted successfully!',
      data: submission
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Grade submission and offer feedback
// @route   POST /api/assignments/submissions/:submissionId/grade
// @access  Private (Instructor / Admin)
exports.gradeSubmission = async (req, res, next) => {
  try {
    const { points, feedback } = req.body;
    const submission = await Submission.findById(req.params.submissionId).populate('assignment');

    if (!submission) {
      return next(new ErrorResponse('Submission not found', 404));
    }

    // Verify instructor ownership
    if (submission.assignment.instructor.toString() !== req.user.id && req.user.role !== 'superadmin') {
      return next(new ErrorResponse('Not authorized to grade this submission.', 403));
    }

    const grade = await Grade.findOneAndUpdate(
      { submission: submission._id },
      {
        student: submission.student,
        grader: req.user.id,
        points,
        feedback
      },
      { upsert: true, new: true }
    );

    submission.status = 'graded';
    await submission.save();

    logger.info(`Submission graded: ${submission._id} score points: ${points}`);

    res.status(200).json({
      success: true,
      message: 'Graded successfully!',
      data: grade
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger plagiarism check on a submission
// @route   POST /api/assignments/submissions/:submissionId/check-plagiarism
// @access  Private (Instructor / Admin)
exports.triggerPlagiarismCheck = async (req, res, next) => {
  try {
    const PlagiarismReport = require('../models/PlagiarismReport');
    
    // Add job to background PlagiarismQueue
    const job = await addJob(plagiarismQueue, 'CheckPlagiarism', { submissionId: req.params.submissionId });
    let report;

    if (job) {
      // Wait for background worker to finish
      let state = await job.getState();
      while (state !== 'completed' && state !== 'failed') {
        await new Promise(resolve => setTimeout(resolve, 200));
        state = await job.getState();
      }
      if (state === 'failed') {
        return next(new ErrorResponse('Plagiarism check job failed in the background.', 500));
      }
      // Fetch result
      report = await PlagiarismReport.findOne({ submission: req.params.submissionId });
    } else {
      // Fallback to synchronous execution if Redis is unavailable
      const { checkPlagiarism } = require('../services/plagiarism.service');
      report = await checkPlagiarism(req.params.submissionId);
    }

    res.status(200).json({
      success: true,
      message: report ? 'Plagiarism check completed successfully!' : 'Plagiarism check is executing in the background.',
      data: report
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current student's submissions for a course
// @route   GET /api/assignments/my-submissions/:courseId
// @access  Private (Student)
exports.getMySubmissions = async (req, res, next) => {
  try {
    const assignments = await Assignment.find({ course: req.params.courseId });
    const assignmentIds = assignments.map(a => a._id);

    const submissions = await Submission.find({
      student: req.user.id,
      assignment: { $in: assignmentIds }
    });

    const submissionsWithGrades = [];
    for (const sub of submissions) {
      let grade = null;
      if (sub.status === 'graded') {
        grade = await Grade.findOne({ submission: sub._id });
      }
      submissionsWithGrades.push({
        ...sub.toObject(),
        grade: grade ? { points: grade.points, feedback: grade.feedback } : null
      });
    }

    res.status(200).json({
      success: true,
      count: submissionsWithGrades.length,
      data: submissionsWithGrades
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all submissions for an assignment
// @route   GET /api/assignments/:assignmentId/submissions
// @access  Private (Instructor / Admin)
exports.getAssignmentSubmissions = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.assignmentId);
    if (!assignment) {
      return next(new ErrorResponse('Assignment not found', 404));
    }

    if (assignment.instructor.toString() !== req.user.id && req.user.role !== 'superadmin') {
      return next(new ErrorResponse('Not authorized to view submissions for this assignment.', 403));
    }

    const submissions = await Submission.find({ assignment: req.params.assignmentId })
      .populate('student', 'name email');

    const submissionsWithGrades = [];
    for (const sub of submissions) {
      const grade = await Grade.findOne({ submission: sub._id });
      submissionsWithGrades.push({
        ...sub.toObject(),
        grade: grade ? { points: grade.points, feedback: grade.feedback } : null
      });
    }

    res.status(200).json({
      success: true,
      count: submissionsWithGrades.length,
      data: submissionsWithGrades
    });
  } catch (error) {
    next(error);
  }
};

