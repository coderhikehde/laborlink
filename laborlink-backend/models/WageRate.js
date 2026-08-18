const mongoose = require('mongoose');

const wageRateSchema = new mongoose.Schema(
  {
    state:        { type: String, required: true, trim: true, lowercase: true },
    district:     { type: String, required: true, trim: true, lowercase: true },
    skill:        { type: String, required: true, trim: true, lowercase: true },
    minimumWage:  { type: Number, required: true, min: 0 },
    averageWage:  { type: Number, required: true, min: 0 },
    sampleSize:   { type: Number, default: 0, min: 0 },
    lastUpdated:  { type: Date, default: Date.now },
    source:       { type: String, trim: true, default: 'platform_calculated' },
  },
  {
    timestamps: true,
    collection: 'wagerates',
  }
);

wageRateSchema.index({ state: 1, district: 1, skill: 1 }, { unique: true });

module.exports = mongoose.model('WageRate', wageRateSchema);
