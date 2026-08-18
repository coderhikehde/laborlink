const mongoose = require('mongoose');

const advanceSchema = new mongoose.Schema(
  {
    advanceId:    { type: String, required: true, unique: true, trim: true },
    workerId:     { type: String, required: true, trim: true },
    contractorId: { type: String, required: true, trim: true },
    siteId:       { type: String, required: true, trim: true },
    amount:       { type: Number, required: true, min: 1 },
    earnedAtTime: { type: Number, required: true, min: 0 },
    maxAllowed:   { type: Number, required: true, min: 0 },
    interest: {
      type: Number,
      default: 0,
      immutable: true,
      validate: {
        validator: (v) => v === 0,
        message: 'interest must always be 0 — LaborLink charges zero interest on advances',
      },
    },
    payCycle:           { type: String, trim: true, default: null },
    upiTransferId:      { type: String, trim: true, default: null },
    transferStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
    transferredAt:       { type: Date, default: null },
    deductedFromReceiptId:{ type: String, trim: true, default: null },
    deductedAt:          { type: Date, default: null },
    status: {
      type: String,
      enum: ['pending_deduction', 'deducted'],
      default: 'pending_deduction',
    },
    requestMethod: { type: String, trim: true, default: null },
  },
  {
    timestamps: true,
    collection: 'advances',
  }
);

advanceSchema.index({ workerId: 1, status: 1 });
advanceSchema.index({ contractorId: 1 });
advanceSchema.index({ siteId: 1 });
advanceSchema.index({ transferStatus: 1 });

module.exports = mongoose.model('Advance', advanceSchema);
