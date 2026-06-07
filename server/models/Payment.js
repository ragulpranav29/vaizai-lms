const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'usd',
    },
    paymentMethod: {
      type: String,
      default: 'card',
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'refunded', 'failed'],
      default: 'pending',
    },
    stripePaymentIntentId: {
      type: String,
    },
    razorpayPaymentId: {
      type: String,
    },
    razorpayOrderId: {
      type: String,
    },
    razorpaySignature: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

PaymentSchema.index({ student: 1 });
PaymentSchema.index({ stripePaymentIntentId: 1 });
PaymentSchema.index({ razorpayPaymentId: 1 });
PaymentSchema.index({ razorpayOrderId: 1 });

module.exports = mongoose.model('Payment', PaymentSchema);
