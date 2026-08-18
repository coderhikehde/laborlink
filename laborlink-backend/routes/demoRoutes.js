const express = require('express');
const router  = express.Router();
const { simulateMissedCall } = require('../controllers/attendanceController');

function demoAuth(req, res, next) {
  const password = req.headers['x-demo-password'];
  if (!password || password !== process.env.DEMO_PASSWORD) {
    return res.status(401).json({ success: false, message: 'Demo password required.' });
  }
  next();
}

router.post('/simulate-missed-call', demoAuth, simulateMissedCall);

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
