const mongoose = require('mongoose');

const wagesSchema = new mongoose.Schema(
  {
    receiptId:    { type: String, required: true, unique: true, trim: true },
    workerId:     { type: String, required: true, trim: true },
    siteId:       { type: String, required: true, trim: true },
    contractorId: { type: String, required: true, trim: true },
    attendanceId: { type: String, required: true, trim: true },
    date:         { type: String, required: true, trim: true,
                    match: [/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'] },
    checkInTime:  { type: Date, required: true },
    checkOutTime: { type: Date, required: true },
    agreedDailyRate:      { type: Number, required: true, min: 0 },
    consecutiveDaysWorked:{ type: Number, default: 0, min: 0 },
    hoursWorked:  { type: Number, required: true, min: 0 },
    basePay:      { type: Number, required: true, min: 0 },
    overtimePay:  { type: Number, default: 0, min: 0 },
    nightDiff:    { type: Number, default: 0, min: 0 },
    restDayBonus: { type: Number, default: 0, min: 0 },
    grossPay:     { type: Number, required: true, min: 0 },
    advanceDeducted:{ type: Number, default: 0, min: 0 },
    netPay:       { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'held', 'disputed'],
      default: 'pending',
    },
    holdReason:       { type: String, trim: true, default: null },
    paidAt:           { type: Date, default: null },
    upiTransactionId: { type: String, trim: true, default: null },
    smsDelivered:     { type: Boolean, default: false },
    reminderSent6pm:  { type: Boolean, default: false },
    autoDisputeFiled: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    collection: 'wages',
  }
);

wagesSchema.index({ workerId: 1, date: 1 });
wagesSchema.index({ contractorId: 1, date: 1 });
wagesSchema.index({ siteId: 1, date: 1 });
wagesSchema.index({ paymentStatus: 1 });
wagesSchema.index({ attendanceId: 1 });

module.exports = mongoose.model('Wages', wagesSchema);
