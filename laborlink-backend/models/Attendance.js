const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    workerId:     { type: String, required: true, trim: true },
    siteId:       { type: String, required: true, trim: true },
    contractorId: { type: String, required: true, trim: true },
    date:         { type: String, required: true, trim: true,
                    match: [/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'] },
    checkIn:      { type: Date, default: null },
    checkOut:     { type: Date, default: null },
    hoursWorked:  { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'half-day'],
      default: 'absent',
    },
    isLate:             { type: Boolean, default: false },
    verificationMethod: {
      type: String,
      enum: ['missed_call', 'qr', 'supervisor_marked', 'ussd'],
      required: true,
    },
    supervisorVerified: { type: Boolean, default: false },
    otpVerified:        { type: Boolean, default: false },
    dualVerified:       { type: Boolean, default: false },
    cellTowerMatch:     { type: Boolean, default: false },
    fraudFlags:         { type: [String], default: [] },
    bocwQualifying:     { type: Boolean, default: false },
    recordedOffline:    { type: Boolean, default: false },
    deviceTimestamp:    { type: Date, default: null },
    serverSyncedAt:     { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: 'attendances',
  }
);

attendanceSchema.index({ workerId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ siteId: 1, date: 1 });
attendanceSchema.index({ contractorId: 1, date: 1 });
attendanceSchema.index({ bocwQualifying: 1 });
attendanceSchema.index({ verificationMethod: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
