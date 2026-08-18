const mongoose = require('mongoose');

// ⛔ NEVER ADD UPDATE OR DELETE ROUTES FOR SOSIncidents
// This collection is a permanent legal record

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
    locked:    { type: Boolean, default: true,  immutable: true },
    legalFlag: { type: Boolean, default: true },
    deletable: { type: Boolean, default: false, immutable: true },
  },
  {
    timestamps: true,
    collection: 'sosincidents',
  }
);

sosSchema.index({ workerId: 1 });
sosSchema.index({ siteId: 1 });
sosSchema.index({ triggerTime: -1 });

// ⛔ Block updates using async pre save
sosSchema.pre('save', async function() {
  if (!this.isNew) {
    throw new Error('SOSIncident records are immutable. No updates allowed.');
  }
});

module.exports = mongoose.model('SOSIncident', sosSchema);
