process.env.NODE_ENV = 'test';
process.env.RAZORPAY_KEY_ID = 'rzp_test_mock_keys';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_mock_secret';

// Mock DB, logger, workers, and Auth middleware
jest.mock('../config/db', () => jest.fn());
jest.mock('../workers/worker', () => jest.fn());
jest.mock('../config/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
}));

jest.mock('../middleware/auth', () => ({
  protect: (req, res, next) => {
    req.user = { id: 'mockStudentId123', email: 'student@smartlms.io', role: 'student' };
    next();
  },
  authorize: (...roles) => (req, res, next) => {
    req.user = { id: 'mockAdminId123', email: 'admin@smartlms.io', role: 'admin' };
    next();
  },
  optionalProtect: (req, res, next) => {
    // In tests, optionalProtect is a passthrough (no user context injected unless test sets it)
    next();
  }
}));

// Mock Models
const Course = require('../models/Course');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const Enrollment = require('../models/Enrollment');

jest.mock('../models/Course');
jest.mock('../models/Order');
jest.mock('../models/Payment');
jest.mock('../models/Invoice');
jest.mock('../models/Enrollment');

const request = require('supertest');
const { app } = require('../server');

describe('Payments Razorpay API Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/payments/razorpay/order', () => {
    it('should successfully create a pending order and Razorpay order', async () => {
      const mockCourse = {
        _id: 'courseId123',
        title: 'React Fundamentals',
        description: 'Learn React',
        price: 50
      };

      const mockOrder = {
        _id: 'orderId123',
        student: 'mockStudentId123',
        courses: ['courseId123'],
        totalAmount: 50,
        status: 'pending',
        save: jest.fn().mockResolvedValue(true)
      };

      Course.find.mockResolvedValue([mockCourse]);
      Order.create.mockResolvedValue(mockOrder);

      const response = await request(app)
        .post('/api/payments/razorpay/order')
        .send({ courseIds: ['courseId123'] });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.orderId).toBe('orderId123');
      expect(response.body.razorpayOrder).toBeDefined();
      expect(response.body.razorpayOrder.id).toContain('mock_order_');
      expect(Course.find).toHaveBeenCalledWith({ _id: { $in: ['courseId123'] } });
      expect(Order.create).toHaveBeenCalled();
    });

    it('should return 400 if courseIds array is empty or missing', async () => {
      const response = await request(app)
        .post('/api/payments/razorpay/order')
        .send({ courseIds: [] });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('select at least one course');
    });
  });

  describe('POST /api/payments/razorpay/verify', () => {
    it('should verify signature in mock mode, complete order, record payment, and enroll student', async () => {
      const mockOrder = {
        _id: 'orderId123',
        student: 'mockStudentId123',
        courses: ['courseId123'],
        totalAmount: 50,
        status: 'pending',
        save: jest.fn().mockResolvedValue(true)
      };

      Order.findById.mockResolvedValue(mockOrder);
      Payment.create.mockResolvedValue({ _id: 'paymentId123' });
      Invoice.create.mockResolvedValue(true);
      Enrollment.findOne.mockResolvedValue(null);
      Enrollment.create.mockResolvedValue(true);
      Course.findByIdAndUpdate.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/payments/razorpay/verify')
        .send({
          razorpay_payment_id: 'pay_123456',
          razorpay_order_id: 'order_123456',
          razorpay_signature: 'sig_123456',
          orderId: 'orderId123'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.invoiceNumber).toBeDefined();
      expect(mockOrder.status).toBe('completed');
      expect(mockOrder.save).toHaveBeenCalled();
      expect(Payment.create).toHaveBeenCalled();
      expect(Invoice.create).toHaveBeenCalled();
      expect(Enrollment.create).toHaveBeenCalled();
    });
  });
});
