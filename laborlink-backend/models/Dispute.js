const mongoose = require('mongoose');

const escalationHistorySchema = new mongoose.Schema({
  level: {
    type: String,
    enum: ['filed', 'auto_review', 'supervisor', 'manager', 'govt_escalated', 'supervisor_resolved', 'auto_resolved'],
  },
  startedAt: { type: Date, default: Date.now },
  deadline: { type: Date },
  result: { type: String },
  difference: { type: Number },
  resolvedAt: { type: Date },
  respondedBy: { type: String },
  response: { type: String },
  evidence: { type: String },
  notes: { type: String },
});

const disputeSchema = new mongoose.Schema({
  disputeId: { type: String, unique: true },

  // Worker identity
  workerId: { type: String }, // stored for internal use only
  // NOTE: workerHash is what gets shared with contractors (sha256 of workerId+receiptId)
  workerHash: { type: String },
  anonymous: { type: Boolean, default: false },

  // Linked records
  receiptId: { type: String, required: true },
  siteId: { type: String },
  contractorId: { type: String },
  stateCode: { type: String, default: 'KA' },

  // Dispute details
  reason: {
    type: String,
    enum: [
      'wrong_amount',
      'payment_not_received',
      'wrong_deduction',
      'overtime_missing',
      'night_bonus_missing',
      'other'
    ],
    required: true,
  },
  voiceNoteUrl: { type: String },

  // Status
  status: {
    type: String,
    enum: [
      'pending_auto_review',
      'pending_supervisor',
      'pending_manager',
      'govt_escalated',
      'supervisor_resolved',
      'auto_resolved',
      'closed'
    ],
    default: 'pending_auto_review',
  },

  // Escalation
  escalationHistory: [escalationHistorySchema],
  currentDeadline: { type: Date },

  // Govt reference (if escalated)
  govtReference: { type: String },

  // Amount in dispute
  disputedAmount: { type: Number, default: 0 },
  resolvedAmount: { type: Number, default: 0 },

}, { timestamps: true });

// Sequential counter for disputeId
disputeSchema.statics.generateDisputeId = async function(stateCode) {
  const year = new Date().getFullYear();
  const count = await this.countDocuments();
  const seq = String(count + 1).padStart(6, '0');
  return `DISP-${stateCode}-${year}-${seq}`;
};

module.exports = mongoose.model('Dispute', disputeSchema);
