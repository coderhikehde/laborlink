const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const Site = require('../models/Site');
const { sendSMS } = require('../utils/smsService');
const { getMilestoneMessage } = require('../services/bocwService');

// ─── GET /api/bocw/site/:siteId ───────────────────────────
router.get('/site/:siteId', async (req, res) => {
  try {
    const site = await Site.findOne({ siteId: req.params.siteId });

    // Get all workers on this site (assignedWorkers is the source of truth)
    const workers = await Worker.find({ workerId: { $in: site?.assignedWorkers || [] } })
      .select('workerId name bocwDays bocwEnrolled bocwMilestonesTriggered phone')
      .sort({ bocwDays: -1 });

    // Add status label for each worker
    const workersWithStatus = workers.map(w => {
      let bocwStatus = 'grey';
      let statusLabel = '';

      if (w.bocwDays >= 90 && w.bocwEnrolled) {
        bocwStatus = 'enrolled';
        statusLabel = '✅ Enrolled';
      } else if (w.bocwDays >= 90) {
        bocwStatus = 'eligible';
        statusLabel = '🎉 ELIGIBLE!';
      } else if (w.bocwDays >= 80) {
        bocwStatus = 'yellow';
        statusLabel = `⚠️ ${90 - w.bocwDays} din aur!`;
      } else if (w.bocwDays >= 60) {
        bocwStatus = 'blue';
        statusLabel = `${90 - w.bocwDays} din remaining`;
      } else {
        bocwStatus = 'grey';
        statusLabel = `${90 - w.bocwDays} din remaining`;
      }

      return {
        ...w.toObject(),
        bocwStatus,
        statusLabel,
      };
    });

    res.json({
      success: true,
      siteName: site?.name || req.params.siteId,
      workers: workersWithStatus,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/bocw/notify-approaching/:siteId ────────────
router.post('/notify-approaching/:siteId', async (req, res) => {
  try {
    // Find workers between 80-89 days
    const site = await Site.findOne({ siteId: req.params.siteId });
    const workers = await Worker.find({
      workerId: { $in: site?.assignedWorkers || [] },
      bocwDays: { $gte: 80, $lte: 89 },
    });

    let notified = 0;
    for (const worker of workers) {
      const msg = getMilestoneMessage(worker, 80);
      await sendSMS(worker.phone, msg);
      notified++;
      console.log(`📱 BOCW reminder sent to ${worker.name} (Day ${worker.bocwDays})`);
    }

    res.json({ success: true, notified });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/bocw/worker/:workerId ──────────────────────
router.get('/worker/:workerId', async (req, res) => {
  try {
    const worker = await Worker.findOne({ workerId: req.params.workerId })
      .select('workerId name bocwDays bocwEnrolled bocwMilestonesTriggered');

    if (!worker) {
      return res.status(404).json({ success: false, error: 'Worker not found' });
    }

    const daysLeft = Math.max(0, 90 - (worker.bocwDays || 0));
    const percentage = Math.min(100, Math.round(((worker.bocwDays || 0) / 90) * 100));

    res.json({
      success: true,
      workerId: worker.workerId,
      name: worker.name,
      bocwDays: worker.bocwDays || 0,
      bocwEnrolled: worker.bocwEnrolled || false,
      bocwMilestonesTriggered: worker.bocwMilestonesTriggered || [],
      daysLeft,
      percentage,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
