const razorpay = require('../config/razorpay');
const Course = require('../models/Course');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const Enrollment = require('../models/Enrollment');
const { ErrorResponse } = require('../middleware/errorHandler');
const logger = require('../config/logger');



// @desc    Get payment and transaction records history
// @route   GET /api/payments/history
// @access  Private (Student)
exports.getTransactionHistory = async (req, res, next) => {
  try {
    const payments = await Payment.find({ student: req.user.id })
      .populate({
        path: 'order',
        populate: { path: 'courses', select: 'title thumbnail price' }
      })
      .sort('-createdAt');

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create Razorpay Order for course purchase
// @route   POST /api/payments/razorpay/order
// @access  Private (Student)
exports.createRazorpayOrder = async (req, res, next) => {
  try {
    const { courseIds } = req.body;

    if (!courseIds || courseIds.length === 0) {
      return next(new ErrorResponse('Please select at least one course to purchase.', 400));
    }

    // Fetch courses to calculate secure pricing
    const courses = await Course.find({ _id: { $in: courseIds } });
    if (courses.length === 0) {
      return next(new ErrorResponse('None of the selected courses were found.', 404));
    }

    const totalAmount = courses.reduce((sum, course) => sum + course.price, 0);

    // Create a pending Order in MongoDB
    const order = await Order.create({
      student: req.user.id,
      courses: courses.map(c => c._id),
      totalAmount,
      status: 'pending'
    });

    // Create Razorpay Order options (amount expects subunits - paise)
    // Using INR as the standard currency for Razorpay payments
    const options = {
      amount: Math.round(totalAmount * 100),
      currency: 'INR',
      receipt: order._id.toString()
    };

    const razorpayOrder = await razorpay.orders.create(options);

    // Save Razorpay order ID to the order document
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    logger.info(`Razorpay Order created for student ${req.user.email}. Order ID: ${order._id}, Razorpay Order ID: ${razorpayOrder.id}`);

    res.status(200).json({
      success: true,
      orderId: order._id,
      razorpayOrder,
      keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_mock_keys'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify Razorpay Payment signature and complete enrollments
// @route   POST /api/payments/razorpay/verify
// @access  Private (Student)
exports.verifyRazorpayPayment = async (req, res, next) => {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature, orderId } = req.body;

    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature || !orderId) {
      return next(new ErrorResponse('Payment verification parameters are missing.', 400));
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return next(new ErrorResponse('Order not found.', 404));
    }

    if (order.status === 'completed') {
      return res.status(200).json({ success: true, message: 'Payment already verified.' });
    }

    // Verify signature using the key secret
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const isMock = !keySecret || keySecret.startsWith('rzp_test_mock');

    if (!isMock) {
      const crypto = require('crypto');
      const generatedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (generatedSignature !== razorpay_signature) {
        order.status = 'failed';
        await order.save();
        return next(new ErrorResponse('Payment verification failed. Invalid signature.', 400));
      }
    } else {
      logger.info('[MOCK] Verifying Razorpay signature in simulated mode.');
    }

    // 1. Update Order Status
    order.status = 'completed';
    await order.save();

    // 2. Create Completed Payment transaction log
    const payment = await Payment.create({
      student: req.user.id,
      order: order._id,
      amount: order.totalAmount,
      currency: 'INR',
      paymentMethod: 'razorpay',
      status: 'completed',
      razorpayPaymentId: razorpay_payment_id,
      razorpayOrderId: razorpay_order_id,
      razorpaySignature: razorpay_signature
    });

    // 3. Create unique Billing Invoice
    const invoiceNumber = `INV-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    await Invoice.create({
      payment: payment._id,
      invoiceNumber,
      pdfUrl: `/uploads/invoices/${invoiceNumber}.pdf`
    });

    // 4. Enroll Student in purchased courses
    for (const courseId of order.courses) {
      const enrollmentExists = await Enrollment.findOne({ student: req.user.id, course: courseId });
      if (!enrollmentExists) {
        await Enrollment.create({
          student: req.user.id,
          course: courseId
        });

        // Increment student count on Course
        await Course.findByIdAndUpdate(courseId, { $inc: { studentsCount: 1 } });
      }
    }

    logger.info(`Razorpay payment verified. Student ${req.user.email} enrolled in ${order.courses.length} courses. Invoice: ${invoiceNumber}`);

    res.status(200).json({
      success: true,
      message: 'Payment verified and enrollment completed successfully.',
      invoiceNumber
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refund payment transaction (Stripe/Razorpay)
// @route   POST /api/payments/refund/:paymentId
// @access  Private (Instructor / Admin)
exports.refundPayment = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment) {
      return next(new ErrorResponse('Payment record not found', 404));
    }

    if (payment.status === 'refunded') {
      return next(new ErrorResponse('Payment is already refunded.', 400));
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const isMock = !keySecret || keySecret.startsWith('rzp_test_mock');

    if (!isMock) {
      await razorpay.payments.refund(payment.razorpayPaymentId, {
        amount: Math.round(payment.amount * 100) // Razorpay expects amount in paise
      });
    } else {
      logger.info(`[MOCK] Refunding Razorpay payment ${payment.razorpayPaymentId} for amount: ${payment.amount}`);
    }

    // Update payment record
    payment.status = 'refunded';
    await payment.save();

    // Set linked order to failed
    await Order.findByIdAndUpdate(payment.order, { status: 'failed' });

    logger.info(`Refund processed successfully for Payment transaction: ${payment._id}`);

    res.status(200).json({
      success: true,
      message: 'Payment refunded successfully.'
    });
  } catch (error) {
    next(error);
  }
};
