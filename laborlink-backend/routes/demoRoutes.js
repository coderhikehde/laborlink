const express = require('express');
const router  = express.Router();
const { simulateMissedCall, simulateCheckout } = require('../controllers/attendanceController');

function demoAuth(req, res, next) {
  const password = req.headers['x-demo-password'];
  if (!password || password !== process.env.DEMO_PASSWORD) {
    return res.status(401).json({ success: false, message: 'Demo password required.' });
  }
  next();
}

router.post('/simulate-missed-call', demoAuth, simulateMissedCall);
router.post('/simulate-checkout', demoAuth, simulateCheckout);

module.exports = router;

// ─── POST /api/demo/trigger-bocw-90 ──────────────────────
router.post('/trigger-bocw-90', async (req, res) => {
  try {
    const { workerId } = req.body;
    const Worker = require('../models/Worker');
    const { updateBOCWCounter } = require('../services/bocwService');

    const worker = await Worker.findOne({ workerId });
    if (!worker) {
      return res.status(404).json({ success: false, error: 'Worker not found' });
    }

    // Set to 89 so increment hits 90
    worker.bocwDays = 89;
    if (!worker.bocwMilestonesTriggered) worker.bocwMilestonesTriggered = [];
    // Remove 90 from triggered so it fires again
    worker.bocwMilestonesTriggered = worker.bocwMilestonesTriggered.filter(m => m !== 90);
    await worker.save();

    // Fake verified attendance record
    const fakeAttendance = {
      dualVerified: true,
      supervisorVerified: true,
    };

    const io = req.app.get('io');
    const bocwDays = await updateBOCWCounter(workerId, 'DEMO-SITE-001', fakeAttendance, io);

    res.json({
      success: true,
      message: 'Day 90 triggered! Check terminal for IVR script.',
      bocwDays,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/demo/reset ─────────────────────────────────
router.post('/reset', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const Attendance = require('../models/Attendance');
    const Wages      = require('../models/Wages');
    const Dispute    = require('../models/Dispute');
    const SOSIncident = require('../models/SOSIncident');
    const Worker     = require('../models/Worker');
    const Site       = require('../models/Site');

    const DEMO_WORKERS = [
      'LL-KA-BLR-000001',
      'LL-KA-BLR-000002',
      'LL-KA-BLR-000003',
      'LL-KA-BLR-000004',
    ];

    // Delete demo records
    await Attendance.deleteMany({ workerId: { $in: DEMO_WORKERS } });
    await Wages.deleteMany({ workerId: { $in: DEMO_WORKERS } });
    await Dispute.deleteMany({ workerId: { $in: DEMO_WORKERS } });

    // Reset worker BOCW days
    await Worker.updateOne({ workerId: 'LL-KA-BLR-000001' }, {
      bocwDays: 87,
      bocwMilestonesTriggered: [1, 30, 60, 80],
    });
    await Worker.updateOne({ workerId: 'LL-KA-BLR-000002' }, {
      bocwDays: 45,
      bocwMilestonesTriggered: [1, 30],
    });

    // Reset site heat alert
    await Site.updateOne({ siteId: 'DEMO-SITE-001' }, {
      heatAlertActive: false,
    });

    console.log('🔄 Demo data reset complete');

    res.json({ success: true, message: 'Demo reset complete. Ready for next run.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
