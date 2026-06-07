const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const Certificate = require('../models/Certificate');
const User = require('../models/User');
const Course = require('../models/Course');
const logger = require('../config/logger');

// Setup certificates storage folder
const certDir = path.join(__dirname, '..', 'uploads', 'certificates');
if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir, { recursive: true });
}

// @desc    Generate a PDF Certificate for a student completing a course
exports.generateStudentCertificate = async (studentId, courseId) => {
  try {
    const student = await User.findById(studentId);
    const course = await Course.findById(courseId);

    if (!student || !course) {
      throw new Error('Student or Course not found');
    }

    // 1. Check if certificate already exists
    const existingCert = await Certificate.findOne({ student: studentId, course: courseId });
    if (existingCert) {
      logger.info(`Certificate already exists for student: ${student.email}. Returning existing.`);
      return existingCert;
    }

    // 2. Generate security variables
    const certificateId = uuidv4();
    const verificationHash = crypto
      .createHash('sha256')
      .update(`${studentId}-${courseId}-${certificateId}`)
      .digest('hex');

    const fileName = `certificate-${certificateId}.pdf`;
    const filePath = path.join(certDir, fileName);

    // 3. Generate QR Code image (Data URI base64) containing verification link
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verificationUrl = `${clientUrl}/verify-certificate/${certificateId}`;
    const qrCodeURI = await QRCode.toDataURL(verificationUrl);

    // 4. Build PDF certificate document using PDFKit
    const doc = new PDFDocument({
      layout: 'landscape',
      size: 'A4',
      margins: { top: 40, bottom: 40, left: 40, right: 40 }
    });

    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // --- DRAW CERTIFICATE GRAPHICS & TEXTS ---

    // A4 Landscape size: 841.89 x 595.28 points

    // Border Outer
    doc.rect(20, 20, 801.89, 555.28)
       .lineWidth(10)
       .stroke('#1E293B'); // slate dark border

    // Border Inner (Accent line)
    doc.rect(35, 35, 771.89, 525.28)
       .lineWidth(2)
       .stroke('#F59E0B'); // amber/gold separator

    // Background text/graphics watermarks (Simulated grid)
    doc.fontSize(80)
       .opacity(0.03)
       .fillColor('#1E293B')
       .text('SMART LMS ACADEMY', 50, 240, { align: 'center' });
    
    doc.opacity(1.0).fillColor('#1E293B'); // Reset opacity and color

    // Title Head
    doc.fontSize(42)
       .font('Helvetica-Bold')
       .fillColor('#0F172A')
       .text('CERTIFICATE OF COMPLETION', 40, 110, { align: 'center' });

    // Subtitle
    doc.fontSize(16)
       .font('Helvetica')
       .fillColor('#64748B')
       .text('THIS IS PROUDLY PRESENTED TO', 40, 180, { align: 'center' });

    // Student Name
    doc.fontSize(36)
       .font('Helvetica-Bold')
       .fillColor('#F59E0B') // Gold tone name
       .text(student.name.toUpperCase(), 40, 220, { align: 'center' });

    // Purpose Text
    doc.fontSize(16)
       .font('Helvetica-Oblique')
       .fillColor('#475569')
       .text(`for outstanding dedication and successful completion of the course`, 40, 285, { align: 'center' });

    // Course Title
    doc.fontSize(24)
       .font('Helvetica-Bold')
       .fillColor('#0F172A')
       .text(`"${course.title}"`, 40, 320, { align: 'center' });

    // Footer items: Completion Date, Instructor Sign, QR Code
    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    // Date
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#1E293B')
       .text(`Date of Issue: ${dateStr}`, 100, 440);

    // Instructor Signature line
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#1E293B')
       .text(`Authorized signature: Smart LMS Admin`, 100, 470);

    // Certificate unique ID
    doc.fontSize(9)
       .font('Helvetica')
       .fillColor('#94A3B8')
       .text(`Certificate Ref: ${certificateId}`, 100, 500);

    // Embed QR Code Verification
    doc.image(qrCodeURI, 620, 410, { width: 100, height: 100 });
    
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#475569')
       .text('Scan to Verify Authenticity', 600, 520, { width: 140, align: 'center' });

    // Finalize PDF
    doc.end();

    // 5. Save Certificate record in DB
    const certificate = await Certificate.create({
      certificateId,
      student: studentId,
      course: courseId,
      verificationHash,
      pdfUrl: `/uploads/certificates/${fileName}`
    });

    logger.info(`Certificate PDF generated successfully for student: ${student.email}. Ref: ${certificateId}`);
    return certificate;
  } catch (error) {
    logger.error('Certificate generation failed: %O', error);
    throw error;
  }
};
