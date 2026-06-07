const express = require('express');
const {
  requestCertificate,
  verifyCertificate,
  downloadCertificate,
  getMyCertificates
} = require('../controllers/certificates');

const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/my', protect, getMyCertificates);
router.post('/generate', protect, requestCertificate);
router.get('/verify/:certificateId', verifyCertificate);
router.get('/download/:certificateId', downloadCertificate);

module.exports = router;
