const mongoose = require('mongoose');

const InvoiceSchema = new mongoose.Schema(
  {
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: true,
    },
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
    },
    pdfUrl: {
      type: String,
      default: '',
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

InvoiceSchema.index({ payment: 1 });

module.exports = mongoose.model('Invoice', InvoiceSchema);
