const mongoose = require("mongoose");

const siteSchema = new mongoose.Schema({
  siteId: { type: String, unique: true, required: true },
  siteName: { type: String, required: true },
  contractorId: { type: String, required: true },
  supervisorId: String,
  projectManagerPhone: String,
  gpsCoordinates: { lat: Number, lng: Number },
  geofenceRadius: { type: Number, default: 100 },
  address: String,
  district: String,
  state: String,
  shiftStart: { type: String, default: "07:00" },
  shiftEnd: { type: String, default: "18:00" },
  isActive: { type: Boolean, default: true },
  isPaused: { type: Boolean, default: false },
  pauseReason: String,
  bocwRegistered: { type: Boolean, default: false },
  dailyQRCode: String,
  dailyQRExpiry: Date,
  qrSecret: String,
  requiredWorkers: { type: Map, of: Number },
  assignedWorkers: [String],
  projectStart: Date,
  projectEnd: Date,
  lastWeatherCheck: Date,
  lastWeatherTemp: Number,
  heatAlertActive: { type: Boolean, default: false },
  heatAlertAcknowledgedAt: Date
}, { timestamps: true });

siteSchema.index({ contractorId: 1 });
siteSchema.index({ isActive: 1 });

module.exports = mongoose.model("Site", siteSchema);
