const Certificate = require('../models/Certificate');
const Enrollment = require('../models/Enrollment');
const { generateStudentCertificate } = require('../services/certificate.service');
const { ErrorResponse } = require('../middleware/errorHandler');
const path = require('path');
const fs = require('fs');
const { certificateQueue, addJob } = require('../queues/queue');



// @desc    Generate Certificate if student has finished 100% of course content
// @route   POST /api/certificates/generate
// @access  Private (Student)
exports.requestCertificate = async (req, res, next) => {
  try {
    const { courseId } = req.body;

    // Verify course completion status
    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: courseId
    });

    if (!enrollment) {
      return next(new ErrorResponse('You are not enrolled in this course.', 403));
    }

    if (enrollment.progress < 100) {
      return next(new ErrorResponse(`Course is incomplete. Your progress is ${enrollment.progress}%. You must reach 100% to qualify for certification.`, 400));
    }

    // Call service to generate certificate (via BullMQ queue if active, fallback to sync)
    const job = await addJob(certificateQueue, 'GenerateCertificate', { studentId: req.user.id, courseId });
    let cert;

    if (job) {
      // Wait for background worker to complete the certificate PDF generation
      let state = await job.getState();
      while (state !== 'completed' && state !== 'failed') {
        await new Promise(resolve => setTimeout(resolve, 200));
        state = await job.getState();
      }
      if (state === 'failed') {
        return next(new ErrorResponse('Certificate generation job failed in the background.', 500));
      }
      // Fetch the generated certificate
      cert = await Certificate.findOne({ student: req.user.id, course: courseId });
    } else {
      // Fallback to synchronous execution if Redis is unavailable
      cert = await generateStudentCertificate(req.user.id, courseId);
    }

    res.status(201).json({
      success: true,
      message: cert ? 'Certificate generated successfully!' : 'Certificate is processing in the background.',
      data: cert
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify certificate authenticity by Certificate unique UUID
// @route   GET /api/certificates/verify/:certificateId
// @access  Public
exports.verifyCertificate = async (req, res, next) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.certificateId })
      .populate('student', 'name email')
      .populate({
        path: 'course',
        select: 'title description instructor',
        populate: { path: 'instructor', select: 'name' }
      });

    if (!cert) {
      return res.status(404).json({
        success: false,
        message: 'Invalid certificate credential reference. Verification failed!'
      });
    }

    res.status(200).json({
      success: true,
      verified: true,
      message: 'Certificate credential is authenticated and genuine.',
      data: {
        certificateId: cert.certificateId,
        studentName: cert.student?.name,
        courseTitle: cert.course?.title,
        instructorName: cert.course?.instructor?.name,
        completionDate: cert.completionDate,
        verificationHash: cert.verificationHash
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download certificate PDF file
// @route   GET /api/certificates/download/:certificateId
// @access  Public (so QR scan downloads it directly)
exports.downloadCertificate = async (req, res, next) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.certificateId });
    if (!cert) {
      return next(new ErrorResponse('Certificate not found.', 404));
    }

    const filePath = path.join(__dirname, '..', cert.pdfUrl);

    if (fs.existsSync(filePath)) {
      res.download(filePath, `certificate-${cert.certificateId}.pdf`);
    } else {
      return next(new ErrorResponse('Certificate PDF file is missing from storage.', 404));
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get current student's certificates
// @route   GET /api/certificates/my
// @access  Private (Student)
exports.getMyCertificates = async (req, res, next) => {
  try {
    const certs = await Certificate.find({ student: req.user.id })
      .populate('course', 'title category level description');

    res.status(200).json({
      success: true,
      data: certs
    });
  } catch (error) {
    next(error);
  }
};

