const express = require('express');
const {
  getTransactionHistory,
  refundPayment,
  createRazorpayOrder,
  verifyRazorpayPayment
} = require('../controllers/payments');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/razorpay/order', protect, createRazorpayOrder);
router.post('/razorpay/verify', protect, verifyRazorpayPayment);
router.get('/history', protect, getTransactionHistory);
router.post('/refund/:paymentId', protect, authorize('admin', 'superadmin'), refundPayment);

module.exports = router;
