const Razorpay = require('razorpay');
const logger = require('./logger');

const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

let razorpay;

if (!razorpayKeyId || razorpayKeyId.startsWith('rzp_test_mock') || !razorpayKeySecret) {
  logger.warn('Razorpay Keys are unconfigured or mock. Payment processing will run in simulated development mode.');
  // Return a mock object if we don't have razorpay initialized in dev to prevent crashes
  razorpay = {
    orders: {
      create: async (params) => {
        logger.info('[MOCK] Razorpay Order Created: %O', params);
        return {
          id: `mock_order_${Date.now()}`,
          entity: 'order',
          amount: params.amount,
          amount_paid: 0,
          amount_due: params.amount,
          currency: params.currency || 'INR',
          receipt: params.receipt,
          status: 'created',
          attempts: 0,
          notes: params.notes || {},
          created_at: Math.floor(Date.now() / 1000)
        };
      }
    }
  };
} else {
  razorpay = new Razorpay({
    key_id: razorpayKeyId,
    key_secret: razorpayKeySecret
  });
}

module.exports = razorpay;
