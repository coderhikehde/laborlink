const express  = require('express');
const router   = express.Router();
const crypto   = require('crypto');
const { missedCallAttendance } = require('../controllers/attendanceController');
const Worker     = require('../models/Worker');
const Site       = require('../models/Site');
const Attendance = require('../models/Attendance');
const haversine  = require('../utils/haversine');
const { sendSMS } = require('../utils/smsService');

router.get('/missed-call',  missedCallAttendance);
router.post('/missed-call', missedCallAttendance);

// ─── POST /api/attendance/qr-scan ────────────────────────────────────────────
router.post('/qr-scan', async (req, res) => {
  try {
    const { qrData, workerPhone, workerGPS } = req.body;

    if (!qrData || !workerPhone) {
      return res.status(400).json({ success: false, message: 'qrData and workerPhone required' });
    }

    // Parse QR data
    let parsed;
    try {
      parsed = JSON.parse(qrData);
    } catch {
      return res.status(400).json({ success: false, message: 'Invalid QR code format' });
    }

    const { siteId, date, hash } = parsed;

    // Validate date
    const today = new Date().toISOString().slice(0, 10);
    if (date !== today) {
      return res.status(400).json({ success: false, message: 'QR code expired. Get today\'s code from supervisor.' });
    }

    // Validate hash
    const secret   = process.env.QR_SECRET_KEY || 'laborlink_qr_secret';
    const expected = crypto.createHash('sha256').update(`${siteId}${date}${secret}`).digest('hex');
    if (hash !== expected) {
      return res.status(400).json({ success: false, message: 'Invalid QR code.' });
    }

    // Get site
    const site = await Site.findOne({ siteId: siteId.toUpperCase() });
    if (!site) {
      return res.status(404).json({ success: false, message: 'Site not found.' });
    }

    // Geofence check
    if (workerGPS?.lat && workerGPS?.lng && site.gpsCoordinates?.lat) {
      const distance = haversine(
        workerGPS.lat, workerGPS.lng,
        site.gpsCoordinates.lat, site.gpsCoordinates.lng
      );
      console.log(`📍 Distance from site: ${Math.round(distance)}m`);
      if (distance > (site.geofenceRadius || 100)) {
        return res.status(400).json({
          success: false,
          message: `Aap site ke andar nahi hain. Aap ${Math.round(distance)}m door hain.`
        });
      }
    }

    // Get worker
    const phone  = String(workerPhone).replace(/\D/g, '').slice(-10);
    const worker = await Worker.findOne({ phone });
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not registered.' });
    }

    // Check if worker assigned to this site
    if (!site.assignedWorkers.includes(worker.workerId)) {
      return res.status(403).json({ success: false, message: 'Worker not assigned to this site.' });
    }

    // Check existing attendance
    const existing = await Attendance.findOne({ workerId: worker.workerId, date: today });

    const io = req.app.get('io');

    if (existing && existing.checkIn && existing.checkOut) {
      return res.json({ success: false, message: 'Aaj ki haaziri pehle se complete hai.' });
    }

    if (existing && existing.checkIn && !existing.checkOut) {
      // CHECKOUT
      const checkOutTime = new Date();
      const hoursWorked  = parseFloat(((checkOutTime - existing.checkIn) / 3600000).toFixed(2));
      existing.checkOut    = checkOutTime;
      existing.hoursWorked = hoursWorked;
      await existing.save();

      await sendSMS(phone,
        `${worker.name} bhai, QR se check-out. Aaj ${hoursWorked} ghante kaam kiya. — LaborLink`
      );

      if (io) io.emit('attendance:update', {
        workerId: worker.workerId, workerName: worker.name,
        siteId: site.siteId, status: 'checked_out',
        timestamp: checkOutTime, hoursWorked, verificationMethod: 'qr',
      });

      return res.json({
        success: true,
        message: `Check-out successful. ${hoursWorked} hours worked.`,
        attendanceRecord: existing,
      });
    }

    // CHECKIN
    const checkInTime = new Date();
    const attendance  = await Attendance.create({
      workerId:           worker.workerId,
      siteId:             site.siteId,
      contractorId:       site.contractorId,
      date:               today,
      checkIn:            checkInTime,
      status:             'present',
      isLate:             false,
      verificationMethod: 'qr',
      cellTowerMatch:     false,
      supervisorVerified: false,
      otpVerified:        false,
      dualVerified:       false,
      bocwQualifying:     site.bocwRegistered,
      fraudFlags:         [],
      recordedOffline:    false,
      serverSyncedAt:     new Date(),
    });

    await sendSMS(phone,
      `${worker.name} bhai, QR se haaziri darj ho gayi. — LaborLink`
    );

    if (site.bocwRegistered) {
      await Worker.findOneAndUpdate(
        { workerId: worker.workerId },
        { $inc: { bocwDays: 1 } }
      );
    }

    if (io) io.emit('attendance:update', {
      workerId: worker.workerId, workerName: worker.name,
      siteId: site.siteId, status: 'checked_in',
      timestamp: checkInTime, verificationMethod: 'qr', isLate: false,
    });

    return res.json({
      success: true,
      message: 'Haaziri darj ho gayi!',
      attendanceRecord: attendance,
    });

  } catch (err) {
    console.error('QR scan error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
