const mongoose = require('mongoose');

const escalationEntrySchema = new mongoose.Schema(
  {
    level:       { type: String, trim: true },
    startedAt:   { type: Date },
    deadline:    { type: Date },
    completedAt: { type: Date, default: null },
    result:      { type: String, trim: true, default: null },
    response:    { type: String, trim: true, default: null },
  },
  { _id: false }
);

const disputeSchema = new mongoose.Schema(
  {
    disputeId:    { type: String, required: true, unique: true, trim: true },
    receiptId:    { type: String, required: true, trim: true },
    workerId:     { type: String, required: true, trim: true },
    workerHash:   { type: String, trim: true, default: null },
    siteId:       { type: String, required: true, trim: true },
    contractorId: { type: String, required: true, trim: true },
    anonymous:    { type: Boolean, default: false },
    filingMethod: {
      type: String,
      enum: ['sms', 'ivr', 'app', 'auto_filed'],
      required: true,
    },
    reason:            { type: String, trim: true, default: null },
    voiceNoteUrl:      { type: String, trim: true, default: null },
    voiceNoteDuration: { type: Number, default: null },
    status: {
      type: String,
      enum: [
        'pending_auto_review',
        'auto_resolved',
        'pending_supervisor',
        'supervisor_resolved',
        'pending_manager',
        'manager_resolved',
        'govt_escalated',
      ],
      default: 'pending_auto_review',
    },
    escalationHistory:  { type: [escalationEntrySchema], default: [] },
    resolution:         { type: String, trim: true, default: null },
    resolutionAmount:   { type: Number, default: null },
    labourDeptRef:      { type: String, trim: true, default: null },
    labourDeptEscalatedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: 'disputes',
  }
);

disputeSchema.index({ workerId: 1 });
disputeSchema.index({ contractorId: 1 });
disputeSchema.index({ siteId: 1 });
disputeSchema.index({ status: 1 });
disputeSchema.index({ receiptId: 1 });
disputeSchema.index({ anonymous: 1 });

module.exports = mongoose.model('Dispute', disputeSchema);
