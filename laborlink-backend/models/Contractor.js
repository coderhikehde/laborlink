const mongoose = require('mongoose');

const contractorSchema = new mongoose.Schema(
  {
    contractorId: {
      type: String,
      unique: true,
      trim: true,
      uppercase: true,
    },
    businessName: {
      type: String,
      required: [true, 'businessName is required'],
      trim: true,
      maxlength: [200, 'businessName cannot exceed 200 characters'],
    },
    ownerName: {
      type: String,
      trim: true,
      default: null,
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      match: [
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
        'gstin must be a valid 15-character GST number',
      ],
      default: null,
    },
    gstinVerified: { type: Boolean, default: false },
    gstinVerifiedAt: { type: Date, default: null },
    licenseNumber: { type: String, trim: true, default: null },
    licenseUploaded: { type: Boolean, default: false },
    licenseVerified: { type: Boolean, default: false },
    licenseFileUrl: { type: String, trim: true, default: null },
    phone: {
      type: String,
      required: [true, 'phone is required'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'phone must be a valid 10-digit Indian mobile number'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'email must be a valid email address'],
      default: null,
    },
    trustScore: {
      type: Number,
      default: 3.0,
      min: 0,
      max: 5,
    },
    trustScoreBreakdown: {
      gstinVerified:      { type: Number, default: 0 },
      licenseVerified:    { type: Number, default: 0 },
      completedProjects:  { type: Number, default: 0 },
      cleanDisputeRecord: { type: Number, default: 0 },
    },
    completedProjectsCount: { type: Number, default: 0 },
    workerRating: {
      composite: { type: Number, default: 0 },
      paymentTimeliness: {
        avg:   { type: Number, default: 0 },
        count: { type: Number, default: 0 },
      },
      siteSafety: {
        avg:   { type: Number, default: 0 },
        count: { type: Number, default: 0 },
      },
      supervisorBehavior: {
        avg:   { type: Number, default: 0 },
        count: { type: Number, default: 0 },
      },
      totalRatings: { type: Number, default: 0 },
    },
    totalDisputes:  { type: Number, default: 0 },
    upheldDisputes: { type: Number, default: 0 },
    govtEscalations:{ type: Number, default: 0 },
    isBlacklisted:        { type: Boolean, default: false },
    blacklistReason:      { type: String, trim: true, default: null },
    jobPostingBlocked:    { type: Boolean, default: false },
    jobPostingBlockReason:{ type: String, trim: true, default: null },
    auditFlags: [
      {
        type:       { type: String, trim: true },
        siteId:     { type: String, trim: true },
        detectedAt: { type: Date },
        resolved:   { type: Boolean, default: false },
        _id: false,
      },
    ],
    dpdpConsent:      { type: Boolean, default: false },
    consentTimestamp: { type: Date, default: null },
    passwordHash:     { type: String, required: true },
  },
  {
    timestamps: true,
    collection: 'contractors',
  }
);

contractorSchema.index({ phone: 1 });
contractorSchema.index({ gstin: 1 });
contractorSchema.index({ isBlacklisted: 1 });
contractorSchema.index({ jobPostingBlocked: 1 });
contractorSchema.index({ trustScore: 1 });

contractorSchema.methods.recalculateTrustScore = function () {
  const b = this.trustScoreBreakdown;
  const disputePenalty = Math.min(this.upheldDisputes * 0.5, 2.0);
  const govtPenalty    = this.govtEscalations * 1.0;
  const base = 3.0;
  const raw  = base
    + (b.gstinVerified || 0)
    + (b.licenseVerified || 0)
    + (b.completedProjects || 0)
    + (b.cleanDisputeRecord || 0)
    - disputePenalty
    - govtPenalty
    - (this.isBlacklisted ? 2.0 : 0);
  this.trustScore = Math.max(0, Math.min(5, parseFloat(raw.toFixed(2))));
  return this.trustScore;
};

contractorSchema.pre('save', function (next) {
  if (this.isModified('upheldDisputes') ||
      this.isModified('govtEscalations') ||
      this.isModified('trustScoreBreakdown') ||
      this.isModified('isBlacklisted')) {
    this.recalculateTrustScore();
  }
  next();
});

module.exports = mongoose.model('Contractor', contractorSchema);
