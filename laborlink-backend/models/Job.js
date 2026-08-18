const mongoose = require('mongoose');

const matchedWorkerSchema = new mongoose.Schema(
  {
    workerId: { type: String, required: true, trim: true },
    matchScore: { type: Number, default: 0 },
    scoreBreakdown: {
      skillMatch:    { type: Number, default: 0 },
      distanceScore: { type: Number, default: 0 },
      attendScore:   { type: Number, default: 0 },
      streakBonus:   { type: Number, default: 0 },
      bocwPriority:  { type: Number, default: 0 },
    },
    callAttempts:  { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'no_answer'],
      default: 'pending',
    },
    declineReason: { type: String, trim: true, default: null },
    respondedAt:   { type: Date, default: null },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    jobId:        { type: String, required: true, unique: true, trim: true },
    contractorId: { type: String, required: true, trim: true },
    siteId:       { type: String, required: true, trim: true },
    skill:        { type: String, required: true, trim: true, lowercase: true },
    slots:        { type: Number, required: true, min: 1 },
    filledSlots:  { type: Number, default: 0, min: 0 },
    dailyWage:    { type: Number, required: true, min: 0 },
    duration:     { type: Number, required: true, min: 1 },
    startDate:    { type: Date, required: true },
    endDate:      { type: Date, default: null },
    matchedWorkers:{ type: [matchedWorkerSchema], default: [] },
    status: {
      type: String,
      enum: ['draft', 'active', 'filled', 'completed', 'cancelled'],
      default: 'active',
    },
  },
  {
    timestamps: true,
    collection: 'jobs',
  }
);

jobSchema.index({ contractorId: 1, status: 1 });
jobSchema.index({ siteId: 1 });
jobSchema.index({ skill: 1, status: 1 });
jobSchema.index({ status: 1 });

jobSchema.virtual('remainingSlots').get(function () {
  return this.slots - this.filledSlots;
});

module.exports = mongoose.model('Job', jobSchema);
