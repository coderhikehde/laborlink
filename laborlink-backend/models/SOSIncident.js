const mongoose = require('mongoose');

// ─── PRE-SAVE HOOK NOTE ───────────────────────────────────────────────────────
// NO UPDATE OR DELETE ROUTES SHOULD EVER EXIST FOR THIS MODEL
// SOS incidents are permanent legal records.
// locked, legalFlag, and deletable are immutable once set.
// ─────────────────────────────────────────────────────────────────────────────

const gpsPointSchema = new mongoose.Schema(
  {
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
  },
  { _id: false }
);

const sosSchema = new mongoose.Schema(
  {
    incidentId: { type: String, required: true, unique: true, trim: true },
    workerId:   { type: String, required: true, trim: true },
    siteId:     { type: String, required: true, trim: true },
    triggerMethod: {
      type: String,
      enum: ['ussd', 'app_button', 'ivr', 'sms'],
      required: true,
    },
    triggerTime: { type: Date, required: true, default: Date.now },
    siteGPS:   { type: gpsPointSchema, default: () => ({}) },
    workerGPS: { type: gpsPointSchema, default: () => ({}) },
    actionsCompleted: {
      smsContact1:          { type: Boolean, default: false },
      smsContact2:          { type: Boolean, default: false },
      callProjectManager:   { type: Boolean, default: false },
      pushNotifSupervisor:  { type: Boolean, default: false },
      callbackWorker:       { type: Boolean, default: false },
    },
    isAutomaticSafetyCheck: { type: Boolean, default: false },
    locked: {
      type: Boolean,
      default: true,
      immutable: true,
    },
    legalFlag: {
      type: Boolean,
      default: true,
    },
    deletable: {
      type: Boolean,
      default: false,
      immutable: true,
    },
  },
  {
    timestamps: true,
    collection: 'sosincidents',
  }
);

sosSchema.index({ workerId: 1 });
sosSchema.index({ siteId: 1 });
sosSchema.index({ triggerTime: -1 });
sosSchema.index({ legalFlag: 1 });

// NO UPDATE OR DELETE ROUTES SHOULD EVER EXIST FOR THIS MODEL
sosSchema.pre('save', function (next) {
  if (!this.isNew) {
    return next(new Error('SOSIncident records are immutable. No updates allowed.'));
  }
  next();
});

module.exports = mongoose.model('SOSIncident', sosSchema);
