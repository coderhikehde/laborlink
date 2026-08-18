const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    paymentId:      { type: String, required: true, unique: true, trim: true },
    contractorId:   { type: String, required: true, trim: true },
    workerId:       { type: String, required: true, trim: true },
    wageReceiptId:  { type: String, required: true, trim: true },
    siteId:         { type: String, required: true, trim: true },
    amount:         { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'paid', 'held', 'failed'],
      default: 'pending',
    },
    holdReason:        { type: String, trim: true, default: null },
    upiTransactionId:  { type: String, trim: true, default: null },
    upiInitiatedAt:    { type: Date, default: null },
    upiConfirmedAt:    { type: Date, default: null },
    reminder6pmSent:   { type: Boolean, default: false },
    autoDisputeFiled:  { type: Boolean, default: false },
    paidAt:            { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: 'payments',
  }
);

paymentSchema.index({ contractorId: 1, status: 1 });
paymentSchema.index({ workerId: 1, status: 1 });
paymentSchema.index({ wageReceiptId: 1 });
paymentSchema.index({ siteId: 1, status: 1 });
paymentSchema.index({ reminder6pmSent: 1, status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
