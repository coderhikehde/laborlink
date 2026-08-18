const mongoose = require('mongoose');

const emergencyContactSchema = new mongoose.Schema(
  {
    name:  { type: String, trim: true, default: null },
    phone: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const consentRecordSchema = new mongoose.Schema(
  {
    timestamp: { type: Date, default: null },
    language:  { type: String, trim: true, default: null },
    method:    {
      type: String,
      enum: ['keypress', 'agent_confirmed', 'app_confirm', 'never_answered'],
      default: null,
    },
  },
  { _id: false }
);

const workerSchema = new mongoose.Schema(
  {
    // ─── Identity ───────────────────────────────────────────────────────────
    workerId: {
      type: String,
      required: [true, 'workerId is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'name is required'],
      trim: true,
      maxlength: [200, 'name cannot exceed 200 characters'],
    },
    phone: {
      type: String,
      required: [true, 'phone is required'],
      unique: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'phone must be a valid 10-digit Indian mobile number'],
    },
    aadhaarLast4: {
      type: String,
      trim: true,
      match: [/^\d{4}$/, 'aadhaarLast4 must be exactly 4 digits'],
      default: null,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', null],
      default: null,
    },

    // ─── Skills & Experience ─────────────────────────────────────────────────
    skills: {
      type: [String],
      default: [],
    },
    primarySkill: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },
    experienceLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'expert', null],
      default: null,
    },

    // ─── Language & Location ─────────────────────────────────────────────────
    language: {
      type: String,
      enum: [
        'hindi','tamil','telugu','kannada','malayalam',
        'marathi','bengali','gujarati','odia','punjabi','bhojpuri',
      ],
      default: 'hindi',
    },
    homeDistrict: { type: String, trim: true, default: null },
    homeState:    { type: String, trim: true, default: null },
    district:     { type: String, trim: true, lowercase: true, default: null },
    state:        { type: String, trim: true, lowercase: true, default: null },
    travelRadius: { type: Number, default: 10, min: 5, max: 50 },

    // ─── Contact ─────────────────────────────────────────────────────────────
    emergencyContact1: { type: emergencyContactSchema, default: () => ({}) },
    emergencyContact2: { type: emergencyContactSchema, default: () => ({}) },

    // ─── Payment ─────────────────────────────────────────────────────────────
    bankAccountNumber:  { type: String, trim: true, default: null },
    bankAccountVerified:{ type: Boolean, default: false },
    upiId:              { type: String, trim: true, default: null },

    // ─── BOCW ─────────────────────────────────────────────────────────────────
    bocwDays:                { type: Number, default: 0, min: 0 },
    bocwEnrolled:            { type: Boolean, default: false },
    bocwEnrolledAt:          { type: Date, default: null },
    bocwMilestonesTriggered: { type: [Number], default: [] },

    // ─── Scheme Nudges ────────────────────────────────────────────────────────
    schemeNudgeHistory: { type: [String], default: [] },
    schemeNudgeOptOut:  { type: Boolean, default: false },
    ayushmanEnrolled:   { type: Boolean, default: false },
    ujjwalaEnrolled:    { type: Boolean, default: false },
    healthFlag:         { type: Boolean, default: false },

    // ─── Registration ─────────────────────────────────────────────────────────
    registrationPath: {
      type: String,
      enum: ['csc', 'self', 'agent'],
      default: 'csc',
    },
    consentRecord: { type: consentRecordSchema, default: () => ({}) },

    // ─── Status ───────────────────────────────────────────────────────────────
    isActive:     { type: Boolean, default: true },
    isDeleted:    { type: Boolean, default: false },
    deletedAt:    { type: Date, default: null },
    deletionWindowEnds: { type: Date, default: null },

    // ─── Opt-outs ─────────────────────────────────────────────────────────────
    smsOptOut: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    collection: 'workers',
  }
);

// ─── Indexes (no duplicates — unique:true above already creates index) ────────
workerSchema.index({ state: 1, district: 1 });
workerSchema.index({ primarySkill: 1 });
workerSchema.index({ bocwDays: 1, bocwEnrolled: 1 });
workerSchema.index({ language: 1 });
workerSchema.index({ isActive: 1, isDeleted: 1 });
workerSchema.index({ experienceLevel: 1 });

// ─── Virtual: display ID ──────────────────────────────────────────────────────
workerSchema.virtual('displayId').get(function () {
  return this.workerId;
});

// ─── Virtual: years of experience (placeholder — calculated from work history) 
workerSchema.virtual('profileComplete').get(function () {
  return !!(
    this.name &&
    this.phone &&
    this.primarySkill &&
    this.emergencyContact1?.phone
  );
});

module.exports = mongoose.model('Worker', workerSchema);
// Note: Add these fields to your existing Worker schema if not present
// bocwDays: { type: Number, default: 0 }
// bocwEnrolled: { type: Boolean, default: false }
// bocwMilestonesTriggered: { type: [Number], default: [] }
// bocwRegistrationDate: { type: Date }
