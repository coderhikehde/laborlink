const express    = require('express');
const router     = express.Router();
const crypto     = require('crypto');
const Site       = require('../models/Site');
const Worker     = require('../models/Worker');
const Attendance = require('../models/Attendance');
const haversine  = require('../utils/haversine');

function getDailySecret(siteId) {
  const today = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash('sha256')
    .update(`${siteId}${today}${process.env.QR_SECRET_KEY || 'laborlink_qr_secret'}`)
    .digest('hex');
}

function generateOTP(siteId) {
  const secret    = getDailySecret(siteId);
  const window    = Math.floor(Date.now() / (15 * 60 * 1000)); // 15 min window
  const hash      = crypto
    .createHmac('sha256', secret)
    .update(String(window))
    .digest('hex');
  const otp = (parseInt(hash.slice(0, 8), 16) % 900000) + 100000;
  return String(otp);
}

function verifyOTP(siteId, token) {
  const secret     = getDailySecret(siteId);
  const window     = Math.floor(Date.now() / (15 * 60 * 1000));
  // Check current and previous window
  for (let i = 0; i <= 1; i++) {
    const hash = crypto
      .createHmac('sha256', secret)
      .update(String(window - i))
      .digest('hex');
    const otp = String((parseInt(hash.slice(0, 8), 16) % 900000) + 100000);
    if (otp === String(token)) return true;
  }
  return false;
}

// ─── POST /api/supervisor/otp/generate ───────────────────────────────────────
router.post('/otp/generate', async (req, res) => {
  try {
    const { siteId, supervisorGPS } = req.body;
    if (!siteId) return res.status(400).json({ success: false, message: 'siteId required' });

    const site = await Site.findOne({ siteId: siteId.toUpperCase() });
    if (!site) return res.status(404).json({ success: false, message: 'Site not found' });

    if (supervisorGPS?.lat && supervisorGPS?.lng && site.gpsCoordinates?.lat) {
      const distance = haversine(
        supervisorGPS.lat, supervisorGPS.lng,
        site.gpsCoordinates.lat, site.gpsCoordinates.lng
      );
      console.log(`📍 Supervisor distance: ${Math.round(distance)}m`);
      if (distance > 100) {
        return res.status(403).json({
          success: false,
          message: 'Aap site pe nahi hain. OTP generate nahi ho sakta.',
          distanceAway: Math.round(distance),
        });
      }
    }

    const otp       = generateOTP(siteId);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    console.log(`🔑 OTP for ${siteId}: ${otp}`);

    return res.json({ success: true, otp, expiresAt, siteId, siteName: site.siteName });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── POST /api/supervisor/otp/verify ─────────────────────────────────────────
router.post('/otp/verify', async (req, res) => {
  try {
    const { siteId, otp, workerId, verifiedBy } = req.body;
    if (!siteId || !workerId) {
      return res.status(400).json({ success: false, message: 'siteId and workerId required' });
    }

    const io    = req.app.get('io');
    const today = new Date().toISOString().slice(0, 10);
    const site  = await Site.findOne({ siteId: siteId.toUpperCase() });

    if (verifiedBy === 'supervisor_marked') {
      let attendance = await Attendance.findOne({ workerId, date: today });
      if (!attendance) {
        attendance = await Attendance.create({
          workerId, siteId: siteId.toUpperCase(),
          contractorId: site?.contractorId || '',
          date: today, checkIn: new Date(),
          status: 'present', isLate: false,
          verificationMethod: 'supervisor_marked',
          cellTowerMatch: false, supervisorVerified: true,
          otpVerified: false, dualVerified: true,
          bocwQualifying: site?.bocwRegistered || false,
          fraudFlags: [], recordedOffline: false, serverSyncedAt: new Date(),
        });
      } else {
        attendance.supervisorVerified = true;
        attendance.dualVerified       = true;
        attendance.verificationMethod = 'supervisor_marked';
        await attendance.save();
      }

      if (io) io.emit('attendance:verified', {
        workerId, siteId, dualVerified: true,
        verificationMethod: 'supervisor_marked', trustLevel: 3,
      });

      return res.json({ success: true, message: 'Worker marked present by supervisor.', trustLevel: 3 });
    }

    // OTP verification
    const isValid = verifyOTP(siteId, otp);
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }

    let attendance = await Attendance.findOne({ workerId, date: today });
    if (!attendance) {
      attendance = await Attendance.create({
        workerId, siteId: siteId.toUpperCase(),
        contractorId: site?.contractorId || '',
        date: today, checkIn: new Date(),
        status: 'present', isLate: false,
        verificationMethod: 'missed_call',
        cellTowerMatch: false, supervisorVerified: true,
        otpVerified: true, dualVerified: true,
        bocwQualifying: site?.bocwRegistered || false,
        fraudFlags: [], recordedOffline: false, serverSyncedAt: new Date(),
      });
    } else {
      attendance.supervisorVerified = true;
      attendance.otpVerified        = true;
      attendance.dualVerified       = true;
      await attendance.save();
    }

    if (io) io.emit('attendance:verified', {
      workerId, siteId, dualVerified: true,
      verificationMethod: 'otp_verified', trustLevel: 2,
    });

    return res.json({ success: true, message: 'OTP verified. Attendance dual-verified.', trustLevel: 2 });

  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/supervisor/site/:siteId/workers ─────────────────────────────────
router.get('/site/:siteId/workers', async (req, res) => {
  try {
    const site = await Site.findOne({ siteId: req.params.siteId.toUpperCase() });
    if (!site) return res.status(404).json({ success: false, message: 'Site not found' });

    const today   = new Date().toISOString().slice(0, 10);
    const workers = await Worker.find({ workerId: { $in: site.assignedWorkers } }).lean();
    const records = await Attendance.find({ siteId: site.siteId, date: today }).lean();

    const attMap = {};
    records.forEach((a) => { attMap[a.workerId] = a; });

    const workerList = workers.map((w) => {
      const att = attMap[w.workerId];
      return {
        workerId:           w.workerId,
        name:               w.name,
        phone:              w.phone,
        primarySkill:       w.primarySkill,
        checkIn:            att?.checkIn || null,
        checkOut:           att?.checkOut || null,
        status:             att ? att.status : 'absent',
        verificationMethod: att?.verificationMethod || null,
        dualVerified:       att?.dualVerified || false,
        supervisorVerified: att?.supervisorVerified || false,
        hoursWorked:        att?.hoursWorked || 0,
      };
    });

    return res.json({
      success: true, siteId: site.siteId,
      siteName: site.siteName, date: today, workers: workerList,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
