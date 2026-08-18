const mongoose = require('mongoose');

const auditFlagSchema = new mongoose.Schema(
  {
    flagId:       { type: String, required: true, unique: true, trim: true },
    contractorId: { type: String, required: true, trim: true },
    siteId:       { type: String, required: true, trim: true },
    workerId:     { type: String, default: null, trim: true },
    type: {
      type: String,
      enum: [
        'zero_self_engagement',
        'consent_never_confirmed',
        'site_zero_worker_engagement',
        'cell_tower_anomaly',
      ],
      required: true,
    },
    detectedAt:   { type: Date, required: true, default: Date.now },
    description:  { type: String, trim: true, default: null },
    resolved:     { type: Boolean, default: false },
    resolvedAt:   { type: Date, default: null },
    resolvedBy:   { type: String, trim: true, default: null },
    resolution:   { type: String, trim: true, default: null },
    jobPostingPaused:       { type: Boolean, default: false },
    contractorNotified:     { type: Boolean, default: false },
    contractorNotifiedAt:   { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: 'auditflags',
  }
);

auditFlagSchema.index({ contractorId: 1, resolved: 1 });
auditFlagSchema.index({ siteId: 1 });
auditFlagSchema.index({ workerId: 1 });
auditFlagSchema.index({ type: 1 });
auditFlagSchema.index({ resolved: 1 });

module.exports = mongoose.model('AuditFlag', auditFlagSchema);
