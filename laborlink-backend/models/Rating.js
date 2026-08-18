const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    contractorId: { type: String, required: true, trim: true },
    siteId:       { type: String, required: true, trim: true },
    projectId:    { type: String, trim: true, default: null },
    workerHash:   { type: String, required: true, trim: true },
    paymentTimeliness: {
      type: Number, required: true, min: 1, max: 5,
    },
    siteSafety: {
      type: Number, required: true, min: 1, max: 5,
    },
    supervisorBehavior: {
      type: Number, required: true, min: 1, max: 5,
    },
    timestamp: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    collection: 'ratings',
  }
);

ratingSchema.index({ contractorId: 1 });
ratingSchema.index({ siteId: 1 });
ratingSchema.index({ workerHash: 1 });

module.exports = mongoose.model('Rating', ratingSchema);
