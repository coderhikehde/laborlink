const mongoose = require('mongoose');

const advanceSchema = new mongoose.Schema({
  advanceId: { type: String, unique: true },
  workerId: { type: String, required: true },
  siteId: { type: String },
  contractorId: { type: String },
  amount: { type: Number, required: true },
  interest: { type: Number, default: 0 }, // always 0, never from request body
  requestMethod: { type: String, default: 'app' },
  status: {
    type: String,
    enum: ['pending_deduction', 'deducted', 'cancelled'],
    default: 'pending_deduction',
  },
  upiDeepLink: { type: String },
  requiresCSC: { type: Boolean, default: false },
  deductedFromReceiptId: { type: String },
  deductedAt: { type: Date },
}, { timestamps: true });

advanceSchema.statics.generateAdvanceId = async function() {
  const count = await this.countDocuments();
  const seq = String(count + 1).padStart(6, '0');
  return `ADV-${new Date().getFullYear()}-${seq}`;
};

module.exports = mongoose.model('Advance', advanceSchema);
